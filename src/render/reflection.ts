import shader from './shaders/reflection.wgsl?raw'
import { hdrFormat } from './pipelines'

export const cubeSize=256
// Stagger the three axes so both faces of a given axis have the same
// timestamp on High. The garage probe is static after the entry frame.
export function captureMask(frame:number,quality:number,jump:boolean,garage:boolean){
  if(jump)return 63
  if(garage)return 0
  if(quality>1)return 3<<(2*(frame%3))
  if(quality===1)return 1<<(frame%6)
  return frame%2?0:1<<((frame>>1)%6)
}
const mipLevelCount=6
export class Reflection {
  readonly brdf:GPUTextureView
  readonly map:GPUTextureView
  readonly faces:GPUTextureView[]=[]
  private pipeline:GPUComputePipeline
  private groups:GPUBindGroup[][]=[]
  constructor(device:GPUDevice,sampler:GPUSampler,readonly size=cubeSize,shared?:Reflection){
    const source=device.createTexture({
      label:'Local specular environment',size:[size,size,6],mipLevelCount,format:hdrFormat,
      usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING
    })
    this.map=source.createView({dimension:'cube',usage:GPUTextureUsage.TEXTURE_BINDING})
    const sharp=source.createView({dimension:'cube',mipLevelCount:1,usage:GPUTextureUsage.TEXTURE_BINDING})
    if(shared){
      this.brdf=shared.brdf
      this.pipeline=shared.pipeline
    }else{
      const module=device.createShaderModule({label:'GGX environment convolution',code:shader})
      const lookup=device.createTexture({size:[128,128],format:hdrFormat,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING})
      this.brdf=lookup.createView()
      const integrate=device.createComputePipeline({layout:'auto',compute:{module,entryPoint:'brdf'}})
      const encoder=device.createCommandEncoder()
      const pass=encoder.beginComputePass()
      pass.setPipeline(integrate)
      pass.setBindGroup(0,device.createBindGroup({layout:integrate.getBindGroupLayout(0),entries:[{binding:4,resource:this.brdf}]}))
      pass.dispatchWorkgroups(16,16)
      pass.end()
      device.queue.submit([encoder.finish()])
      this.pipeline=device.createComputePipeline({layout:'auto',compute:{module,entryPoint:'prefilter'}})
    }
    const layout=this.pipeline.getBindGroupLayout(0)
    for(let side=0;side<6;side++){
      const uniform=device.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
      device.queue.writeBuffer(uniform,0,new Uint32Array([side,0,0,0]))
      const slice={baseArrayLayer:side,arrayLayerCount:1,mipLevelCount:1}
      this.faces.push(source.createView({...slice,dimension:'2d',usage:GPUTextureUsage.RENDER_ATTACHMENT}))
      const groups=[]
      for(let i=1;i<mipLevelCount;i++){
        const target=source.createView({...slice,baseMipLevel:i,dimension:'2d',usage:GPUTextureUsage.STORAGE_BINDING})
        groups.push(device.createBindGroup({layout,entries:[
          {binding:0,resource:sharp},{binding:1,resource:sampler},
          {binding:2,resource:target},{binding:3,resource:{buffer:uniform}},
        ]}))
      }
      this.groups.push(groups)
    }
  }
  convolve(encoder:GPUCommandEncoder,side:number){
    const pass=encoder.beginComputePass({label:'Filter specular radiance'})
    pass.setPipeline(this.pipeline)
    for(let i=0;i<mipLevelCount-1;i++){
      const blocks=Math.ceil((this.size>>(i+1))/8)
      pass.setBindGroup(0,this.groups[side][i])
      pass.dispatchWorkgroups(blocks,blocks)
    }
    pass.end()
  }
}
