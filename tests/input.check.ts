import {test} from 'node:test'
import assert from 'node:assert/strict'
import {baseline,calibration,keyboard,Feedback,stick} from '../src/sim/calibration'
import {stepTime,Vehicle} from '../src/sim/dynamics'
import {cars} from '../src/sim/cars'
import {nanase} from '../src/sim/roads'
import {switchbacks,warningBars,rumble} from '../src/sim/nanase'

test('analog input ignores drift, follows a monotonic curve and keeps both endpoints',()=>{
  const tuned=calibration({deadzone:11,curve:40,trigger:2,turn:999,vibration:'no'})
  assert.deepEqual(tuned,{deadzone:11,curve:40,trigger:2,turn:260,vibration:baseline.vibration})
  for(const curve of [0,30,90]){
    let prev=-1
    for(let i=-100;i<=100;i++){
      const n=stick(i/100,tuned.deadzone,curve)
      if(Math.abs(i)<=11)assert.equal(n,0)
      assert.ok(n>=prev&&Math.abs(n)<=1)
      prev=n
    }
    assert.equal(prev,1)
  }
})
test('key response uses elapsed time and releases faster than it builds lock',()=>{
  for(const dt of [1/60,stepTime,1/240]){
    let x=0
    for(let i=0;i<.05/dt;i++)x=keyboard(x,1,100,dt)
    assert.ok(Math.abs(x-.5)<1e-5)
    for(let i=0;i<.05/dt;i++)x=keyboard(x,0,100,dt)
    assert.equal(x,0)
    assert.equal(keyboard(1,-1,0,dt),-1)
  }
})
test('dual rumble distinguishes dry rolling, brake modulation and a collision',()=>{
  const v=new Vehicle(cars[0]),feedback=new Feedback()
  v.place(nanase.at(98),23)
  assert.equal(feedback.update(v,stepTime),undefined)
  v.braking=1;v.brakePressure[1]=.29
  const abs=feedback.update(v,stepTime)!
  assert.ok(abs.weak>abs.strong&&abs.weak>.21)
  v.registerImpact(11)
  const impact=feedback.update(v,stepTime)!
  assert.ok(impact.strong>.8&&impact.ms>abs.ms)
  assert.equal(feedback.update(v,stepTime),undefined)
})
test('only the approach lane feels the ten raised bars before each bend',()=>{
  for(const q of switchbacks)for(const dir of [-1,1]){
    for(const b of warningBars){
      const s=(dir===1?q.start:q.end)-dir*(b.ahead-b.length*.5)
      assert.equal(rumble(s,-dir*1.6),b.height)
      assert.equal(rumble(s,dir*1.6),0)
      assert.equal(rumble(s,0),0)
      assert.equal(rumble(s+dir*b.length,-dir*1.6),0)
    }
  }
})

import {Session} from '../src/sim/session'
import {idle} from '../src/sim/dynamics'
import {preset} from '../src/sim/setup'

test('automatic starts control rear slip on both surfaces and hand back after a turn',()=>{
  for(const wet of [0,1])for(const car of cars){
    const v=new Vehicle(car)
    v.launch=true
    v.place(nanase.at(88))
    const pedal={...idle,throttle:1}
    let cutoff=0,spin=0
    for(let i=0;i<1190&&v.kmh<100;i++){
      v.step(pedal,wet,stepTime,true)
      if(v.limiter>0)cutoff++
      if(v.longitudinalSlip[3]>.23)spin++
    }
    assert.ok(v.kmh>=100&&cutoff===0&&spin<4,car.id+' on '+wet)
  }
  const session=new Session()
  session.changeCar(5)
  const v=session.player
  for(const input of [{steer:1},{handbrake:1},{clutch:1}]){
    v.place(nanase.at(88))
    for(let i=0;i<93;i++)v.step({...idle,throttle:1},1,stepTime,true)
    assert.ok(v.traction>.18)
    for(let i=0;i<67;i++)v.step({...idle,throttle:1,...input},1,stepTime,true)
    assert.ok(v.traction<.002)
  }
  for(const setup of ['manual','wide','drift','disabled']){
    session.settings.manual=setup==='manual'
    session.settings.launch=setup!=='disabled'
    session.settings.steering=setup==='drift'?3:2
    session.settings.setups[5]=preset(v.spec,setup==='wide'?1:0)
    session.tune();v.place(nanase.at(88))
    for(let i=0;i<174;i++){
      v.step({...idle,throttle:1},1,stepTime,true)
      assert.equal(v.traction,0,setup)
    }
    assert.ok(v.spin>.5)
  }
})

import {katsura} from '../src/sim/roads'
import {katsuraBars,linkedTurns} from '../src/sim/katsura'
import {Mix} from '../src/sim/sound'
test('both approaches to Katsura feed the same strips to the speaker and gamepad',()=>{
  const m=new Mix(),game=new Session()
  game.screen='drive'
  const v=game.player
  for(const dir of [1,-1])for(const turn of linkedTurns){
    for(const bar of katsuraBars){
      const s=(dir===1?turn.start:turn.end)-dir*(bar.ahead-bar.length*.5+v.frontAxle)
      for(const side of [-1,1]){
        const p=katsura.at(s,dir*side*2.13)
        v.place({...p,a:p.a+(dir<0?Math.PI:0)},21)
        const signal=new Feedback().update(v,stepTime)
        const level=m.sample(game,stepTime).ribs
        if(side===-1){
          assert.ok(signal&&signal.weak>.23)
          assert.ok(level>.53)
        }else{
          assert.equal(signal,undefined)
          assert.equal(level,0)
        }
      }
    }
  }
})
