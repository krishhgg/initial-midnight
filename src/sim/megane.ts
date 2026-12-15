import {mix,smooth} from './math'

// Fixed survey point at the apex of the former branch railway. The line
// crosses the road at right angles. U follows the rails, V points uphill.
export const megane={
  s:5001.25,x:-2942.158,z:-571.9972,y:141.60154,c:-.1218693434,t:-.9925461516,
  step:26.36,width:7.22,radius:10.69,deck:22.047
}

export function railAxes(x:number,z:number){
  const dx=x-megane.x,dz=z-megane.z
  return {u:megane.c*dx+megane.t*dz,v:megane.c*dz-megane.t*dx}
}
export function railPoint(u:number,v:number){
  return {x:megane.x+megane.c*u-megane.t*v,z:megane.z+megane.t*u+megane.c*v}
}

export function crossingCut(x:number,z:number,y:number){
  const {u,v}=railAxes(x,z)
  const a=Math.abs(u),b=Math.abs(v)
  if(a>158||a<10||b>64)return y
  // The brick vaults span the eroded gully. The stone abutments run
  // into a narrow ballast bed before the track vanishes under trees.
  const hi=megane.y+megane.deck
  const floor=megane.y+1.32+(a-29)*.092+.67*Math.cos(.32*u+.1*v)
  const hollow=smooth(9.8,32,a)*smooth(90,62,a)*smooth(44,12,b)
  const lower=mix(y,Math.min(y,floor),hollow)
  const slope=hi-.142+.076*Math.sin(v*.59)-Math.max(0,b-4.46)*.673
  const abut=mix(lower,slope,smooth(61.2,98.1,a)*smooth(153,104,a)*smooth(48,6,b))
  const run=Math.max(0,98.3-a)
  const grade=hi-.19-1.18*run-.7*Math.max(0,b-5)
  const shoulder=smooth(60,86,a)*smooth(158,104,a)*smooth(41,8,b)
  return mix(abut,Math.max(abut,grade),shoulder)
}

// The open arcade lets wind blow rain under the deck. The unbroken
// top slab still gives every tyre a short, partially dry strip.
export function archShade(x:number,y:number,z:number){
  if(Math.abs(x-megane.x)>22||Math.abs(z-megane.z)>99||y>megane.y+21.91)return 0
  const {u,v}=railAxes(x,z)
  const inset=Math.min(megane.step*3.5-Math.abs(u),megane.width*.5-Math.abs(v))
  return .378*smooth(-.35,3.81,inset)
}

// Keep trees off the foundations. A low fan-shaped meadow opens up
// the silhouette for drivers approaching from either side of the pass.
export function railClearing(x:number,z:number){
  if(Math.abs(x+2942)>138||Math.abs(z+572)>137)return false
  const {u,v}=railAxes(x,z)
  const near=Math.abs(v)
  const apron=Math.max(0,1-near/127)
  return Math.abs(u)<122&&near<9.36||near<120&&Math.abs(u)<7.52+57.5*(apron**1.732)+4.1*Math.cos(.103*v+.051*u)
}
