import {cars} from '../src/sim/cars'
import {Vehicle} from '../src/sim/dynamics'
import {events,Driver,resolveWalls} from '../src/sim/race'
import {angle} from '../src/sim/math'
const [co='5',w='0',p='.82',from='760',to='850',routeId='0']=process.argv.slice(2)
const car=new Vehicle(cars[+co])
const r=events[+routeId].route
car.place(r.at(0,1.7))
const ai=new Driver(r,car,+p)
console.log('s speed bend offset aim steer beta yaw cmd steer/brake/throttle')
for(let i=0;i<80000;i++){
 const cmd=ai.think(+w)
 car.step(cmd,+w)
 resolveWalls(car)
 if(i%24===0 && ai.s>= +from && ai.s< +to){
 const v=r.at(ai.s)
 console.log([ai.s,car.kmh,v.bend*1000,car.road!.offset,angle(car.a-v.a)*57.3,car.steer*57.3,car.slip*57.3,car.yaw*57.3,cmd.steer,cmd.brake,cmd.throttle].map(n=>n.toFixed(2)).join(' '))
 }
 if(ai.s>= +to || i>1000 && car.speed<.01)break
}
