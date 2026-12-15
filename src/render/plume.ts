import { clamp, smooth } from '../sim/math'
import type { Vehicle } from '../sim/dynamics'
import type { Effects } from './effects'
import type { Programs } from './pipelines'

const width=160,height=48,cellsPerMeter=4
const group=4
const maxSources=384

// A compact (1 - r²)² kernel integrates to 32πR³/105. As it spreads,
// dilute it by volume to stop an old patch creating more smoke than
// two fresh tires. The finite source size eases the initial injection.
export function dilution(radius:number){
  const q=radius/.859
  return 1.886/(1+q*q*q)
}
type Pipelines=Pick<Programs,'deposit'|'scatter'|'attenuate'>

export class Plume {
  readonly packets=new Float32Array(12+8*maxSources)
  readonly input:GPUBuffer
  readonly density:GPUBuffer
  readonly light:GPUTextureView
  readonly injection:GPUBindGroup
  readonly illumination:GPUBindGroup
  atmosphere!:GPUBindGroup
  count=0
  cols=0;rows=0;slices=0
  constructor(readonly device:GPUDevice, readonly programs:Pipelines,readonly view:GPUBuffer,readonly sampler:GPUSampler,
    readonly noise:GPUTextureView,readonly repeat:GPUSampler,near:GPUTextureView,shade:GPUTextureView,far:GPUTextureView,compare:GPUSampler){
    const usage=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST
    this.input=device.createBuffer({label:'Aerosol sources',usage,size:this.packets.byteLength})
    this.density=device.createBuffer({label:'Aerosol extinction',usage,size:width*height*width*4})
    this.light=device.createTexture({label:'Scattered light',size:[width,height,width],dimension:'3d',format:'rgba16float',
      usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING}).createView()
    this.injection=this.bind(programs.deposit,[[12,{buffer:this.input}],[13,{buffer:this.density}]])
    this.illumination=this.bind(programs.scatter,[
      [0,{buffer:view}],[1,repeat],[2,sampler],[6,noise],[12,{buffer:this.input}],[13,{buffer:this.density}],
      [14,this.light],[17,near],[18,shade],[20,far],[21,compare]
    ])
  }
  private bind(program:GPUComputePipeline,pairs:[number,GPUBindingResource][]){
    return this.device.createBindGroup({layout:program.getBindGroupLayout(0),entries:pairs.map(([binding,resource])=>({binding,resource}))})
  }
  resize(depth:GPUTextureView,target:GPUTextureView){
    this.atmosphere=this.bind(this.programs.attenuate,[
      [0,{buffer:this.view}],[1,this.repeat],[2,this.sampler],[6,this.noise],[12,{buffer:this.input}],[15,this.light],[16,depth],[19,target]
    ])
  }
  prepare(car:Vehicle,effects?:Effects){
    this.count=0
    if(!effects?.points.length)return false
    const scale=cellsPerMeter
    // Snap the origin to whole cells, with more room in the car's wake.
    // A stationary patch of smoke stays on exactly the same world samples.
    const ox=Math.floor((car.x-clamp(car.vx*.38,-10,10))*scale)-width/2
    const oy=Math.floor(car.y*scale)-16
    const oz=Math.floor((car.z-clamp(car.vz*.38,-10,10))*scale)-width/2
    let l=width,h=0,t=height,b=0,a=width,f=0
    for(const p of effects.points){
      if(p.mode!==20||this.count===maxSources)continue
      const age=p.age/p.life
      const power=p.opacity*(1-smooth(.016,1,age))*smooth(-.017,.048,age)
      if(power<.006)continue
      const x=p.pos.x*scale-ox,y=p.pos.y*scale-oy,z=p.pos.z*scale-oz
      const r=(p.size*(.541+2.755*age)+.113)*scale
      const edge=Math.min(x,y,z,width-x,height-y,width-z)
      const fade=smooth(-r*.431,r*.971,edge)
      if(fade<.001)continue
      const e=this.packets,k=12+8*this.count++
      e[k]=x;e[k+1]=y;e[k+2]=z;e[k+3]=r
      e[k+4]=power*fade*dilution(r/scale)
      e[k+5]=clamp((p.color[0]-.483)*5.95)
      e[k+6]=age;e[k+7]=p.spin
      l=Math.min(l,x-r);h=Math.max(h,x+r)
      t=Math.min(t,y-r);b=Math.max(b,y+r)
      a=Math.min(a,z-r);f=Math.max(f,z+r)
    }
    if(!this.count)return false
    const lower=(v:number)=>Math.max(0,Math.floor((v-1.7)/group)*group)
    const upper=(v:number,n:number)=>Math.min(n,Math.ceil((v+1.7)/group)*group)
    const x=lower(l),y=lower(t),z=lower(a)
    const high=upper(h,width),bottom=upper(b,height),end=upper(f,width)
    this.packets.set([ox,oy,oz,scale,x,y,z,width,high,bottom,end,height])
    this.cols=(high-x)/group;this.rows=(bottom-y)/group;this.slices=(end-z)/group
    this.device.queue.writeBuffer(this.input,0,this.packets,0,12+8*this.count)
    return true
  }
  draw(encoder:GPUCommandEncoder,w:number,h:number){
    if(!this.count)return
    encoder.clearBuffer(this.density)
    const pass=encoder.beginComputePass({label:'Drift smoke and wheel spray'})
    pass.setPipeline(this.programs.deposit)
    pass.setBindGroup(0,this.injection)
    pass.dispatchWorkgroups(this.count)
    pass.setPipeline(this.programs.scatter)
    pass.setBindGroup(0,this.illumination)
    pass.dispatchWorkgroups(this.cols,this.rows,this.slices)
    pass.setPipeline(this.programs.attenuate)
    pass.setBindGroup(0,this.atmosphere)
    pass.dispatchWorkgroups(Math.ceil(w/16),Math.ceil(h/16))
    pass.end()
  }
}
