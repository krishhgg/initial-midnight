import { Vector3 } from 'three'
import { clamp, mix, smooth, wrap } from './math'
import { daylight, solarCycle, startMinute, dayLength, clockFace, type Orbit } from './day'

export const forecasts=['After rain','Clear','Rainstorm','Night','Changing skies','Dawn fog','Blue hour','Day cycle']
export type Weather = {
  orbit?:Orbit,
  mist:number, wet:number, rain:number, haze:number, dusk:number, night:number, strength:number, exposure:number,
  sun:Vector3, sunlight:Vector3, horizon:Vector3, zenith:Vector3, ambient:Vector3,
}
const V=(x:number,y:number,z:number)=>new Vector3(x,y,z)
export const skies:Weather[]=[
  {mist:.041,wet:.57,rain:0,haze:.55,dusk:.81,night:.056,strength:4.43,exposure:1.096,
    sun:V(.48,.298,.859).normalize(),sunlight:V(1.137,.72,.391),horizon:V(1.452,1.129,.897),zenith:V(.042,.193,.384),ambient:V(.212,.263,.351)},
  {mist:0,wet:0,rain:0,haze:.541,dusk:0,night:0,strength:4.37,exposure:1.053,
    sun:V(.538,.81,-.169).normalize(),sunlight:V(1,.934,.794),horizon:V(.957,1.269,1.648),zenith:V(.057,.225,.63),ambient:V(.318,.397,.529)},
  {mist:.153,wet:1,rain:1,haze:1.874,dusk:0,night:.194,strength:.427,exposure:1.21,
    sun:V(-.267,.565,.39).normalize(),sunlight:V(.787,.798,.886),horizon:V(.373,.482,.586),zenith:V(.092,.158,.227),ambient:V(.29,.355,.417)},
  {mist:.038,wet:.726,rain:0,haze:.884,dusk:0,night:1,strength:.197,exposure:1.86,
    sun:V(-.517,.652,.45).normalize(),sunlight:V(.411,.619,.916),horizon:V(.133,.12,.17),zenith:V(.003,.009,.035),ambient:V(.071,.098,.159)},
  {mist:1,wet:.215,rain:0,haze:1.23,dusk:.586,night:.147,strength:2.81,exposure:1.082,
    sun:V(.936,.208,.431).normalize(),sunlight:V(1.152,.787,.59),horizon:V(1.236,1.174,1.247),zenith:V(.147,.28,.497),ambient:V(.267,.336,.425)},
  {mist:.096,wet:.046,rain:0,haze:.663,dusk:.949,night:.623,strength:.713,exposure:1.542,
    sun:V(.918,.151,-.246).normalize(),sunlight:V(1.286,.393,.178),horizon:V(1.37,.476,.363),zenith:V(.071,.056,.225),ambient:V(.136,.157,.253)}
]
export function blendSky(a:Weather,b:Weather,t:number):Weather{
  const moving=b.orbit??a.orbit
  const orbit=moving?{...moving,weight:mix(a.orbit?.weight??0,b.orbit?.weight??0,t)}:undefined
  return {orbit,mist:mix(a.mist,b.mist,t),wet:mix(a.wet,b.wet,t),rain:mix(a.rain,b.rain,t),haze:mix(a.haze,b.haze,t),night:mix(a.night,b.night,t),dusk:mix(a.dusk,b.dusk,t),
    strength:mix(a.strength,b.strength,t),exposure:mix(a.exposure,b.exposure,t),sun:a.sun.clone().lerp(b.sun,t).normalize(),
    sunlight:a.sunlight.clone().lerp(b.sunlight,t),horizon:a.horizon.clone().lerp(b.horizon,t),zenith:a.zenith.clone().lerp(b.zenith,t),ambient:a.ambient.clone().lerp(b.ambient,t)}
}
export class Forecast {
  index=0
  clock=0
  start=startMinute
  mix=1
  current=skies[0]
  before=skies[0]
  get orbit(){return this.index===solarCycle}
  get dynamic(){return this.index===4||this.orbit}
  get minutes(){return wrap(this.start+this.clock,dayLength)}
  get timeOfDay(){return clockFace(this.minutes)}
  select(index:number,instant=false){
    this.index=wrap(index,forecasts.length)
    this.before=this.current
    this.clock=0;this.mix=instant?1:0
    this.step(0)
  }
  step(dt:number){
    this.clock+=dt
    this.mix=clamp(this.mix+dt*.477)
    let next=this.orbit?daylight(this.minutes):skies[this.index-(this.index>4?1:0)]
    if(this.index===4){
      const stages=[0,1,2,0,5,3,4]
      const n=Math.floor(this.clock/51)%stages.length
      const k=smooth(14,51,this.clock%51)
      next=blendSky(skies[stages[n]],skies[stages[(n+1)%stages.length]],k)
    }
    this.current=this.mix===1?next:blendSky(this.before,next,smooth(0,1,this.mix))
  }
}

// Thunder arrives after the cloud flash. Positions are in radians from
// south, distances in metres and the speed of sound in metres per second.
const storms=[
  [7.42,.21,1316],[29.61,-.982,2074],[44.83,2.85,988],[66.64,1.467,1547],[88.5,-2.023,2571]
]
export function squall(time:number,rain:number){
  let flash=0,bearing=0,peal=0
  if(rain>.27){
    const humidity=smooth(.27,.94,rain)
    const t=wrap(time,122)
    for(const [onset,a,range] of storms){
      const dt=t-onset
      if(dt<0||dt>20)continue
      const amplitude=humidity*1182/range
      bearing=a
      flash=amplitude*smooth(0,.064,dt)*Math.exp(-dt*4.621)
      const delay=dt-range/343
      if(delay>0){
        const tail=Math.exp(-delay*.573)
        const body=smooth(0,.079,delay)*Math.exp(-delay*3.38)
        const roll=.61+.174*Math.cos(delay*4.1)+.163*Math.sin(7.4*delay)
        peal=amplitude*(body+roll*tail*smooth(0,.42,delay))
      }
    }
  }
  return {flash,bearing,peal}
}
