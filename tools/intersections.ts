import { Traffic, Motorist } from '../src/sim/traffic'
import assert from 'node:assert/strict'
import { Vehicle,stepTime as dt } from '../src/sim/dynamics'
import { lamp } from '../src/sim/signals'
import { wrap } from '../src/sim/math'
import { cars } from '../src/sim/cars'
import { pass } from '../src/sim/roads'
const v=new Vehicle(cars[0]), traffic=new Traffic()
v.place(pass.at(10))
traffic.reset(v,2)
let tests=0,miss=0,stalled=0,late=0,min=Infinity,worst=-Infinity
for(const lane of new Set(traffic.cars.map(m=>m.lane))){
  const model=traffic.cars.find(c=>c.lane===lane)!.spec
  for(const stop of lane.stops)for(const wet of [0,1]){
    if(stop.crossing.phase<0)continue
    // Start on open pavement, beyond the preceding junction. A driver
    // spawned inside that crossing queues upstream of its own red signal.
    const block=lane.stops.reduce((best,s)=>s===stop?best:Math.min(best,wrap(stop.s-s.s,lane.length)),lane.length)
    const distance=Math.min(lane.route.express?144:52,block-34)
    assert.ok(distance>16,'No space between crossings on '+lane.route.parts[0].road.id)
    const actor=new Motorist(lane,wrap(stop.s-distance,lane.length),model,'#ffffff',lane.route.express?24:13)
    let held=0,closest=-Infinity,green=0
    const start=wrap(18-stop.phase,36)
    for(let j=0;j<dt**-1*24;j++){
      v.x=actor.vehicle.x+52;v.z=actor.vehicle.z+50
      const time=start+j*dt
      actor.tick(wet,v,[actor],dt,time)
      const gap=wrap(actor.s-stop.s+lane.length*.5,lane.length)-lane.length*.5
      if(lamp(time,stop.phase)==='red'){
        if(Math.abs(gap)<3 && actor.vehicle.speed<.3)held++
        closest=Math.max(gap,closest)
      }
      else if(gap>14)green++
    }
    tests++
    min=Math.min(min,closest)
    worst=Math.max(worst,closest)
    if(held<300||closest>1.85||!green){
      if(held<300)miss++
      if(closest>1.85)late++
      if(!green)stalled++
      console.log('ISSUE',lane.route.parts[0].road.id,lane.sign,Math.round(stop.s),wet,{held,closest,green})
    }
  }
}
console.log({tests,miss,late,stalled,min,worst})
assert.equal(miss+late+stalled,0)
