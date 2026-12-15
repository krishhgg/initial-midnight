import {Vehicle, idle, stepTime as dt} from '../src/sim/dynamics'
import {cars} from '../src/sim/cars'
import {pass} from '../src/sim/roads'
const results=[]
const trace=process.env.TRACE
for(const model of cars){
 if(trace&&trace!==model.id)continue
 for(const wet of [0,1]){
  const v=new Vehicle(model)
  v.manual=true
  v.place(pass.at(5),12);v.gear=2
  for(let n=0;n<120;n++)v.step({...idle,throttle:1,clutch:1},wet,dt,true)
  let peak=0,front=0
  for(let n=0;n<45;n++){
    v.step({...idle,throttle:1},wet,dt,true)
    peak=Math.max(peak,v.wheelSpeed[3]*model.radius-v.u)
    front=Math.max(front,v.wheelSpeed[0]*model.radius-v.u)
    if(trace&&!(n%2))console.log(n,'kick',[v.u,v.rpm,v.clutch,v.clutchImpulse,v.limiter,v.longitudinalSlip[0],v.longitudinalSlip[3],v.tireFx[0],v.tireFx[3]].map(n=>n.toFixed(2)).join(' '))
  }
  v.manual=false;v.place(pass.at(2))
  let accel=0,spin=0
  while(v.kmh<100&&accel<15){
    v.step({...idle,throttle:1},wet,dt,true)
    accel+=dt
    spin=Math.max(spin,v.longitudinalSlip[3])
  }
  const top=v.distance
  let lock=0,cycles=0
  for(let n=0;n<1850&&v.kmh>1;n++){
    const releasing=v.brakePressure[0]<1
    v.step({...idle,brake:1},wet,dt,true)
    if(v.u>4)lock=Math.max(lock,...v.longitudinalSlip.map(s=>-s))
    if(v.brakePressure[0]<1&&!releasing)cycles++
    if(trace&&!(n%12))console.log(n,'brake',[v.u,v.ax,v.brakePressure[0],v.longitudinalSlip[0],v.longitudinalSlip[3],v.tireFx[0],v.tireFx[3]].map(n=>n.toFixed(2)).join(' '))
  }
  const stopping=v.distance-top
  v.place(pass.at(2),17.4)
  let angle=0,duration=0,spins=0
  for(let n=0;n<960;n++){
    v.step({...idle,throttle:n<80?.23:1,handbrake:n>=30&&n<75?1:0,steer:1},wet,dt,true)
    if(v.isDrifting)duration+=dt
    if(v.u<0)spins++
    angle=Math.max(angle,Math.abs(v.slip)*57.296)
    if(trace&&!(n%24))console.log(n,'drift',[v.kmh,v.rpm,v.slip*57.29,v.yaw,v.steer,v.spin,v.longitudinalSlip[0],v.longitudinalSlip[3],v.tireFx[0],v.tireFx[3]].map(n=>n.toFixed(2)).join(' '))
  }
  const fix=(x:number)=>+x.toFixed(2)
  results.push({car:model.id,wet,front:fix(front),rear:fix(peak),accel:fix(accel),spin:fix(spin),stopping:fix(stopping),lock:fix(lock),cycles,slide:fix(duration),max:fix(angle),spins})
 }
}
console.table(results)
