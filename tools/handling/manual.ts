import {baseline,stick} from '../../src/sim/calibration'
import {idle,stepTime,type Input} from '../../src/sim/dynamics'
import {ready,type Trial,type Model,type Trace} from './probes'
import {clamp,smooth,mix} from '../../src/sim/math'

// A virtual driver on a standard pad, using only steering, a handbrake
// and one trigger. Manual second, no launch or steering assist, ABS active.
// Samples at 15 Hz, then moves the stick at a bounded speed. It estimates
// opposite lock from the current motion of the front and cannot look ahead.
export function manualLink(t:Trial,model:Model,trace?:Trace){
  const v=ready({...t,manual:true,assist:0},model)
  const side=t.left?-1:1
  const input:Input={...idle}
  let stickX=0,targetX=0,peak=0,other=0,drift=0,second=0,reverse=0
  let cross=-1,from=-1,to=-1,start=0,end=0,fail=false,atRelease=0
  let speedBefore=0,speedAfter=0,first=0
  const flick=252
  for(let k=0;k<700;k++){
    const b=-v.slip*side*180/Math.PI
    const next=k>=flick
    const final=k>507
    const half=next?k-flick:k
    const hand=next?half>=42&&half<68:half<37
    const turn=next?-side:side
    if(k%8===0){
      const speed=Math.max(3,v.u)
      const ratio=smooth(.04,.30,Math.abs(v.slip))
      const steer=mix(.064+Math.atan(14.8*v.spec.wheelbase/(speed*speed+36))*1.28,v.setup.lock*Math.PI/180,ratio)
      const angle=Math.atan2(v.v+v.frontAxle*v.yaw,speed)
      const aim=final?0:turn*(hand?.196:.119)
      const rate=(v.ay*v.u-v.ax*v.v)/Math.max(20,v.speed*v.speed)-v.yaw
      const axle=angle+aim+clamp(rate*.15,-.285,.285)
      const command=clamp(axle/steer,-1,1)
      const value=(Math.sqrt(.49+1.2*Math.abs(command))-.7)/.6
      targetX=clamp(Math.sign(command)*(.12+.88*value),-1,1)
    }
    stickX+=clamp(targetX-stickX,-stepTime*8.2,stepTime*8.2)
    input.steer=stick(stickX,baseline.deadzone,baseline.curve)
    input.throttle=hand||next&&half<56||final?0:.78
    input.handbrake=+hand
    v.step(input,t.wet,stepTime,true)
    trace?.(k,v,input)
    if(Math.abs(b)>61||v.u<1.5)fail=true
    if(k===flick-1)first=b
    if(!next){
      peak=Math.max(peak,b)
      if(v.isDrifting&&b>0)drift+=stepTime
    }else if(!final){
      if(b>=10&&to<0)from=k
      if(b<0&&cross<0)cross=k
      if(b< -10&&to<0)to=k
      if(k===flick)speedBefore=v.speed
      if(k===flick+120)speedAfter=v.speed
      if(k===507)atRelease=b
      other=Math.max(other,-b)
      if(v.isDrifting&&b<0)second+=stepTime
    }else{
      reverse=Math.max(reverse,b)
      if(Math.abs(b)>3||Math.abs(v.yaw)>.1)end=(k-507)*stepTime
    }
    if(!start&&b>10)start=k*stepTime
  }
  return {peak,other,drift,second,first,atRelease,start,end,reverse,fail,
    linked:!fail&&from>=0&&to>0,transition:from<0||to<0?-1:(to-from)*stepTime,
    cross:cross<0?-1:(cross-flick)*stepTime,retained:speedAfter/speedBefore}
}
