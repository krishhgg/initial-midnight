import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cars} from '../src/sim/cars'
import {idle,stepTime,Vehicle} from '../src/sim/dynamics'
import {pass} from '../src/sim/roads'
import {adjustments,editSetting,factory,nameOfSetup,preset,presets,speedInGear,validSetup} from '../src/sim/setup'
import {pressureAt,rubberGrip,tireHeat,tirePressure} from '../src/sim/thermal'
import {sweep} from '../tools/compounds'

test('factory ratios and all named presets survive storage with valid geometry',()=>{
  for(const spec of cars)for(const i of presets.keys()){
    const v=new Vehicle(spec),base=preset(spec,i)
    const restored=validSetup(spec,JSON.parse(JSON.stringify(base)))
    assert.deepEqual(base,restored)
    assert.equal(nameOfSetup(spec,restored),presets[i])
    v.setup=restored
    v.place(pass.at(67))
    assert.deepEqual(v.setup,base)
    for(const field of adjustments(spec)){
      const s={...base}
      editSetting(s,field,-500)
      assert.equal(s[field.key],field.low)
      editSetting(s,field,500)
      assert.ok(Math.abs(s[field.key]-field.high)<1e-5)
    }
    assert.ok(speedInGear(spec,base,2)>speedInGear(spec,base,1))
  }
})
test('invalid suspension, pressure and ratio values never reach the road model',()=>{
  const spec=cars[0]
  const safe=validSetup(spec,{rate:-15,drive:Infinity,brakes:'66',front:8719,tail:NaN})
  assert.deepEqual(safe,{...factory(spec),rate:72,front:270})
})
test('the rack, final drive and engine protection all use the current tune',()=>{
  const v=new Vehicle(cars[5])
  v.manual=true
  const s=factory(v.spec)
  for(const direction of [-1,1]){
    v.setup={...s,drive:s.drive+.55*direction,lock:direction>0?53:34}
    v.place(pass.at(3))
    for(let i=0;i<167;i++)v.step({...idle,steer:1},0,stepTime,true)
    assert.ok(Math.abs(v.steer-v.setup.lock*Math.PI/180)<.004)
    v.gear=2
    v.u=speedInGear(v.spec,s,1)*.95/3.6
    assert.equal(v.changeGear(-1),direction<0)
  }
})
test('front and rear braking respond to balance before the ABS threshold',()=>{
  const stop=(brakes:number)=>{
    const v=new Vehicle(cars[1])
    v.setup.brakes=brakes
    v.place(pass.at(3),23)
    for(let i=0;i<20;i++)v.step({...idle,brake:.197},0,stepTime,true)
    return v.tireFx.map(Math.abs)
  }
  const rear=stop(46),front=stop(72)
  assert.ok(front[0]>rear[0]*1.3&&front[2]<rear[2]*.73)
})
test('friction heats the tread first, heat feeds the carcass, rain accelerates cooling',()=>{
  const v=new Vehicle(cars[1])
  assert.ok(Math.abs(pressureAt(220,20)-220)<.001)
  const before=tirePressure(v,3)
  for(let i=0;i<972;i++)tireHeat(v,3,31000,590,0,stepTime)
  const hot=v.tread[3]
  assert.ok(hot>90&&v.carcass[3]<hot&&v.carcass[3]>39)
  assert.ok(tirePressure(v,3)>before+1)
  assert.ok(rubberGrip(hot,225,false)<rubberGrip(55,225,false))
  v.tread[2]=hot;v.carcass[2]=v.carcass[3];v.speed=24
  for(let i=0;i<1900;i++){
    tireHeat(v,2,0,0,0,stepTime)
    tireHeat(v,3,0,0,1,stepTime)
  }
  assert.ok(v.tread[3]+9<v.tread[2]&&v.tread[2]<hot)
})
test('a matching nine-second steering run distinguishes drift, grip and all-wheel drive',()=>{
  const base=sweep(0,0),drift=sweep(0,1),awd=sweep(3,0)
  assert.ok(drift.drift>base.drift+1&&awd.drift<base.drift)
  assert.ok(awd.zeroTo100+1.5<base.zeroTo100)
  assert.ok(sweep(4,2).angle<sweep(4,0).angle)
  for(const i of cars.keys())for(const mode of presets.keys()){
    const wet=sweep(i,mode,1),dry=sweep(i,mode)
    assert.ok(wet.brake>dry.brake*1.12)
    assert.ok(dry.tread.every(value=>value>10&&value<153))
    assert.ok(wet.peak<158&&wet.exit>0)
  }
})
