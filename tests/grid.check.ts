import { test } from 'node:test'
import assert from 'node:assert/strict'
import { distance } from '../src/sim/math'
import { cars } from '../src/sim/cars'
import { idle,Vehicle,stepTime } from '../src/sim/dynamics'
import { Driver,events,Race,contact,rivalPaces,resolveWalls } from '../src/sim/race'
import { Session } from '../src/sim/session'
import { Replay } from '../src/sim/replay'
import { Circuit } from '../src/sim/circuit'

const grid=events.filter(e=>e.grid)
test('the Iroha branch cannot block the outer lane at the Karasu junction',()=>{
  const route=events[22].route
  for(const spec of cars){
    const v=new Vehicle(spec)
    for(let s=761;s<776;s+=.0525){
      const p=route.at(s,4.59)
      v.place(p,28)
      resolveWalls(v)
      assert.equal(v.impact,0)
      assert.equal(distance(p,v),0)
    }
  }
})
test('spun rivals back off the rails and turn around without teleporting',()=>{
  const path=events[0].route
  for(const spec of cars)for(const wet of [0,1])for(const direction of [-1,1])for(const heading of [1.57,Math.PI]){
    const vehicle=new Vehicle(spec)
    const driver=new Driver(path,vehicle,.85)
    driver.s=24.3
    vehicle.place(path.at(driver.s,3*direction))
    vehicle.a+=heading*direction
    let reversed=false
    for(let i=0;i<120*13;i++){
      const {x,z}=vehicle
      vehicle.step(driver.think(wet),wet)
      const next={x:vehicle.x,z:vehicle.z}
      resolveWalls(vehicle)
      assert.equal(distance(next,vehicle),0)
      reversed||=vehicle.gear<0
      assert.ok(distance(vehicle,{x,z})<.35)
    }
    assert.ok(reversed)
    assert.ok(driver.s>53)
    assert.ok(vehicle.u>3)
  }
})
test('rivals pick a clear arc for oblique spins on both sides of the road',()=>{
  const path=events[0].route
  for(const spec of cars)for(const wet of [0,.53,1])for(const direction of [-1,1]){
    for(const heading of [1.01,1.21,1.55,1.86,2.18,2.45,2.83,3.11,3.39,3.65,3.94,4.21]){
      const v=new Vehicle(spec),d=new Driver(path,v,.85)
      const start=d.s=24.3
      v.place(path.at(start,direction*3))
      v.a+=direction*heading
      const ready=()=>d.s>start+10&&v.u>3&&v.gear>0
      for(let tick=0;tick<120*10&&!ready();tick++){
        v.step(d.think(wet),wet)
        const {x,z}=v
        resolveWalls(v)
        assert.ok(x===v.x&&z===v.z,`${spec.id} at ${heading*direction} rad, wetness ${wet}`)
      }
      assert.ok(ready())
    }
  }
})
test('a spun rival waits for the driver behind before backing away',()=>{
  const path=events[0].route
  for(const spec of cars)for(const side of [-3,3]){
    const v=new Vehicle(spec),d=new Driver(path,v,.85),other=new Vehicle(cars[1])
    const start=d.s=24.3
    const here=path.at(start,side)
    v.place(here)
    v.a+=Math.PI
    other.place(path.at(start+5.47,side))
    for(let tick=0;tick<120*2;tick++){
      v.step(d.think(.71,other),.71)
      resolveWalls(v)
      assert.ok(v.gear>0&&distance(here,v)<.13)
    }
    other.place(path.at(start+36,-side))
    let reversed=false
    for(let tick=0;tick<120*9;tick++){
      v.step(d.think(.71,other),.71)
      resolveWalls(v)
      reversed||=v.gear<0
      if(d.s>start+13)break
    }
    assert.ok(reversed&&d.s>start+13&&v.u>3)
  }
})
test('each starting grid uses distinct models in non-overlapping stalls',()=>{
  assert.ok(grid.length>=5)
  for(const e of grid)for(const spec of cars){
    const race=new Race(e,new Vehicle(spec))
    const lineup=[race.car,...race.opponents]
    assert.equal(race.position,e.grid?.length)
    assert.equal(new Set(lineup.map(v=>v.spec.id)).size,lineup.length)
    for(const v of lineup){
      assert.ok(v.road&&v.road.edge<-.79)
      for(const other of lineup)if(other!==v)assert.ok(!contact(v,other))
    }
    for(let i=0;i<320;i++)race.tick(idle,1)
    assert.ok(race.elapsed<0)
    assert.ok(lineup.every(v=>v.speed===0))
    assert.ok(race.rivals.every(r=>isFinite(r.pace)))
  }
})
test('recovery moves back when both lanes at the last checkpoint are occupied',()=>{
  const r=new Race(grid[0],new Vehicle(cars[5]))
  r.checkpoint=167
  for(const [i,v] of r.opponents.entries())v.place(r.spec.route.at(167+Math.floor(i*.5)*7,(i%2?1:-1)*1.74))
  r.restore()
  assert.ok(r.progress<167)
  assert.ok(distance(r.car,r.spec.route.at(r.progress))<2.4)
  for(const v of r.opponents)assert.equal(contact(v,r.car),false)
})
test('a wet grid race allows passes, tracks finish order and restores all cameras after seeking',()=>{
  const session=new Session()
  session.settings.difficulty=2
  session.changeCar(1)
  session.condition(2,true)
  session.begin(20)
  const r=session.race!,car=r.car,route=r.spec.route
  assert.ok(route instanceof Circuit)
  const driver=new Driver(route,car,.849)
  driver.field=r.field;driver.lateral=-1.7;driver.lane.side=driver.lane.bias=-1
  const corners:{time:number,place:number,cars:{x:number,y:number,z:number}[]}[]=[]
  let peak=0,passed=false
  for(let i=0;i<50000&&!r.outcome;i++){
    session.tick(driver.think(session.forecast.current.wet))
    session.worldTime+=stepTime
    if(r.elapsed>0&&i%127===0)corners.push({time:r.elapsed,place:r.position,cars:[car,...r.opponents].map(({x,y,z})=>({x,y,z}))})
    if(r.position<6)passed=true
    assert.equal(r.offRoute,0)
    for(const v of r.opponents)peak=Math.max(peak,v.impact)
  }
  assert.ok(passed)
  assert.ok(peak<6)
  assert.equal(r.lapTimes.length,2)
  assert.ok(r.outcome)
  assert.equal(r.position,1+r.standings.findIndex(x=>x.vehicle===car))
  assert.equal(r.outcome==='won',r.position===1)
  const replay=new Replay(session.recording!)
  for(const n of [2,39,7,51,1]){
    const f=corners[n]
    replay.seek(f.time)
    for(const e of f.cars){
      assert.ok(distance(e,replay.car)<.05)
      assert.ok(distance(e,replay.take.position(f.time,replay.focus))<.05)
      assert.equal(replay.opponents.length,5)
      assert.ok(!replay.opponents.includes(replay.car))
      replay.switchCar()
    }
    assert.equal(replay.car,replay.player)
  }
})
test('mountain finishers keep their times, decelerate after the line and leave room for late arrivals',()=>{
  const event=grid.find(e=>e.runout)!
  const r=new Race(event,new Vehicle(cars[0]),rivalPaces[2])
  let first=Infinity
  for(let i=0;i<36000;i++){
    r.tick({steer:0,throttle:0,brake:0,handbrake:1},.17)
    first=Math.min(first,r.opponentTime)
  }
  assert.equal(r.outcome,'')
  assert.equal(r.opponentTime,first)
  assert.ok(first>60&&first<230)
  for(const d of r.rivals){
    assert.ok(isFinite(d.finish)&&d.s>event.route.length+76)
    assert.ok(d.vehicle.speed<.9)
    for(const other of r.rivals)if(other!==d)assert.ok(distance(d.vehicle,other.vehicle)>5.5)
  }
})
