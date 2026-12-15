import type {Programs} from './pipelines'
import type {Orbit} from '../sim/day'

const usage=GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING
// Integrate the paths through the gas once. Only the third, compact sky
// table changes as the observer climbs and the direction of the sun changes.
export function atmosphere(device:GPUDevice,pipes:Programs,lookup:GPUTextureView,buffer:GPUBuffer,linear:GPUSampler){
  const texture=(label:string,x:number,y:number)=>device.createTexture({label,size:[x,y],format:'rgba16float',usage}).createView()
  const depth=texture('Slant transmission',512,160)
  const orders=texture('Diffuse scattering',64,32)
  function stage(pipe:GPUComputePipeline,w:number,h:number,inputs:[number,GPUBindingResource][]){
    const group=device.createBindGroup({layout:pipe.getBindGroupLayout(0),
      entries:inputs.map(([binding,resource])=>({binding,resource}))})
    return (commands:GPUCommandEncoder)=>{
      const pass=commands.beginComputePass({label:pipe.label})
      pass.setPipeline(pipe)
      pass.setBindGroup(0,group)
      pass.dispatchWorkgroups(w/8,h/8)
      pass.end()
    }
  }
  const init=device.createCommandEncoder()
  stage(pipes.extinction,512,160,[[15,depth]])(init)
  stage(pipes.bounce,64,32,[[2,linear],[12,depth],[15,orders]])(init)
  device.queue.submit([init.finish()])
  const solve=stage(pipes.atmosphereView,256,64,[[0,{buffer}],[2,linear],[12,depth],[13,orders],[15,lookup]])
  let angle=Infinity,altitude=Infinity,detail=-1
  return (commands:GPUCommandEncoder,orbit:Orbit|undefined,y:number,quality:number)=>{
    if(!orbit)return
    if(Math.abs(angle-orbit.rotation)<.00023&&Math.abs(y-altitude)<1.275&&quality===detail)return
    solve(commands)
    angle=orbit.rotation
    altitude=y
    detail=quality
  }
}
