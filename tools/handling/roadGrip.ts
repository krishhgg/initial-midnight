import {cars} from '../../src/sim/cars'
import {idle,stepTime} from '../../src/sim/dynamics'
import {filter,ready,type Model,type Trace,type Trial} from './probes'

const deg=180/Math.PI
export type Corner=Trial & {gas?:number,raw?:number,double?:boolean,approach?:number}

// Enter under power, with no handbrake or clutch. Count slip during the
// unwind too. A small steering input must not produce a delayed slide.
export function powered(t:Corner,m:Model,trace?:Trace){
  const v=ready(t,m),side=t.left?-1:1
  const input={...idle}
  const end=Math.round((t.duration??2)/stepTime),approach=Math.round((t.approach??.275)/stepTime)
  let peak=0,release=0,angle=0,traction=0,spin=0,tail=0,speed=0,g=0
  let yaw=0,cross=0,rebound=0,gain=0,settle=0,steer=0,roll=0
  let turns=0,onset=0,oppose=0,sign=1,corrected=0,first=0,maxSpin=0
  const half=Math.floor(end/2)
  const sample=Math.min(60,Math.ceil(end/(t.double?8:3)))
  for(let k=-approach;k<end+180;k++){
    sign=t.double&&k>=half?-1:1
    input.steer=filter(t,input.steer,k<0||k>=end?0:sign*(t.raw??1))
    input.throttle=k<end?t.gas??1:0
    v.step(input,t.wet,stepTime,true)
    trace?.(k,v,input)
    if(k<0)continue
    const beta=-v.slip*deg*side*sign
    const r=v.yaw*deg*side*sign
    const track=sign*side*(v.u*v.ay-v.v*v.ax)/Math.max(1,v.speed)/9.80665
    peak=Math.max(peak,Math.abs(beta))
    if(Math.abs(beta)>10)tail+=stepTime
    roll=Math.max(roll,Math.abs(v.roll.x)*deg)
    if(k<end){
      if(!onset&&r>3)onset=(k+1)*stepTime
      if(k===half-1)first=r
      if(t.double&&k>=half&&!cross&&r>0)cross=(k-half+1)*stepTime
      yaw=Math.max(yaw,r)
      steer=Math.max(steer,Math.abs(v.steer)*deg)
      const rear=Math.min(v.longitudinalSlip[2],v.longitudinalSlip[3])
      maxSpin=Math.max(maxSpin,rear)
      if(k>=end-sample){
        spin+=rear/sample
        traction+=v.traction/sample
        g+=track/sample
        gain+=r/sample
        angle+=beta/sample
      }
      turns+=v.yaw*stepTime*side*deg
      corrected+=+(v.steer*side*sign<-.01)*stepTime
      oppose=Math.max(oppose,-v.steer*deg*side*sign)
      speed=v.speed
    }else{
      release=Math.max(release,Math.abs(beta))
      if(Math.abs(beta)>3||Math.abs(r)>6)settle=(k+1-end)*stepTime
      rebound=Math.max(rebound,-r)
    }
  }
  return {peak,angle,release,tail,spin,maxSpin,traction,steer,oppose,corrected,g,gain,yaw,settle,rebound,roll,
    cross,first,turns,onset,retained:speed/t.speed}
}

export function roadPanel(m:Model,validate=false){
  const tests=validate?
    [[0,21,.87,.87,1],[1,28,.22,.81,.69],[2,33,.75,1,.92],[3,25,0,1,1],
      [4,40,1,1,1],[5,50,.58,.83,.85],[6,26,.51,1,1],[6,36,.87,1,1],[5,31,0,.95,.76]]:
    [[0,24,0,1,1],[5,22,1,1,1],[5,27,0,1,1],[5,34,.64,1,.79],
      [1,32,1,1,1],[6,42,0,1,1],[4,47,0,1,.8],[3,36,.48,1,1],[2,26,.75,.71,.87]]
  const cost=(x:number,l:number,h:number,u:number)=>Math.hypot(1,Math.max(0,l-x,x-h)/u)-1
  let drive=0,settle=0,swerve=0
  for(const [car,speed,wet,gas,raw] of tests){
    const t={car,speed,wet,gas,raw,keys:raw===1,left:car%2===0}
    const a=powered(t,m)
    const budget=cars[car].grip*(1-.255*wet)
    const top=speed<25?9:7
    drive+=cost(a.peak,0,top,2.6)+cost(a.angle,-1.3,5.55,2.1)
    drive+=cost(a.g,.735*budget,1.055*budget,.079)+.5*cost(a.spin,-.06,.19,.17)
    drive+=cost(a.retained,.913,1.45,.09)+.62*cost(a.onset,.016,.183,.062)
    settle+=cost(a.settle,0,.475,.116)+.46*cost(a.rebound,0,5,4)
    if(car%2===0||car===5){
      const b=powered({...t,double:true,duration:1.84},m)
      swerve+=cost(b.cross||1.84,.079,.295,.081)+cost(b.peak,0,8.1,3)
      swerve+=cost(b.g,.41*budget,1.14*budget,.12)+cost(b.settle,0,.53,.22)
      const c=powered({...t,duration:.255},m)
      swerve+=cost(c.peak,0,4.86,1.6)+.55*cost(c.settle,0,.41,.18)
      swerve+=.6*cost(c.yaw*speed/deg/budget,5.2,13.1,3.4)
    }
  }
  // Slow, full-throttle power oversteer should build continuously.
  // A steady corner without a handbrake pull has to stay predictable.
  let slow=0
  for(const [car,wet] of (validate?[[1,.58],[4,0],[5,.36],[0,1]]:[[5,0],[5,1],[6,.37]])){
    let previous=0
    for(const speed of [10,12,14,16,18,20]){
      const a=powered({car,wet,speed,keys:true},m)
      const goal=Math.max(4.4,21+4.3*wet-2.72*(speed-10))
      const w=car===5?1:.75
      const min=car===5&&speed<=12?goal*.61:0
      slow+=w*cost(a.peak,min,goal+4.3,3.7)
      slow+=.68*w*cost(a.g,.594*cars[car].grip*(1-.255*wet),1.175,.127)
      slow+=.5*w*cost(a.rebound,0,23,10)+.68*w*cost(a.settle,0,.79,.195)
      if(previous)slow+=w*cost(previous-a.peak,-1.7,9.1,3)
      previous=a.peak
    }
    for(const speed of [13.5,17.45]){
      const b=powered({car,wet,speed,raw:.77,gas:.65},m)
      slow+=cost(b.peak,0,9.4,3.1)+.57*cost(b.rebound,0,8,6)
    }
  }
  return {slow:slow/(validate?32:24),turnIn:drive/tests.length,center:settle/tests.length,lane:swerve/tests.length}
}
