import test from 'node:test'
import assert from 'node:assert/strict'
import {depositFloats,fling,roadLayers} from '../src/sim/deposits'
import {cars} from '../src/sim/cars'
import {idle,stepTime,Vehicle} from '../src/sim/dynamics'
import {karasu} from '../src/sim/roads'
import {Replay} from '../src/sim/replay'
import {Session} from '../src/sim/session'
import {depositOffset,pilotOffset} from '../src/render/wheels'
import {addCar} from '../src/render/camera'
import type {DrawList} from '../src/render/draw'

test('dry dust and wet clay build on the side that clips the shoulder',()=>{
  for(const wet of [0,1])for(const direction of [-1,1]){
    const v=new Vehicle(cars[0])
    const index=direction===-1?0:4
    const p=karasu.at(215,direction*(karasu.width*.5-.215))
    v.place(p,19.3)
    for(let i=0;i<33;i++)v.step(idle,wet)
    const amount=v.deposits[index+wet]
    assert.ok(amount>.05,wet+' on '+direction+' measured '+amount)
    assert.ok(v.deposits[4-index+wet]<amount*.08)
    const state=v.deposits.slice()
    v.place(karasu.at(219))
    assert.deepEqual(v.deposits,state)
  }
})
test('the tyres lift slush, the warm descent melts it, and road spray rinses mud',()=>{
  const f=roadLayers()
  const cycle=(n:number,edge:number,wet:number,depth:number,snow:number)=>{
    for(let k=0;k<n;k++)fling(f,2,stepTime,23,26,edge,wet,depth,snow,0)
  }
  cycle(483,0,.82,.016,.449)
  assert.ok(f[10]>.72)
  cycle(126,1,.8,.281,0)
  assert.ok(f[9]>.61)
  cycle(2270,0,.99,.756,0)
  assert.ok(f[9]<.067&&f[10]<.067)
  assert.ok(f.every(n=>n>=0&&n<=1))
})
test('brake dust tracks work at individual discs and the renderer receives all six sets',()=>{
  const data=new Float32Array(pilotOffset(6)+4).fill(-1)
  for(let j=0;j<6;j++){
    const v=new Vehicle(cars[j])
    for(let i=0;i<4;i++)fling(v.deposits,i,stepTime,34,32,0,0,0,0,(1+j)*(1+i)*27017)
    assert.ok(v.deposits[15]>v.deposits[3]&&v.deposits[3]>0)
    addCar({add:()=>{}} as unknown as DrawList,v,[1,1,1],false,j,data)
    assert.deepEqual(data.slice(pilotOffset(j)+depositOffset,pilotOffset(j)+depositOffset+depositFloats),v.deposits)
    assert.equal(data[pilotOffset(j+1)],-1)
  }
})

test('the service canopy cleans a parked car and choosing a different car starts clean',()=>{
  const s=new Session(),v=s.player
  s.screen='drive';s.warp(12)
  v.deposits.fill(1)
  for(let i=0;i<128;i++)s.tick(idle)
  assert.ok(v.deposits[3]>.69&&v.deposits[3]<.77)
  for(let i=0;i<405;i++)s.tick(idle)
  assert.ok(v.deposits.every(n=>n<.002))
  v.deposits[1]=.932
  s.changeCar(4)
  assert.ok(v.deposits.every(n=>n===0))
})

test('replay seeks restore changing body and wheel deposits independently for each driver',()=>{
  const s=new Session()
  s.begin(26)
  const r=s.race!
  const f=s.recording!
  for(let frame=0;frame<=12;frame++){
    r.elapsed=frame*stepTime
    r.car.deposits.fill(frame/16)
    for(const [i,bot] of r.rivals.entries())bot.vehicle.deposits.fill((frame+i)/24)
    f.capture(s.forecast,r.elapsed,0,s.practice)
  }
  const replay=new Replay(f)
  for(const frame of [8,2,11,1,0]){
    replay.seek(frame*stepTime)
    assert.ok(Math.abs(replay.player.deposits[2]-frame/16)<1e-5)
    for(const [i,car] of replay.rivals.entries())assert.ok(Math.abs(car.deposits[11]-(frame+i)/24)<1e-5)
  }
})
