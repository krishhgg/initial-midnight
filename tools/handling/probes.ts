import {baseline,keyboard,stick} from '../../src/sim/calibration'
import {cars} from '../../src/sim/cars'
import {Vehicle,idle,stepTime,type Input} from '../../src/sim/dynamics'
import type {Handling} from '../../src/sim/handling'
import {nanase} from '../../src/sim/roads'
import {preset} from '../../src/sim/setup'

const deg=180/Math.PI,hz=1/stepTime
const flatStart={...nanase.at(60),a:0,y:95,bank:0,slope:0}
export type Model=Handling|undefined
export interface Trial {
  car:number
  wet:number
  speed:number // m/s
  keys?:boolean
  left?:boolean
  setup?:number
  assist?:number
  manual?:boolean
  pull?:number
  linkDelay?:number
  duration?:number
  turnMs?:number
}

export function ready(t:Trial,model:Model){
  const c=cars[t.car],v=new Vehicle(c)
  v.handling=model
  v.setup=preset(c,t.setup??0)
  v.assist=t.assist??1
  v.manual=t.manual??false
  v.place(flatStart,t.speed)
  if(t.speed>0){
    v.gear=2
    const revs=v.setup.drive*t.speed*9.5493/c.radius
    while(v.gear<c.gears.length&&revs*c.gears[v.gear-1]>c.limit*.85)v.gear++
    v.rpm=revs*c.gears[v.gear-1]
    v.boost=.36
  }
  return v
}

// Raw stick samples use the in-game curve. Keys are binary and go through
// the same slew limiter as a physical D/A pair. Never edit pose after ready().
export function filter(t:Trial,previous:number,raw:number){
  const request=t.left?-raw:raw
  if(t.keys)return keyboard(previous,Math.sign(request),t.turnMs??baseline.turn,stepTime)
  return stick(request,baseline.deadzone,baseline.curve)
}

export type Trace=(k:number,v:Vehicle,input:Input)=>void
export function straight(t:Trial,model:Model,accel:boolean,trace?:Trace){
  const v=ready({...t,speed:accel?0:100/3.6},model)
  v.launch=true
  const input={...idle,throttle:+accel,brake:+!accel}
  let peakG=0,wheelspin=0,peakPitch=0,peakYaw=0,sixty=0,k=0
  for(;k<hz*20;k++){
    v.step(input,t.wet,stepTime,true)
    if(accel&&!sixty&&v.kmh>=60)sixty=(k+1)/hz
    peakG=Math.max(peakG,Math.abs(v.ax)/9.80665)
    wheelspin=Math.max(wheelspin,v.spin)
    peakYaw=Math.max(peakYaw,Math.abs(v.yaw)*deg)
    peakPitch=Math.max(peakPitch,Math.abs(v.pitch.x)*deg)
    trace?.(k,v,input)
    if(accel?v.kmh>=100:v.speed<.25)break
  }
  return {time:(k+1)/hz,distance:v.distance,sixty,peakG,peakPitch,peakYaw,wheelspin}
}

export function corner(t:Trial,model:Model,raw=.47,trace?:Trace){
  const v=ready(t,model),side=t.left?-1:1
  const input={...idle,throttle:.24}
  let peak=0,full=0,yaw=0,g=0,undershoot=0,beta=0,steer=0,roll=0
  let ten=0,ninety=0,settle=0,retained=0,minLoad=Infinity
  // Hold for 1.5 s, then release. Compare rise against the last quarter second.
  const response=[]
  for(let k=0;k<300;k++){
    input.steer=filter(t,input.steer,k<180?raw:0)
    v.step(input,t.wet,stepTime,true)
    trace?.(k,v,input)
    const r=v.yaw*deg*side
    if(k<180){
      response.push(r)
      peak=Math.max(peak,r)
      if(k>=150){full+=r/30;g+=side*v.ay/9.80665/30}
      retained=v.speed/t.speed
      yaw=r
    }else{
      undershoot=Math.max(undershoot,-r)
      if(Math.abs(r)>3||Math.abs(v.slip*deg)>2)settle=(k-179)/hz
    }
    steer=Math.max(steer,side*v.steer*deg)
    beta=Math.max(beta,Math.abs(v.slip)*deg)
    roll=Math.max(roll,Math.abs(v.roll.x)*deg)
    minLoad=Math.min(minLoad,...v.loads)
  }
  ten=(response.findIndex(r=>r>=.1*full)+1)/hz
  ninety=(response.findIndex(r=>r>=.9*full)+1)/hz
  return {ten,ninety,rise:ninety-ten,peak,full,g,overshoot:(peak-full)/Math.max(1,full),undershoot,
    settle,retained,yaw,steer,beta,roll,minLoad}
}

export type Phase='carry'|'counter'|'link'|'flick'|'power'|'correct'|'ease'
export function pullTime(t:Trial){
  return t.pull??(cars[t.car].awd?.38:.29)
}

// Open-loop comparison. A common entry precedes the throttle split.
// The second handbrake pulse in a link is shorter than the first.
export function command(t:Trial,k:number,phase:Phase,gas:number,raw:number,input:Input){
  const to=Math.round(pullTime(t)*hz)
  const change=Math.round((t.duration??2.7)*hz)
  const tick=k-change
  const link=phase==='link'||phase==='flick'
  const reapply=Math.round((t.linkDelay??.4)*hz)
  let steer=k<to+22?(phase==='power'?raw:1):tick>=0
    ?link&&tick<reapply+57?-1:link&&tick<163?-raw:0
    :phase==='counter'&&k>=to+83?-1:raw
  if(phase==='correct'&&k>=161&&k<203)steer=-.58
  input.handbrake=+(phase!=='power'&&k<to||phase==='link'&&tick>=reapply&&tick<reapply+Math.round(to*.76))
  input.throttle=k<to?(phase==='power'?gas:0):tick<0?gas:link&&tick<163&&tick>(phase==='link'?reapply+Math.round(to*.76):20)?gas:0
  if(phase==='ease'&&k>=161&&k<change)input.throttle=.45
  if(t.keys&&k>=to&&k<change){
    // Six input decisions per second, with no fractional key travel.
    if(steer===raw&&raw!==0&&Math.abs(raw)<1&&k>=to+22&&((k-to-22)%80)>=Math.round(Math.abs(raw)*4)*20)
      steer=0
    input.throttle=+((k-to)%80<Math.round(gas*4)*20)
  }
  input.steer=filter(t,input.steer,steer)
}

export function slide(t:Trial,model:Model,gas=.88,raw=.36,phase:Phase='carry',trace?:Trace){
  const v=ready(t,model),side=t.left?-1:1
  const input={...idle}
  const link=phase==='link'||phase==='flick'
  const change=Math.round((t.duration??2.7)*hz)
  const release=change+(link?163:0)
  let peak=0,yaw=0,slew=0,drift=0,onset=0,settle=0,bounce=0,reverseYaw=0,spin=false
  let hold=0,variance=0,samples=0,entry=0,exit=0,carry=0,angleEnd=0,peakTail=0,loss=0,after=0
  let recoverYaw=0,from=-1,cross=-1,to=-1,opposite=0,oppositeTime=0,flips=0,lastSide=0
  let before=0,corrected=0,afterCorrection=0,speedFlip=0,neutral=0,peakRoll=0,load=0,prevYaw=0,duration=0
  for(let k=0;k<release+204;k++){
    command(t,k,phase,gas,raw,input)
    v.step(input,t.wet,stepTime,true)
    trace?.(k,v,input)
    const r=v.yaw*deg*side,b=-v.slip*deg*side
    const elapsed=(k+1)/hz
    peakRoll=Math.max(peakRoll,Math.abs(v.roll.x*deg))
    load=Math.max(load,Math.abs((v.loads[0]+v.loads[2])/(v.spec.mass*9.80665)-.5))
    spin ||= Math.abs(b)>66||v.u<0
    if(k===160)before=b
    if(k===202)corrected=b
    if(k===232)afterCorrection=b
    if(k<change){
      if(!onset&&b>10)onset=elapsed
      if(k>=change-90){
        hold+=b;variance+=b*b;samples++
      }
      if(k===96)entry=v.speed/t.speed
      peak=Math.max(peak,b)
      yaw=Math.max(yaw,r)
      if(v.isDrifting)drift+=stepTime
      if(k>=96&&b>10)duration+=stepTime
      exit=v.speed/t.speed
      angleEnd=b
      if(k>72){
        peakTail=Math.max(peakTail,Math.abs(v.longitudinalSlip[2]),Math.abs(v.longitudinalSlip[3]))
        if(Math.max(Math.abs(v.longitudinalSlip[2]),Math.abs(v.longitudinalSlip[3]))>.12)loss+=stepTime
      }
    }else if(k<release){
      if(b>10&&to<0)from=k
      if(b<=0&&cross<0)cross=k
      if(b<=-10&&to<0){to=k;speedFlip=v.speed/t.speed/exit}
      if(v.isDrifting&&b<0)oppositeTime+=stepTime
      opposite=Math.max(opposite,-b)
      if(Math.abs(b)<4)neutral+=stepTime
      if(k===release-1)after=b
    }else{
      const d=link?-1:1
      if(Math.abs(b)>3||Math.abs(r)>6)settle=(k-release+1)/hz
      bounce=Math.max(bounce,-b*d)
      reverseYaw=Math.max(reverseYaw,-r*d)
      recoverYaw=Math.max(recoverYaw,Math.abs(r-prevYaw)*hz)
    }
    if(Math.abs(b)>6){
      const s=Math.sign(b)
      if(lastSide&&s!==lastSide)flips++
      lastSide=s
    }
    slew=Math.max(slew,Math.abs(r-prevYaw)*hz)
    prevYaw=r
  }
  hold/=samples
  carry=exit/Math.max(.01,entry)
  return {peak,yaw,slew,drift,duration,onset,hold,jitter:Math.sqrt(Math.max(0,variance/samples-hold**2)),
    angleEnd,entry,exit,carry,loss,peakTail,settle,bounce,reverseYaw,recoverYaw,spin,peakRoll,load,
    before,corrected,afterCorrection,opposite,oppositeTime,after,speedFlip,flips,neutral,linked:angleEnd>10&&to>=change,
    transition:to<0?-1:(to-(from<0?change:from))/hz,cross:cross<0?-1:(cross-change)/hz}
}

export function throttlePair(t:Trial,model:Model,raw=.36){
  const low=slide(t,model,.36,raw),mid=slide(t,model,.69,raw),high=slide(t,model,1,raw)
  return {low,mid,high,authority:high.hold-low.hold,
    inversion:Math.max(0,low.hold-mid.hold,mid.hold-high.hold)}
}

// Trail off the brake while steering in, then accelerate with the steering
// unwound. Inputs are fixed in time, so a loss of grip cannot move a cue.
export function trailBrake(t:Trial,m:Model,trace?:Trace){
  const v=ready(t,m),input={...idle},side=t.left?-1:1
  let peak=0,rate=0,peakBeta=0,front=0,load=0,reverse=0,drop=0,minimum=v.speed,g=0
  let rearLock=0,brakeG=0,exit=0,peakSlip=0,regrip=0
  for(let k=0;k<510;k++){
    const time=k*stepTime
    const b=Math.max(0,Math.min(1,1.6-time)*1.247)
    input.brake=Math.min(t.wet>.8?.71:.872,b)
    const amount=Math.min(1,(time-.69)/.58,(2.56-time)/.5)
    input.steer=filter(t,input.steer,.759*Math.max(0,amount))
    input.throttle=Math.min(.86,Math.max(0,(time-1.63)*.622))
    v.step(input,t.wet,stepTime,true)
    trace?.(k,v,input)
    const yaw=side*v.yaw*deg
    rate=Math.max(rate,Math.abs(yaw-peak)*hz);peak=yaw
    peakBeta=Math.max(peakBeta,Math.abs(v.slip)*deg)
    reverse=Math.max(reverse,-yaw)
    g=Math.max(g,side*v.ay/9.80665)
    front=Math.max(front,(v.loads[0]+v.loads[1])/v.loads.reduce((s,x)=>s+x))
    load=Math.max(load,Math.abs(v.compression[0]-v.compression[1]))
    drop=Math.max(drop,Math.abs(v.pitch.x)*deg)
    minimum=Math.min(minimum,v.speed)
    if(input.brake>.2){
      const lock=-Math.min(v.longitudinalSlip[2],v.longitudinalSlip[3])
      peakSlip=Math.max(peakSlip,lock)
      if(lock>.29)rearLock+=stepTime
      brakeG=Math.max(brakeG,-v.ax/9.80665)
    }
    if(k===307)exit=v.speed
    if(k>=307&&(Math.abs(yaw)>4||Math.abs(v.slip)*deg>3))regrip=(k-306)*stepTime
  }
  return {reverse,peakBeta,rate,front,load,drop,g,minimum,rearLock,brakeG,peakSlip,exit,regrip,retained:v.speed/t.speed}
}
