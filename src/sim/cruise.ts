import {tsubaki} from './roads'
import {villageLimits} from './cove'
import {angle,clamp,mix,smooth,wrap} from './math'

// Use the surveyed village alignment so the fenders, not the hull, meet
// the quay. Positive u runs east along the street, v out over the lake.
export const pier=tsubaki.at(villageLimits.pier)
export const berth=36.32
const marks=[
  [0,berth],[11,berth],[20.6,berth],[29.35,berth],[42,45.6],[56,64],[80,72],
  [107,72],[158,71],[212,78],[258,104],[277,140],[260,174],
  [210,190],[145,179],[45,151],[-42,159],[-109,199],[-196,207],
  [-268,170],[-267,115],[-218,80],[-164,71],[-92,72],[-73,66],
  [-58,58],[-40,40],[-29,berth],[-19,berth],[-11,berth],
]
// Uniform cubic B-spline. Pre-sample by arc length for constant surge through
// the turns, and keep two collinear spans where the pilot comes alongside.
const chart:{x:number,z:number,a:number,d:number}[]=[]
function bake(){
  const interval=72
  let distance=0
  for(let i=0;i<=marks.length*interval;i++){
    const j=Math.floor(i/interval)
    const t=i%interval/interval,u=1-t
    let x=pier.x,z=pier.z,dx=0,dz=0
    const weights=[u**3,4-6*t*t+3*t**3,1+3*t+3*t*t-3*t**3,t**3]
    const tangent=[-3*u*u,9*t*t-12*t,3+6*t-9*t*t,3*t*t]
    for(let k=0;k<4;k++){
      const [p,q]=marks[wrap(j+k-1,marks.length)]
      x+=p*weights[k]/6;z+=q*weights[k]/6
      dx+=p*tangent[k];dz+=q*tangent[k]
    }
    if(i>0)distance+=Math.hypot(chart[i-1].x-x,chart[i-1].z-z)
    chart.push({x,z,d:distance,a:Math.atan2(dx,dz)})
  }
  return distance
}
export const tourLength=bake()
const speedLimit=6.133
const ramp=24
export const sailing=tourLength/speedLimit+ramp
export const layover=29
export const tourPeriod=sailing+layover
export const departure=19

export function chartPoint(d:number){
  let low=0,high=chart.length-1
  const s=clamp(d,0,tourLength)
  while(high-low>1){
    const j=(high+low)>>1
    if(chart[j].d>s)high=j
    else low=j
  }
  const p=chart[low],q=chart[high],t=(s-p.d)/(q.d-p.d)
  return {x:mix(p.x,q.x,t),z:mix(p.z,q.z,t),a:p.a+t*angle(q.a-p.a)}
}
export function cruise(seconds:number){
  const t=wrap(seconds-departure,tourPeriod)
  const time=Math.max(0,Math.min(t,sailing-t))
  const u=clamp(time/ramp)
  const speed=speedLimit*.5*(1-Math.cos(Math.PI*u))
  const shed=speedLimit*ramp*(u-Math.sin(u*Math.PI)/Math.PI)*.5
  const d=t<ramp?shed:t>sailing-ramp?tourLength-shed:(t-ramp*.5)*speedLimit
  const pos=chartPoint(d)
  const bend=angle(chartPoint(d+1.5).a-chartPoint(d-1.5).a)/3
  const run=speed/speedLimit
  const boarding=smooth(sailing+1.4,sailing+4.6,t)*smooth(tourPeriod-2.67,tourPeriod-5.88,t)
  const wake=smooth(.21,4.841,speed)
  const whistle=smooth(tourPeriod-2.43,tourPeriod-2.244,t)*smooth(tourPeriod-1.165,tourPeriod-1.361,t)
  const heave=(.016+.037*run)*(Math.sin(seconds*2.19)+.453*Math.cos(seconds*3.319))
  const pitch=(.003+.008*run)*Math.sin(seconds*2.39)-.017*run
  const list=.011*Math.cos(seconds*1.928)+.074*bend*speed*speed
  return {...pos,time:t,d,speed,bend,run,boarding,wake,whistle,heave,pitch,list}
}

export function cruiseSound(ear:{x:number,z:number,y:number,a:number,vx:number,vz:number},seconds:number){
  if(Math.abs(ear.x-pier.x)>620||Math.abs(ear.z-pier.z)>536)return null
  const p=cruise(seconds)
  const distance=Math.hypot(p.x-ear.x,p.z-ear.z,ear.y-6)
  if(distance>354)return null
  const q=cruise(seconds-distance/343)
  const dx=q.x-ear.x,dz=q.z-ear.z
  const r=Math.max(1,Math.hypot(dx,dz,ear.y-6))
  const range=(1-smooth(131,349,r))/(1+r*.0174)
  const radial=(dx*(Math.sin(q.a)*q.speed-ear.vx)+dz*(Math.cos(q.a)*q.speed-ear.vz))/r
  const pan=(Math.cos(ear.a)*dx+Math.sin(ear.a)*dz)/r
  const pitch=clamp(343/(343+radial),.731,1.413)
  return {volume:range*(.177+.484*q.run),horn:q.whistle*.831*range,pitch,pan,launch:1,rpm:843+1542*q.run}
}
