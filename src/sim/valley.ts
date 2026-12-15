import { clamp, mix, noise, smooth, wrap } from './math'

// Coordinates along and across a contour. A retaining bank carries water
// from each field to the one immediately below it.
export const furrow=(x:number,z:number)=>z+.465*(x+1610)+16*Math.sin(.011*x)+4*Math.sin(.028*x+.612)
export const terraceWidth=41
export const terraceRun=78
export const plotX=(x:number,z:number)=>x-.167*z
export function field(x:number,z:number){
  if(x> -1075||x< -2260||z< -310||z>765)return 0
  const ridge=noise(x*.008,z*.005)
  const head=-236+221*smooth(-1998,-1284,x)+100*(ridge-.498)
  const lower=705-54*Math.sin(x*.016)
  const side=smooth(-2260,-2082,x)*smooth(-1075,-1254,x)
  return side*smooth(head-64,head+95,z)*smooth(lower+53,lower-127,z)
}
export function treads(x:number,z:number){
  const row=furrow(x,z)/terraceWidth
  const cross=wrap(plotX(x,z),terraceRun)
  const levee=smooth(2.45,.2,Math.min(cross,terraceRun-cross))
  const level=Math.floor(row)+smooth(.849,1.012,row%1<0?row%1+1:row%1)
  return 52.31-1.926*level+levee*.172
}
export const railHead=76.8
export const westPortal=-2154,eastPortal=-1178
export function railZ(x:number){
  const u=x+1610
  return 130-.523*u+.00022*u*u-42*Math.sin(.006*u)
}
export function railClearance(x:number,z:number){
  if(x<westPortal-76||x>eastPortal+76)return Infinity
  return Math.abs(z-railZ(x))
}
// The grade rises to a rock cut at each end of the viaduct. Leave a
// shoulder around each bore so no part of the train emerges on the ridge.
export function railCut(x:number,z:number,ground:number){
  const d=railClearance(x,z)
  if(d>63)return ground
  const end=Math.min(x-westPortal,eastPortal-x)
  const wing=clamp(d-6,0,40)
  const crown=railHead+11+wing*.237+noise(x*.1,z*.06)*4.8
  const base=railHead-5.1+.15*wing
  const profile=mix(crown,base,smooth(-10.2,-1,end+wing*.47))
  const grade=end>=0?Math.min(base,ground):profile
  const shoulder=smooth(57,7,d)
  const trench=mix(grade,ground,smooth(0,55,end))
  return mix(ground,trench,shoulder)
}
