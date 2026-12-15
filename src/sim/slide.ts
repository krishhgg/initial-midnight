import {angle,clamp,distance,smooth} from './math'
import {Vehicle,idle,type Input} from './dynamics'
import type {Switchback} from './nanase'
import {courses,paceAt} from './hairpins'

// Keep the prediction separate from the car. Four independent spring states
// and the tyre temperatures matter even over a short horizon after turn-in.
function forecast(v:Vehicle,p:Vehicle){
  p.spec=v.spec;p.setup=v.setup;p.assist=v.assist;p.manual=v.manual
  p.x=v.x;p.y=v.y;p.z=v.z;p.a=v.a;p.vx=v.vx;p.vz=v.vz
  p.ax=v.ax;p.ay=v.ay;p.steer=v.steer;p.yaw=v.yaw
  p.throttle=v.throttle;p.hand=v.hand;p.braking=v.braking;p.spin=v.spin
  p.gear=v.gear;p.shift=v.shift;p.rpm=v.rpm;p.limiter=v.limiter;p.boost=v.boost
  p.clutch=v.clutch;p.clutchImpulse=v.clutchImpulse
  p.heave.x=v.heave.x;p.heave.v=v.heave.v
  p.pitch.x=v.pitch.x;p.pitch.v=v.pitch.v
  p.roll.x=v.roll.x;p.roll.v=v.roll.v
  for(let i=0;i<4;i++){
    p.damper[i].x=v.damper[i].x;p.damper[i].v=v.damper[i].v
    p.wheelSpeed[i]=v.wheelSpeed[i];p.brakePressure[i]=v.brakePressure[i]
    p.discCelsius[i]=v.discCelsius[i];p.tread[i]=v.tread[i];p.carcass[i]=v.carcass[i]
  }
}

const corrections=[
  [1,1],[.91,1],[.75,1],[.45,1],[1,.72],[.76,.58],[.27,.52],[-.26,.33],
  [1,.24],[1,.22,.21],[1,0,.51],[.58,.1,.24],
]
// Front drive torque pulls the car straight if a long corner outlasts
// the initial handbrake kick. Test a short second pull before committing.
const allWheel=[...corrections,[1,1,0,1],[1,.77,0,.62],[1,1,0,.35],[.63,1,0,.46]]
export class SlidePilot {
  private turn?:Switchback
  private avoid=false
  private since=-1
  private next=0
  private held=idle
  private draft:Vehicle
  constructor(v:Vehicle){this.draft=new Vehicle(v.spec)}
  steer(v:Vehicle,base:Input,wet:number,dt:number,other?:Vehicle):Input{
    const p=v.road
    if(!p||p.road.kind!=='nanase'&&p.road.kind!=='katsura'&&p.road.kind!=='parking')return base
    const turn=courses[p.road.kind].find(q=>q.start-77<p.s&&p.s<q.end+8)
    if(!turn)return base
    if(p.road.kind==='parking'&&turn!==courses.parking.at(-1))wet=0
    const {side,radius,start,end}=turn
    const ahead=start-p.s
    if(turn!==this.turn){
      this.turn=turn;this.avoid=false;this.since=-1;this.next=0
    }
    const room=other?distance(v,other):Infinity
    // Decide before initiating the slide. A slower car ahead needs space
    // for us to unwind and brake before its rear bumper, even in drizzle.
    const inFront=other?.road?.road===p.road&&other.road.s>p.s
    const closing=other?Math.max(0,(this.since<0?Math.max(v.speed,Math.sqrt(radius*9)):v.speed)-other.speed):0
    const spacing=inFront?10.5+1.26*closing+closing*closing/(10-3*wet):6.9
    if(v.u<6&&ahead>18&&this.since<0)return base
    if(room<spacing||this.since<0&&room<(ahead<9?12:8.5)||v.impact>.75||v.u<6)this.avoid=true
    if(this.avoid)return base
    const {target,entry,marker}=paceAt(turn,wet,v.spec.id==='s15')
    if(this.since<0){
      if(p.s<marker){
        const delta=Math.sqrt(entry*entry+Math.max(0,ahead-11)*10.1*(1-wet*.265))-v.speed
        const velocity=angle(v.a+v.slip-p.a)
        const steer=clamp(-velocity*2.7-(p.offset+1.32*side)*.098-v.yaw*.132,-1,1)
        return {throttle:clamp(.131+delta*.491),brake:clamp(-delta*.435),steer,handbrake:0}
      }
      if(ahead< -7||v.speed>entry+2.3||Math.abs(p.offset)>2.5){this.avoid=true;return base}
      this.since=0
    }
    this.since+=dt
    const kick=.38-wet*.056
    if(this.since<=kick)return {...idle,throttle:.22,steer:side,handbrake:1}
    if(this.since<=kick+.184)return {...idle,throttle:1,steer:side}
    if(end-p.s<v.speed*.38&&Math.abs(v.slip)<.12){this.avoid=true;return base}
    this.next-=dt
    if(this.next<=0){
      this.next+=1/12
      this.held=this.bestLine(v,wet,turn,target)
    }
    return this.held
  }
  private bestLine(v:Vehicle,wet:number,turn:Switchback,target:number){
    const {side,end}=turn,p=this.draft
    let best=Infinity,choice=idle
    for(const [lock,throttle,brake=0,handbrake=0] of v.spec.awd?allWheel:corrections){
      const u={...idle,throttle,brake,handbrake,steer:lock*side}
      forecast(v,p)
      let cost=0
      const step=handbrake?{...u}:u
      for(let j=1;j<=48;j++){
        if(handbrake&&j===9)step.handbrake=0
        p.step(step,wet,1/60)
        if(j%16)continue
        const q=p.road!
        const heading=side*angle(p.a+p.slip-q.a)
        const d=side*q.offset,slip=-side*p.slip
        const carry=smooth(3,19,end-q.s)
        const projected=d+Math.sin(heading)*p.speed*.61
        const angleError=slip-.52*carry
        cost+=.118*d*d+.337*projected**2+21*heading**2+36*angleError**2
          +.802*(p.speed-target+.485)**2+39*Math.max(0,Math.abs(d)-2.23)**2
          +7*Math.max(0,Math.abs(projected)-2.89)**2
      }
      if(cost<best){best=cost;choice=u}
    }
    return choice
  }
}
