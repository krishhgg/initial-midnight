import {Effects} from "../src/render/effects"

import assert from 'node:assert/strict'
import test from 'node:test'
import { angle,distance } from '../src/sim/math'
import { idle,stepTime } from '../src/sim/dynamics'
import { Driver } from '../src/sim/race'
import { Session } from '../src/sim/session'
import { Replay } from '../src/sim/replay'
import { Ghost } from '../src/sim/ghost'
import { Camera } from '../src/render/camera'
import { Director,panPosition,sightline } from '../src/render/director'
import { SlidingDriver } from '../tools/drift-run'

function record(stage=0,seconds=60,weather=4){
  const g=new Session()
  g.condition(weather,true)
  g.changeCar(1)
  g.begin(stage)
  const r=g.race!
  const driver=r.spec.mode==='drift'?new SlidingDriver(r,.83):new Driver(r.spec.route,g.player,.83)
  driver.lateral=-1.7
  const samples=[]
  while(!r.outcome&&r.elapsed<seconds){
    g.settings.windows=r.elapsed>5?0:r.elapsed>2?3:0
    g.tick(driver.think(g.forecast.current.wet,r.driver?.vehicle))
    const v=g.player
    if(r.elapsed>=0)samples.push({time:r.elapsed,s:r.progress,x:v.x,z:v.z,rpm:v.rpm,wet:g.forecast.current.wet,turn:v.wheelTurn[0],look:v.look,reach:v.reach,lever:v.leverZ,window:v.windowTravel,rate:v.windowRate})
    g.worldTime+=stepTime
  }
  return {g,r,recording:g.recording!,samples}
}

test('a six-car recording crosses storage pages without aliasing adjacent car poses',()=>{
  const {recording}=record(20,8,3)
  const previous=new Map<ArrayBufferLike,number>()
  for(const key of recording.frames){
    assert.equal(key.opponents.length,5)
    for(const p of [key.player,...key.opponents]){
      const end=previous.get(p.buffer)??0
      assert.equal(p.byteOffset,end)
      previous.set(p.buffer,end+p.byteLength)
      assert.ok(Number.isFinite(p[0]+p.at(-1)!))
    }
  }
  assert.ok(previous.size>=3&&previous.size<6)
})

test('an interpolated run tracks wheel revolutions, path and forecast across a weather transition',()=>{
  const {g,r,recording,samples}=record()
  assert.equal(recording.frames.length,1201)
  const persisted=JSON.stringify(g.settings)
  const finish=r.progress
  const play=new Replay(recording)
  let maxPath=0,maxTurn=0
  for(let i=samples.length-1;i>=0;i-=7){
    const s=samples[i]
    play.seek(s.time)
    maxPath=Math.max(distance(s,play.car),maxPath)
    maxTurn=Math.max(Math.abs(angle(s.turn-play.car.wheelTurn[0])),maxTurn)
    assert.ok(Math.abs(play.forecast.current.wet-s.wet)<1e-6)
  }
  assert.ok(maxPath<.021,'maximum position error '+maxPath)
  assert.ok(maxTurn<.17,'maximum wheel error '+maxTurn)
  assert.equal(r.progress,finish)
  assert.equal(JSON.stringify(g.settings),persisted)
  assert.notEqual(play.player,g.player)
  assert.notEqual(play.rival,r.driver!.vehicle)
  assert.notEqual(play.practice,g.practice)
})
test('the recorded driver reaches for the selector, returns to the rim and tracks a turn after seeking',()=>{
  const {recording,samples}=record(0,39,0)
  const play=new Replay(recording)
  assert.ok(samples.some(s=>s.window===1))
  assert.ok(samples.some(s=>s.reach>.97))
  assert.ok(samples.some(s=>Math.abs(s.look)>.093))
  let changed=false
  for(const s of samples){
    if(Math.abs((s.time-recording.start)*20-Math.round((s.time-recording.start)*20))>.00001)continue
    play.seek(s.time)
    assert.ok(Math.abs(play.car.reach-s.reach)<.00001)
    assert.ok(Math.abs(play.car.leverZ-s.lever)<.00001)
    assert.ok(Math.abs(play.car.look-s.look)<.00001)
    assert.ok(Math.abs(play.car.windowTravel-s.window)<.00001)
    assert.ok(Math.abs(play.car.windowRate-s.rate)<.00001)
    if(s.lever>.042&&!s.reach)changed=true
  }
  assert.ok(changed)
})
test('replay handles a fractional last key and an unfinished rival run',()=>{
  const {recording,g}=record(4,280,3)
  const r=g.race!
  const t=new Replay(recording)
  t.advance(500)
  assert.ok(t.ended&&t.paused)
  assert.equal(t.time,r.elapsed)
  assert.ok(distance(t.car,g.player)<.00025)
  t.switchCar()
  assert.equal(t.car,t.rival)
  assert.ok(distance(t.car,r.driver!.vehicle)<.00025)
  t.play()
  assert.equal(t.cursor,0)
  t.rate=0
  t.advance(1)
  assert.ok(Math.abs(t.cursor-.25)<1e-7)
  t.play()
  assert.equal(t.advance(5),0)
  t.seek(-7)
  assert.equal(t.cursor,0)
})
test('manual recovery creates a cut without dragging the car back along the road',()=>{
  const {g,recording}=record(0,7,1)
  const old=recording.frames.at(-1)!
  g.reset()
  g.tick(idle)
  const reset=recording.frames.at(-1)!
  assert.ok(reset.cut)
  const play=new Replay(recording)
  play.seek((old.time+reset.time)*.5)
  assert.equal(play.player.x,old.player[0])
  assert.equal(play.player.z,old.player[2])
  play.seek(reset.time)
  assert.ok(distance(play.player,g.player)<.0001)
})
test('the trackside lens has a clear road corridor at each visibility probe',()=>{
  const {recording}=record(6,190,0)
  const t=new Replay(recording)
  const camera=new Camera(),director=new Director()
  let good=0,count=0
  for(let i=0;i<t.duration-2.8;i+=2.8){
    const eye=panPosition(t,i,i+2.8,count++)
    if(!eye)continue
    good++
    for(let j=0;j<9;j++){
      const time=i+2.8*j/8
      assert.ok(sightline(eye,recording.position(time,false)))
      t.seek(time)
      director.run(camera,t,1/60,0)
      assert.ok(camera.camera.projectionMatrix.elements.every(Number.isFinite))
    }
  }
  assert.ok(good>count*.45)
})
test('the drift yard can replay airborne cones and rewind them to the grid',()=>{
  const {g,recording}=record(8,3,1)
  const cone=g.practice.cones[8]
  cone.base.v.set(9,4,7)
  cone.active=true
  for(let i=0;i<35;i++)g.tick(idle)
  const t=new Replay(recording)
  const index=t.practice.cones[8]
  t.seek(recording.stop)
  assert.ok(index.point.y>12.21)
  assert.ok(Math.abs(index.orientation.length()-1)<.0001)
  t.seek(recording.start)
  assert.equal(index.point.x,index.x)
  assert.equal(index.point.z,index.z)
  assert.notEqual(cone.point.x,index.point.x)
})

test('the stored time trial line stays accurate to a centimetre and fades near the driver',()=>{
  const {recording,r}=record(10,175,0)
  const compact=Ghost.encode(recording)!
  const ghost=Ghost.decode(compact,r.elapsed)!
  assert.ok(compact.path.length<90000)
  assert.equal(Ghost.decode(compact,r.elapsed-.431),undefined)
  assert.equal(Ghost.decode({...compact,car:-1},r.elapsed),undefined)
  assert.equal(Ghost.decode({...compact,path:'YQ=='},r.elapsed),undefined)
  assert.ok(Math.abs(ghost.timeAt(230)-r.splits[0])<.025)
  for(const f of recording.frames){
    r.elapsed=f.time
    ghost.advance(r)
    assert.ok(Math.abs(ghost.car.x-f.player[0])<.001)
    assert.ok(Math.abs(ghost.car.z-f.player[2])<.001)
    assert.ok(Math.abs(ghost.car.y-f.player[1])<=.01)
    assert.ok(Math.abs(angle(ghost.car.a-f.player[3]))<.0001)
    assert.ok(Math.abs(ghost.progress-f.progress)<.126)
  }
  assert.equal(ghost.opacity,0)
  r.elapsed=15
  ghost.advance(r)
  r.car.x=ghost.car.x+11;r.car.z=ghost.car.z
  ghost.advance(r)
  assert.equal(ghost.opacity,1)
})

test('a wet replay seek restores four tire paths, lift and spray at the exact cursor',()=>{
  const {recording}=record(0,32,2)
  const playback=new Replay(recording)
  const samples=recording.frames.filter(f=>f.time>5)
  const t=samples.find(f=>{
    playback.seek(f.time)
    return Math.max(...playback.player.lift)>.069
  })!.time
  playback.seek(t)
  const old={time:playback.time,x:playback.car.x,y:playback.car.y,z:playback.car.z,wet:playback.forecast.current.wet,film:[...playback.car.filmMm],lift:[...playback.car.lift]}
  const fx=new Effects()
  fx.restore(playback)
  const check=()=>{
    assert.equal(playback.time,old.time)
    assert.equal(playback.car.x,old.x);assert.equal(playback.car.z,old.z)
    assert.equal(playback.car.y,old.y)
    assert.deepEqual(playback.car.filmMm,old.film)
    assert.deepEqual(playback.car.lift,old.lift)
    assert.equal(playback.forecast.current.wet,old.wet)
    assert.ok(fx.points.length>15)
    assert.ok(fx.tracks.traces.length>100)
    assert.ok(fx.prev.has(playback.player)&&fx.prev.has(playback.rival))
  }
  check()
  const end=fx.points.map(q=>q.pos.clone())
  const batch=()=>{const a=new Float32Array(8192*8);return a.slice(0,fx.tracks.write(playback.player,a)*8)}
  const strokes=batch()
  playback.seek(t-3.8);fx.restore(playback)
  playback.seek(t);fx.restore(playback)
  check()
  assert.deepEqual(fx.points.map(q=>q.pos),end)
  assert.deepEqual(batch(),strokes)
  playback.switchCar()
  fx.restore(playback)
  assert.ok(fx.prev.has(playback.rival)&&fx.prev.has(playback.player))
})

test('summit replay restores both cars’ exhaust at the cursor without accumulating clouds',()=>{
  const {recording}=record(15,6,1)
  const replay=new Replay(recording)
  const effects=new Effects()
  function frame(seconds:number){
    replay.seek(seconds)
    effects.restore(replay)
    assert.equal(replay.time,seconds)
    return effects.exhaust.jets.map(j=>[j.age,j.radius,j.opacity,...j.origin.toArray(),...j.velocity.toArray()])
  }
  const reference=frame(1.25)
  assert.ok(reference.some(j=>j[1]===.039))
  assert.ok(reference.some(j=>j[1]===.056))
  assert.equal(frame(5.5).length,0)
  assert.deepEqual(frame(1.25),reference)
  assert.equal(frame(recording.start).length,0)
  assert.deepEqual(frame(1.25),reference)
})
