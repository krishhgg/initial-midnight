import { bottomDock, liftBearing, liftLength, topDock } from './alpine'
import { clamp, mix, smooth, wrap } from './math'

export const haulRadius=3.639
export const stanchions=[
 [0,topDock.y+13.5],[.0118,topDock.y+13.5],[.068,548.83],[.139,554.77],[.178,542.15],[.252,481.81],[.303,460.49],
 [.793,326.713],[.841,302.14],[.914,261.744],[.964,253.619],[.9882,bottomDock.y+13.5],[1,bottomDock.y+13.5]
] as const
const sag=(span:number)=>span<112?.000108*span**2:.0000413*span**2
const dx=Math.sin(liftBearing),dz=Math.cos(liftBearing)
export function sheave(k:number,offset=0){
  return wireAt(stanchions[k][0],offset)
}
const bogie=2.748
function spanAt(i:number,t:number){
  const [a,hi]=stanchions[i-1],[b,lo]=stanchions[i]
  const span=(b-a)*liftLength
  const u=(t-a)/(b-a),h=sag(span)
  return {y:hi+(lo-hi)*u-4*h*u*(1-u),grade:(lo-hi-4*h*(1-2*u))/span}
}
export function wireAt(t:number,offset=0){
  t=clamp(t)
  let i=1
  while(i<stanchions.length-1&&t>stanchions[i][0])i++
  let {y,grade}=spanAt(i,t)
  // Each train of eight sheaves changes the tangent over its whole length.
  // Cubic Hermite interpolation matches both grades at the ends of the bogie.
  const k=t<(stanchions[i-1][0]+stanchions[i][0])*.5?i-1:i
  const shift=(t-stanchions[k][0])*liftLength
  if(k>0&&k<stanchions.length-1&&Math.abs(shift)<bogie){
    const a=spanAt(k,stanchions[k][0]-bogie/liftLength)
    const b=spanAt(k+1,stanchions[k][0]+bogie/liftLength)
    const len=2*bogie,u=(shift+bogie)/len
    const slope=(b.y-a.y)/len
    const mid=3*slope-2*a.grade-b.grade,end=a.grade+b.grade-2*slope
    y=a.y+len*u*(a.grade+u*(mid+u*end))
    grade=a.grade+u*(2*mid+3*u*end)
  }
  const pitch=Math.atan(grade)
  return {x:topDock.x+dx*t*liftLength+dz*offset,z:topDock.z+dz*t*liftLength-dx*offset,y,pitch}
}

// Solve distance along the sagging line. Equal spacing in plan would make
// the cabins move faster on the steeper pitches near the summit.
const divisions=8192
const arc=new Float64Array(divisions+1)
for(let i=1;i<arc.length;i++){
  const dy=wireAt(i/divisions).y-wireAt((i-1)/divisions).y
  arc[i]=arc[i-1]+Math.hypot(liftLength/divisions,dy)
}
export const cableRun=arc[divisions],loop=2*(cableRun+Math.PI*haulRadius)
export const cabins=26
export const haulSpeed=5.39
export function haulPoint(d:number){
  const s=wrap(d,loop)
  const descending=s<loop*.5
  const m=descending?s:s-loop*.5
  const sign=descending?1:-1
  if(m>cableRun){
    const angle=(m-cableRun)/haulRadius
    const turn=sign*haulRadius*Math.cos(angle),reach=sign*haulRadius*Math.sin(angle)
    const p=descending?bottomDock:topDock
    return {x:p.x+dx*reach+dz*turn,z:p.z+dz*reach-dx*turn,y:p.y+13.5,pitch:0,a:liftBearing+(descending?0:Math.PI)-angle}
  }
  const from=descending?m:cableRun-m
  let low=0,high=divisions
  while(high-low>1){
    const mid=low+high>>1
    if(arc[mid]>from)high=mid
    else low=mid
  }
  const t=mix(low,high,(from-arc[low])/(arc[high]-arc[low]))/divisions
  const p=wireAt(t,sign*haulRadius)
  return {...p,pitch:sign*p.pitch,a:liftBearing+(descending?0:Math.PI)}
}
// The detachable grip transfers to tires in the station. Keep equal
// headways in time while the cabins bunch up around the two bullwheels.
const stationSpeed=.62
const unload=10.6
const runOut=29.4
const crawl=unload/stationSpeed
const ramp=2*(runOut-unload)/(haulSpeed+stationSpeed)
const acceleration=(haulSpeed-stationSpeed)/ramp
const halfTime=crawl+ramp+(cableRun*.5-runOut)/haulSpeed
const oneWay=2*halfTime+Math.PI*haulRadius/stationSpeed
export const liftPeriod=2*oneWay
export function cabinProgress(time:number){
  const clock=wrap(time,liftPeriod)
  const t=clock%oneWay
  const origin=clock>=oneWay?loop*.5:0
  if(t>=2*halfTime)return origin+cableRun+(t-2*halfTime)*stationSpeed
  const dt=Math.min(t,2*halfTime-t)
  const d=dt<crawl?stationSpeed*dt:dt<crawl+ramp?
    stationSpeed*dt+.5*acceleration*(dt-crawl)**2:runOut+(dt-crawl-ramp)*haulSpeed
  return origin+(t<halfTime?d:cableRun-d)
}
export function cabinAt(time:number,k:number){
  const path=cabinProgress(time+k*liftPeriod/cabins+27.39)
  const along=path%(loop*.5)
  return {...haulPoint(path),sway:smooth(15.11,34,Math.min(along,cableRun-along))}
}
