import assert from 'node:assert/strict'
import test from 'node:test'
import { cars } from '../src/sim/cars'
import { Vehicle, stepTime } from '../src/sim/dynamics'
import { distance } from '../src/sim/math'
import { directions, Navigation, pin } from '../src/sim/navigation'
import { streets, arcade, roads, pass, main } from '../src/sim/roads'
import { spawnSites } from '../src/sim/session'

test('the navigator joins every road to every destination in both directions',()=>{
  for(const road of roads)for(const f of [0,.27,.87,1])for(const target of spawnSites){
    const start={road,s:f*road.length}
    const r=directions(start,target)
    assert.ok(distance(r.at(0),road.at(start.s))<.3)
    assert.ok(distance(r.at(r.length),target.road.at(target.s))<.3)
    assert.ok(Math.abs(r.length-directions(target,start).length)<.001)
    for(const piece of r.parts.slice(1)){
      assert.ok(distance(r.at(piece.start-.01),r.at(piece.start+.01))<.3)
    }
  }
})
test('shortest paths use the cross streets and snap off-road map pins',()=>{
  const r=directions({road:arcade,s:75},{road:streets[1],s:120})
  assert.ok(Math.abs(r.length-215)<.05)
  assert.equal(pin(-92,815).road.id,streets[1].id)
  assert.equal(pin(-90,515).road.id,main.id)
  assert.ok(pin(1280,-1200).s>=0)
})
test('guidance detects wrong-way driving, reroutes a missed turn and notices arrival',()=>{
  const v=new Vehicle(cars[0])
  v.place(pass.at(650))
  const guide=new Navigation(spawnSites[3],v)
  v.a+=Math.PI
  assert.equal(guide.step(v,stepTime),false)
  assert.equal(guide.turn.kind,'Turn around')
  v.place(streets[1].at(99))
  guide.step(v,stepTime)
  assert.equal(guide.route.parts[0].road.id,'link1')
  assert.equal(guide.route.parts[0].sign,-1)
  assert.ok(guide.remaining<240)
  v.place(main.at(spawnSites[3].s,-2))
  assert.equal(guide.step(v,stepTime),true)
})
