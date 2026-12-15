import {idle,stepTime} from '../../src/sim/dynamics'
import {clamp} from '../../src/sim/math'
import {command,filter,ready,type Trial,type Model,type Trace} from './probes'

export interface Pulse {
  seconds:number
  throttle:number
  turn:number
}
export const hold={throttle:1,turn:1,seconds:0}
export const ease={...hold,throttle:.7,seconds:.65}
export const lift={...hold,throttle:0,seconds:.225}
export const liftLong={...lift,seconds:.4}
export const straighten={...hold,turn:0,seconds:.225}
export const correct={...hold,turn:-1,seconds:.225}

// Hold a slide, make a single adjustment, then return to the initial
// controls. The time of the input never depends on measured slip.
export function trim(t:Trial,m:Model,pulse:Pulse,trace?:Trace){
  const v=ready(t,m),input={...idle},sign=t.left?-1:1
  const start=Math.round((t.duration??2.15)/stepTime)
  const length=Math.round(pulse.seconds/stepTime)
  const initial={...t,duration:start*stepTime,pull:t.pull??.225}
  let turn=1,gas=1,entry=0,speed=0,kmh=0,min=Infinity,tMin=0,finish=0
  let a30=0,a60=0,a90=0,peak=0,maxYaw=0,travel=0,accel=0,settle=0
  for(let k=0;k<start+288;k++){
    const j=k-start
    if(j<0)command(initial,k,'carry',1,1,input)
    else{
      const request=j<length?pulse.turn:1,throttle=j<length?pulse.throttle:1
      // Allow the controller driver time to move a physical stick or
      // trigger. The keyboard directly requests each digital input.
      turn=t.keys?Math.sign(request):turn+clamp(request-turn,-stepTime*9,stepTime*9)
      gas=t.keys?Math.round(throttle):gas+clamp(throttle-gas,-stepTime*11,stepTime*11)
      input.steer=filter(t,input.steer,turn)
      input.throttle=gas
      input.handbrake=0
    }
    const before=Math.atan2(v.vx,-v.vz)
    v.step(input,t.wet,stepTime,true)
    trace?.(j,v,input)
    const angle=-sign*v.slip*180/Math.PI
    if(j===-1){entry=angle;speed=v.kmh}
    if(j<0)continue
    const delta=Math.atan2(v.vx,-v.vz)-before
    const rotation=sign*Math.atan2(Math.sin(delta),Math.cos(delta))
    travel+=rotation*180/Math.PI
    accel+=v.speed*rotation/stepTime/9.80665/288
    if(j<144&&angle<min){min=angle;tMin=(j+1)*stepTime}
    if(j>=108)peak=Math.max(peak,angle)
    if(j===35)a30=angle
    if(j===71)a60=angle
    if(j===107)a90=angle
    if(Math.abs(angle-entry)>3)settle=(j+1)*stepTime
    maxYaw=Math.max(maxYaw,Math.abs(v.yaw)*180/Math.PI)
    finish=angle
    kmh=v.kmh
  }
  return {entry,min,tMin,drop:entry-min,a30,a60,a90,peak,maxYaw,travel,accel,settle,finish,
    rebound:peak-entry,speed,kmh,retained:kmh/speed}
}

const loss=(x:number,a:number,b:number,u:number)=>Math.hypot(1,Math.max(a-x,x-b,0)/u)-1

export function trimFit(m:Model,check:boolean){
  const tests=check?
    [[0,17.52,.26,1,1.83],[1,18.8,.67,0,2.28],[6,16.1,.57,1,2.25],[5,18.86,0,0,2.6],[4,19.5,.4,0,2.05]]:
    [[0,18,0,1,2.15],[0,16.7,1,1,2.15],[0,18,0,0,2.15],[5,19,.57,0,2.15],
     [1,17,0,0,2.15],[6,20,.8,1,2.15],[4,17.9,.25,0,2.15]]
  let tap=0,steering=0,resume=0
  for(const [car,speed,wet,key,duration] of tests){
    const t={car,speed,wet,keys:!!key,duration,left:car%2===1}
    const full=trim(t,m,hold)
    const short=trim(t,m,lift)
    const long=trim(t,m,liftLong)
    const release=trim(t,m,straighten)
    const counter=trim(t,m,correct)
    const nudge=trim(t,m,{...correct,seconds:.133})
    const w=(car===0?2.0:1)/tests.length
    // The driver must still be able to choose between changing the
    // drift angle slightly and straightening the car on purpose.
    tap+=w*(loss(short.drop,4.3,8.9,2)+loss(long.drop-short.drop,2.8,8.2,2.1)+
      loss(long.drop,8.3,16.5,2.9)+.67*loss(full.entry,19.5,27,3.5))
    steering+=w*(loss(release.drop,3.6,8.7,2.18)+loss(nudge.drop,6.2,12,2.8)+
      loss(counter.drop-nudge.drop,2.2,7.75,2.9)+loss(counter.drop,10.7,16.2,2.31)+
      loss(counter.a30,13,full.entry-1.72,3.8)+loss(counter.min,6.85,16.3,2.82))
    const cases=[short,long,release,nudge,counter]
    if(!key){
      const part=trim(t,m,ease)
      cases.push(part)
      tap+=w*(loss(part.drop,4,8.94,2.2)+loss(short.drop-part.drop,-.96,4.48,2.26))
    }
    for(const r of cases){
      const strong=r===counter
      resume+=w*(loss(r.finish-full.finish,strong?-6:-4,4.27,5)+.4*loss(r.rebound,-2.94,4.3,2.2)+
        .47*loss(r.retained-full.retained,-.13,strong?.153:.095,.068)+
        .32*loss(r.accel-full.accel,-.155,.17,.08)+.46*loss(r.tMin,.33,1.14,.33))/cases.length
    }
  }
  return {trimPedal:tap*.91,trimSteer:steering*.96,trimReturn:resume*1.42}
}

// A persistent opposite input with the throttle open should still cross
// zero. An assisted rack that simply ignores the driver would fail here.
export function swingFit(m:Model,check:boolean){
  const group=check?[[6,19.24,.47,1],[1,16.86,.82,0],[0,17.92,.57,1]]:
    [[0,18,0,1],[0,16.6,1,1],[5,18,.42,0],[4,18,.46,0]]
  let turn=0
  for(const [car,speed,wet,key] of group){
    const t={car,speed,wet,keys:!!key,left:car===4}
    const short=trim(t,m,{...correct,seconds:.185})
    const half=trim(t,m,{...correct,seconds:.38})
    const change=trim(t,m,{...correct,seconds:.8})
    turn+=loss(short.drop,6.18,12.96,3)+.73*loss(short.a60,10.4,short.entry-2.72,3)
    turn+=.59*loss(half.min,-2.7,8.3,3.4)+.58*loss(half.drop-short.drop,5.82,16,4)
    turn+=.67*loss(change.a90,-18,-2.82,5.1)+loss(change.min,-25,-8.2,4.3)
  }
  return turn/group.length
}
