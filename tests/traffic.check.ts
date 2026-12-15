import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cars} from '../src/sim/cars'
import {Vehicle,idle} from '../src/sim/dynamics'
import {Traffic,fleet,Lane,Motorist} from '../src/sim/traffic'
import {Route,shiosai,umekita,shin} from '../src/sim/roads'
import {localRuns,shoppingRuns} from '../src/sim/circuit'
import {distance,wrap} from '../src/sim/math'

test('Every shopping block has a connected through route and both signal approaches survive a second visit',()=>{
  const routes=[...localRuns,...shoppingRuns]
  for(const route of routes)for(const part of route.parts){
    assert.ok(distance(route.at(part.end-.01),route.at(part.end%route.length))<.33)
  }
  for(const road of shin)for(let s=3;s<road.length;s+=3){
    const covered=routes.some(r=>r.parts.some(p=>p.road===road&&s>=Math.min(p.from,p.to)&&s<=Math.max(p.from,p.to)))
    assert.ok(covered,road.id+' at '+s)
  }
  for(const dir of [-1,1]){
    const lane=new Lane(shoppingRuns[1],dir)
    const passes=lane.stops.filter(stop=>distance(stop.crossing,{x:1860,z:300})<.25)
    assert.equal(passes.length,2)
    assert.ok(passes.every(s=>s.through&&s.turn===0))
    assert.equal(Math.abs(passes[0].phase-passes[1].phase),18)
    const cap=lane.stops.find(stop=>stop.turn!==0)!
    const car=new Motorist(lane,wrap(cap.s-15,lane.length),fleet[2],'#ffd340',12)
    const player=new Vehicle(cars[0])
    player.place(umekita.at(137))
    car.think(0,player,[car],0)
    assert.equal(car.indicator,cap.turn)
    car.s=passes[0].s-11
    car.restart()
    car.think(0,player,[car],0)
    assert.equal(car.indicator,0)
  }
})

test('Activation beside a queued car leaves the following van enough room to stop',()=>{
  const lane=new Lane(new Route([[shiosai]]),1)
  const near=new Vehicle(cars[0])
  const x=lane.at(126)
  near.place({...x,z:x.z-288})
  for(const gap of [18,21.5,32,45,67])for(const wet of [0,1]){
    const queued=new Motorist(lane,126+gap,fleet[4],'#dddddd',20)
    queued.remote=false
    queued.vehicle.place(lane.at(queued.s))
    const van=new Motorist(lane,126,fleet[0],'#fffddd',24.1)
    const cars=[queued,van]
    let worst=Infinity
    for(let t=0;t<1400;t++){
      van.tick(wet,near,cars,1/120,t/120)
      worst=Math.min(worst,distance(van.vehicle,queued.vehicle))
    }
    assert.ok(!van.remote&&van.vehicle.kmh<1.5)
    assert.ok(worst>5&&worst<7,'stopped with centres '+worst.toFixed(2)+' m apart')
  }
})
test('Busy traffic queues on the expressway and both levels of Mio without contact',()=>{
  for(const [s,start] of [[31,0],[31,27]]){
    const player=new Vehicle(cars[0]),traffic=new Traffic()
    player.place(umekita.at(s,-2.49))
    traffic.reset(player,2)
    traffic.time=start
    let brake=0
    for(let i=0;i<7800;i++){
      player.step(idle,.42)
      traffic.tick(player,.42)
      for(const m of traffic.cars)if(!m.remote){
        assert.ok(m.vehicle.impact<1.45,'Unexpected impact near '+m.vehicle.road?.road.id)
        if(m.braking>.8)brake++
      }
      assert.ok(player.impact<1)
    }
    assert.ok(brake>120)
  }
})
