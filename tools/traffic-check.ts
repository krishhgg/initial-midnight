import { Traffic, Motorist, Lane } from '../src/sim/traffic'
import { Vehicle, stepTime, idle } from '../src/sim/dynamics'
import { cars } from '../src/sim/cars'
import { main, coast, Route } from '../src/sim/roads'
import { distance } from '../src/sim/math'
const player=new Vehicle(cars[0]),lane=new Lane(new Route([[main],[coast]]),1),traffic=new Traffic()
player.place(lane.at(371));traffic.reset(player,2)
const type=traffic.cars[0].spec
for(const s of [313,273,220]){
 const m=new Motorist(lane,s,type,'#ffffff',14)
 let min=Number.POSITIVE_INFINITY,contacts=0
 for(let i=0;i<22/stepTime;i++){
   m.tick(.3,player,[m],stepTime)
   min=Math.min(min,distance(m.vehicle,player))
   if(m.vehicle.impact>0)contacts++
 }
 console.log(s,m.s,m.vehicle.speed,min,contacts)
}
traffic.reset(player,2)
let impacts=0,remote=0
for(let i=0;i<45/stepTime;i++){
  const before=player.impactCooldown
  player.step(idle,0)
  traffic.tick(player,0)
  for(const m of traffic.cars)if(!m.remote&&m.vehicle.impact>=1.2)remote++
  if(player.impactCooldown>before)impacts++
}
console.log({impacts,remote,playerX:player.x})
