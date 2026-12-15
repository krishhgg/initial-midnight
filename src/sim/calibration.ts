import {clamp,smooth} from './math'
import {stripContact} from './rumble'
import type {Vehicle} from './dynamics'

export const baseline={deadzone:12,curve:30,trigger:0,turn:60,vibration:70}
export type Calibration=typeof baseline
export type Adjustment=keyof Calibration
export const inputFields:[Adjustment,string,number,number,string][]=[
  ['deadzone','Stick dead zone',36,1,'Increase until the steering rests at zero with the stick released.'],
  ['curve','Steering curve',90,5,'Higher values give finer control near the center of the stick.'],
  ['trigger','Trigger dead zone',32,1,'Remove unwanted throttle and brake pressure when both triggers are released.'],
  ['turn','Key response',260,10,'Time from a key press to full steering input. The rack still responds to speed.'],
  ['vibration','Vibration',100,5,'Adjust the strength of road, grip and impact feedback on supported controllers.'],
]
export function calibration(data?:unknown):Calibration{
  const value={...baseline}
  for(const [key,,limit] of inputFields){
    const n=(data as Partial<Calibration>|undefined)?.[key]
    if(typeof n==='number'&&Number.isFinite(n))value[key]=clamp(Math.round(n),0,limit)
  }
  return value
}
export function stick(n:number,deadzone=12,curve=0){
  const value=clamp((Math.abs(n)*100-deadzone)/(100-deadzone))
  return value===0?0:Math.sign(n)*value*(1-curve*.01*(1-value))
}
export function keyboard(axis:number,target:number,ms:number,dt:number){
  if(!ms)return target
  const rate=1000/ms*(target===0||target*axis<0?1.69:1)
  return axis+clamp(target-axis,-dt*rate,dt*rate)
}

// The heavy motor conveys load. Shorter pulses on the lighter motor
// make a locked front wheel feel different from a slide at the rear.
export class Feedback {
  private quiet=0
  private impact=0
  private water=0
  private grip=0
  private bumps=0
  private brake=0
  update(v:Vehicle,dt:number){
    this.quiet-=dt
    const crash=v.impactCooldown>this.impact
    this.impact=v.impactCooldown
    const shock=clamp(v.impact*.083)
    if(crash&&shock>.051){
      this.quiet=.151
      return {strong:shock,weak:shock*.755,ms:148}
    }
    this.water=Math.max(this.water,v.splashLeft,v.splashRight)
    this.brake=Math.max(this.brake,v.braking*(1-Math.min(v.brakePressure[0],v.brakePressure[1])))
    const side=smooth(.057,.45,Math.abs(v.slip))
    this.grip=Math.max(this.grip,v.spin*.76,side*.76,v.hand*.91)
    const r=v.road
    this.bumps=Math.max(this.bumps,Math.min(.91,stripContact(v)*54))
    if(r&&!r.road.urban)this.bumps=Math.max(this.bumps,smooth(-.94,.1,r.edge)*.438)
    const moving=smooth(3,13,v.speed)
    const weak=moving*(this.grip*.273+this.bumps*.517+this.water*.274+this.brake*.517)
    const strong=moving*(this.grip*.136+this.bumps*.327+this.water*.096+this.brake*.225)
    if(this.quiet>0)return
    this.water=this.brake=this.grip=this.bumps=0
    if(weak<.067)return
    this.quiet=.078
    return {strong,weak,ms:64}
  }
}
