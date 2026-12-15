import {Traffic,Motorist} from '../src/sim/traffic'
import {Vehicle,stepTime} from '../src/sim/dynamics'
import {cars} from '../src/sim/cars'
import {coast,pass} from '../src/sim/roads'
import {distance} from '../src/sim/math'
const v=new Vehicle(cars[0]),t=new Traffic()
v.place(coast.at(800))
t.reset(v,2)
for(const lane of new Set(t.cars.map(m=>m.lane))){
  if(process.env.BAY&&lane.route.parts[0].road.points[0].x<999)continue
  const spec=t.cars.find(m=>m.lane===lane)!.spec
  const m=new Motorist(lane,0,spec,'#ffffff',lane.route.express?24:13)
  let impacts=0,worst=0,total=0,off=0,worstS=0
  for(let i=0;i<lane.length*13;i++){
    if(m.s>lane.length-2)break
    v.x=m.vehicle.x+106;v.z=m.vehicle.z+48
    m.tick(.55,v,[m],stepTime)
    const err=distance(m.vehicle,lane.at(m.s))
    if(err>worst){worst=err;worstS=m.s}
    if(m.vehicle.impact>1.2)impacts++
    if(m.lost>.05)off++
    total++
  }
  console.log(lane.sign,lane.length,{impacts,worst,worstS,total,off,s:m.s})
}
