import {boxContact,type Box} from './station'
import {Road,tsubaki,type Contact} from './roads'
import {inVillage,villageLimits} from './cove'

const s=1274
const origin=tsubaki.at(s)
const {x,z,y}=origin
const a=Math.PI*.5-origin.a, c=Math.cos(a),t=Math.sin(a)
export const overlookPoint=(u:number,v:number)=>({x:x+c*u+t*v,z:z-t*u+c*v})
export const overlookAxes=(px:number,pz:number)=>({u:c*(px-x)-t*(pz-z),v:t*(px-x)+c*(pz-z)})
const index=(at:number)=>tsubaki.points.findIndex(p=>p.s>=at)
const first=index(1248),last=index(1305)
const entry=index(1263),exit=index(1284)
function section(i:number,d:number){
  const q=tsubaki.at(tsubaki.points[i].s,d)
  return overlookAxes(q.x,q.z)
}
const inlet=tsubaki.width*.5+.41
const left=section(entry,inlet),right=section(exit,inlet)
const west=section(first,villageLimits.wharf).u,east=section(last,villageLimits.wharf).u
const front=14.39,rear=56.12
const gateL=left.u,gateR=right.u
const gateEdge=Math.min(left.v,right.v)
export const overlook={s,x,z,y,a,c,t,west,east,first,last,front,rear,entry,exit,gateL,gateR,gateEdge}
export const rampStation=(i:number)=>i>=entry&&i<exit

// This access line belongs to the navigation graph. The barrier and
// tire contacts cover the full parking surface on either side of it.
export const lookout=new Road('lookout','tsubaki',gateR-gateL,[0,14,24,49].map(v=>{
  const p=overlookPoint(0,v)
  return [p.x,p.z,y]
}))
export const lookoutIsles:Box[]=[
  [west,front,-14.863,25.74],
  [23.41,front,east,21.423],
  [west,42.315,-21.571,rear],
  [26.05,43.42,east,rear],
]
const walls:Box[]=[
  [west-6,front-1,west,rear+5],[east,front-1,east+6,rear+5],[west-5,rear,east+5,rear+5],
  [west-4,front-2.6,gateL,front],[gateR,front-2.6,east+4,front],
  [gateL-6,gateEdge,gateL,front],[gateR,gateEdge,gateR+6,front],...lookoutIsles,
]
function near(px:number,pz:number){return px> -1266&&px< -1162&&pz>791&&pz<893}
export function onLookout(px:number,pz:number){
  if(!near(px,pz))return false
  const {u,v}=overlookAxes(px,pz)
  return v>=gateEdge&&v<=rear&&(v<front?u>=gateL&&u<=gateR:u>=west&&u<=east)
}
export function lookoutBoundary(px:number,pz:number){
  if(!near(px,pz))return
  const {u,v}=overlookAxes(px,pz)
  if(v<gateEdge-1.367||v>rear+2.324||u<west-2.58||u>east+2.58)return
  if(v<front-2.78&&(u<gateL-2.21||u>gateR+2.21))return
  const b=boxContact(walls,u,v)
  return {u,v,clearance:b.clearance,nx:b.nx*c+b.nz*t,nz:b.nz*c-b.nx*t}
}
export function lookoutContact(px:number,pz:number):Contact|null{
  const wall=lookoutBoundary(px,pz)
  if(!wall||wall.v<gateEdge-.176)return null
  const q=lookout.at(wall.v)
  return {...q,road:lookout,d:Math.abs(wall.u),offset:-wall.u,edge:1.5-wall.clearance,
    i:Math.max(0,Math.min(lookout.points.length-2,Math.floor(q.s/2.58)))}
}
export function barrier(p:Contact){
  if(p.road===tsubaki&&inVillage(p.s))return .41
  return p.road.urban?1.5:.87
}
