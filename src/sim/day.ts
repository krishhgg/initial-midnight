import { Vector3 } from 'three'
import { angle, clamp, mix, smooth, TAU, wrap } from './math'
import type {Weather} from './weather'

export const solarCycle=7
export const startMinute=16*60+45
export const dayLength=1440
export type Orbit={sun:Vector3,moon:Vector3,weight:number,rotation:number}

// One real second advances the clock by a minute. The pass sits at 36.4
// degrees north. In the world, east is +X and north is -Z. Use local solar
// time on a fictional October day, so the route repeats across midnight.
const latitude=36.4*Math.PI/180,declination=-.0812
const sin=Math.sin(latitude),cos=Math.cos(latitude)
function direction(hour:number,declination:number){
  const x=Math.cos(declination)
  const y=x*Math.cos(hour)
  const z=Math.sin(declination)
  return new Vector3(-x*Math.sin(hour),cos*y+sin*z,sin*y-cos*z)
}
export function clockFace(minutes:number){
  const t=Math.floor(wrap(minutes+.000001,dayLength))
  return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
}
export function orbit(minutes:number):Orbit{
  const rotation=(minutes/dayLength-.5)*TAU
  return {rotation,sun:direction(rotation,declination),moon:direction(rotation+Math.PI-.052,.107),weight:1}
}

function moisture(minutes:number,night:number){
  const mist=.013+.687*smooth(221,377,minutes)*smooth(498,386,minutes)
  const dew=.131+.097*night+.147*mist
  const wet=mix(dew,1,smooth(800,859,minutes)*smooth(1096,884,minutes))
  return {mist,wet}
}
// Time trial par reflects how much of the drive takes place in the wet,
// including the drying period after the shower.
export function averageWetness(start:number,seconds:number){
  const n=Math.max(1,Math.ceil(seconds/9))
  let total=0
  for(let i=0;i<n;i++){
    const t=wrap(start+(i+.5)*seconds/n,dayLength)
    const h=orbit(t).sun.y
    total+=moisture(t,smooth(.123,-.169,h)).wet
  }
  return total/n
}
export function daylight(minutes:number):Weather{
  const track=orbit(minutes)
  const sun=track.sun,moon=track.moon,h=sun.y
  const night=smooth(.123,-.169,h)
  const noon=smooth(.007,.638,h)
  const twilight=smooth(-.19,-.021,h)*(1-smooth(.046,.389,h))
  const blue=smooth(-.202,-.042,h)*(1-smooth(-.031,.12,h))
  const {wet,mist}=moisture(minutes,night)
  // A short shower crosses the region in early afternoon. Asphalt dries
  // more slowly than the rain tapers off. Dew returns before sunrise.
  const rain=smooth(799,833,minutes)*smooth(895,866,minutes)
  const cloud=smooth(733,831,minutes)*smooth(953,867,minutes)
  const haze=.458+.294*twilight+.379*night+mist*.633+1.18*cloud
  const dusk=twilight*(.836-.74*cloud)
  // Transfer the shadow camera to the moon through the interval with the
  // least direct light. Keep both visible bodies on their own orbits.
  const exchange=smooth(-.014,-.116,h)
  const azimuth=Math.atan2(sun.x,sun.z)
  const heading=azimuth+angle(Math.atan2(moon.x,moon.z)-azimuth)*exchange
  const y=Math.max(.064,mix(h,moon.y,exchange))
  const r=Math.sqrt(1-y*y)
  const key=new Vector3(Math.sin(heading)*r,y,Math.cos(heading)*r)
  const mass=1/Math.sqrt(Math.max(.0,h)**2+.00337)
  const keyColor=new Vector3(1.13*Math.exp(-.073*mass),1.112*Math.exp(-.13*mass),1.06*Math.exp(-.208*mass))
  keyColor.lerp(new Vector3(.48,.656,1.023),exchange).lerp(new Vector3(.796,.807,.886),cloud*.787)
  const solar=smooth(-.016,.073,h)*(4.55+.173*noon)*(1-.89*cloud)
  const lunar=.197*smooth(-.107,-.193,h)*smooth(-.063,.29,moon.y)
  const day=smooth(-.094,.214,h)
  const horizon=new Vector3(.078,.088,.138).lerp(new Vector3(.996,1.304,1.675),day)
    .lerp(new Vector3(1.809,.85,.572),twilight*.71)
    .lerp(new Vector3(.807,.395,.395),blue*.643)
    .lerp(new Vector3(.394,.487,.574),cloud)
  const zenith=new Vector3(.0023,.0063,.028).lerp(new Vector3(.033,.167,.52),day)
    .lerp(new Vector3(.091,.14,.237),cloud)
  const ambient=new Vector3(.059,.087,.147).lerp(new Vector3(.237,.29,.399),day)
    .lerp(new Vector3(.324,.396,.522),noon)
    .lerp(new Vector3(.178,.175,.26),.516*twilight)
    .lerp(new Vector3(.293,.359,.424),cloud)
  return {orbit:track,sun:key,night,wet,mist,rain,haze,dusk,
    strength:solar+lunar,sunlight:keyColor,horizon,zenith,ambient,
    exposure:mix(1.046,1.902,clamp(.917*night+.209*blue+.151*twilight+.183*cloud))}
}
