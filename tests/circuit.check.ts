import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cars } from '../src/sim/cars'
import { ginzaRun,lakesideGP } from '../src/sim/circuit'
import { distance } from '../src/sim/math'
import { nearest } from '../src/sim/roads'
import { crossings } from '../src/sim/signals'
import { Vehicle } from '../src/sim/dynamics'
import { notes } from '../src/sim/guide'
import { Driver, eventAtLevel, Race,rivalPaces } from '../src/sim/race'

test('Urban racing lines use road surfaces, with a direction board at each hard turn',()=>{
  for(const r of [ginzaRun,lakesideGP]){
    for(let s=0;s<r.lapLength;s+=.75){
      const p=r.at(s)
      const surface=nearest(p.x,p.z)
      assert.ok(surface&&surface.edge<-.75&&Math.abs(p.y-surface.y)<.06)
      for(const b of r.barriers){
        const dx=p.x-b.x,dz=p.z-b.z
        const across=Math.abs(dz*b.dx-dx*b.dz)
        if(across<b.span+1.1)assert.ok(Math.abs(dx*b.dx+dz*b.dz)>2.98)
      }
    }
    const corners=notes(r).filter(t=>t.apex<r.lapLength&&t.bend>.06)
    assert.equal(corners.length,r===ginzaRun?8:4)
    for(const corner of corners){
      const p=r.at(corner.apex)
      assert.ok(r.barriers.some(b=>distance(p,b)<19&&Math.sign(corner.turn)===b.turn))
    }
    for(const s of r.gates)assert.ok(crossings.every(c=>distance(c,r.at(s))>21))
  }
})

test('Closed streets have solid tank barriers that take the force of an overshoot',()=>{
  for(const course of [ginzaRun,lakesideGP])for(const b of course.barriers){
    const v=new Vehicle(cars[2])
    const p=course.at(50)
    p.x=b.x-b.dx*1.81;p.z=b.z-b.dz*1.81;p.a=b.a
    v.place(p,17)
    course.collide(v)
    assert.ok(v.impact>15)
    assert.ok(v.vx*b.dx+v.vz*b.dz<0)
  }
})

test('A slower rival leaves passing room through both laps without losing the ordering of the course',()=>{
  const car=new Vehicle(cars[0])
  const event=eventAtLevel(13,0,0)
  const race=new Race(event,car,rivalPaces[0])
  const pilot=new Driver(event.route,car,.835)
  pilot.lateral=-1.75
  let trailing=false,passed=false,wet=0
  for(let i=0;i<41999&&!race.outcome;i++){
    if(race.progress>lakesideGP.lapLength)wet=1
    race.tick(pilot.think(wet,race.driver!.vehicle),wet)
    if(race.progress<race.driver!.s-4)trailing=true
    if(race.progress>race.driver!.s+6&&trailing)passed=true
    assert.equal(race.offRoute,0)
    assert.ok(Math.abs(race.progress-pilot.s)<1.5)
  }
  assert.equal(race.outcome,'won')
  assert.ok(passed)
  assert.equal(race.splits.length,lakesideGP.gates.length)
  assert.equal(race.lapTimes.length,2)
  assert.ok(Math.abs(race.lapTimes[0]+race.lapTimes[1]-race.elapsed)<.01)
})
