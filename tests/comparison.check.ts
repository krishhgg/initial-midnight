import assert from 'node:assert/strict'
import test from 'node:test'
import candidate,{editions} from '../src/sim/candidate'
import {HandlingTrace} from '../src/sim/handlingTrace'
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
  const decode=(trace:HandlingTrace)=>{
    const [header,...data]=trace.csv().trim().split('\r\n')
    const columns=header.split(',')
    assert.equal(new Set(columns).size,columns.length)
    assert.ok(data.length>512)
    assert.equal(data.length,trace.length)
    const at=columns.indexOf('driven')
    return data.map((row,i)=>{
      const fields=row.split(',')
      assert.equal(fields.length,columns.length)
      assert.equal(fields[at],trace.player)
      assert.equal(Number(fields[columns.indexOf('tick')]),i)
      assert.equal(Number(fields[columns.indexOf('steering')]),a.inputs[i].steer)
      assert.ok(fields.slice(at+2).every(s=>Number.isFinite(Number(s))))
      fields.splice(at,1)
      return fields.join(',')
    })
  }
  assert.deepEqual(decode(g.comparison!.trace),decode(a.trace))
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

test('a free-roam marker restores warm tires, springs, traffic, cones and changing weather repeatedly',()=>{
  const g=new Session()
  g.changeCar(5);g.screen='drive';g.condition(4,true)
  g.forecast.step(26.3)
  for(let k=0;k<445;k++)g.tick({...idle,throttle:.94,steer:k>399?.284:0})
  const v=g.player
  g.practice.cones[3].active=true
  g.practice.cones[3].tip.v.set(-1,3,1.6)
  g.worldTime=21.6
  const traffic=()=>JSON.stringify([g.traffic.time,...g.traffic.cars.map(m=>[m.s,m.vehicle.x,m.vehicle.gear,m.vehicle.vx,m.command,m.delay,m.remote])])
  const stateNow=()=>[state(v),traffic(),JSON.stringify([g.forecast,g.headlights,g.worldTime,g.practice,g.drift])]
  const play=()=>{
    for(let i=0;i<187;i++)g.tick({...idle,throttle:+(i>42),steer:i<80?.78:-.28,handbrake:+(i<33)})
    g.worldTime+=1
    return stateNow()
  }
  const start=stateNow()
  g.toggleMarker(.275)
  assert.equal(g.marker?.axis,.275)
  const a=play()
  assert.notDeepEqual(a,start)
  g.switchModel()
  assert.equal(g.player,v)
  assert.deepEqual(stateNow(),start)
  const b=play()
  assert.notEqual(a[0],b[0])
  g.reset()
  assert.deepEqual(stateNow(),start)
  assert.deepEqual(play(),b)
  g.switchModel()
  assert.deepEqual(stateNow(),start)
  assert.deepEqual(play(),a)
  g.toggleMarker()
  assert.equal(g.marker,undefined)
  g.toggleMarker();g.changeCar(2);assert.equal(g.marker,undefined)
  g.toggleMarker();g.condition(2);assert.equal(g.marker,undefined)
  g.toggleMarker();g.begin(0);assert.equal(g.marker,undefined)
  g.toggleMarker();assert.equal(g.marker,undefined)
})

test('a marked hot B car is independent of the moving originals and returns to the same B run',()=>{
  const g=new Session()
  g.screen='drive';g.changeCar(1);g.switchModel()
  const v=g.player
  for(let i=0;i<481;i++)g.tick({...idle,throttle:1,steer:i<425?0:.7})
  assert.ok(v.response.angle.some(x=>Math.abs(x)>.001))
  g.toggleMarker(.7)
  const start=state(v)
  const run=()=>{
    for(let i=0;i<104;i++)g.tick({...idle,throttle:.66,steer:i<50?-.6:0})
    return state(v)
  }
  const b=run()
  g.switchModel();assert.equal(state(v),start)
  const a=run()
  assert.notEqual(a,b)
  g.switchModel();assert.equal(state(v),start);assert.equal(run(),b)
})

test('a test tune carries over to both cars and resets without writing to a custom garage setup',()=>{
  const g=new Session()
  g.changeCar(5)
  const garage=g.settings.setups[5]
  garage.rate=131
  const saved=structuredClone(garage)
  const drift=preset(cars[5],1)
  g.startLesson(1,false,true,10,1)
  for(const reset of [()=>g.reset(),()=>g.switchModel(),()=>g.tune(),()=>g.startLesson(2,false,true,g.entryDelta,g.testSetup)]){
    reset()
    assert.deepEqual(g.player.setup,drift)
    assert.deepEqual(g.comparison!.car.setup,drift)
    assert.deepEqual(garage,saved)
    assert.equal(g.entryDelta,10)
  }
  for(const exit of [()=>g.quitRace(),()=>g.warp(0),()=>g.begin(0)]){
    g.startLesson(0,false,true,-5,2)
    assert.deepEqual(g.player.setup,preset(cars[5],2))
    exit()
    assert.equal(g.testSetup,-1)
    assert.equal(g.player.setup,garage)
    assert.deepEqual(g.settings.setups[5],saved)
  }
})

test('a light brush ends both clean traces even below the damage threshold',()=>{
  for(const other of [false,true]){
    const g=new Session()
    g.startLesson(0,false,true)
    const pair=g.comparison!
    while(pair.elapsed<.25)g.tick(idle)
    const car=other?pair.car:g.player
    const last=pair.elapsed,rows=pair.trace.length
    const step=car.step
    // Supply a shallow contact normal perpendicular to the current
    // velocity. This touches the rail without triggering damage.
    car.step=function(...args){
      step.apply(this,args)
      const speed=Math.hypot(this.vx,this.vz)
      this.hit(-this.vz/speed,this.vx/speed,.0003)
    }
    g.tick(idle)
    car.step=step
    assert.equal(car.impact,0)
    assert.equal(car.touchedWall,true)
    assert.equal(pair.stopped,true)
    assert.equal(pair.elapsed,last)
    assert.equal(pair.other.contact,other)
    assert.equal(pair.driving.contact,!other)
    assert.equal(pair.trace.length,rows+1)
    const lines=pair.trace.csv().trim().split('\r\n')
    const clean=lines[0].split(',').indexOf('clean')
    assert.equal(lines.at(-2)!.split(',')[clean],'1')
    assert.equal(lines.at(-1)!.split(',')[clean],'0')
    g.tick(idle)
    assert.equal(car.touchedWall,false)
    assert.equal(pair.trace.length,rows+1)
  }
})

test('the recovery measurement needs 0.6 seconds of clean uninterrupted lift',()=>{
  for(const cut of ['none','touch','power','brake','clutch']){
    const g=new Session()
    g.startLesson(0,false,true)
    const a=g.player,b=g.comparison!.car,trace=g.comparison!.trace
    a.slip=-.29
    trace.capture(0,0,{...idle,throttle:1},a,b,true)
    for(let k=1;k<=72;k++){
      const command={...idle}
      a.slip=.07;b.slip=-.013
      if(k===39){
        if(cut==='power')command.throttle=1
        if(cut==='brake')command.brake=1
        if(cut==='clutch')command.clutch=1
      }
      trace.capture(k*stepTime,0,command,a,b,!(cut==='touch'&&k>=39))
      if(k<72)assert.equal(trace.liftSample,undefined)
    }
    if(cut==='none')assert.deepEqual(trace.liftSample,[.07*(180/Math.PI),.013*(180/Math.PI)])
    else assert.equal(trace.liftSample,undefined)
  }
})

test('two saved editions swap sides without changing the restart, column order or trajectory',()=>{
  const g=new Session(),reference=editions.find(x=>x.name==='B05')!
  g.changeCar(0);g.condition(1,true)
  g.player.handling=candidate
  g.worldTime=125.8
  g.startLesson(0,false,true,0,0,reference)
  const pose=()=>[state(g.player),state(g.comparison!.car),g.worldTime,JSON.stringify(g.forecast)]
  const entry=pose()
  const run=()=>{
    const comp=g.comparison!
    assert.deepEqual(comp.rows.map(row=>row.name),['B05',candidate.name])
    while(g.race!.elapsed< -stepTime)g.tick(idle)
    for(let i=0;i<643;i++)g.tick({...idle,steer:+(i>=280),handbrake:+(i>=280&&i<307),throttle:+(i>=307&&i<530)})
    assert.ok(comp.rows[0].peak>comp.rows[1].peak+4)
    assert.equal(comp.trace.baseline,'B05')
    assert.equal(comp.trace.alternate,candidate.name)
    assert.ok(comp.trace.filename.endsWith('-B05-'+candidate.name+'.csv'))
    const [header,...data]=comp.trace.csv().trim().split(/\r?\n/)
    const columns=header.split(',')
    const read=(row:string[],name:string)=>row[columns.indexOf(name)]
    return data.map(row=>{
      const cells=row.split(',')
      assert.equal(read(cells,'baseline'),'B05')
      assert.equal(read(cells,'driven'),g.model)
      assert.equal(read(cells,'candidate'),candidate.name)
      cells.splice(columns.indexOf('driven'),1)
      return cells.join(',')
    })
  }
  const first=run()
  assert.equal(g.swapTarget,reference)
  g.switchModel()
  assert.equal(g.player.handling,reference);assert.equal(g.swapTarget,candidate)
  assert.deepEqual(pose(),entry)
  g.reset()
  assert.equal(g.player.handling,reference)
  assert.deepEqual(run(),first)
  g.startLesson(1,false,true)
  assert.deepEqual(g.comparison!.rows.map(v=>v.name),['B05',candidate.name])
  g.quitRace()
  assert.equal(g.model,'B05')
  g.switchModel();assert.equal(g.model,'A')
  g.switchModel();assert.equal(g.model,'B05')
  assert.equal(new Session().model,'A')
})

test('returning to A after a two-edition comparison keeps the exact same corner snapshot',()=>{
  const g=new Session()
  g.condition(4,true)
  g.startLesson(3,false,true,5,2)
  const entry=state(g.player),weather=JSON.stringify(g.forecast)
  for(let i=0;i<496;i++)g.tick({...idle,throttle:.65,steer:.75})
  g.player.handling=candidate
  g.startLesson(3,true,true,0,-1,editions[4])
  assert.equal(g.swapTarget,editions[4])
  assert.equal(state(g.player),entry)
  g.startLesson(3,true,true,0,-1,null)
  assert.equal(g.swapTarget,undefined)
  assert.equal(g.comparison!.rows[0].name,'A')
  assert.equal(g.entryDelta,5)
  assert.equal(g.testSetup,2)
  g.switchModel()
  assert.equal(g.model,'A')
  assert.equal(state(g.player),entry)
  assert.equal(JSON.stringify(g.forecast),weather)
})
