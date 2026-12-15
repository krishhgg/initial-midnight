import test from 'node:test'
import assert from 'node:assert/strict'
import {cars} from '../src/sim/cars'
import {Session} from '../src/sim/session'
import {idle,stepTime,Vehicle} from '../src/sim/dynamics'
import {grade,lessons,pullTime,demonstration,lookAtDemo,rollingStart,loadSchool} from '../src/sim/school'
import {distance} from '../src/sim/math'
import {Forecast} from '../src/sim/weather'
import {Replay} from '../src/sim/replay'
import {Driver} from '../src/sim/race'
import {SlidePilot} from '../src/sim/slide'
import {keyboardLine} from '../tools/keyline'

test('every rolling start uses second or higher, with matching tire and driveline speeds',()=>{
  for(const q of lessons)for(const c of cars)for(const wet of [0,1]){
    const v=new Vehicle(c)
    v.manual=true
    const r=rollingStart(q,v,wet)
    const p=r.spec.route.at(0)
    assert.ok(v.kmh>45&&v.kmh<85)
    assert.ok(v.gear>1&&v.rpm<c.limit*.8)
    assert.ok(Math.abs(distance(v,p)-1.32)<.003)
    assert.ok(v.wheelSpeed.every(w=>Math.abs(w*c.radius-v.u)<.000001))
    const speed=v.speed,spot={x:v.x,z:v.z}
    for(let i=0;i<110;i++)r.tick({...idle,handbrake:1,throttle:1},wet)
    assert.ok(!distance(spot,v)&&speed===v.u&&v.hand===0)
  }
})

test('discrete buttons can bank every hairpin with the factory setups in dry, damp and wet conditions',()=>{
  for(const id of cars.keys())for(const q of lessons)for(const wet of [0,.57,1]){
    const target=pullTime(new Vehicle(cars[id]))
    const run=keyboardLine(q.id,id,wet,target-.013)
    assert.ok(run.win&&grade(run.score)>0,cars[id].id+' turn '+q.id+' wet '+wet+' '+JSON.stringify(run))
  }
})

test('a guide slides cleanly in every bend, and its controls follow a seeked replay',()=>{
  const weather=new Forecast()
  for(const w of [1,2])for(const q of lessons){
    weather.select(w,true)
    const ref=demonstration(q,weather,0,0),t=new Replay(ref.demo)
    assert.ok(!ref.impact&&ref.demo.race.outcome==='won')
    assert.ok(ref.angle>.37&&ref.angle<.88)
    const hand=ref.pedals.find(u=>u.handbrake>.6)!
    t.seek(hand.time+.113)
    assert.ok(lookAtDemo(ref,t.time).handbrake>.6&&t.car.hand>.41)
    t.seek(t.duration*.82)
    assert.ok(t.car.hand<.01&&lookAtDemo(ref,t.time).handbrake===0)
    t.seek(0)
    assert.equal(lookAtDemo(ref,t.cursor),ref.pedals[0])
  }
})

test('guide viewing, retrying and collecting stars cannot affect race records or the personal ghost',()=>{
  const game=new Session()
  game.condition(1,true)
  game.changeCar(5)
  game.settings.steering=3
  game.tune()
  const before=JSON.stringify([game.settings.records,game.settings.victories,game.settings.setups])
  game.screen='school'
  const first={x:game.player.x,z:game.player.z}
  game.previewLesson(0)
  const take=game.demo!.demo
  game.showLesson(0)
  assert.equal(game.replay!.take,take)
  assert.equal(distance(game.player,first),0)
  game.startLesson(0)
  assert.ok(!game.replay&&!game.demo&&!game.ghost)
  assert.equal(game.lesson!.guide.line.take,take)
  const start={x:game.player.x,z:game.player.z}
  for(let i=0;i<380;i++)game.tick(idle)
  assert.ok(distance(start,game.player)>17)
  game.reset()
  assert.equal(distance(start,game.player),0)
  assert.equal(game.race!.drift.total,0)
  assert.ok(game.race!.elapsed<0&&game.race!.elapsed>-1)
  const drive=new Driver(game.race!.spec.route,game.player,.822)
  drive.specialist=new SlidePilot(game.player)
  let line=false
  for(let i=0;i<24/stepTime&&!game.race!.outcome;i++){
    game.tick(game.race!.elapsed< -stepTime?idle:drive.think(0))
    if(game.lesson!.guide.opacity>.3){
      const d=distance(game.player,game.lesson!.guide.car)
      assert.ok(d>3&&d<19)
      line=true
    }
  }
  assert.equal(game.race!.outcome,'won')
  assert.ok(line&&game.newBest&&game.settings.school[0].model===5)
  const pb=game.settings.school[0].points
  assert.ok(pb>=100)
  game.startLesson(0,true)
  for(let i=0;i<1900&&!game.race!.outcome;i++)game.tick(idle)
  assert.ok(game.lesson!.blocked&&!game.newBest)
  assert.equal(game.settings.school[0].points,pb)
  game.quitRace()
  assert.equal(JSON.stringify([game.settings.records,game.settings.victories,game.settings.setups]),before)
  assert.ok(game.playing&&!game.lesson&&!game.race&&!game.replay&&!game.demo)
})

test('old and damaged school saves do not introduce false scores or impossible car choices',()=>{
  const empty=loadSchool(undefined)
  assert.equal(empty.length,7)
  assert.deepEqual(empty,loadSchool([{model:0,angle:20,points:-999},{model:38,angle:34,points:300},null,9]))
  assert.deepEqual([0,99,100,399,400,999,1000].map(grade),[0,0,1,1,2,2,3])
})
