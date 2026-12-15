import {test} from 'node:test'
import assert from 'node:assert/strict'
import {idle,stepTime,Vehicle} from '../src/sim/dynamics'
import {LeadLine,PairTurn,type Bearing} from '../src/sim/tandem'
import {events,eventAtLevel,Race,opponentFor} from '../src/sim/race'
import {courses} from '../src/sim/hairpins'
import {cars} from '../src/sim/cars'
import {Session} from '../src/sim/session'
import {Replay} from '../src/sim/replay'
import {ChaseDriver} from '../tools/pair-driver'
import {prepare} from '../tools/takes'

test('the reference is interpolated by road distance and ignores stops or reverse travel',()=>{
  const path=new LeadLine(37)
  path.record(11.5,1,-.6,27,3)
  path.record(15.5,-1,-.2,19,5)
  path.record(15.5,-3,-1,0,6)
  path.record(9,0,1,12,17)
  assert.equal(path.at(4),undefined)
  assert.equal(path.at(16),undefined)
  const p=path.at(12.625)!
  assert.ok(Math.abs(p.angle+.4875)<.00001)
  assert.equal(p.speed,24.75)
  assert.equal(p.time,3.5625)
  assert.equal(p.offset,.4375)
})
test('match scoring requires the right direction, clearance and sustained slip',()=>{
  const curve=courses.parking[3]
  const ref={angle:-.526,speed:16.4,offset:-1.5,time:2}
  const score=(car:Partial<Bearing>={},gap=2,legal=true)=>{
    const bend=new PairTurn(curve)
    for(let j=0;j<225;j++)bend.add(.238,ref,{speed:ref.speed,slip:ref.angle,isDrifting:true,offset:ref.offset,...car},gap,legal)
    return bend.score
  }
  assert.equal(score(),100)
  assert.equal(score({slip:.526}),0)
  assert.equal(score({isDrifting:false}),0)
  assert.equal(score({},4,false),0)
  assert.equal(score({},36),0)
  assert.equal(score({},-1),0)
  assert.ok(score({},22)<score({},13))
  assert.ok(score({speed:7})<score({speed:14}))
  assert.ok(score({slip:-.21})<score({slip:-.48}))
  assert.ok(score({offset:2.4})<score({offset:-1.2}))
})
test('losing a corner does not erase a previous bank and reverse passes cannot farm it',()=>{
  const r=new Race(events[51],new Vehicle(cars[0]))
  const t=r.tandem!,lead=r.driver!.vehicle,v=r.car
  const sample=(s:number,crash=false,pass=false)=>{
    const ahead=s+(pass?-2:9)
    v.place(r.spec.route.at(s));lead.place(r.spec.route.at(ahead))
    for(const car of [v,lead]){
      car.speed=car.u=14
      car.slip=-(t.current?.entry.side??1)*.573
      car.yaw=-car.slip
    }
    t.update(v,lead,s,ahead,s/14,crash,true)
  }
  for(const [i,b] of t.turns.entries()){
    const {start,end}=b.entry
    for(let s=start-21;s<=end+7;s+=.25){
      const near=s>start+24&&s<start+30
      sample(s,i===1&&near,i===2&&near)
      if(i===0&&Math.abs(s-(start+36))<.01){
        const length=b.length
        sample(s-17);sample(s-1);sample(s)
        assert.equal(b.length,length)
      }
      if(i===3&&near)t.foul(s)
    }
    assert.ok(b.complete)
  }
  assert.equal(t.turns[0].score,100)
  assert.ok(t.turns[1].contact&&t.turns[2].passed&&t.turns[3].contact)
  assert.equal(t.incidents,1)
  assert.equal(t.total,100)
})
test('each tandem course leaves the leader a runout and preserves saved event ids',()=>{
  assert.deepEqual(events.flatMap((e,i)=>e.pair?[i]:[]),[51,52,53])
  for(const id of [51,52,53]){
    const spec=events[id]
    assert.ok(spec.runout!.length>spec.route.length+42)
    for(let car=0;car<cars.length;car++)assert.notEqual(car,opponentFor(spec,car))
    const goals=[0,1,2].map(i=>eventAtLevel(id,i,0).target)
    assert.ok(goals[0]<goals[1]&&goals[1]<goals[2])
    assert.ok(goals[2]<100*courses[spec.pair!].length)
  }
})
test('the lead car waits after a delayed launch and takes the first bend under power',()=>{
  const r=new Race(eventAtLevel(51,1,0),new Vehicle(cars[0]))
  const lead=r.driver!,pilot=new ChaseDriver(r)
  for(let i=0;i<16/stepTime;i++)r.tick(idle,0)
  assert.ok(lead.s<29&&lead.vehicle.speed<1)
  assert.equal(lead.vehicle.gear,1)
  let slide=0
  for(let i=0;i<19/stepTime;i++){
    r.tick(pilot.think(0),0)
    slide+=Number(lead.vehicle.isDrifting)*stepTime
  }
  assert.ok(slide>2)
  assert.ok(lead.s>235)
})
for(const [stage,car,weather] of [[51,3,1],[52,5,0],[53,1,2]]){
  test('a full pair can finish, bank points and replay both cars at '+events[stage].title,()=>{
    const g=new Session()
    g.settings.records[stage]=0
    const step=prepare(g,{stage,car,weather,difficulty:1,start:0,duration:155})
    const r=g.race!,t=r.tandem!
    let hit=0
    for(let i=0;i<24000&&!r.outcome;i++){
      step()
      hit=Math.max(hit,g.player.impact,r.driver!.vehicle.impact)
    }
    assert.equal(g.screen,'results')
    assert.equal(r.outcome,'won')
    assert.equal(t.incidents,0)
    assert.equal(hit,0)
    assert.equal(t.index,t.turns.length)
    for(const b of t.turns)assert.ok(b.complete&&b.length>12&&b.score>0&&b.score<=100)
    assert.equal(t.total,t.turns.reduce((n,b)=>n+b.score,0))
    assert.equal(g.settings.records[stage],t.total)
    assert.ok(g.settings.victories[stage]&&g.newBest)
    const playback=new Replay(g.recording!)
    playback.seek(playback.duration*.45)
    assert.equal(playback.rivals.length,1)
    assert.notEqual(playback.rival.spec,playback.car.spec)
    assert.ok(playback.rival.speed>5&&playback.car.speed>5)
  })
}
