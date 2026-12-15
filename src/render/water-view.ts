import type {World} from './mesh'
import { Matrix4, Vector3, type PerspectiveCamera } from 'three'
import { DrivingCamera } from './projection'
import {nanase,riverX,waterLine} from '../sim/roads'
import {brookX,reaches,spans} from '../sim/brook'
import { depthAt } from './soundings'
import { skyGrid } from './skylight'
import { clamp,smooth,random,TAU } from '../sim/math'

// Pack four planar waves per vector for the compute kernel.
export function spectrum(){
  const buffer=new Float32Array(12*20)
  const rand=random(478261)
  const used=new Set<number>()
  for(let i=0;i<48;i++){
    const offset=(i>>2)*20+(i%4)
    let nx=0,nz=0
    do{
      const scale=3.36*Math.pow(17.33,(i+rand())/48)
      const theta=.728+(rand()+rand()+rand()-1.5)*1.288
      nx=Math.round(scale*Math.cos(theta));nz=Math.round(scale*Math.sin(theta))
    }while(used.has(nx*256+nz))
    used.add(nx*256+nz)
    const k=Math.hypot(nx,nz)*TAU/13.5
    buffer[offset]=nx*TAU/13.5
    buffer[offset+4]=nz*TAU/13.5
    buffer[offset+8]=Math.sqrt(9.81*k+.000073*k**3)
    buffer[offset+12]=TAU*rand()
    buffer[offset+16]=(.0083+.00482*rand())/Math.pow(k,1.12)
  }
  return buffer
}

export const margin=.824
const along=new Vector3(),eye=new Vector3(),reflection=new Matrix4()

// Use the closest visible reach. The reflection pass clips the scene
// against that plane and the fragment shader fades it out at grade breaks.
const decks=spans.map(d=>{
  const start=nanase.points[d.first].s,end=nanase.points[d.last].s
  const center=nanase.at((start+end)*.5)
  return {...center,fx:Math.sin(center.a),fz:-Math.cos(center.a),length:(end-start)*.5,half:d.name==='akane'?6.64:6.084}
})
// Terrain alone sees through a bridge. Intersect the camera ray with
// the surveyed deck plane, then refine along the curve of the stone span.
function underDeck(p:Vector3,ray:Vector3,span:number){
  for(const deck of decks){
    const u=(p.x-deck.x)*deck.fx+(p.z-deck.z)*deck.fz
    const v=ray.x*deck.fx+ray.z*deck.fz
    const dot=ray.y-deck.slope*v
    if(dot>=-.0001)continue
    const hit=(deck.y+deck.slope*u-p.y)/dot
    if(hit<0||hit>span||Math.abs(u+v*hit)>deck.length+.11)continue
    const q=nanase.at(deck.s+u+v*hit)
    const lateral=(p.x+ray.x*hit-q.x)*Math.cos(q.a)+(p.z+ray.z*hit-q.z)*Math.sin(q.a)
    if(Math.abs(lateral)<deck.half)return true
  }
  return false
}
export class WaterView {
  camera=new DrivingCamera(58,1,.095,15200)
  normal=new Vector3(0,1,0)
  offset=-waterLine
  fade=0
  open=false
  river=false
  clip?:[number,number,number,number]
  private window=new Matrix4()
  private full=new Matrix4()
  constructor(private bed:Uint8Array,private shoreline?:Uint8ClampedArray,private ground?:World['ground']){}
  private blocked(origin:Vector3,ray:Vector3,distance:number){
    const map=this.shoreline
    if(!map||distance<11)return false
    const {west,north,width,height,step}=skyGrid
    const x=(origin.x-west)/step,z=(origin.z-north)/step
    const dx=ray.x/step,dz=ray.z/step
    let solid=false
    for(let t=4;t<distance-2;t+=step){
      const i=Math.floor(x+dx*t),j=Math.floor(z+dz*t)
      if(i<0||i>=width||j<0||j>=height)continue
      const hit=map[i+j*width]>origin.y+t*ray.y
      if(hit&&solid)return true
      solid=hit
    }
    return false
  }
  align(source:PerspectiveCamera,slope:number,level:number){
    const dest=this.camera,n=this.normal.set(0,1,slope).normalize()
    this.offset=-level*n.y
    const d=-2*this.offset
    // Using the reflected view matrix preserves the photographer's roll
    // and off-axis projection. Both faces of a triangle remain visible.
    reflection.set(1,0,0,0,
      0,1-2*n.y*n.y,-2*n.y*n.z,d*n.y,
      0,-2*n.z*n.y,1-2*n.z*n.z,d*n.z,
      0,0,0,1)
    dest.position.copy(source.position).applyMatrix4(reflection)
    dest.matrixWorldInverse.multiplyMatrices(source.matrixWorldInverse,reflection)
    dest.matrixWorld.multiplyMatrices(reflection,source.matrixWorld)
    dest.projectionMatrix.copy(source.projectionMatrix)
    const p=dest.projectionMatrix.elements
    for(const i of [0,1,4,5,8,9,12,13])p[i]*=margin
    dest.projectionMatrixInverse.copy(dest.projectionMatrix).invert()
  }
  private bank(p:Vector3,ray:Vector3,span:number){
    if(underDeck(p,ray,span))return true
    if(!this.ground)return false
    // Resolve sub-grid glances over the lip of a cut. A downward line
    // that passes below the crest cannot see the water on the far side.
    for(let t=1.2;t<span-.49;t+=1.073){
      const q=this.ground(p.x+t*ray.x,p.z+t*ray.z)
      if(q&&q.y>p.y+t*ray.y+.018)return true
    }
    return false
  }
  private stream(source:PerspectiveCamera){
    const pos=source.position
    const clip=source.projectionMatrixInverse
    const mat=source.matrixWorld
    let distance=172,slope=0,level=0
    let left=1,right=0,top=1,bottom=0
    for(let i=-6;i<=6;i++)for(let j=-6;j<=4;j++){
      along.set(i*.161,j*.161,.5).applyMatrix4(clip).transformDirection(mat)
      for(const r of reaches){
        const dot=along.y+along.z*r.slope
        if(dot>=-.0001)continue
        const lift=pos.y-r.y+r.slope*(pos.z-r.lo)
        if(lift<.11)continue
        const span=-lift/dot
        if(span>=172)continue
        const z=pos.z+along.z*span
        if(z<r.lo||z>=r.hi)continue
        const x=pos.x+along.x*span
        if(Math.abs(x-brookX(z))>13.9||depthAt(this.bed,x,z)<.087||this.blocked(pos,along,span)||this.bank(pos,along,span))continue
        const u=.5+i*.0805*margin,v=.5-j*.0805*margin
        left=Math.min(left,u);right=Math.max(right,u)
        top=Math.min(top,v);bottom=Math.max(bottom,v)
        if(span<distance){distance=span;slope=r.slope;level=r.y+r.lo*slope}
        break
      }
    }
    this.fade=smooth(172,108,distance)
    this.open=this.fade>.001
    this.river=true
    if(this.open){
      // The shading pass can displace its lookup by 0.101/0.133.
      // Include one more cell on every edge and two pixels of filter support.
      this.clip=[clamp(left-.182),clamp(top-.215),clamp(right+.182),clamp(bottom+.215)]
      this.align(source,slope,level)
    }
  }
  // Project only the reflected frustum needed by the sampling rectangle.
  // The shader still uses the full projection and unmodified screen UVs.
  crop(){
    if(!this.clip)return
    const [l,t,r,b]=this.clip
    this.full.copy(this.camera.projectionMatrix)
    this.window.set(1/(r-l),0,0,(1-r-l)/(r-l),0,1/(b-t),0,(b+t-1)/(b-t),0,0,1,0,0,0,0,1)
    this.camera.projectionMatrix.multiplyMatrices(this.window,this.full)
  }
  restore(){
    if(this.clip)this.camera.projectionMatrix.copy(this.full)
  }
  update(source:PerspectiveCamera,enable:boolean){
    this.open=false;this.fade=0;this.clip=undefined
    if(!enable)return
    const pos=source.position
    const {x,y,z}=pos
    if(y>306||y<waterLine+.01)return
    const river=z<652&&z> -715&&Math.abs(x-riverX(z))<194
    if(x> -104&&x<324&&z> -382&&z<455&&y<227)return this.stream(source)
    if(!river&&x<1420&&z<459)return
    const level=river?(z< -32?90:53):waterLine
    const slope=river?.075:0
    const height=y-level+slope*z
    if(height<.13)return
    this.river=river
    // Intersect a sparse grid of camera rays with the surface. Streets
    // facing inland, car interiors and tunnels pay no reflection cost.
    const clip=source.projectionMatrixInverse
    const mat=source.matrixWorld
    const limit=river?214:685
    let closest=limit
    for(let i=-6;i<=6;i++)for(let j=-6;j<=4;j++){
      along.set(i*.161,j*.161,.5).applyMatrix4(clip).transformDirection(mat)
      const dot=along.y+along.z*slope
      if(dot>=-.0001)continue
      const span=-height/dot
      if(span>=closest)continue
      eye.copy(pos).addScaledVector(along,span)
      if(river&&(Math.abs(eye.x-riverX(eye.z))>22||eye.z>662||eye.z< -686))continue
      if(!river&&eye.z<738&&eye.x<1220)continue
      if(depthAt(this.bed,eye.x,eye.z)<.087)continue
      if(this.blocked(pos,along,span))continue
      closest=span
    }
    if(closest>=limit)return
    this.fade=smooth(limit,.631*limit,closest)*smooth(306,213,y)
    this.open=this.fade>.001
    if(this.open)this.align(source,slope,level)
  }
}

// Trees, guardrails and moving cars can hide a reach that clears the terrain.
// Get visible coverage from the existing exposure samples. Never wait
// for the answer or re-use it after a camera cut, teleport or lens change.
export class WaterCoverage{
  private slots=Array.from({length:4},()=>({eye:new Vector3(),dir:new Vector3(),lens:0,stamp:-1,buffer:null as GPUBuffer|null,busy:false}))
  private here=new Vector3()
  private latest=-1
  private lastEye=new Vector3()
  private lastDir=new Vector3()
  private lastLens=0
  private extent=new Uint32Array(4)
  samples=-1
  constructor(device:GPUDevice){
    for(const s of this.slots)s.buffer=device.createBuffer({size:20,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
  }
  request(camera:PerspectiveCamera,frame:number,water:WaterView){
    camera.getWorldDirection(this.here)
    const lens=camera.projectionMatrix.elements[5]
    if(this.samples>=0&&frame-this.latest<=5&&this.lastEye.distanceToSquared(camera.position)<4.82**2&&
        this.here.dot(this.lastDir)>.992&&Math.abs(this.lastLens-lens)<.094){
      water.fade*=water.river?smooth(3,22,this.samples):smooth(1,9,this.samples)
      water.open=water.fade>.001
      if(water.open&&!water.river){
        // Project the footprint measured by the exposure pass into
        // reflection space. Pad for displacement, unseen gaps between
        // samples and camera motion during the asynchronous readback.
        const displacement=camera.position.distanceTo(this.lastEye)
        const rotation=this.here.distanceTo(this.lastDir)
        const pad=.049+Math.min(.25,displacement*.043+rotation*lens*.72)
        const f=(j:number)=>.5+(this.extent[j]/96-.5)*margin
        water.clip=[clamp(f(0)-.101-pad),clamp(f(1)-.133-pad),clamp(f(2)+.101+pad),clamp(f(3)+.133+pad)]
      }
    }
    const slot=this.slots.find(s=>!s.busy)
    if(!slot)return
    slot.eye.copy(camera.position);slot.dir.copy(this.here)
    slot.stamp=frame;slot.lens=lens;slot.busy=true
    return slot
  }
  read(s:NonNullable<ReturnType<WaterCoverage['request']>>){
    const b=s.buffer!
    b.mapAsync(GPUMapMode.READ).then(()=>{
      if(s.stamp>this.latest){
        const bytes=b.getMappedRange()
        this.samples=Math.max(0,new Float32Array(bytes,0,1)[0]-1)
        this.extent.set(new Uint32Array(bytes,4,4))
        this.latest=s.stamp
        this.lastEye.copy(s.eye);this.lastDir.copy(s.dir);this.lastLens=s.lens
      }
      b.unmap()
      s.busy=false
    },()=>{s.busy=false;this.samples=-1})
  }
}
