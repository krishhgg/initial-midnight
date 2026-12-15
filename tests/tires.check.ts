import test from 'node:test'
import assert from 'node:assert/strict'
import {cars} from '../src/sim/cars'
import {Vehicle, idle, stepTime} from '../src/sim/dynamics'
import {pass} from '../src/sim/roads'
import {hold} from '../tools/hold'
import {countersteer} from '../tools/recovery'

test('manual countersteer catches a slide on every assist setting',()=>{
  for(const id of cars.keys())for(const assist of [0,.57,.9,1])for(const wet of [0,1]){
    const r=countersteer(id,assist,wet,12)
    assert.ok(!r.spun && r.peak>.391 && r.peak<.832 && r.final<.03 && r.speed>15,JSON.stringify(r))
  }
})

test('driven wheels slip under power and take time to synchronize after lift-off',()=>{
  const s=new Vehicle(cars[5])
  s.place(pass.at(0))
  let spinning=false
  for(let i=0;i<185;i++){
    s.step({...idle,throttle:1},.7,stepTime,true)
    const rear=s.longitudinalSlip[3]
    if(rear>.44&&i>65){
      const before=s.wheelSpeed[3]
      assert.ok(s.longitudinalSlip[0]<.01)
      s.step({...idle,clutch:1},.7,stepTime,true)
      assert.ok(s.wheelSpeed[3]>before*.78)
      spinning=true
      break
    }
  }
  assert.ok(spinning)
  for(let i=0;i<100;i++)s.step({...idle,clutch:1},.7,stepTime,true)
  assert.ok(s.longitudinalSlip.every(x=>Math.abs(x)<.026))
})

test('ABS regulates all four wheels in rain and a handbrake can still lock the rear',()=>{
  for(const spec of cars){
    const v=new Vehicle(spec)
    v.place(pass.at(1),29)
    let releases=0
    for(let i=0;i<450&&v.speed>5;i++){
      v.step({...idle,brake:1},1,stepTime,true)
      assert.ok(v.longitudinalSlip.every(x=>x>-.265))
      if(v.brakePressure.some(x=>x<.96))releases++
    }
    assert.ok(releases>10)
    v.place(pass.at(1),21)
    for(let i=0;i<61;i++)v.step({...idle,handbrake:1},1,stepTime,true)
    assert.ok(Math.abs(v.longitudinalSlip[0])<.02)
    assert.ok(v.longitudinalSlip[2]<-.95&&v.longitudinalSlip[3]<-.95)
  }
})

test('the S15 sustains a longer powered drift than the AWD Evo IV at full lock',()=>{
  const drift=(car:number)=>{
    const v=new Vehicle(cars[car])
    v.place(pass.at(0),17.4)
    let duration=0
    for(let i=0;i<735;i++){
      v.step({...idle,throttle:i<80?.23:1,handbrake:i>=30&&i<75?1:0,steer:1},0,stepTime,true)
      if(i>134&&v.isDrifting)duration+=stepTime
      assert.ok(v.u>0)
    }
    return duration
  }
  assert.ok(drift(5)>4.8)
  assert.ok(drift(3)<1.5)
})

test('a handbrake tap at 64 km/h starts a slide that can be caught by releasing the keys',()=>{
  for(const id of cars.keys())for(const wet of [0,1])for(const setup of [0,1]){
    for(const pulse of [.14,.27,.42])for(const side of [-1,1]){
      const s=hold(id,wet,pulse,setup,side)
      assert.ok(s.peak>22&&s.peak<62&&s.drift>.62,JSON.stringify(s))
      assert.ok(s.end<2&&s.kph>29&&s.grip<2&&s.grip>0,JSON.stringify(s))
    }
  }
})
