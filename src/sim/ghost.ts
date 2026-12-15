import { cars } from './cars'
import { Vehicle } from './dynamics'
import { angle, clamp, distance, mix, smooth } from './math'
import { poseIndex, type Recording } from './replay'
import type { Race } from './race'

// One position every 1/20 s. Headings wrap at π, height is in 2 cm steps,
// and progress is independent of the actual line through each corner.
const size=22
const prefix='kasane.handling.ghost.1.'
const yawScale=32767/Math.PI
const base64=(data:Uint8Array)=>{
  let s=''
  for(let i=0;i<data.length;i+=4096)s+=String.fromCharCode(...data.subarray(i,i+4096))
  return btoa(s)
}
export type BestLine={car:number,seconds:number,splits:number[],path:string}
export class Ghost{
  car:Vehicle
  progress=0
  opacity=0
  count:number
  checkpoints:{s:number,t:number}[]=[]
  gap=0
  constructor(readonly best:BestLine,readonly data:DataView){
    this.car=new Vehicle(cars[best.car])
    this.count=data.byteLength/size
    let maximum=-1
    for(let i=0;i<this.count;i++){
      const s=data.getUint16(i*size+16,true)*.25
      if(s<=maximum)continue
      this.checkpoints.push({s,t:data.getUint32(i*size,true)/120})
      maximum=s
    }
  }
  timeAt(progress:number){
    const route=this.checkpoints
    let lo=0,hi=route.length
    while(lo+1<hi){
      const i=(lo+hi)>>>1
      if(route[i].s>progress)hi=i
      else lo=i
    }
    const a=route[lo],b=route[hi]
    return b?mix(a.t,b.t,clamp((progress-a.s)/(b.s-a.s))):a.t
  }
  static encode(record:Recording):BestLine|undefined{
    const r=record.race
    if(r.spec.mode!=='clock'||!r.outcome||record.start>.04||record.frames.length<2)return
    const bytes=new Uint8Array(record.frames.length*size)
    const data=new DataView(bytes.buffer)
    record.frames.forEach((f,i)=>{
      const p=f.player,k=i*size,j=poseIndex
      data.setUint32(k,Math.round(f.time*120),true)
      data.setInt32(k+4,Math.round(p[j.x]*1000),true)
      data.setInt32(k+8,Math.round(p[j.z]*1000),true)
      data.setInt16(k+12,Math.round(p[j.y]*50),true)
      data.setInt16(k+14,Math.round(angle(p[j.a])*yawScale),true)
      data.setUint16(k+16,Math.round(f.progress*4),true)
      data.setInt8(k+18,Math.round(clamp(p[j.pitch]*443,-127,127)))
      data.setInt8(k+19,Math.round(clamp(p[j.roll]*680,-127,127)))
      data.setInt8(k+20,Math.round(clamp(p[j.steer]*171,-127,127)))
      data.setUint8(k+21,(f.cut?128:0)+Math.round(Math.max(p[j.braking],p[j.hand])*127))
    })
    return {car:cars.indexOf(r.car.spec),seconds:r.elapsed,splits:r.splits.slice(),path:base64(bytes)}
  }
  static save(id:number,record:Recording){
    try{
      const line=Ghost.encode(record)
      if(!line)return
      localStorage.setItem(prefix+id,JSON.stringify(line))
    }catch{
      // The finish still counts if storage is unavailable or the quota is full.
    }
  }
  static decode(best:BestLine,seconds:number){
    if(!best||!Number.isInteger(best.car)||!cars[best.car]||best.seconds!==seconds||!Number.isFinite(seconds)
      ||!Array.isArray(best.splits)||best.splits.some(n=>!Number.isFinite(n)||n<0||n>seconds)
      ||typeof best.path!=='string'||best.path.length>1_000_000)return
    const raw=atob(best.path)
    if(raw.length<size*2||raw.length%size!==0)return
    const data=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
    let last=-1
    for(let k=0;k<data.byteLength;k+=size){
      const tick=data.getUint32(k,true)
      if(tick<=last||Math.abs(data.getInt32(k+4,true))>6_000_000||Math.abs(data.getInt32(k+8,true))>6_000_000)return
      last=tick
    }
    if(Math.abs(last/120-seconds)>.01)return
    return new Ghost(best,data)
  }
  static load(id:number,seconds:number){
    if(!seconds)return
    try{return Ghost.decode(JSON.parse(localStorage.getItem(prefix+id)??'null'),seconds)}
    catch{return}
  }
  advance(race:Race){
    this.gap=race.elapsed-this.timeAt(race.progress)
    const d=this.data
    let lo=0,hi=this.count
    const tick=Math.max(0,race.elapsed*120)
    while(lo+1<hi){
      const m=(lo+hi)>>>1
      if(d.getUint32(m*size,true)>tick)hi=m
      else lo=m
    }
    const a=lo*size,b=Math.min(this.count-1,hi)*size
    const before=d.getUint32(a,true),after=d.getUint32(b,true)
    const cut=!!(d.getUint8(b+21)&128)
    const t=a===b||cut?0:clamp((tick-before)/(after-before))
    const pos=(offset:number)=>mix(d.getInt32(a+offset,true),d.getInt32(b+offset,true),t)*.001
    const rot=(offset:number)=>mix(d.getInt8(a+offset),d.getInt8(b+offset),t)
    const v=this.car
    v.x=pos(4);v.z=pos(8)
    v.y=mix(d.getInt16(a+12,true),d.getInt16(b+12,true),t)/50
    const yaw=d.getInt16(a+14,true)/yawScale
    v.a=yaw+angle(d.getInt16(b+14,true)/yawScale-yaw)*t
    v.pitch.x=rot(18)/443;v.roll.x=rot(19)/680
    v.wheelSteer[0]=v.wheelSteer[1]=v.steer=rot(20)/171
    v.braking=mix(d.getUint8(a+21)&127,d.getUint8(b+21)&127,t)/127
    this.progress=mix(d.getUint16(a+16,true),d.getUint16(b+16,true),t)*.25
    v.wheelTurn.fill(this.progress/v.spec.radius)
    const separation=distance(race.car,v)
    this.opacity=smooth(2.66,7.352,separation)*(1-smooth(109,157,separation))*
      smooth(0,.646,race.elapsed)*smooth(-.571,.244,this.best.seconds-race.elapsed)
  }
}
