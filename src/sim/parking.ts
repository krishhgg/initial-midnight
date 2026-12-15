import {clamp,smooth} from './math'
import {boxContact,type Box} from './station'

// Bay Gate runs north across 36 equal spans. Align the opening to six
// spans of the kerb. Distance along a flight is measured in the XZ plane.
const street=1724, gate=1732.48, bay=93/36
const north=554-26*bay, z=507.5, radius=z-north
const half=3*bay, inner=radius-half, outer=radius+half
const west=1770,east=1851,edge=west-outer,right=east+outer
const front=z-outer, rear=z+outer, south=z+radius, slot=z-inner
const base=12,storey=4.8,stairs=5,top=base+storey*stairs
const lead=west-street,straight=east-west,turn=Math.PI*radius
const loop=(straight+turn)*2
const length=lead+loop*stairs-turn
const easing=10,grade=storey/(straight-easing)
const lip=.632
const canopyEnd=1788

export const parking={street,gate,west,east,edge,right,z,north,south,front,rear,slot,radius,inner,outer,half,
  base,storey,stairs,top,lead,straight,turn,loop,length,lip,canopyEnd}
export const deckName=(floor:number)=>floor===stairs?'RF':(1+floor)+'F'
export const deckY=(floor:number)=>base+storey*floor
export const flightStart=(i:number)=>lead+loop*i
export const parkingFloor=(s:number)=>clamp(Math.floor((s-lead-straight+loop)/loop),0,stairs)
export function levelAt(x:number,h:number,pz:number){
  const inclined=pz<=slot+lip*.5&&x>west&&x<east
  return clamp(Math.round((h-base-(inclined?rise(x):0))/storey),0,stairs)
}

// Integral of a cubic easing function. The surface and its first two
// derivatives join both landings without a kink.
function endCurve(t:number){
  const u=t/easing
  return grade*easing*u*u*u*(1-.5*u)
}
export function rise(x:number){
  if(x<=west)return 0
  if(x>=east)return storey
  if(x<west+easing)return endCurve(x-west)
  if(x>east-easing)return storey-endCurve(east-x)
  return grade*(x-west-.5*easing)
}
export const rampGrade=(x:number)=>grade*smooth(0,easing,Math.min(x-west,east-x))
export function onBlock(x:number,pz:number,pad=0){
  return x>=edge-pad&&x<=right+pad&&pz>=front-pad&&pz<=rear+pad
}

// A short canopy shields the turn at the foot of the open-air ramp.
// Rain, wipers, motor reverb and sky visibility use this same footprint.
export function parkingShade(x:number,y:number,pz:number){
  if(x<gate||x>right+1||pz<front-1||pz>rear+1||y>=top-.04)return 0
  const apron=Math.min(x-1736.5,edge-x+3,pz-front-.23,slot-.23-pz,16.12-y)
  const side=Math.min(x-edge+.6,right+.6-x,pz-front+.6,rear+.6-pz)
  const ramp=Math.min(slot+.27-pz,east-x)
  const shaft=ramp>0&&x>canopyEnd?Math.min(ramp,x-canopyEnd):0
  const ceiling=Math.min(top,top+rise(x)-storey)
  const opening=smooth(0,1.25,shaft)*smooth(ceiling-2.81,ceiling-1.112,y)
  return Math.max(smooth(0,2.15,apron),smooth(-.04,1.02,top-y)*smooth(0,1.791,side)*(1-opening))
}
export const floorSign=(s:number)=>deckName(parkingFloor(s))
export const entryLimits:Box[]=[
  [gate,front-6,west,front],[gate,slot,west,slot+6]
]
// The roof is one open area, with two service islands behind the finish
// and a narrow parapet around the top of the ramp.
export const plantIslands:Box[]=[
  [edge,slot+lip,west-.276,slot+lip+8.866],
  [1761.342,slot+lip+8.866,1764.023,slot+lip+10.346],
  [edge,rear-10.654,edge+7.62,rear],
]
const roofPerimeter:Box[]= [
  [edge-5,front-4,edge,rear+4],[right,front-4,right+5,rear+4],
  [edge,front-5,right,front],[edge,rear,right,rear+5],
  ...plantIslands
]
// Use the car centre to choose the solid side of the narrow parapet.
// In a deep impact the front axle can already reach its opposite face.
const fromCourt:Box[]=[...roofPerimeter,[edge,front,west,slot+lip],[west,front,east+.77,slot+lip]]
const fromSlope:Box[]=[...roofPerimeter,[edge,slot,east+.77,slot+6]]
const fromEnd:Box[]=[...roofPerimeter,[edge,slot,east+.77,slot+lip]]
const MIN_HEIGHT=base+storey*.5
export function parkingBoundary(x:number,pz:number,h:number,cx=x,cz=pz){
  if(x<gate-1.45||x>right+3||pz<front-3||pz>rear+3)return
  if(h<MIN_HEIGHT&&x<=west){
    if(pz>slot+2.72||pz<front-2.72)return
    return boxContact(entryLimits,x,pz)
  }
  if(x<edge-3)return
  if(h>top-storey*.5&&(cz>=slot+lip*.5||cx>=east||h>top-storey+rise(cx)+storey*.5)){
    const limits=cx>east+.77?fromEnd:cz>=slot+lip*.5?fromCourt:fromSlope
    return boxContact(limits,x,pz)
  }
  // Offsets on bends follow the inner radius. The other side is the
  // rectangular crash rail around the perimeter of the building.
  let nx=0,nz=0,clearance=Infinity
  if(x-edge<clearance){nx=1;nz=0;clearance=x-edge}
  if(right-x<clearance){nx=-1;nz=0;clearance=right-x}
  if(pz-front<clearance){nx=0;nz=1;clearance=pz-front}
  if(rear-pz<clearance){nx=0;nz=-1;clearance=rear-pz}
  const dx=x-clamp(x,west,east),dz=pz-z
  const r=Math.hypot(dx,dz)
  if(r-inner<clearance){nx=r?dx/r:0;nz=r?dz/r:1;clearance=r-inner}
  return {nx,nz,clearance}
}
