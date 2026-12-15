import {Vehicle, idle, stepTime as dt} from '../src/sim/dynamics'
import {cars} from '../src/sim/cars'
import {pass} from '../src/sim/roads'
for(const spec of cars){
 const values=[]
 for(const wet of [0,1])for(const throttle of [.74,.91,1]){
   const v=new Vehicle(spec);v.place(pass.at(0),17.4)
   let angle=0,kmh=0,max=0,duration=0,yaw=0,spin=0,initial=0
   for(let i=0;i<900;i++){
     v.step({...idle,throttle:i<80?.23:throttle,handbrake:i>=30&&i<75?1:0,steer:1},wet,dt,true)
     if(i<135)initial=Math.max(initial,-v.slip*57.296)
     if(i>=135&&i<735){
       angle-=v.slip*57.296/600
       max=Math.max(-v.slip*57.296,max)
       kmh+=v.kmh/600
       yaw+=v.yaw*57.296/600
       if(v.u<0)spin++
       if(v.isDrifting)duration+=dt
     }
   }
   values.push(Math.round(angle)+'°/'+Math.round(max)+'°/'+Math.round(yaw)+'°s/'+Math.round(kmh)+'/'+duration.toFixed(1)+(spin?'!':''))
 }
 console.log(spec.id,values.join('  '))
}
