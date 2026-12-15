import test from 'node:test'
import assert from 'node:assert/strict'
import { cars } from '../src/sim/cars'
import { Vehicle, idle, stepTime } from '../src/sim/dynamics'
import { distance } from '../src/sim/math'
import { contact, Driver, events, eventAtLevel, Race, resolveWalls } from '../src/sim/race'
import { pass, roads, nearest, ridge } from '../src/sim/roads'

test('the routes are contiguous and retain their elevation at junctions',()=>{
  assert.ok(roads.reduce((sum,r)=>sum+r.length,0)>13900)
  for(const {route} of events) for(let i=1;i<route.parts.length;i++){
    const s=route.parts[i].start
    assert.ok(distance(route.at(s-.01),route.at(s+.01))<.1)
  }
  for(const r of roads)for(const p of r.points){
    const q=nearest(p.x,p.z)!
    assert.ok(q.d<.005)
    assert.ok(Math.abs(p.y-q.y)<.4)
    assert.ok(Math.abs(p.slope)<.1)
  }
})

for(const model of cars){
  test(model.id+' manual gear hold, limiter, downshift protection and clutch kick',()=>{
    const v=new Vehicle(model)
    v.manual=true; v.place(pass.at(0))
    const full={...idle,throttle:1}
    let hits=0
    for(let n=0;n<1000;n++){
      v.step(full,0,stepTime,true)
      if(v.limiter>0)hits++
    }
    assert.equal(v.gear,1)
    assert.ok(hits>0 && v.rpm<model.limit+81)
    assert.ok(v.changeGear(1))
    assert.ok(!v.changeGear(1))
    for(let n=0;n<225;n++)v.step(full,0,stepTime,true)
    assert.ok(!v.changeGear(-1))
    assert.equal(v.gear,2)
    v.place(pass.at(5),12)
    assert.ok(v.manual && v.gear===1 && !v.limiter)
    v.gear=2
    for(let n=0;n<120;n++)v.step({...full,clutch:1},0,stepTime,true)
    assert.ok(v.rpm>model.limit*.9 && v.u<12.15 && !v.spin)
    let peak=0
    for(let n=0;n<45;n++){
      v.step(full,0,stepTime,true)
      peak=Math.max(peak,v.wheelSpeed[3]*model.radius-v.u)
    }
    assert.ok(peak>3.5)
    assert.ok(v.u<16)
    assert.ok(v.changeGear(-1))
    v.manual=false
    assert.equal(v.changeGear(1),false)
  })
  test(model.id+' acceleration, stopping distance, wet grip and reverse',()=>{
    const v=new Vehicle(model)
    v.place(pass.at(1))
    for(let n=0;n<1200 && v.kmh<100;n++)v.step({...idle,throttle:1},0,stepTime,true)
    assert.ok(v.kmh>=100)
    const stopping=[0,1].map(wet=>{
      v.place(pass.at(5),100/3.6)
      for(let n=0;n<1000 && v.kmh>1;n++)v.step({...idle,brake:1},wet,stepTime,true)
      assert.ok(v.kmh<1)
      return v.distance
    })
    assert.ok(stopping[0]>28 && stopping[0]<50)
    assert.ok(stopping[1]>stopping[0]*1.15)
    for(let i=0;i<180;i++)v.step({...idle,brake:1},0,stepTime,true)
    assert.ok(v.gear===-1 && v.u<-1)
  })
  test(model.id+' enters and catches a handbrake slide',()=>{
    const v=new Vehicle(model)
    v.place(pass.at(0),19)
    let peak=0,drift=0
    for(let i=0;i<480;i++){
      v.step({throttle:i<120?.22:.67,brake:0,steer:i<160?1:0,handbrake:i>=32&&i<92?1:0},0,stepTime,true)
      peak=Math.max(Math.abs(v.slip),peak)
      if(v.isDrifting)drift+=stepTime
    }
    assert.ok(peak>.36 && peak<.93 && drift>.5)
    assert.ok(v.u>15 && Math.abs(v.slip)<.03)
    assert.ok(v.loads.every(n=>n>0))
  })
}
test('rail and body contacts oppose penetration and conserve linear momentum',()=>{
  const a=new Vehicle(cars[0]),b=new Vehicle(cars[2])
  a.place(ridge.at(120,-5.8),12)
  a.vx-=Math.cos(a.a)*8;a.vz-=Math.sin(a.a)*8
  resolveWalls(a)
  assert.ok(a.impact>1)
  a.place(pass.at(30),22);b.place(pass.at(33),7)
  const momentum=()=>a.vz*a.spec.mass+b.vz*b.spec.mass
  const before=momentum()
  assert.equal(contact(a,b),true)
  assert.ok(Math.abs(momentum()-before)<.001)
  assert.ok(a.impact>10 && b.impact>10)
})
for(const event of events.filter(e=>e.mode!=='drift')) for(const wet of [0,1]){
  test(event.title+' full route, wetness '+wet,()=>{
    const v=new Vehicle(cars[event.opponent])
    v.place(event.route.at(0,1.7))
    const ai=new Driver(event.route,v,.82)
    // A compact slalom has a lower average speed than a mountain pass.
    // Give a timed run at least the Expert allowance for its conditions.
    const target=event.mode==='clock'?eventAtLevel(events.indexOf(event),2,wet).target:0
    const limit=Math.max(event.route.length*11,Math.ceil(target/stepTime))
    for(let i=0;i<limit && ai.s<event.route.length-1;i++){
      v.step(ai.think(wet),wet)
      resolveWalls(v)
      assert.ok(v.impact<1.2)
    }
    assert.ok(ai.s>=event.route.length-1)
  })
}
test('open duels use a different car and named drivers keep the car displayed at Mio',()=>{
  for(const event of events.filter(e=>e.mode==='duel'))for(const c of cars){
    const race=new Race(event,new Vehicle(c))
    if(event.club)assert.equal(race.driver!.vehicle.spec,cars[event.opponent])
    else assert.notEqual(race.driver!.vehicle.spec,c)
    assert.notEqual(race.driver!.vehicle,race.car)
  }
})
test('the race holds on the grid and records the winner',()=>{
  const race=new Race(events[0],new Vehicle(cars[0]))
  const player=new Driver(race.spec.route,race.car,.84)
  const start=race.car.x
  for(let i=0;i<360;i++)race.tick({...idle,throttle:1},0)
  assert.equal(race.car.x,start)
  for(let i=0;i<30000 && !race.outcome;i++)race.tick(player.think(0,race.driver!.vehicle),0)
  assert.ok(race.outcome && race.splits.length>=12)
  assert.ok(race.elapsed>110)
})
