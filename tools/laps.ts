import {cars} from '../src/sim/cars'
import {Vehicle,stepTime as dt} from '../src/sim/dynamics'
import {events,Driver,resolveWalls} from '../src/sim/race'
import {distance} from '../src/sim/math'
for(const event of events){
 if(event.mode==='drift')continue
 const route=event.route
 for(const wet of [0,1]){
 const car=new Vehicle(cars[event.opponent])
 car.place(route.at(0,1.7))
 const ai=new Driver(route,car,.82)
 let n=0,impacts=0,maxOffset=0
 while(n<route.length*12 && ai.s<route.length-1){
  const cmd=ai.think(wet)
  car.step(cmd,wet)
  const prev=car.impactCooldown
  resolveWalls(car)
  if(car.impactCooldown>prev && impacts++<3) console.log('impact',ai.s.toFixed(), 'at',car.kmh.toFixed(),'km/h',car.impact.toFixed(1))
  maxOffset=Math.max(maxOffset,distance(car,route.at(ai.s)))
  n++
 }
 console.log(event.title,wet?'wet':'dry',(n*dt).toFixed(1),ai.s.toFixed(),'/'+route.length.toFixed(),'max offset',maxOffset.toFixed(2),'hits',impacts,'last',car.x.toFixed(),car.z.toFixed(),car.kmh.toFixed())
 }
}
