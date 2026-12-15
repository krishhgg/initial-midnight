import assert from 'node:assert/strict'
import test from 'node:test'
import {Session} from '../src/sim/session'
import {cars} from '../src/sim/cars'
import {idle,stepTime,type Vehicle} from '../src/sim/dynamics'
import {lessons} from '../src/sim/school'
import {preset} from '../src/sim/setup'
import {Replay} from '../src/sim/replay'
import {roadRun} from '../tools/handling/drivers'

function state(v:Vehicle){
  const {road,handling,...data}=v
  return JSON.stringify([data,road?.road.kind,road?.s,road?.offset])
}

test('A is the startup default and free-roam switching leaves pose, momentum and controls alone',()=>{
  const g=new Session()
  g.screen='drive'
  assert.equal(g.model,'A')
  for(let k=0;k<426;k++)g.tick({...idle,steer:.1,throttle:.8})
  const v=g.player
  const pose=()=>[v.x,v.y,v.z,v.a,v.vx,v.vz,v.yaw,v.steer,v.rpm,v.gear,...v.wheelSpeed,...v.tread]
  const a=pose()
  g.switchModel();assert.notEqual(g.model,'A');assert.deepEqual(pose(),a)
  g.switchModel();assert.equal(g.model,'A');assert.deepEqual(pose(),a)
  g.switchModel();g.save()
  assert.equal(new Session().model,'A')
})

test('147 paired rolling starts restore vehicle state, wetness, lighting and clock',()=>{
  const g=new Session()
  for(const l of lessons){
    g.previewLesson(l.id)
    const template=g.demo!
    for(const car of cars.keys())for(const index of [1,2,4]){
      g.changeCar(car)
      g.condition(index,true)
      g.settings.setups[car]=preset(cars[car],(car+index)%4)
      g.settings.steering=(l.id+index)%4
      g.settings.manual=(car+l.id)%2===0
      g.settings.windows=index%4
      g.worldTime=18.42+car*.66
      // The instructor is visual only. Reuse its replay to keep the
      // regression test independent of the instructor's path search.
      g.demo=template
      g.startLesson(l.id,false,true)
      const pose=()=>JSON.stringify([state(g.player),g.forecast,g.headlights,g.worldTime,g.race!.elapsed])
      const start=pose()
      const original=g.model
      assert.equal(state(g.player),state(g.comparison!.car))
      assert.equal(g.reference,g.comparison)
      for(let k=0;k<184;k++)g.tick({...idle,steer:1,throttle:1,handbrake:+(k>140)})
      g.worldTime=238
      g.headlights=3
      g.switchModel()
      assert.notEqual(g.model,original)
      assert.equal(pose(),start)
      assert.equal(state(g.player),state(g.comparison!.car))
      assert.deepEqual(g.comparison!.inputs,[])
      g.reset()
      assert.equal(pose(),start)
      g.quitRace()
      assert.ok(!g.comparison)
    }
  }
})

test('the other car matches an independent drive with the same controls, in both directions',()=>{
  const g=new Session()
  g.changeCar(5);g.condition(4,true);g.startLesson(0,false,true)
  const recording=roadRun({car:5,wet:g.forecast.current.wet,bend:0,keys:true},undefined,true)
  const frames:string[][]=[]
  const drive=()=>{
    while(g.race!.elapsed< -stepTime)g.tick(idle)
    let i=0
    for(const cmd of recording.inputs.slice(0,550)){
      g.tick(cmd)
      const a=state(g.player),b=state(g.comparison!.car)
      if(g.model==='A')frames.push([a,b])
      else assert.deepEqual([b,a],frames[i])
      i++
    }
  }
  drive()
  const a=g.comparison!
  assert.ok(frames.some(([v,w])=>v!==w))
  assert.equal(a.rows[0],a.driving)
  assert.ok(a.inputs.some(i=>i.handbrake>0))
  assert.notEqual(a.take,g.recording)
  assert.notEqual(a.car,g.player)
  assert.notEqual(a.car.setup,g.player.setup)
  const t=new Replay(g.recording!)
  t.seek(t.take.start+2.85);t.view=1;t.paused=true;t.rate=1
  const u=a.swapReplay(t,g.recording!)
  assert.equal(u.take,a.take);assert.equal(u.time,t.time)
  assert.equal(u.view,t.view);assert.equal(u.paused,t.paused);assert.equal(u.rate,t.rate)
  assert.deepEqual(a.command(u),a.command(t))
  assert.equal(a.swapReplay(u,g.recording!).take,t.take)
  g.switchModel();drive()
  assert.equal(g.comparison!.rows[0],g.comparison!.other)
  assert.deepEqual(g.comparison!.rows,a.rows)
})

test('the second gearbox sees manual commands and cannot mutate the first gearbox',()=>{
  const g=new Session()
  g.settings.manual=true;g.startLesson(2,false,true)
  const twin=g.comparison!
  assert.equal(g.player.gear,twin.car.gear)
  assert.ok(g.shift(1))
  assert.equal(g.player.gear,twin.car.gear)
  g.cycleReference();assert.equal(g.reference,g.lesson!.guide)
  g.cycleReference();assert.equal(g.reference,undefined)
  g.cycleReference();assert.equal(g.reference,twin)
  g.quitRace();g.begin(0);assert.equal(g.comparison,undefined)
})

test('the isolated experiment never reads or overwrites the original garage',()=>{
  const original=JSON.stringify({car:6,odometer:[121],manual:true})
  const store=new Map([['kasane.1',original],['kasane.ghost.1.0','original']])
  const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v),
  }})
  try{
    const g=new Session()
    assert.equal(g.settings.car,0)
    g.changeCar(4);g.switchModel();g.save()
    assert.equal(store.get('kasane.1'),original)
    assert.equal(store.get('kasane.ghost.1.0'),'original')
    const next=new Session()
    assert.equal(next.settings.car,4)
    assert.equal(next.model,'A')
  }finally{
    if(before)Object.defineProperty(globalThis,'localStorage',before)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
})
