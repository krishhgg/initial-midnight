import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {seat} from '../src/sim/seat'
import {cars} from '../src/sim/cars'
import {idle,stepTime,Vehicle} from '../src/sim/dynamics'
import {pass,shiosai} from '../src/sim/roads'
import {gaugeValue} from '../src/sim/telemetry'
import {Session} from '../src/sim/session'
import {Camera} from '../src/render/camera'
import {Mirrors} from '../src/render/mirrors'
import {driverFrame,forEachDial,uploadInstruments} from '../src/render/cabin'
import {rangeOfMotion} from '../tools/arm-check'
import {sweep} from '../src/render/instruments'
import {depositOffset,pilotOffset} from '../src/render/wheels'

test('Each car keeps a separate odometer across travel, recovery, events and reloads',()=>{
  const data=new Map<string,string>()
  const storage={getItem:(k:string)=>data.get(k),setItem:(k:string,v:string)=>data.set(k,v)}
  Object.assign(globalThis,{localStorage:storage})
  try{
    const session=new Session()
    session.screen='drive';session.warp(21)
    const v=session.player
    for(let n=0;n<636;n++)session.tick({...idle,throttle:1})
    const odo=v.odometer,charge=v.fuel
    assert.ok(odo>45&&odo<110)
    assert.ok(charge<1&&charge>.99)
    session.reset();session.warp(2);session.begin(1)
    assert.equal(v.odometer,odo)
    assert.equal(v.fuel,charge)
    session.quitRace();session.changeCar(2)
    assert.equal(v.odometer,0)
    v.place(shiosai.at(1271),12.94)
    session.screen='drive'
    for(let n=0;n<241;n++)session.tick(idle)
    assert.ok(v.odometer>23&&v.odometer<27)
    session.changeCar(0)
    const loaded=new Session()
    assert.equal(loaded.player.odometer,odo)
    assert.equal(loaded.player.fuel,charge)
    loaded.screen='drive';loaded.warp(12)
    for(let i=0;i<128;i++)loaded.tick(idle)
    assert.equal(loaded.player.fuel,1)
    assert.ok(loaded.settings.odometer[2]>23)
    assert.equal(loaded.settings.odometer[3],0)
    loaded.save()
    data.set('kasane.handling.1','{"odometer":[-2,null,"NaN"],"tank":[1.12,0,""]}')
    const settings=new Session().settings
    assert.ok(settings.tank.every(v=>v>=.048&&v<=1))
    assert.ok(settings.odometer.every(v=>v===0))
  }finally{Reflect.deleteProperty(globalThis,'localStorage')}
})

test('Loaded and idling engines give distinct readings over a thirty-second run',()=>{
  for(const spec of cars){
    const p=pass.at(127)
    const a=new Vehicle(spec),b=new Vehicle(spec)
    a.place(p);b.place(p)
    for(let n=0;n<3600;n++){
      a.step({...idle,throttle:1},0,stepTime,true)
      b.step(idle,0,stepTime,true)
    }
    assert.ok(a.waterC>b.waterC&&a.oilC>b.oilC)
    assert.ok(a.oilC<149&&a.waterC<109)
    assert.ok(a.fuel<b.fuel&&a.fuel>.975)
    if(spec.turbo)assert.ok(gaugeValue(a,'boost')-gaugeValue(b,'boost')>.825)
    for(const needle of seat(spec).dials){
      const value=gaugeValue(a,needle.kind)
      assert.ok(value>=needle.low&&value<=needle.high,spec.id+' '+needle.kind)
    }
  }
})

test('Both rear quarters are visible from the driver seat and the reflected traffic keeps its lane',()=>{
  const camera=new Camera()
  camera.mode=3
  const mirrors=new Mirrors()
  for(const spec of cars){
    const v=new Vehicle(spec)
    v.place(pass.at(220))
    const frame=driverFrame(v)
    const {x}=seat(spec)
    for(const sign of [-1,1,0]){
      camera.chase(v,0,false,true)
      for(let n=0;n<34;n++)camera.chase(v,1/60,false,false,sign)
      const visible=mirrors.update(v,camera.camera)
      const pane=sign===0?0:sign<0?1:2
      assert.ok(visible&(1<<pane))
      const mirror=mirrors.panes[pane]
      const target=new Vector3(sign*3.45-x,-.345,9.1).applyMatrix4(frame).project(mirror.camera)
      assert.ok(Math.max(Math.abs(target.x),Math.abs(target.y))<.98,spec.id+' '+sign)
      if(sign){
        const opposite=new Vector3(-sign*3.45-x,-.23,9.1).applyMatrix4(frame).project(mirror.camera)
        assert.ok(Math.abs(opposite.x)>1)
      }
    }
  }
})

test('the wrists remain on the rim or selector and both sleeves meet at the elbow',()=>{
  const result=rangeOfMotion()
  assert.equal(result.frames,16170)
  assert.ok(result.gap<.00001&&result.grip<.00001&&result.shift<.00001)
  assert.ok(result.clearance>.024)
})

test('exterior gauges use the cockpit needles at every seat without touching adjacent pilots',()=>{
  const data=new Float32Array(pilotOffset(6)+5)
  for(const [i,spec] of cars.entries()){
    const v=new Vehicle(spec)
    const pilot=i%6,offset=pilotOffset(pilot)+84
    assert.equal(depositOffset-84,64)
    data.fill(-911)
    v.rpm=5720;v.speed=37.32;v.oilC=96;v.waterC=85;v.boost=.68
    uploadInstruments(data,offset,v)
    const p=seat(spec)
    let k=0
    forEachDial(v,(_,angle)=>{
      assert.ok(Math.abs(data[offset+4+k]-angle)<.000001)
      k++
    })
    assert.equal(k,2+p.dials.length)
    assert.ok(k<=9)
    assert.ok(Math.abs(data[offset+4]-sweep*(1-2*5720/p.tach.full))<.000001)
    assert.ok(Math.abs(data[offset+5]-sweep*(1-2*37.32*3.6/p.speed.full))<.000001)
    assert.equal(data[offset-1],-911)
    assert.equal(data[pilotOffset(pilot+1)],-911)
    assert.ok(data.every(Number.isFinite))
  }
})

test('Front windows reverse under load, stay put on recovery, and stop precisely at each seal',async()=>{
  const {windGlass,windowStops}=await import('../src/sim/windows')
  const game=new Session(),v=game.player
  game.screen='drive';game.settings.windows=3
  for(let i=0;i<75;i++)game.tick(idle)
  assert.ok(v.windowTravel>.25&&v.windowTravel<.38)
  assert.ok(v.windowRate>.5)
  const start=v.windowTravel
  game.reset()
  assert.equal(start,v.windowTravel)
  game.settings.windows=0
  game.tick(idle)
  assert.ok(v.windowTravel>start)
  for(let i=0;i<176;i++)game.tick(idle)
  assert.equal(v.windowRate,0);assert.equal(v.windowTravel,0)
  for(const target of [3,1,2,0,1,3,2]){
    let done=0
    const sign=Math.sign(windowStops[target].drop-v.windowTravel)
    while(v.windowTravel!==windowStops[target].drop){
      const previous:number=v.windowTravel
      windGlass(v,target,stepTime)
      assert.ok(sign*(v.windowTravel-previous)>=0)
      assert.ok(v.windowTravel>=0&&v.windowTravel<=1&&Math.abs(v.windowRate)<=.54)
      if(++done>309)assert.fail('regulator did not reach stop '+target)
    }
    assert.equal(v.windowRate,0)
    const u=new Float32Array(pilotOffset(6))
    uploadInstruments(u,pilotOffset(0)+84,v)
    assert.ok(Math.abs(u[pilotOffset(0)+85]-windowStops[target].drop)<1e-6)
  }
  game.settings.windows=1;game.changeCar(4)
  assert.equal(v.windowTravel,.12)
})
