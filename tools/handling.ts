import {cars} from '../src/sim/cars'
import {Vehicle, idle,stepTime as dt} from '../src/sim/dynamics'
import {pass} from '../src/sim/roads'
for (const car of cars){
 const carState=new Vehicle(car)
 carState.place(pass.at(0))
 let n=0
 while(carState.kmh<100 && n<2400){carState.step({...idle,throttle:1},0,dt,true);n++}
 const start=carState.distance
 while(carState.kmh>1 && carState.distance-start<150)carState.step({...idle,brake:1},0,dt,true)
 carState.place(pass.at(0),19)
 let slides=0,spin=0
 const trace=[]
 for(let i=0;i<480;i++){
   carState.step({...idle,throttle:i<120?.22:.67,steer:i<160?1:0,handbrake:i>=32 && i<92?1:0},0,dt,true)
   if(carState.isDrifting)slides++
   if(Math.abs(carState.slip)>Math.PI*.5)spin++
   if(i%40===39)trace.push([carState.kmh,carState.slip*57.3,carState.yaw*57.3,carState.steer*57.3].map(Math.round).join('/'))
 }
 console.log(car.id,(n*dt).toFixed(2),'slide',(slides*dt).toFixed(2),'spin',spin,trace.join(' '))
}
