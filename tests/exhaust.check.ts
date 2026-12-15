import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,PerspectiveCamera} from 'three'
import {Effects} from '../src/render/effects'
import {chassis} from '../src/render/camera'
import type {DrawList} from '../src/render/draw'
import {Vehicle} from '../src/sim/dynamics'
import {cars} from '../src/sim/cars'
import {exhaustLayout} from '../src/sim/outlets'
import {tsukimi,main} from '../src/sim/roads'
import {snowCover} from '../src/sim/alpine'

const peak=tsukimi.at(651,1.55)
const camera=new PerspectiveCamera()
camera.position.set(peak.x,peak.y+1,peak.z+4)
const list={add(){}} as unknown as DrawList

test('the exhaust follows both banks through heave, pitch, roll and a ride height change',()=>{
  const effects=new Effects()
  for(const c of cars){
    effects.clear()
    const v=new Vehicle(c)
    v.place(peak)
    v.a+=.254
    v.setup.ride=-23
    v.pitch.x=-.066
    v.roll.x=.031
    effects.update(1/60,v,0)
    const jets=effects.exhaust.jets
    const tips=exhaustLayout(c)
    assert.equal(jets.length,tips.length,c.id)
    const frame=chassis(v)
    const forward=new Vector3(0,0,-1).transformDirection(frame)
    for(const [i,p] of tips.entries()){
      const exit=new Vector3(p.x,p.y,p.z).applyMatrix4(frame)
      assert.ok(Math.abs(exit.distanceTo(jets[i].origin)-.004)<.00001)
      assert.ok(jets[i].velocity.dot(forward)<-1.1)
    }
  }
})

function idling(hz:number,seconds:number,hot=false){
  const v=new Vehicle(cars[1]),effects=new Effects()
  v.place(peak)
  if(hot)v.oilC=111
  for(let i=0;i<seconds*hz;i++)effects.update(1/hz,v,0)
  effects.exhaust.draw(list,camera)
  return {v,effects,jets:effects.exhaust.jets}
}

test('cold vapor is emitted in simulation time and loses momentum after leaving a pipe',()=>{
  assert.equal(snowCover(peak.y,peak.z),1)
  const ref=idling(60,2)
  assert.ok(ref.jets.length>80)
  for(const hz of [24,30,90,120,144,240]){
    const {jets}=idling(hz,2)
    assert.equal(jets.length,ref.jets.length)
    for(const [i,p] of jets.entries()){
      assert.ok(p.pos.distanceTo(ref.jets[i].pos)<1e-6)
      assert.ok(p.age<p.life)
      if(p.age>.74)assert.ok(p.pos.y>p.origin.y+.09)
    }
  }
  const hot=idling(60,2,true)
  assert.ok(hot.jets[0].opacity<ref.jets[0].opacity*.6)
  assert.equal(ref.effects.points.length,0)
})

test('the wake disperses at speed, in the valley and after camera resets',()=>{
  const {v,effects}=idling(60,2)
  v.place(peak,21)
  for(let i=0;i<107;i++)effects.update(1/60,v,0)
  assert.equal(effects.exhaust.jets.length,0)
  v.place(main.at(28))
  effects.update(1/30,v,1)
  assert.equal(effects.exhaust.jets.length,0)
  const rival=new Vehicle(cars[2])
  v.place(peak)
  rival.place(tsukimi.at(657,1.5))
  v.rpm=0
  effects.update(.1,v,1,[rival])
  assert.ok(effects.exhaust.jets.length>1)
  assert.ok(effects.exhaust.jets.every(p=>Math.abs(p.radius-.051)<.0001))
  effects.clear()
  assert.equal(effects.exhaust.jets.length,0)
})
