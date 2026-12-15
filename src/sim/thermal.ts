import type { Vehicle } from './dynamics'
import {clamp, smooth} from './math'

// Two thermal masses per tire. Cold pressures are gauge pressures at
// 20 °C. Use absolute pressure and temperature for the trapped gas.
export function pressureAt(kPa:number,temperature:number){
  return (kPa+101.325)*(temperature+273.15)/293.15-101.325
}
export function tirePressure(v:Vehicle,i:number){
  return pressureAt(i<2?v.setup.front:v.setup.rear,v.carcass[i])
}

export function rubberGrip(tread:number,kPa:number,front:boolean){
  const heat=1-.13*smooth(82,145,tread)-.063*(1-smooth(4,34,tread))
  const offset=kPa-(front?241:236)
  const load=1-.000024*Math.max(0,Math.abs(offset)-15)**2
  return heat*clamp(load,.78,1)
}

export function tireHeat(v:Vehicle,i:number,shear:number,flex:number,wet:number,dt:number,spray=0){
  const tread=v.tread[i],carcass=v.carcass[i]
  const air=21-4*wet-.017*Math.max(0,v.y-95)
  const road=air+5.7*(1-wet)
  const toCore=62*(tread-carcass)
  const toAir=(tread-air)*(7.6+.476*v.speed+wet*(21+.99*v.speed)+spray*(35+2.42*v.speed))
  const toRoad=(tread-road)*(5.61+wet*11.6)
  const toWheel=(carcass-air)*(8.5+.27*v.speed)
  const fromBrake=(v.discCelsius[i]-carcass)*1.23
  const widthScale=clamp(v.spec.mass/1310,.78,1.16)
  v.tread[i]=clamp(tread+dt*(shear*.463-toCore-toAir-toRoad)/(1890*widthScale),-4,196)
  v.carcass[i]=clamp(carcass+dt*(toCore+flex*.819+fromBrake-toWheel)/(7290*widthScale),-4,132)
}
