import {test} from 'node:test'
import assert from 'node:assert/strict'
import {angle} from '../src/sim/math'
import {bottomDock,footpath,overUnkai,slush,topDock,unkaiSpan} from '../src/sim/alpine'
import {cabinAt,cabinProgress,cabins,haulRadius,haulSpeed,liftPeriod,loop,sheave,stanchions,wireAt} from '../src/sim/ropeway'
import {elevation,hakuro,iroha,nearest,traverse,tsukimi,unkai} from '../src/sim/roads'
import {cableHeight} from '../src/render/unkai'

test('The high road is continuous and its slushy shoulders have less grip than either wheel track',()=>{
  assert.ok(traverse.length>13000)
  assert.ok(Math.abs(traverse.at(hakuro.length-35).y-518)<.001)
  for(const r of [hakuro,tsukimi,unkai,iroha]){
    for(let s=0;s<r.length;s+=7){
      const p=r.at(s)
      assert.equal(slush(p.y,p.z,-2,1),slush(p.y,p.z,2,1))
      if(p.y<365)assert.equal(slush(p.y,p.z,5,1),0)
      if(p.y>460){
        assert.ok(slush(p.y,p.z,2,1)<.066)
        assert.ok(slush(p.y,p.z,0,1)>.16)
        assert.ok(slush(p.y,p.z,5,1)>.5)
      }
    }
  }
})
test('The suspension bridge stays level and the deck clears the bottom of the gorge',()=>{
  const {x,z,half,y}=unkaiSpan
  assert.ok(elevation(x,z)<y-135)
  for(let d=-half;d<=half;d+=.5){
    const p=nearest(x+d,z)!
    assert.equal(p.road,unkai)
    assert.ok(Math.abs(p.y-y)<.003&&p.d<.003)
    assert.ok(cableHeight(d)>6)
    assert.equal(cableHeight(d),cableHeight(-d))
  }
})
test('Both gondola lines clear the road, the cable bridge, and the mountainside',()=>{
  for(let i=2;i<stanchions.length-2;i++){
    const p=sheave(i)
    assert.ok((nearest(p.x,p.z)?.edge??99)>5)
  }
  for(let j=0;j<4097;j++)for(const side of [-haulRadius,haulRadius]){
    const p=wireAt(j/4096,side)
    const deck=unkaiSpan.y+cableHeight(p.x-unkaiSpan.x)+.57
    const obstacle=Math.max(elevation(p.x,p.z),overUnkai(p.x,p.z)?deck:-Infinity)
    assert.ok(p.y-4.78>obstacle+7.72)
  }
})
test('Detachable cabins slow down at both platforms and rejoin the haul rope without a jump',()=>{
  let slow=Infinity,fast=0
  const delta=.03125
  for(let time=0;time<liftPeriod;time+=delta){
    const p=cabinAt(time,0),q=cabinAt(time+delta,0)
    const speed=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)/delta
    const next=(cabinProgress(time+liftPeriod/cabins)-cabinProgress(time)+loop)%loop
    assert.ok(next>13&&Math.abs(angle(p.a-q.a))<.008)
    slow=Math.min(slow,speed)
    fast=Math.max(fast,speed)
    for(const d of [topDock,bottomDock]){
      if(Math.hypot(p.x-d.x,p.z-d.z)>12.9)continue
      assert.equal(p.sway,0)
      assert.ok(p.y-4.695>d.y+8.693+.06)
      assert.ok(p.y+.31<d.y+14.035)
      assert.ok(speed<2)
    }
  }
  assert.ok(Math.abs(fast-haulSpeed)<.011&&Math.abs(slow-.62)<.008)
})
test('The cut in front of the summit stair does not bury the treads',()=>{
  const {x,top,bottom,high,low}=footpath
  for(let j=0;j<36;j++){
    const z=top+j*(bottom-top-1.68)/36+(j>=18?1.68:0)
    const y=high+(low-high)*j/36
    for(const dx of [-3,0,3])assert.ok(elevation(x+dx,z)<y)
  }
})
