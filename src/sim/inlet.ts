import {clamp,smooth,wrap} from './math'
export const farLanding=2846
export const nearLanding=2092
export const maruZ=-397
export const prow=37.435
const castOff=26
const cruise=10.7
const length=farLanding-nearLanding-prow*2
const dwell=20.5
const crossing=length/cruise+castOff
export const ferryPeriod=(crossing+dwell)*2

// The hull is double ended. No turn is needed to swap berths.
export function sail(seconds:number){
  const t=wrap(seconds+57.14,ferryPeriod)
  const dir=t<ferryPeriod*.5?1:-1
  const u=t%(ferryPeriod*.5)
  const a=clamp(Math.min(u,crossing-u)/castOff)
  const s=.5*castOff*cruise*a*a
  const d=u<castOff?s:u>crossing-castOff?length-s:cruise*(u-.5*castOff)
  const x=dir>0?nearLanding+prow+d:farLanding-prow-d
  const speed=a*cruise*dir
  const heave=.091*Math.sin(t*1.55)*(.41+.59*a)
  const pitch=.0036*Math.sin(t*1.722-.417)*a+.017*dir*Math.sin(Math.PI*u/crossing)*a
  const list=.009*Math.cos(t*.934)*a
  const boarding=smooth(crossing+2.2,crossing+6,u)*smooth(crossing+dwell-1.714,crossing+dwell-5.43,u)
  const wake=smooth(0,castOff,u)*smooth(crossing+11.4,crossing-8,u)
  const whistle=smooth(2,3.25,u)*smooth(5.51,4.39,u)
  return {x,z:maruZ,speed,dir,heave,pitch,list,wake,whistle,boarding}
}

// Retarded time matters at this distance. One refinement handles the
// movement of the ferry between the horn blast and its arrival at the road.
export function harborSound(listener:{x:number,z:number,y:number,a:number,vx:number,vz:number},seconds:number){
  if(listener.x<1520||Math.abs(listener.z-maruZ)>658)return null
  const point=sail(seconds)
  const rough=Math.hypot(point.x-listener.x,point.z-listener.z,listener.y-18)
  if(rough>674)return null
  const source=sail(seconds-rough/343)
  const dx=source.x-listener.x,dz=source.z-listener.z
  const d=Math.max(1,Math.hypot(dx,dz,listener.y-18))
  const range=(1-smooth(328,656,d))/(1+d*.0089)
  const speed=(dx*(source.speed-listener.vx)-dz*listener.vz)/d
  const pan=(Math.cos(listener.a)*dx+Math.sin(listener.a)*dz)/d
  return {volume:range*(.168+Math.abs(source.speed)*.077),horn:source.whistle*range,pitch:clamp(343/(343+speed),.711,1.366),pan}
}
