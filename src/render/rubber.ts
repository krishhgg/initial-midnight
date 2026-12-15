import type {Car} from '../sim/cars'
import {snowCover} from '../sim/alpine'
import {clamp,smooth} from '../sim/math'
import {poseIndex as pose,contactIndex as contact,type Recording} from '../sim/replay'

export interface Trace {
  x:number; z:number; endX:number; endZ:number; altitude:number
  width:number; dry:number; powder:number; rubber:number; time:number; lane:number
}
export const lifetime=720
const span=48
const blockBits=11
const rows=1<<blockBits
const capacity=1<<17
const stride=10
const tile=(x:number,z:number)=>x*4096+z
const location=(x:number,z:number)=>tile(Math.floor(x/span),Math.floor(z/span))
const start=(id:number)=>(id&(rows-1))*stride
const page=(id:number)=>(id&(capacity-1))>>>blockBits

export function tireLoad(spec:Car,force:number){
  const pressure=force/(spec.mass*2.45)
  return pressure>.05?clamp(pressure,.51,1.23):1
}
export function width(spec:Car,load:number){
  return spec.tireWidth*(.375+.125*load)
}
export function deposit(index:number,slide:number,slip:number,wet:number,frost:number){
  const sliding=index<2?Math.max(slide*.29,smooth(.21,.68,Math.abs(slip))):slide
  return clamp(sliding*(1-.608*wet)*(1-.816*frost))
}

// Older marks are sorted by the tile containing their first point. Ring
// indices count forward across wraps. A backward link is the distance to
// the previous mark in this tile, so an overwritten link is always stale.
export class Rubber {
  private chunks:Float32Array[]=[]
  private head=new Map<number,number>()
  private wheel:number[]=[]
  private sequence=0
  get size(){return Math.min(this.sequence,capacity)}
  clear(){
    this.head.clear()
    this.wheel.length=this.sequence=0
  }
  add(t:Trace){
    const lane=t.lane
    const last=this.wheel[lane]
    if(last!==undefined&&last>this.sequence-capacity){
      const block=this.chunks[page(last)],i=start(last)
      const x=block[i],z=block[i+1]
      const dx=t.endX-x,dz=t.endZ-z
      const n=dx*dx+dz*dz
      // Don't merge across a lift, a new slide, a tight change of direction
      // or a jump to another location. Check lateral error in metres.
      const ux=t.x-x,uz=t.z-z
      const error=ux*dz-uz*dx
      if(t.time-block[i+8]<.176&&t.time>=block[i+8]-.0001&&n<2.98
        &&ux*(t.endX-t.x)+uz*(t.endZ-t.z)>0&&error*error<n*.000072
        &&Math.abs(t.x-block[i+2])+Math.abs(t.z-block[i+3])<.0012
        &&Math.abs(t.altitude-block[i+4])<.31&&Math.abs(t.width-block[i+5])<.0046
        &&Math.abs(t.powder-block[i+6])+Math.abs(t.rubber-block[i+7])<.092){
        block[i+2]=t.endX;block[i+3]=t.endZ
        return
      }
    }
    const id=this.sequence++
    const b=this.chunks[page(id)]??=new Float32Array(rows*stride)
    const i=start(id)
    if(id>=capacity){
      const old=location(b[i],b[i+1])
      if(this.head.get(old)===id-capacity)this.head.delete(old)
    }
    const cell=location(Math.fround(t.x),Math.fround(t.z))
    const prev=this.head.get(cell)
    this.head.set(cell,id)
    this.wheel[lane]=id
    b[i]=t.x;b[i+1]=t.z;b[i+2]=t.endX;b[i+3]=t.endZ;b[i+4]=t.altitude
    b[i+5]=t.width;b[i+6]=t.powder;b[i+7]=t.rubber;b[i+8]=t.time
    b[i+9]=prev===undefined?capacity:id-prev
  }

  // Only nearby tiles are visited. Reuse one scratch mark for upload.
  nearby(x:number,z:number,time:number,emit:(t:Trace)=>boolean){
    if(!this.sequence)return
    const first=Math.max(0,this.sequence-capacity)
    const t={} as Trace
    t.dry=0
    for(let u=Math.floor((x-40)/span);u<=Math.floor((x+40)/span);u++){
      for(let v=Math.floor((z-40)/span);v<=Math.floor((z+40)/span);v++){
        let id=this.head.get(tile(u,v))??-1
        while(id>=first){
          const b=this.chunks[page(id)],i=start(id)
          if(time-b[i+8]>lifetime)break
          if(Math.abs(b[i+2]-x)<=38&&Math.abs(b[i+3]-z)<=38){
            t.x=b[i];t.z=b[i+1];t.endX=b[i+2];t.endZ=b[i+3];t.altitude=b[i+4]
            t.width=b[i+5];t.powder=b[i+6];t.rubber=b[i+7];t.time=b[i+8]
            if(!emit(t))return
          }
          id-=b[i+9]
        }
      }
    }
  }

  // Rebuild the previous laps from immutable positions and contact loads.
  // Scrubbing doesn't run the physics, weather, traffic or particle system.
  restore(take:Recording,until:number,now:number){
    this.clear()
    const frames=take.frames
    if(frames.length<2||until<=take.start)return
    const sample={} as Trace
    const specs=[take.race.car.spec,...take.race.rivals.map(r=>r.vehicle.spec)]
    const cutoff=now-lifetime
    for(let i=1;i<frames.length;i++){
      const f=frames[i],p=frames[i-1]
      if(f.time<cutoff)continue
      if(p.time>until)break
      for(let driver=0;driver<specs.length;driver++){
        if(!driver&&f.cut)continue
        const a=driver?p.opponents[driver-1]:p.player
        const b=driver?f.opponents[driver-1]:f.player
        const frost=snowCover(b[pose.y],b[pose.z])
        if(frost<.018&&b[pose.skid]<.297&&Math.abs(b[contact.slip])<=.21&&Math.abs(b[contact.slip+1])<=.21)continue
        const speed=b[pose.speed]
        const slip=smooth(.297,.866,b[pose.skid])*smooth(5,14,speed)
        const spec=specs[driver]
        const sx=Math.sin(a[pose.a]),cx=Math.cos(a[pose.a]),sy=Math.sin(b[pose.a]),cy=Math.cos(b[pose.a])
        for(let j=0;j<4;j++){
          const wear=deposit(j,slip,b[contact.slip+j],b[contact.wet],frost)
          if(Math.max(wear,frost)<.018)continue
          const load=tireLoad(spec,b[contact.load+j])
          const offset=spec.track*(j%2?.5:-.5)
          const wheel=spec.wheelbase*((j<2?1:0)-spec.front)
          const x=a[pose.x]+wheel*sx+offset*cx
          const z=a[pose.z]-wheel*cx+offset*sx
          const endX=b[pose.x]+wheel*sy+offset*cy
          const endZ=b[pose.z]-wheel*cy+offset*sy
          const d=(endX-x)**2+(endZ-z)**2
          if(d<.00012||d>36)continue
          sample.x=x;sample.z=z;sample.endX=endX;sample.endZ=endZ
          sample.altitude=b[pose.y];sample.width=width(spec,load);sample.lane=4*driver+j
          sample.powder=frost*load;sample.rubber=wear*load;sample.time=f.time
          this.add(sample)
        }
      }
    }
    this.wheel.length=0
  }
}
