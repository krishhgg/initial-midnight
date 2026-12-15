import { Quaternion, Vector3 } from 'three'
import {impactWindow,scarFloats} from './impact'
import {depositFloats} from './deposits'
import { Vehicle,stepTime } from './dynamics'
import { angle,clamp,mix,TAU,wrap } from './math'
import { Practice } from './cones'
import type { Race } from './race'
import { Forecast } from './weather'
import { surfaceWater } from './tunnel'
import { figureEight,surfaceAt } from './yard'

// Keep the full motion for an event in memory. Only the smaller line used
// for racing against a personal best is persisted between visits.
export const captureHz=20
const stride=Math.round(1/(captureHz*stepTime))
const channels=['x','y','z','a','vx','vz','speed','u','v','slip','spin','yaw','steer','throttle','braking','hand','boost',
  'rpm','ax','ay','skid','impact','impactCooldown','shift','limiter','gear','clutch','look','reach','leverX','leverZ','odometer','oilC','waterC','fuel','splashLeft','splashRight','traction','windowTravel','windowRate'] as const
type Pose=Float32Array
export const poseIndex={...Object.fromEntries(channels.map((name,index)=>[name,index])),pitch:channels.length,roll:channels.length+1} as Record<typeof channels[number]|'pitch'|'roll',number>
type Key={
  time:number,lap:number,progress:number,positions:number[],player:Pose,opponents:Pose[],lights:number,cut:boolean
}
type Tumble={time:number,p:Vector3,q:Quaternion}
export type CourseState=Pick<Race,'spec'|'car'|'spacing'|'nextGate'|'progress'|'finishZone'|'elapsed'>

// The last three wheel data offsets also let an older skid be reconstructed
// without waking the whole car or querying a road that it has already left.
export const contactIndex={load:channels.length+18,slip:channels.length+46,wet:channels.length+50}
const poseSize=channels.length+51+depositFloats+scarFloats
const pageSize=poseSize*256
class PoseStorage{
  private page=new Float32Array(0)
  private offset=0
  write(v:Vehicle,wet:number){
    // Adjacent samples share storage. The minute removed at the rolling
    // limit can still be collected without moving the surviving samples.
    if(this.offset===this.page.length){
      this.page=new Float32Array(pageSize)
      this.offset=0
    }
    const next=this.offset+poseSize
    const p=this.page.subarray(this.offset,next)
    this.offset=next
    return pack(v,wet,p)
  }
}
function pack(v:Vehicle,wet:number,p:Pose){
  p.set(v.scars,channels.length+51+depositFloats)
  p.set(v.deposits,channels.length+51)
  p[contactIndex.wet]=surfaceWater(wet,v.road)
  let i=0
  for(const key of channels)p[i++]=v[key]
  p[i++]=v.pitch.x;p[i++]=v.roll.x
  p.set(v.travel,i);p.set(v.wheelSteer,i+4);p.set(v.wheelTurn,i+8);p.set(v.wheelSpeed,i+12)
  p.set(v.loads,i+16);p.set(v.compression,i+20);p.set(v.discCelsius,i+24)
  p.set(v.tread,i+28);p.set(v.carcass,i+32)
  p.set(v.filmMm,i+36);p.set(v.lift,i+40);p.set(v.longitudinalSlip,i+44)
  return p
}
function pose(v:Vehicle,a:Pose,b:Pose,t:number,dt:number){
  let i=0
  for(const k of channels){v[k]=mix(a[i],b[i],t);i++}
  const yaw=poseIndex.a
  v.a=a[yaw]+angle(b[yaw]-a[yaw])*t
  v.gear=Math.round(v.gear)
  v.pitch.x=mix(a[i],b[i],t);i++
  v.roll.x=mix(a[i],b[i],t);i++
  for(let j=0;j<4;j++,i++){
    v.travel[j]=mix(a[i],b[i],t)
    v.wheelSteer[j]=mix(a[i+4],b[i+4],t)
    v.wheelSpeed[j]=mix(a[i+12],b[i+12],t)
    v.loads[j]=mix(a[i+16],b[i+16],t)
    v.compression[j]=mix(a[i+20],b[i+20],t)
    v.discCelsius[j]=mix(a[i+24],b[i+24],t)
    v.tread[j]=mix(a[i+28],b[i+28],t)
    v.carcass[j]=mix(a[i+32],b[i+32],t)
    v.filmMm[j]=mix(a[i+36],b[i+36],t)
    v.lift[j]=mix(a[i+40],b[i+40],t)
    v.longitudinalSlip[j]=mix(a[i+44],b[i+44],t)
    // Use wheel speed to unwrap a rim that travelled more than half a turn.
    const expected=(a[i+12]+b[i+12])*.5*dt
    const delta=b[i+8]-a[i+8]
    v.wheelTurn[j]=a[i+8]+t*(delta+TAU*Math.round((expected-delta)/TAU))
  }
  for(let j=0;j<depositFloats;j++){
    const k=channels.length+51+j
    v.deposits[j]=mix(a[k],b[k],t)
  }
  // A hit changes the order of the five most recent contact patches.
  // Stepping between snapshots avoids sliding marks along the body.
  const damage=channels.length+51+depositFloats
  const state=t>=.999999?b:a
  const cooldown=poseIndex.impactCooldown
  if(state===a&&b[cooldown]>a[cooldown]){
    v.impactCooldown=Math.max(0,a[cooldown]-t*dt)
    v.impact=a[poseIndex.impact]*Math.exp(-9*t*dt)
  }
  for(let j=0;j<scarFloats;j++)v.scars[j]=state[damage+j]
  v.road=surfaceAt(v.x,v.z,v.y)
}
function bracket<T extends {time:number}>(keys:T[],time:number){
  let lo=0,hi=keys.length
  while(lo+1<hi){
    const m=(lo+hi)>>>1
    if(keys[m].time>time)hi=m
    else lo=m
  }
  const a=keys[lo],b=keys[hi]??a
  return {a,b,index:lo,t:b===a?0:clamp((time-a.time)/(b.time-a.time))}
}

export class Recording{
  private poses=new PoseStorage()
  frames:Key[]=[]
  cones=new Map<number,Tumble[]>()
  baseTime=0
  weather=new Forecast()
  sample=0
  nextCut=false
  readonly setup
  constructor(readonly race:Race){this.setup={...race.car.setup}}
  capture(forecast:Forecast,clock:number,lights:number,practice:Practice){
    const r=this.race
    if(r.elapsed<0)return
    const tick=this.sample++
    // Record the exact physics step when a new contact starts. Sound,
    // flying grit and shell deformation all use that same instant.
    if(tick%stride!==0&&!r.outcome&&!this.nextCut&&r.car.impactCooldown!==impactWindow
      &&!r.rivals.some(o=>o.vehicle.impactCooldown===impactWindow))return
    const time=r.elapsed
    if(!tick){
      this.baseTime=clock-time
      Object.assign(this.weather,forecast)
      this.weather.clock-=time
      this.weather.mix=clamp(this.weather.mix-.477*time)
    }
    const previous=this.frames.at(-1)
    const cut=this.nextCut||!!previous&&Math.hypot(previous.player[0]-r.car.x,previous.player[2]-r.car.z)>Math.max(2,r.car.speed*(time-previous.time)+.73)
    this.nextCut=false
    this.frames.push({time,player:this.poses.write(r.car,forecast.current.wet),progress:r.progress,lap:r.nextGate,
      positions:r.rivals.map(d=>d.s),opponents:r.rivals.map(d=>this.poses.write(d.vehicle,forecast.current.wet)),lights,cut})
    if(r.spec.route===figureEight){
      for(let i=0;i<practice.cones.length;i++){
        const cone=practice.cones[i]
        let path=this.cones.get(i)
        if(!path){
          if(!cone.active)continue
          this.cones.set(i,path=[])
        }
        const last=path.at(-1)
        if(!cone.active&&last&&cone.point.distanceToSquared(last.p)<1e-11)continue
        path.push({time,p:cone.point.clone(),q:cone.orientation.clone()})
      }
    }
    // If somebody parks for an hour at a junction, retain the last 20 minutes.
    if(this.frames.length>captureHz*1260){
      this.frames.splice(0,captureHz*60)
      for(const path of this.cones.values()){
        let i=0
        while(i+1<path.length&&path[i+1].time<this.start)i++
        if(i)path.splice(0,i)
      }
    }
  }
  get start(){return this.frames[0]?.time??0}
  get stop(){return this.frames.at(-1)?.time??0}
  bracket(time:number){return bracket(this.frames,time)}
  position(time:number,subject:boolean|number){
    const {a,b,t}=this.bracket(time)
    const order=Number(subject)-1
    const m=a.opponents[order]??a.player
    const n=b.opponents[order]??b.player
    const u=b.cut&&!subject?0:t
    const i=poseIndex
    return {x:mix(m[i.x],n[i.x],u),y:mix(m[i.y],n[i.y],u),z:mix(m[i.z],n[i.z],u),
      a:m[i.a]+u*angle(n[i.a]-m[i.a]),speed:mix(m[i.speed],n[i.speed],u),
      s:mix(a.positions[order]??a.progress,b.positions[order]??b.progress,u)}
  }
}
export const views=['Director','Trackside','Chase','Close','Hood','Cockpit','Orbit']
export const rates=[.25,.5,1,1.5,2]
export class Replay implements CourseState{
  player:Vehicle
  rivals:Vehicle[]=[]
  forecast=new Forecast()
  practice=new Practice()
  rate=2
  paused=false
  focus=0
  time=0
  sceneTime=0
  view=0
  lights=0
  progress=0
  positions:number[]=[]
  nextGate=0
  hide=false
  jumped=true
  cut=true
  constructor(readonly take:Recording){
    const race=take.race
    this.player=new Vehicle(race.car.spec)
    this.player.setup={...take.setup}
    this.rivals=race.rivals.map(d=>new Vehicle(d.vehicle.spec))
    this.seek(take.start)
  }
  get spec(){return this.take.race.spec}
  get elapsed(){return this.time}
  get rival(){return this.rivals[0]}
  get other(){return this.focus>0}
  get car(){return this.rivals[this.focus-1]??this.player}
  get partner(){return this.other?this.player:this.rival}
  get opponents(){return this.other?[this.player,...this.rivals.filter(v=>v!==this.car)]:this.rivals}
  get spacing(){return this.take.race.spacing}
  get finishZone(){return this.take.race.finishZone}
  get duration(){return this.take.stop-this.take.start}
  get cursor(){return this.time-this.take.start}
  get speed(){return rates[this.rate]}
  get ended(){return this.time>=this.take.stop}
  selectView(){this.view=wrap(this.view+1,views.length);this.cut=true}
  switchCar(){
    if(!this.rivals.length)return
    this.focus=(this.focus+1)%(this.rivals.length+1)
    this.progress=this.positions[this.focus]
    this.jumped=this.cut=true
  }
  play(){
    if(this.ended){this.seek(this.take.start);this.paused=false}
    else this.paused=!this.paused
  }
  advance(dt:number){
    if(this.paused)return 0
    const previous=this.time
    this.seek(previous+this.speed*dt,false)
    if(this.ended)this.paused=true
    return this.time-previous
  }
  // Rebuild the recent environment after a cut without moving the playback
  // cursor or touching the race. Use the same vehicle objects for the first
  // frame after the seek, so wheel trails join up during playback.
  history(window:number,visit:(dt:number,car:Vehicle,wet:number,rivals:Vehicle[])=>void){
    if(this.time<=this.take.start)return
    const original=this.time
    const {jumped,cut}=this
    let begin=Math.max(this.take.start,original-window)
    const frames=this.take.frames
    for(let index=this.take.bracket(original).index;index>=0;index--){
      const f=frames[index]
      if(f.time<=begin)break
      if(f.cut&&f.time<=original){begin=f.time;break}
    }
    if(original<=begin)return
    const group=this.opponents
    const steps=Math.ceil((original-begin)*40)
    const dt=(original-begin)/steps
    for(let i=0;i<steps;i++){
      this.seek(original-(steps-i-1)*dt,false)
      visit(dt,this.car,this.forecast.current.wet,group)
    }
    this.jumped=jumped;this.cut=cut
  }
  seek(time:number,jump=true){
    const f=this.take
    const previous=this.time
    this.time=clamp(time,f.start,f.stop)
    this.sceneTime=f.baseTime+this.time
    const {a,b,t}=f.bracket(this.time)
    const dt=b.time-a.time
    if(jump||a.cut&&a.time>previous)this.jumped=this.cut=true
    pose(this.player,a.player,b.player,b.cut?0:t,dt)
    for(const [i,v] of this.rivals.entries()){
      pose(v,a.opponents[i],b.opponents[i],t,dt)
      const x=a.positions[i],y=b.positions[i]
      this.positions[i+1]=Math.abs(y-x)>50?x:mix(x,y,t)
    }
    this.lights=a.lights
    this.nextGate=a.lap
    this.positions[0]=mix(a.progress,b.progress,b.cut?0:t)
    this.progress=this.positions[this.focus]
    Object.assign(this.forecast,f.weather)
    this.forecast.step(this.time)
    for(const [id,path] of f.cones){
      const cone=this.practice.cones[id]
      if(this.time<path[0].time){cone.reset();continue}
      const frame=bracket(path,this.time)
      // A stationary cone can be hit again minutes later.
      const u=frame.b.time-frame.a.time>.11?0:frame.t
      cone.point.lerpVectors(frame.a.p,frame.b.p,u)
      cone.orientation.slerpQuaternions(frame.a.q,frame.b.q,u)
    }
  }
}
