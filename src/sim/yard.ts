import {parkingContact} from './parking-road'
import {millContact,millCourse} from './timber'
import {lookoutContact} from './lookout'
import {meetBoundary} from './meet'
import { clamp } from './math'
import { apron, main, nanase, nearest, type Contact } from './roads'
import { station,stationBoundary } from './station'

export const yard={left:867,right:1125,front:747,rear:909,mouth:728.1,gateLeft:978,gateRight:1014,center:996}
const {left,right,front,rear,mouth,gateLeft,gateRight,center}=yard
// Counter-clockwise along the inside face of the tire walls, beginning at
// the opening in Dock Road. Rendering and collision share these segments.
export const limitLines=[
  [left,front,gateLeft,front],[gateLeft,front,gateLeft,mouth],[gateLeft,mouth,left,mouth],
  [right,mouth,gateRight,mouth],[gateRight,mouth,gateRight,front],[gateRight,front,right,front],
  [right,front,right,rear],[right,rear,left,rear],[left,rear,left,front]
]
export function onApron(x:number,z:number){
  return z>=front&&z<=rear&&x>=left&&x<=right||z>=mouth&&z<front&&x>=gateLeft&&x<=gateRight
}

export function yardBoundary(x:number,z:number){
  if(x<left-5||x>right+5||z<mouth-5||z>rear+5)return null
  if(z<front-5&&(x<gateLeft-6||x>gateRight+6))return null
  let d2=Infinity,nx=0,nz=0
  for(const [x0,z0,x1,z1] of limitLines){
    const dx=x-clamp(x,Math.min(x0,x1),Math.max(x0,x1))
    const dz=z-clamp(z,Math.min(z0,z1),Math.max(z0,z1))
    const r2=dx*dx+dz*dz
    if(r2<d2){d2=r2;nx=dx;nz=dz}
  }
  if(d2<1e-10){
    nx=1;nz=0
    if(z===front||z===rear||z===mouth){nx=0;nz=z===front?1:-1}
    else if(x===right||x===gateRight)nx=-1
    return {nx,nz,clearance:0}
  }
  const clearance=Math.sqrt(d2)*(z<mouth||onApron(x,z)?1:-1)
  return {nx:nx/clearance,nz:nz/clearance,clearance}
}
export function surfaceAt(x:number,z:number,level?:number):Contact|null{
  if(x>1731&&z>475){
    const floor=parkingContact(x,z,level)
    if(floor)return floor
  }
  const landing=lookoutContact(x,z)
  if(landing)return landing
  const timber=millContact(x,z,nanase)
  if(timber)return timber
  const box=stationBoundary(x,z)
  if(box){
    const p=main.at(station.s+x-station.x)
    return {...p,road:main,d:z-p.z,offset:z-p.z,i:Math.floor(p.s/2.6),edge:1.5-box.clearance}
  }
  const meet=meetBoundary(x,z,level)
  if(meet){
    const hit=nearest(x,z,undefined,12)
    if(hit)hit.edge=1.5-meet.clearance
    return hit
  }
  const limit=yardBoundary(x,z)
  if(!limit)return nearest(x,z,undefined,level)
  const p=apron.at(z-720)
  return {...p,road:apron,offset:center-x,i:Math.floor(p.s/2.56),d:Math.hypot(x-p.x,z-p.z),edge:1.5-limit.clearance}
}

import { Road,Route,type Knot } from './roads'
import { TAU } from './math'
// Two tangent circles. A short lead-in lets the driver build speed. Only the
// local section of the path is eligible when crossing the centre line again.
const eight:Knot[]=[[996,759],[996,788],[996,816]]
for(const side of [1,-1])for(let i=side===1?0:1;i<=48;i++){
  const a=TAU*i/48
  eight.push([996+side*53*(1-Math.cos(a)),828+53*Math.sin(a)])
}
eight.push([996,849],[996,889])
export const figureEight=new Route([[new Road('figure8','apron',13.1,eight)]])
export const millRun=new Route([[new Road('millTrial','apron',11.7,millCourse)]])
