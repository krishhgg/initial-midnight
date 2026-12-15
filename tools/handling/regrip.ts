import {stepTime,idle} from '../../src/sim/dynamics'
import {cars} from '../../src/sim/cars'
import {command,filter,ready,type Model,type Trial,type Trace} from './probes'

// A short open-loop maneuver. Keep the inputs common up to the lift.
// Delta velocity in the body frame is not a distance to the edge of a lane.
export type Action='lift'|'straighten'|'counter'|'partial'|'maintain'
export function regrip(t:Trial,m:Model,action:Action='lift',gas=1,trace?:Trace){
  const v=ready(t,m)
  const side=t.left?-1:1
  const turn=Math.round((t.duration??2.7)/stepTime)
  const input={...idle}
  let start=0,velocity=0,speed=0,rotation=0,peak=0,mean=0,curve=0,wheelspin=0,load=0
  let a15=0,a30=0,a60=0,a90=0,settled=0,reverse=0,overshoot=0,yawSlew=0
  let distance=0,attach=0,extraSpeed=0,gain=0,braking=0,back=0,grip=0
  let limit=0,steerRate=0,front=0,rear=0,previous=0,center=0
  for(let k=0;k<turn+180;k++){
    const j=k-turn
    if(j<0)command(t,k,'carry',gas,.36,input)
    else{
      input.handbrake=0
      input.throttle=action==='lift'?0:action==='partial'?.42:gas
      const raw=action==='counter'&&j<32?-.5:action==='maintain'||action==='partial'?.36:0
      input.steer=filter(t,input.steer,raw)
    }
    const before=v.steer
    v.step(input,t.wet,stepTime,true)
    trace?.(k,v,input)
    const degrees=180/Math.PI
    const beta=-side*v.slip*degrees,r=side*v.yaw*degrees,kmh=v.kmh
    const track=side*(v.u*v.ay-v.v*v.ax)/Math.max(1,v.speed)/9.80665
    const rearSlip=Math.max(Math.abs(v.longitudinalSlip[2]),Math.abs(v.longitudinalSlip[3]))
    if(j<0){
      peak=Math.max(peak,beta)
      if(j>=-84){
        mean+=beta/84;curve+=track/84;wheelspin+=rearSlip/84
        load+=side*(v.tireFy[2]+v.tireFy[3])/Math.max(1,v.loads[2]+v.loads[3])/84
      }
      start=beta;velocity=Math.abs(v.v)
      speed=kmh;rotation=r
    }else{
      const seconds=(j+1)*stepTime
      if(Math.abs(r)>6||Math.abs(beta)>3)settled=seconds
      if(beta>6)back=seconds
      if(rearSlip>.145)attach=seconds
      distance+=Math.abs(v.v)*stepTime
      extraSpeed=Math.max(extraSpeed,kmh-speed)
      if(j===17)a15=beta
      if(j===35){a30=beta;gain=kmh-speed}
      if(j===71){a60=beta;braking=speed-kmh}
      if(j===107)a90=beta
      if(j<36){
        grip+=track/36
        const sink=(v.loads[0]+v.loads[1])/Math.max(1,v.loads[2]+v.loads[3])
        limit=Math.max(limit,sink)
        front+=side*(v.tireFy[0]+v.tireFy[1])/Math.max(1,v.loads[0]+v.loads[1])/36
        rear+=side*(v.tireFy[2]+v.tireFy[3])/Math.max(1,v.loads[2]+v.loads[3])/36
      }
      reverse=Math.max(reverse,-r)
      overshoot=Math.max(overshoot,-beta)
      if(Math.abs(v.steer)>.033)center=seconds
      steerRate=Math.max(steerRate,Math.abs(v.steer-before)/stepTime)
      yawSlew=Math.max(yawSlew,Math.abs(r-previous)/stepTime)
    }
    previous=r
  }
  return {start,velocity,speed,rotation,peak,mean,curve,wheelspin,load,a15,a30,a60,a90,
    settled,reverse,overshoot,yawSlew,distance,attach,extraSpeed,gain,braking,back,grip,limit,
    steerRate,front,rear,center,equivalent:distance/Math.max(1,velocity)}
}

// These are game design targets. Evaluate the car's velocity and the tire
// speeds separately so straightening the chassis cannot fake a recovery.
export function releaseFit(m:Model,validate=false){
  let support=0,unwind=0,coast=0,control=0,power=0
  const loss=(n:number,lo:number,hi:number,unit:number)=>Math.hypot(1,Math.max(0,lo-n,n-hi)/unit)-1
  const cases=validate?
    [[5,20.7,.76,2.31],[1,17.2,0,2.07],[0,18.8,.2,2.81],[6,17.7,.83,2.7],[4,16.1,.54,2.19],[2,16.8,.1,1.3]]:
    [[5,18,0,2.7],[5,16.5,1,2.21],[1,19,.55,2.47],[0,17,0,2.31],
      [6,20.2,.09,2.34],[4,18,.57,2.58],[3,16.8,.33,1.36]]
  for(const [car,speed,wet,duration] of cases){
    const t={car,speed,wet,duration,left:car===1}
    const a=regrip(t,m)
    const awd=!!cars[car].awd
    const limit=1-.255*wet
    support+=loss(a.mean,awd?9:16.4,25.5,4.2)
    support+=loss(a.start,awd?7:15,25,4.65)
    support+=loss(a.speed/speed/3.6,.78,1.166,.14)
    support+=.47*loss(a.curve,.67*limit,1.06*limit,.115)
    support+=.68*loss(a.wheelspin,0,.83,.3)
    support+=.46*loss(a.load,.474*limit,1.13*limit,.12)
    unwind+=loss(a.reverse,0,27,8)+loss(a.overshoot,0,1.45,2.5)
    unwind+=loss(a.yawSlew,0,352,108)
    unwind+=loss(a.settled,0,.674+.105*wet,.174)
    coast+=.68*loss(a.equivalent,0,.37+.063*wet,.096)
    coast+=.67*loss(a.grip,.49*limit,1.12,.147)
    coast+=.8*loss(a.a30,-1,Math.max(5.6,a.start*.71+wet),4.1)
    coast+=.9*loss(a.a60,-1,3.2+wet*1.6,3.4)
    coast+=loss(a.extraSpeed,0,.44,.66)
    coast+=loss(a.gain,-4.6,-.19,.77)
    coast+=loss(a.attach,0,.247+.06*wet,.14)
    if(!awd){
      const b=regrip(t,m,'counter')
      const c=regrip(t,m,'straighten')
      const d=regrip(t,m,'partial')
      control+=.75*loss(b.a60,-2,11,4)+.81*loss(b.overshoot,0,4.3,4)
      control+=.37*loss(b.reverse,0,46,16)
      control+=.66*loss(c.a90,1,16,5)
      control+=.5*loss(c.a60-b.a60,2,16,5)
      control+=.65*loss(d.a90,-1,11,5)
      power+=.67*loss(a.a60-c.a60,-28,-4,4)
    }
  }
  const n=cases.length
  return {support:support/n,unwind:unwind/n,coast:coast/n,control:control/n,power:power/n}
}
