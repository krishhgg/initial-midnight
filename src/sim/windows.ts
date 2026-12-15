import type {Vehicle} from './dynamics'
import {clamp} from './math'

export const windowStops=[
  {name:'Closed',drop:0},
  {name:'Vented',drop:.12},
  {name:'Halfway',drop:.5},
  {name:'Open',drop:1},
]

// Travel and velocity are measured in fractions of each car's own stroke.
// A direction change coasts to a stop before the regulator reverses.
export function windGlass(car:Pick<Vehicle,'windowTravel'|'windowRate'>,setting:number,dt:number){
  const target=windowStops[setting].drop
  const error=target-car.windowTravel
  if(!error&&!car.windowRate)return
  const acceleration=4.56
  const speed=Math.min(error>0?.537:.447,Math.sqrt(2*acceleration*Math.abs(error)))
  const rate=car.windowRate+clamp(Math.sign(error)*speed-car.windowRate,-acceleration*dt,acceleration*dt)
  const step=rate*dt
  if(step*error>=0&&Math.abs(step)>=Math.abs(error)){
    car.windowTravel=target
    car.windowRate=0
  }else{
    car.windowTravel=clamp(car.windowTravel+step)
    car.windowRate=car.windowTravel===0||car.windowTravel===1?0:rate
  }
}
