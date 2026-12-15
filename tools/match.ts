import {cars} from '../src/sim/cars'
import {Vehicle,stepTime as dt} from '../src/sim/dynamics'
import {events,Driver,Race} from '../src/sim/race'
for(const event of events){
 if(event.mode!=='duel')continue
 for(const idx of [0,2,3,5,6])for(const wet of [0,1]){
 const car=new Vehicle(cars[idx])
 const race=new Race(event,car)
 const ai=new Driver(event.route,car,.85)
 ai.lateral=-1.75
 let hits=0,hits2=0
 for(let i=0;i<350/dt&&!race.outcome;i++){
  const start=car.impactCooldown,start2=race.driver!.vehicle.impactCooldown
  race.tick(ai.think(wet,race.driver!.vehicle),wet)
  if(car.impactCooldown>start)hits++
  if(race.driver!.vehicle.impactCooldown>start2)hits2++
 }
 console.log(event.title,car.spec.id,wet?'wet':'dry',race.outcome||'STUCK',race.elapsed.toFixed(),race.progress.toFixed(),race.driver!.s.toFixed(),'hits',hits,hits2)
 }
}
