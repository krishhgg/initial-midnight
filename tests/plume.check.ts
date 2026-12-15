import { strict as assert } from 'node:assert'
import test from 'node:test'
import { Effects } from '../src/render/effects'
import { Vehicle } from '../src/sim/dynamics'
import { karasu, pass } from '../src/sim/roads'
import { cars } from '../src/sim/cars'

function skid(fps:number,wet:number,slide:number,tunnel=false){
  const v=new Vehicle(cars[1])
  const effects=new Effects()
  const road=tunnel?karasu:pass
  for(let i=0;i<fps*.4;i++){
    v.place(road.at((tunnel?571:374)+23*i/fps,-1.3),23)
    v.v=slide*11
    v.skid=slide
    effects.update(1/fps,v,wet)
  }
  return {v,effects}
}

test('tire smoke is emitted by simulation time, independently of display refresh',()=>{
  const total:number[]=[]
  for(const hz of [30,60,90,120,240]){
    const {effects,v}=skid(hz,0,1)
    total.push(effects.points.length)
    assert.deepEqual(effects.prev.get(v)?.spray,[0,0])
    assert.ok(effects.tracks.traces.length>0)
    assert.ok(effects.points.every(p=>p.mode===20&&Number.isFinite(p.velocity.length())&&p.pos.distanceTo(vpos(v))<15))
  }
  assert.ok(Math.max(...total)-Math.min(...total)<=1)
  assert.ok(total[0]>=50)
})
const vpos=(v:Vehicle)=>({x:v.x,y:v.y,z:v.z})

test('wet tires shed spray that drops away under the tunnel canopy',()=>{
  const {effects,v}=skid(60,1,0)
  const tunnel=skid(60,1,0,true)
  assert.ok(effects.points.length>38)
  assert.ok(effects.prev.get(v)!.spray.every(side=>side>.82))
  assert.ok(tunnel.effects.prev.get(tunnel.v)!.spray.every(side=>side<.065))
  assert.equal(tunnel.effects.points.length,0)
  assert.ok(effects.tracks.traces.length>0&&effects.tracks.traces.every(m=>m.rubber===0&&m.dry>0))
  assert.equal(skid(60,0,0).effects.points.length,0)
})

test('a photographic pause freezes the plume and a warp clears it',()=>{
  const {v,effects}=skid(60,0,1)
  const point=effects.points[0].pos.clone()
  const markCount=effects.tracks.traces.length
  effects.update(0,v,1)
  assert.equal(effects.points[0].pos.distanceToSquared(point),0)
  assert.equal(effects.tracks.traces.length,markCount)
  effects.clear()
  assert.equal(effects.tracks.traces.length+effects.prev.size+effects.points.length,0)
})

test('an expanding cloud dilutes while a second car splits it at the nose',async()=>{
  const {moveAir}=await import('../src/render/airflow')
  const {dilution}=await import('../src/render/plume')
  const {Vector3}=await import('three')
  for(const r of [.433,.654,1,1.74,2.88]){
    assert.ok(dilution(r)>dilution(r*1.7))
    assert.ok(dilution(r)*r**3<1.2)
  }
  const car=new Vehicle(cars[5])
  const points=[-1,1].map(side=>({pos:new Vector3(.57*side,.5,-1.68),velocity:new Vector3(),mode:20,spin:side}))
  points.push({pos:new Vector3(13,1.03,-2),velocity:new Vector3(),mode:20,spin:-1})
  car.vz=-15
  car.a=.43
  moveAir(points,car,1/60)
  const [left,right,far]=points.map(x=>x.velocity)
  assert.ok(left.x<0&&right.x>0&&left.z<0&&right.z<0&&left.y>0)
  assert.ok(Math.abs(left.x+right.x)<1.e-8)
  assert.equal(far.length(),0)
  assert.ok(left.length()<.48)
  const old=left.clone()
  car.vz=0
  moveAir(points,car,1/60)
  assert.deepEqual(left,old)
})

test('tread heat increases dry smoke and deep standing water shortens the plume',()=>{
  const sample=(temperature:number,wet:number)=>{
    const car=new Vehicle(cars[5]),e=new Effects()
    for(let i=0;i<32;i++){
      car.place(pass.at(245+i*.3),18)
      car.skid=1
      car.tread.fill(temperature)
      car.filmMm.fill(.571*wet)
      e.update(1/60,car,wet)
    }
    const mean=e.points.reduce((s,p)=>s+p.opacity,0)/e.points.length
    return {points:e.points,mean}
  }
  const cold=sample(32,0),hot=sample(103,0),wet=sample(51,1)
  assert.equal(cold.points.length,hot.points.length)
  assert.ok(hot.mean>cold.mean*1.34)
  assert.ok(wet.points.length>17&&wet.points.every(p=>p.life<.856))
  assert.ok(hot.points.every(p=>p.life>1.3))
})
