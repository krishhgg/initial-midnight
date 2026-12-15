import test from 'node:test'
import assert from 'node:assert/strict'
import { idle, stepTime, Vehicle } from '../src/sim/dynamics'
import { cars } from '../src/sim/cars'
import { formatTime, Session, prefs, spawnSites } from '../src/sim/session'
import { Driver, eventAtLevel, events, Race, rivalPaces } from '../src/sim/race'
import { instruction, notes } from '../src/sim/guide'
import { downhill } from '../src/sim/roads'
import {surfaceAt} from '../src/sim/yard'
import { Forecast } from '../src/sim/weather'
import { attempt } from '../tools/drift-run'

test('tenths of seconds carry across a minute at the finish',()=>{
  assert.equal(formatTime(59.999),'1:00.00')
  assert.equal(formatTime(119.994),'1:59.99')
  assert.equal(formatTime(125.01),'2:05.01')
})
test('weather transitions keep a normalized sun and reach day, rain and night',()=>{
  const forecast=new Forecast()
  forecast.select(4,true)
  let day=false,rain=false,night=false
  for(let i=0;i<310*10;i++){
    forecast.step(.1)
    const {sun,wet,rain:fall,night:dark}=forecast.current
    assert.ok(Math.abs(sun.length()-1)<.0001 && wet>=0 && wet<=1)
    if(wet<.03)day=true
    if(fall>.98)rain=true
    if(dark>.98)night=true
  }
  assert.ok(day&&rain&&night)
})
test('every event has a continuous ordered list of approach notes',()=>{
  for(const e of events){
    let last=-1
    const corners=notes(e.route)
    assert.ok(corners.length>=2)
    for(const c of corners){
      assert.ok(c.entry>=last&&c.apex>=c.entry&&c.apex<=c.exit)
      last=c.exit
    }
  }
  const v=new Vehicle(cars[2])
  v.place(downhill.at(30),42)
  const dry=instruction(downhill,30,v,0)!
  const wet=instruction(downhill,30,v,1)!
  assert.ok(wet.kmh<dry.kmh)
  assert.ok(wet.slow&&wet.side===1)
})
test('difficulty changes the opponent, drift goal and the time allowed',()=>{
  assert.ok(rivalPaces[0]<rivalPaces[2])
  assert.ok(eventAtLevel(2,0,1).target<eventAtLevel(2,2,0).target)
  for(const id of [1,5]){
    assert.ok(eventAtLevel(id,0,0).target>eventAtLevel(id,1,0).target)
    assert.ok(eventAtLevel(id,2,1).target>eventAtLevel(id,2,0).target)
  }
})
test('a short handbrake application scores in all seven models on the pass',()=>{
  for(let i=0;i<cars.length;i++){
    const run=attempt(i,i%2,.33,.824)
    assert.notEqual(run.outcome,'stuck')
    assert.ok(run.total>=eventAtLevel(2,0,i%2).target,JSON.stringify(run))
  }
})
test('an impact or recovery loses the live drift but preserves banked points',()=>{
  const r=new Race(eventAtLevel(2,0,0),new Vehicle(cars[5]))
  const v=r.car
  Object.assign(v,{speed:18,u:16,yaw:1,slip:-.5})
  for(let n=0;n<141;n++)r.drift.step(v,stepTime)
  assert.ok(r.drift.chain>1&&r.drift.combo>250)
  v.slip=0
  for(let n=0;n<150;n++)r.drift.step(v,stepTime)
  const total=r.drift.total
  assert.ok(total>250)
  v.slip=-.4;r.drift.step(v,stepTime)
  assert.ok(r.drift.combo>0)
  v.registerImpact(8);r.drift.step(v,stepTime)
  assert.equal(r.drift.combo,0)
  v.impact=0;r.drift.step(v,stepTime);r.restore()
  assert.equal(r.drift.combo,0)
  assert.equal(total,r.drift.total)
})
test('finish, personal best, successful event and vehicle preferences survive a reload',()=>{
  const store=new Map<string,string>()
  Object.assign(globalThis,{localStorage:{
    getItem:(key:string)=>store.get(key),setItem:(key:string,value:string)=>store.set(key,value)
  }})
  try{
    const game=new Session()
    game.changeCar(4)
    game.condition(1,true)
    game.begin(1)
    const pilot=new Driver(game.race!.spec.route,game.player,.824)
    for(let i=0;i<35000&&game.playing;i++)game.tick(pilot.think(0))
    assert.equal(game.screen,'results')
    assert.equal(game.race?.outcome,'won')
    const settings=prefs()
    assert.ok(settings.records[1]>90&&settings.records[1]<game.race!.spec.target)
    assert.equal(settings.car,4)
    assert.equal(settings.victories[1],true)
    const old=settings.records[1]
    game.begin(1)
    game.race!.elapsed=old+10
    game.race!.outcome='lost'
    game.tick(idle)
    assert.equal(prefs().records[1],old)
    store.set('kasane.handling.1','garbage')
    assert.equal(prefs().car,0)
  }finally{Reflect.deleteProperty(globalThis,'localStorage')}
})
test('fast travel drops drivers on the selected driving surface with traffic clear',()=>{
  const game=new Session()
  game.settings.traffic=2
  for(const id of spawnSites.keys()){
    game.warp(id)
    const player=game.player
    const site=spawnSites[id]
    const contact=surfaceAt(player.x,player.z,player.y)
    assert.equal(player.y,site.road.at(site.s,site.offset??-1.67).y,site.name)
    assert.ok(contact&&contact.edge<0,site.name)
    assert.equal(contact.road.id,site.road.id)
    if(site.offset!==undefined)assert.ok(Math.abs(contact.offset-site.offset)<.05)
    assert.equal(player.speed,0)
    assert.ok(game.traffic.cars.every(m=>Math.hypot(m.vehicle.x-player.x,m.vehicle.z-player.z)>5))
  }
})
