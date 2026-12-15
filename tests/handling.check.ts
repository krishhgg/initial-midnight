import test from 'node:test'
import assert from 'node:assert/strict'
import {cars} from '../src/sim/cars'
import {idle,stepTime} from '../src/sim/dynamics'
import candidate,{editions} from '../src/sim/candidate'
import {progressive,splitTorque,sustained} from '../src/sim/handling'
import {arc} from '../tools/handling/arc'
import {corner,command,ready,slide,straight,trailBrake} from '../tools/handling/probes'
import {holdSummary,mountainCases} from '../tools/handling/validation'
import {powered} from '../tools/handling/roadGrip'
import {manualLink} from '../tools/handling/manual'
import {regrip} from '../tools/handling/regrip'
import {keyboardRun} from '../tools/handling/recorded'
import {trim,correct,lift,liftLong,straighten} from '../tools/handling/trim'
import {roadRun} from '../tools/handling/drivers'

const ae86={car:0,speed:18,wet:0},silvia={...ae86,car:5}
const earlier=editions.find(p=>p.name==='B05')!
const between=(n:number,min:number,max:number)=>assert.ok(n>=min&&n<=max,
  String(n)+' is outside ['+min+', '+max+']')

test('the force shoulder is continuous, odd, monotone and ends at available tire force',()=>{
  for(const load of [420,3500,6980])for(const softness of [.1,.24,.47]){
    const force=(x:number)=>progressive(load,x,softness)
    let last=0
    for(let k=0;k<201;k++){
      const x=k*load/100
      between(force(x),last,load)
      assert.equal(force(x)+force(-x),0)
      last=force(x)
    }
    assert.equal(last,load)
    for(const p of [-1,1]){
      const x=load*(1+p*softness),h=load*.000001
      const a=(force(x)-force(x-h))/h,b=(force(x+h)-force(x))/h
      assert.ok(Math.abs(a-b)<.00001)
    }
  }
})

test('AE86 holds a powered arc with less rear spin and more lateral force than B05',()=>{
  for(const keys of [true,false]){
    const t={...ae86,keys,arc:29}
    const a=arc(t,earlier),b=arc(t,candidate)
    assert.ok(!b.stalled&&b.drift>.87)
    between(b.angle,15,29)
    assert.ok(b.spin<a.spin*.8)
    assert.ok(b.rear>a.rear+.075)
    assert.ok(b.force>a.force+.025)
    assert.ok(Math.abs(b.departure)<Math.abs(a.departure))
    between(b.retained,.906,1.097)
  }
})

test('the AE86 accepts short and long handbrake taps on the mountain with steady keys',()=>{
  const a=holdSummary(candidate,mountainCases())
  assert.equal(a.total,84)
  assert.equal(a.hard,0)
  assert.equal(a.clean,84)
  assert.equal(a.over10,84)
  between(a.angle,18,28)
  between(a.retained,.89,1.065)
})

test('changing throttle or applying brief opposite lock changes the slide before the exit',()=>{
  for(const car of [0,1,5,6]){
    for(const wet of [0,1]){
      const t={car,wet,speed:18}
      const angles=[.36,.52,.68,.84,1].map(g=>slide(t,candidate,g).hold)
      for(let i=1;i<angles.length;i++)assert.ok(angles[i]>=angles[i-1]-1.35)
      assert.ok(angles[4]-angles[0]>8)
      const powered=slide(t,candidate,1)
      const counter=slide(t,candidate,1,.36,'correct')
      assert.ok(powered.afterCorrection-counter.afterCorrection>4.6)
      const lift=regrip(t,candidate)
      between(lift.a60,-2.4,8.4)
      assert.ok(lift.settled<.95&&lift.overshoot<2.8&&lift.gain<.5)
    }
  }
})

test('the rack and tire force feedback are left-right symmetric on a flat road',()=>{
  for(const car of cars.keys()){
    const a=slide({car,speed:18,wet:0},candidate,.88)
    const b=slide({car,speed:18,wet:0,left:true},candidate,.88)
    assert.ok(Math.abs(a.peak-b.peak)<.1)
    assert.ok(Math.abs(a.exit-b.exit)<.005)
  }
})

test('a fast powered steering input without a kick keeps the tires on line',()=>{
  for(const car of cars.keys())for(const wet of [0,1]){
    const t={car,wet,speed:34,keys:true}
    const a=powered(t,candidate)
    between(a.peak,0,9)
    between(a.g,.48,1.4)
    between(a.settle,0,.68)
    const s=powered({...t,double:true,duration:1.84},candidate)
    between(s.cross,.055,.4)
    between(s.peak,0,11)
    const b=corner({...t,keys:false},candidate)
    between(b.ninety,.095,.54)
    assert.ok(b.minLoad>0&&b.roll>.11)
  }
})

test('braking transfers load forward and wet pavement extends stopping distance',()=>{
  for(const car of cars.keys()){
    const t={...ae86,car}
    const dry=straight(t,candidate,false),rain=straight({...t,wet:1},candidate,false)
    assert.ok(dry.distance+5<rain.distance)
    between(dry.distance,31,49)
    assert.ok(dry.peakPitch>.15&&dry.peakYaw<.5)
    const curl=trailBrake({...t,speed:29},candidate)
    assert.ok(curl.peakBeta<7&&curl.front>.5)
  }
})

test('all-wheel clutches separate on a pull and progressively reconnect afterwards',()=>{
  for(const car of [2,3]){
    const v=ready({...ae86,car},candidate)
    const bias=v.spec.awd
    const split=()=>splitTorque(v,sustained,bias,stepTime)
    assert.equal(split(),bias)
    v.hand=1
    for(let k=0;k<32;k++)split()
    assert.ok(v.response.split<bias*.01)
    v.hand=0
    between(split(),.001,.06)
    for(let k=0;k<210;k++)split()
    between(v.response.split,bias*.99,bias)
  }
  assert.ok(straight({...ae86,car:3},candidate,true).sixty<straight(ae86,candidate,true).sixty)
})

test('manual steering and launch off bypass rack assistance and in-corner torque cuts',()=>{
  for(const car of [0,5,3]){
    const t={car,speed:18,wet:.37,manual:true,assist:0}
    const v=ready(t,candidate)
    v.launch=false
    const input={...idle}
    for(let k=0;k<253;k++){
      command(t,k,'carry',.94,.33,input)
      v.step(input,t.wet,stepTime,true)
      assert.equal(v.traction,0)
      assert.equal(v.gear,2)
      assert.ok(v.loads.every(x=>Number.isFinite(x)&&x>0))
    }
  }
})

test('linked slides cross both angle thresholds in one swing with assist on and off',()=>{
  for(const t of [ae86,silvia]){
    const link=slide(t,candidate,.91,.36,'link')
    assert.ok(link.linked&&!link.spin&&link.opposite>15)
    between(link.transition,.21,.74)
    const manual=manualLink({...t,setup:1},candidate)
    assert.ok(manual.linked&&manual.second>.3)
    between(manual.transition,.115,.65)
    between(manual.retained,.73,1.09)
  }
})

test('the recorded AE86 turn still responds to a lift after 204 powered ticks',()=>{
  const reference=keyboardRun(earlier)
  const run=keyboardRun(candidate)
  assert.equal(run.rows,reference.rows)
  assert.equal(run.contact[1],false)
  const {beforeLift,afterLift}=run.points
  assert.ok(beforeLift&&afterLift)
  between(beforeLift[1].angle,20,29)
  between(afterLift[1].angle,-1.2,7.9)
  between(afterLift[1].kmh/beforeLift[1].kmh,.88,1.015)
  assert.ok(afterLift[1].sideSpeed<reference.points.afterLift[1].sideSpeed*.45)
  assert.deepEqual(afterLift[0],reference.points.afterLift[0])
})

test('the caster setting has no influence on steering or yaw with assist off',()=>{
  const direct={...ae86,assist:0,manual:true,keys:true}
  const altered={...candidate,powerCaster:.82}
  assert.deepEqual(trim(direct,{...candidate,powerCaster:0},correct),trim(direct,altered,correct))
  assert.deepEqual(manualLink({...direct,setup:1},{...candidate,powerCaster:0}),
    manualLink({...direct,setup:1},altered))
})

test('a tap trims a powered slide and a sustained opposite input changes direction',()=>{
  for(const keys of [false,true])for(const wet of [0,1]){
    const t={...ae86,keys,wet}
    const centered=trim(t,candidate,straighten)
    const short=trim(t,candidate,correct)
    const across=trim(t,candidate,{...correct,seconds:.8})
    between(short.min,8,17)
    between(short.finish,20,29)
    assert.ok(short.min<centered.min-2)
    assert.ok(across.min< -6)
    const one=trim(t,candidate,lift),two=trim(t,candidate,liftLong)
    assert.ok(one.drop>4&&two.drop>one.drop+2.5)
    assert.ok(one.min>12&&two.min>7)
    assert.ok(Math.abs(one.finish-one.entry)<3)
  }
})

test('early wet Evo entries keep lateral rotation through the scoring gate',()=>{
  for(const bend of [2,5]){
    const r=roadRun({car:3,bend,wet:1,keys:false,late:-1.7,reaction:16},candidate)
    assert.ok(!r.brush&&!r.spun&&r.cleared)
    between(r.slide,.55,2.8)
    between(r.anglePeak,18,31.5)
    between(r.retained,.86,1.1)
  }
})

test('Sport keeps a distinct angle while changing the blend leaves Full and Off intact',()=>{
  const normal={...candidate,supportGain:0}
  for(const assist of [0,1])for(const wet of [0,1]){
    const t={...ae86,wet,assist,keys:true}
    assert.deepEqual(trim(t,candidate,correct),trim(t,normal,correct))
  }
  const t={car:0,bend:0,wet:0,keys:true}
  const sport=roadRun({...t,assist:.57},candidate)
  const full=roadRun(t,candidate)
  assert.ok(sport.anglePeak>full.anglePeak+2)
  assert.ok(!sport.brush&&sport.cleared&&full.cleared)
})
