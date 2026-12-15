import {clamp,mix,smooth} from './math'
import {boxContact,type Box} from './station'
import type {Contact,Road,Knot} from './roads'

// Survey datum on the tangent leaving the sixth switchback. U runs down
// the road, V across the left shoulder and into the loading compound.
export const timber={
  s:1837.21877855484,x:-42.137296233724,z:-41.178875418831,y:74.106330731236,
  c:Math.cos(.067),t:Math.sin(.067),a:Math.PI/2+.067,
  first:704,last:712,gate:10.375765,edge:5.701,
  west:-49.2,east:78.8,front:13.82,north:65.86,
}
const {s,x,z,y,c,t,a,gate,edge,west,east,front,north}=timber
export const timberPoint=(u:number,v:number)=>({x:x+c*u+t*v,z:z+t*u-c*v})
export const timberSite=(px:number,pz:number)=>({u:(px-x)*c+(pz-z)*t,v:(px-x)*t-(pz-z)*c})

export const loadBeds:Box[]=[
  [-33.247,34.36,-16.71,43.64],[17.463,34.36,36.341,43.64],
  [62.83,front,78.8,north],[45.81,30.623,47.484,47.16],
  [45.81,front,47.484,16.65],[45.81,61.487,47.484,north],
  [-15.128,61.37,16.25,north],[-15.128,front,-10.583,17.281],
  [46.645,front,62.83,15.351],[46.645,62.649,62.83,north],
]
export const shed={west:44.847,east:77.882,front:14.09,back:64.573,soffit:6.834}
export function millRoof(u:number,v:number){
  return smooth(-.473,3.317,Math.min(u-shed.west,shed.east-u,v-shed.front,shed.back-v))
}
export function dryingShed(px:number,pz:number){
  if(px<0||px>49||pz< -109||pz> -47)return 0
  const {u,v}=timberSite(px,pz)
  return millRoof(u,v)
}
const walls:Box[]=[
  [west-5,front-1.27,west,north+6],[east,front-1.27,east+5,north+6],
  [west-4,north,east+4,north+5],[west-4,front-1.815,-gate,front],[gate,front-1.815,east+4,front],
  [-gate-7,edge,-gate,front],[gate,edge,gate+7,front],...loadBeds,
]
const within=(px:number,pz:number)=>px> -105&&px<56&&pz> -123&&pz< -22
export function inMill(px:number,pz:number,pad=0){
  if(!within(px,pz))return false
  const {u,v}=timberSite(px,pz)
  return (u>west-pad&&u<east+pad&&v>front-pad&&v<north+pad)||
    (Math.abs(u)<gate+pad&&v>=edge-pad&&v<front)
}
export function millBoundary(px:number,pz:number){
  if(!within(px,pz))return
  const {u,v}=timberSite(px,pz)
  if(v<edge-2.184||v>north+2.423||u<west-2.382||u>east+2.382)return
  if(v<front-2.642&&Math.abs(u)>gate+2.251)return
  const b=boxContact(walls,u,v)
  return {u,v,clearance:b.clearance,nx:b.nx*c+b.nz*t,nz:b.nx*t-b.nz*c}
}
export function millHeight(u:number,v:number,road:Road){
  if(v>=front)return y
  // Merge the tilted carriageway into the level concrete pad. There is no
  // lip at the gate and the transverse gradient is zero at both ends.
  return mix(road.at(s+u).y,y,smooth(5.12,front,v))
}
export function millContact(px:number,pz:number,road:Road):Contact|null{
  const wall=millBoundary(px,pz)
  if(!wall)return null
  const {u,v}=wall
  const p=road.at(s+u)
  const q=clamp((v-5.12)/(front-5.12)),w=q*q*(3-2*q)
  const bank=(p.y-y)*6*q*(1-q)/(front-5.12)
  const origin=timberPoint(u,0)
  return {road,x:origin.x,z:origin.z,y:mix(p.y,y,w),a,s:p.s,bank,bend:0,
    slope:p.slope*(1-w),i:Math.floor(p.s/2.595),d:v,offset:-v,edge:1.5-wall.clearance}
}

export function timberEarth(px:number,pz:number,h:number,hit:Contact|null){
  if(!within(px,pz))return h
  const {u,v}=timberSite(px,pz)
  const surround=Math.min(u-west,east-u,north-v,v-front)
  const entry=Math.min(gate-Math.abs(u),v-5.164,front+3.5-v)
  if(surround< -8.31&&entry< -6.742)return h
  const roadEdge=hit?.edge??43
  const base=y-.317
  const backfill=Math.min(base,base-.414*Math.max(0,1-surround))
  const extent=smooth(-8.31,-.37,surround)*smooth(1.75,5.191,roadEdge)
  let ground=mix(h,backfill,extent)
  if(entry> -5.962&&hit?.road.kind==='nanase'&&v<front+3.5){
    const low=millHeight(u,v,hit.road)-.291
    ground=mix(ground,Math.min(low,ground),smooth(-5.912,-.53,entry)*smooth(.036,1.335,roadEdge))
  }
  return ground
}

// A run crosses the centre twice on each lap, in opposite directions.
// Race progress stays attached to the most recent section of the slalom.
export const millCourse:Knot[]=[]
function point(u:number,v:number){
  const p=timberPoint(u,v)
  millCourse.push([p.x,p.z,y])
}
export const millStart=21
point(millStart,22)
for(let lap=0;lap<2;lap++){
  point(30,22)
  for(let i=0;i<=24;i++){
    const r=Math.PI*i/24
    point(38+17*Math.sin(r),39-17*Math.cos(r))
  }
  point(32,56)
  for(let i=0;i<=24;i++){
    const t=i/24
    point(28-48.7*t,56-34*t*t*(3-2*t))
  }
  for(let i=0;i<=24;i++){
    const r=Math.PI*i/24
    point(-25-17*Math.sin(r),39-17*Math.cos(r))
  }
  point(-20.7,56)
  for(let i=1;i<=20;i++){
    const t=i/20
    point(-20.7+41.7*t,56-34*t*t*(3-2*t))
  }
}
