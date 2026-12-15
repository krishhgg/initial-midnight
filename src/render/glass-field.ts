import { Windscreen,blade,bladeBins,bladeRadius,maxBeads,sweepAngle } from '../sim/screen-water'
import type { Cabin } from './cabin'
import type { Frame } from './renderer'
import type { MeshData } from './mesh'

// Mirror the door panels about the car centre and fit x = a + by.
// This includes the rake of the A pillar in each Blender dashboard.
export function windowPlane(mesh:MeshData){
  const p=mesh.vertices
  const coords=new Float32Array(p.buffer,p.byteOffset,p.byteLength/4)
  let min=Infinity,max=-Infinity
  const points=[]
  for(let i=0;i<coords.length;i+=8){
    if(p[i*4+19]!==121)continue
    const x=coords[i]
    min=Math.min(min,x);max=Math.max(max,x)
    points.push([x,coords[i+1]])
  }
  const dx=.5*(min+max)
  const n=points.length
  if(!n)throw Error('Missing side window in '+mesh.name)
  let sx=0,sy=0,xy=0,yy=0
  for(const [u,y] of points){
    const x=Math.abs(u-dx)
    sx+=x;sy+=y;xy+=x*y;yy+=y*y
  }
  const slope=(xy*n-sx*sy)/(yy*n-sy*sy)
  return [(sx-sy*slope)/n,slope]
}

// One texel per square millimetre. Centring and motion are in glass
// coordinates and independent of screen size and the driver's head pose.
export class GlassField {
  field=new Windscreen()
  left=new Windscreen(-1)
  right=new Windscreen(1)
  fields=[this.field,this.right,this.left]
  texture:GPUTextureView
  buffer:GPUBuffer
  data=new Float32Array(8*(maxBeads*3+bladeBins*2))
  time=-Infinity
  car=''
  rain=0
  populated=false
  constructor(private device:GPUDevice,private pipeline:GPURenderPipeline){
    const usage=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING
    this.texture=device.createTexture({label:'Water profile',size:[1856,1856],format:'rgba8unorm',usage}).createView()
    this.buffer=device.createBuffer({label:'Droplets',size:this.data.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST})
  }
  draw(encoder:GPUCommandEncoder,frame:Frame,cabin:Cabin,jump:boolean){
    const {field}=this,{time,player:v,still}=frame
    const {phase,liquid:rain,hand}=cabin
    const wind={rain,speed:v.u,lateral:-v.v*hand,corner:-v.ay*hand,travel:v.windowTravel}
    const elapsed=time-this.time
    const refresh=jump||elapsed<-.01||elapsed>.32||this.car!==v.spec.id||
        still&&(phase!==field.previous||Math.abs(rain-this.rain)>.012)
    this.time=time;this.rain=rain;this.car=v.spec.id
    if(!refresh&&(still||frame.dt<=0||!rain&&!this.populated))return
    for(const f of this.fields){
      const incident=wind.lateral*hand*f.side
      wind.rain=f.side?Math.min(1,rain*Math.max(.14,.774-.042*incident)):rain
      if(refresh)f.reset(phase,wind)
      else f.advance(wind,phase,frame.dt)
    }
    const front=this.encode(field,phase,0,0)
    const right=this.encode(this.right,phase,front,.548)
    const count=this.encode(this.left,phase,right,1.012)
    if(!count&&!this.populated)return
    this.populated=!!count
    const pass=encoder.beginRenderPass({label:'Windscreen',colorAttachments:[
      {view:this.texture,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]})
    if(count){
      this.device.queue.writeBuffer(this.buffer,0,this.data,0,count*8)
      pass.setPipeline(this.pipeline)
      pass.setVertexBuffer(0,this.buffer)
      // Clip the ends of the trails so they cannot cross glass boundaries.
      pass.setScissorRect(0,0,1856,928)
      pass.draw(6,front)
      pass.setScissorRect(0,928,1856,464)
      pass.draw(6,right-front,0,front)
      pass.setScissorRect(0,1392,1856,464)
      pass.draw(6,count-right,0,right)
    }
    pass.end()
  }
  encode(f:Windscreen,phase:number,first:number,dy:number){
    const p=this.data
    let i=first*8
    for(let j=0;j<f.count;j++){
      p[i++]=f.x[j];p[i++]=f.y[j]-dy;p[i++]=f.r[j];p[i++]=f.age[j]
      p[i++]=f.vx[j];p[i++]=f.vy[j];p[i++]=f.seed[j];p[i++]=0
    }
    if(f.side)return i/8
    const angle=sweepAngle(phase)
    const c=Math.cos(angle),s=Math.sin(angle)
    const leading=phase<.5?.0063:-.0063
    for(let j=0;j<f.load.length;j++){
      const mass=f.load[j]
      if(mass<.12)continue
      const r=bladeRadius(j%bladeBins)
      p[i++]=(j<bladeBins?0:blade.second)+c*r-s*leading
      p[i++]=s*r+c*leading
      p[i++]=Math.min(4.63,.253+.84*Math.sqrt(mass*.176))
      p[i++]=1
      p[i++]=c;p[i++]=s;p[i++]=j*.131%1;p[i++]=1
    }
    return i/8
  }
}
