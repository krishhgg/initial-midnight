import test from 'node:test'
import assert from 'node:assert/strict'
import { cars } from '../src/sim/cars'
import { Vehicle, stepTime, idle } from '../src/sim/dynamics'
import { resolveWalls } from '../src/sim/race'
import { apron } from '../src/sim/roads'
import { onApron, surfaceAt, yardBoundary } from '../src/sim/yard'
import { Camera } from '../src/render/camera'

test('the yard entrance is driveable in both directions and on both sides of the gate',()=>{
  for(const sign of [1,-1])for(const side of [-15,0,15]){
    const p=apron.at(sign>0?0:58,side)
    if(sign<0)p.a=0
    const v=new Vehicle(cars[5])
    v.place(p,24)
    for(let i=0;i<282;i++){v.step({...idle,throttle:.11},0);resolveWalls(v)}
    assert.ok(!v.impactCooldown)
    assert.ok(sign>0?onApron(v.x,v.z)&&v.z>766:v.z<727)
    assert.equal(sign>0?v.road?.road.id:surfaceAt(942,720)?.road.id,sign>0?'yard':'docks')
  }
})
test('a car cannot leave the training pad through the sides or sea wall',()=>{
  const c=new Camera()
  for(const spec of cars){
    const v=new Vehicle(spec)
    for(let j=0;j<32;j++){
      const p=apron.at(100)
      p.a=Math.PI*2*j/32
      v.place(p,42)
      let i=0
      for(;i<5.5/stepTime;i++){
        v.step(idle,0);resolveWalls(v)
        if(!onApron(v.x,v.z)){
          assert.ok(v.z<729&&v.x>978&&v.x<1014)
          break
        }
        if(v.impactCooldown>0)break
      }
      assert.ok(i<5.5/stepTime)
      if(onApron(v.x,v.z)){
        assert.ok(v.impactCooldown>0)
        c.chase(v,1/60,false,true)
        const pos=c.camera.position
        assert.ok((yardBoundary(pos.x,pos.z)?.clearance??1)>0)
      }
    }
  }
})

import { Cone } from '../src/sim/cones'
import { eventAtLevel,events } from '../src/sim/race'
import { attempt } from '../tools/drift-run'
test('a struck cone tumbles, skids to rest and resets upright',()=>{
  const p=apron.at(90)
  const v=new Vehicle(cars[2])
  v.place(p,25)
  const cone=new Cone(p.x+.71,p.z+1.43)
  assert.ok(cone.bump(v)>10)
  for(let j=0;j<9/stepTime;j++){
    cone.step(stepTime)
    assert.ok(cone.base.p.y>=12)
    assert.ok(cone.tip.p.y>=12)
    assert.ok(Math.abs(cone.base.p.distanceTo(cone.tip.p)-.614)<.075)
  }
  assert.ok(!cone.active)
  assert.ok(cone.point.z>cone.z+3&&cone.point.z<cone.z+41)
  assert.ok(cone.tip.p.y<cone.point.y)
  cone.reset()
  assert.equal(cone.point.z,cone.z)
  assert.ok(cone.tip.p.y>cone.point.y+.61)
})

test('the figure eight can be scored in each car and both extremes of traction',()=>{
  const id=events.findIndex(e=>e.title==='Dockside eight')
  assert.deepEqual([0,1,2].map(d=>eventAtLevel(id,d,0).target),[450,1100,1800])
  for(const i of cars.keys())for(const wet of [0,1]){
    const result=attempt(i,wet,.36,.814,false,id)
    assert.ok(result.outcome!=='stuck'&&result.total>=eventAtLevel(id,0,wet).target)
    assert.equal(result.hits,0)
  }
})
