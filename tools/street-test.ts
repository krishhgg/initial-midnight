import { Traffic } from '../src/sim/traffic'
import { Vehicle,stepTime as dt,idle } from '../src/sim/dynamics'
import { cars } from '../src/sim/cars'
import { crossings } from '../src/sim/signals'
import { streets } from '../src/sim/roads'
import { distance } from '../src/sim/math'
const v=new Vehicle(cars[0]),traffic=new Traffic()
let impacts=0,playerHits=0,gridlocks=0
for(const node of crossings){
  if(process.env.NODE&&process.env.NODE!==node.x+','+node.z)continue
  if(process.env.BAY&&node.x<1000)continue
  const street=streets.find(r=>r.points[0].x===node.x)
  if(street)v.place(street.at(node.z===900?331:node.z-540+31,-2.21))
  else {
    const stop=node.roads.find(h=>h.s>45&&h.road.length-h.s>45)??node.roads[0]
    v.place(stop.road.at(stop.s+(stop.s>65?-31:31),stop.road.kind==='express'?-5.83:-2.49))
  }
  traffic.reset(v,2);traffic.time=Number(process.env.PHASE??0)
  let collisions=0,parked=0,blocked=0,age=0,count=0,crashes=0
  const since=new Map<Vehicle,number>()
  for(let i=0;i<67/dt;i++){
    if(process.env.FOLLOW&&i>=Number(process.env.FROM??0)&&i<=Number(process.env.TO??8100)&&i%Number(process.env.STEP??24)===0){
      const tags=process.env.FOLLOW.split(',').map(id=>{
        const m=traffic.cars[Number(id)],u=m.vehicle
        return [id,m.s,u.z,u.kmh,m.command.throttle,m.command.brake,m.permit?.s??0,Number(m.remote),m.lost].map(a=>Number(a).toFixed(2)).join(':')
      })
      console.log(i,tags.join(' | '))
    }
    const prev=v.impactCooldown
    v.step(idle,.42)
    traffic.tick(v,.42)
    if(v.impactCooldown>prev)crashes++
    for(const m of traffic.cars)if(!m.remote){
      const other=m.vehicle
      if(other.impactCooldown>.239 && other.impact>1.45){
        collisions++
        if(process.env.TRACE){
          const near=traffic.cars.filter(a=>a!==m&&!a.remote).sort((a,b)=>distance(a.vehicle,other)-distance(b.vehicle,other))[0]
          const info=(u:typeof m)=>{
            const car=u.vehicle
            return [traffic.cars.indexOf(u),u.lane.route.parts[0].road.id,u.lane.sign,u.spec.id,car.x.toFixed(2),car.z.toFixed(2),(car.a*57.3).toFixed(1),car.kmh.toFixed(1),u.permit?.s].join('/')
          }
          console.log('hit',i,info(m),other.impact.toFixed(1),'nearest',info(near),distance(near.vehicle,other).toFixed(2),other.road?.road.id,other.road?.offset.toFixed(3))
        }
      }
      if(other.speed<.38){
        parked++
        const t=(since.get(other)||0)+dt
        since.set(other,t)
        if(distance(node,other)<13&&t>6){age=Math.max(age,t);blocked++}
      }else since.delete(other)
      count++
    }
  }
  console.log(node.x,node.z,'cars',(count*dt/67).toFixed(2),'stopped',Math.round(parked/count*100)+'%','impacts',collisions,'stuck',age.toFixed(2),'player',crashes)
  impacts+=collisions;playerHits+=crashes;gridlocks+=Number(age>18)
}
console.log({impacts,playerHits,gridlocks})
