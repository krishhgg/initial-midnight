import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vehicle,idle,stepTime} from '../src/sim/dynamics'
import {switchbacks,gallery,gallerySite,galleryHeight,pathGate,stairSite,stairFoot} from '../src/sim/nanase'
import {batter,columnRows,slopeEnd,slopeSurvey} from '../src/sim/rockface'
import {enclosure,underCover,galleryWater,surfaceWater} from '../src/sim/tunnel'
import {filmAt,runoff} from '../src/sim/pavement'
import {nanase,sevenBends,sevenClimb,nearest,pass,elevation} from '../src/sim/roads'
import {cars} from '../src/sim/cars'
import {events,Race,Driver,rivalPaces} from '../src/sim/race'
import {angle} from '../src/sim/math'
import {nameOfSetup} from '../src/sim/setup'

test('The fourth turn stair fits between the two sets of arrows and the guardrail ends',()=>{
  const {s,d,x,y,z}=pathGate
  const p=nanase.at(s,d)
  assert.ok(Math.hypot(p.x-x,p.y-y,p.z-z)<.00001)
  const {u,d:depth}=stairSite(p.x,p.z)
  assert.ok(Math.hypot(u,depth)<.00001)
  assert.ok(stairFoot(x,z))
  const {start,end}=switchbacks[3]
  const count=Math.ceil((end-start)/18)
  for(let k=0;k<count;k++){
    const a=(k+.263)/count*(end-start)
    assert.ok(Math.min(Math.abs(s-start-a),Math.abs(end-a-s))>3.98)
  }
  const edges=nanase.points.filter(p=>Math.abs(p.s-s)<1.56)
  assert.equal(edges.length,2)
  for(const p of edges){
    const q=nanase.at(p.s,5.845),{u}=stairSite(q.x,q.z)
    assert.ok(Math.abs(u)>1.33&&Math.abs(u)<1.68)
  }
})
test('Surveyed slope, temple grading and both tapers keep the paved shoulders clear',()=>{
  const survey=slopeSurvey(nanase)
  assert.equal(survey.rows.length,batter.columns)
  assert.equal(survey.line.length,survey.subdivisions*batter.columns+1)
  for(const [i,r] of survey.rows.entries()){
    assert.ok(r>=2&&r<=12&&r===columnRows(i))
    for(const j of [0,1])assert.ok(survey.line[(i+j)*survey.subdivisions][5]>r)
  }
  for(let s=batter.first-24;s<pathGate.s+32;s+=1.78){
    if(s>slopeEnd+21&&s<pathGate.s-36)continue
    for(const d of [-5.8,-4.82,0,4.82,5.8]){
      const p=nanase.at(s,d)
      assert.ok(elevation(p.x,p.z)<p.y-.099)
    }
  }
})

test('the seven clothoid turns drop into Kasane with a banked and constant-radius middle',()=>{
  const r=nanase
  assert.equal(switchbacks.length,7)
  assert.ok(r.length>2460&&r.length<2486)
  assert.equal(sevenBends.parts[0].sign,1)
  assert.equal(sevenClimb.parts[0].sign,-1)
  for(const d of [0,r.length]){
    const p=r.at(d),other=nearest(p.x,p.z,r)!
    assert.equal(other.road,pass)
    assert.ok(Math.abs(other.y-p.y)<.05)
    assert.ok(other.d<.1)
  }
  for(const [i,q] of switchbacks.entries()){
    assert.equal(q.side,i%2?-1:1)
    const p=r.at((q.start+q.end)*.5)
    assert.ok(Math.abs(1/p.bend-q.radius*q.side)<.19)
    assert.ok(p.slope<-.02&&p.bank*q.side<-.02)
    const heading=angle(r.at(q.end).a-r.at(q.start).a)
    assert.ok(Math.abs(heading-q.angle)<.006)
    assert.ok(heading*q.side>2.75)
  }
})

const event=events.find(e=>e.route===sevenBends&&e.mode==='duel')!
test('a clear course gives both specialist rivals room for seven sustained slides in wet and dry weather',()=>{
  for(const car of [0,1])for(const wet of [0,1]){
    const race=new Race(event,new Vehicle(cars[car]),rivalPaces[1])
    const rival=race.driver!,v=rival.vehicle
    assert.equal(v.spec,cars[car===0?1:5])
    assert.equal(nameOfSetup(v.spec,v.setup),'Drift')
    const longest=switchbacks.map(()=>0)
    let run=0
    for(let i=0;i<20000&&!race.outcome;i++){
      const before=v.distance
      race.tick({...idle,brake:.16,handbrake:1},wet)
      assert.ok(v.distance-before<.46&&v.impact===0)
      if(!v.isDrifting){run=0;continue}
      const index=switchbacks.findIndex(q=>q.start<v.road!.s&&q.end>v.road!.s)
      if(index>=0)longest[index]=Math.max(longest[index],++run*stepTime)
    }
    assert.ok(isFinite(rival.finish))
    assert.ok(Math.min(...longest)>1.31&&Math.max(...longest)>4.5,JSON.stringify(longest))
  }
})
test('the specialist straightens up behind a slower Silvia without touching either car or rail',()=>{
  const race=new Race(event,new Vehicle(cars[5]),rivalPaces[0])
  const rival=race.driver!,pilot=new Driver(event.route,race.car,.582)
  pilot.lateral=-1.7
  for(let i=0;i<23000&&!race.outcome;i++){
    race.tick(pilot.think(0,rival.vehicle),0)
    assert.equal(rival.vehicle.impact,0)
    assert.equal(race.car.impact,0)
  }
  assert.equal(race.outcome,'won')
})

import {BendSheet,hairpinCue} from '../src/sim/hairpins'
import {Drift,eventAtLevel} from '../src/sim/race'
import {preset,driftAssist} from '../src/sim/setup'
import {SlidePilot} from '../src/sim/slide'

test('turn credit needs a clean bank inside the hairpin, even when a chain spans two bends',()=>{
  const drift=new Drift()
  const sheet=drift.bends=new BendSheet()
  const v=new Vehicle(cars[0])
  const turn=(id:number,seconds:number)=>{
    v.place(nanase.at(switchbacks[id].start+23),18)
    v.slip=-.49*switchbacks[id].side;v.yaw=-v.slip
    for(let k=0;k<seconds*120;k++)drift.step(v,stepTime)
  }
  turn(0,1.4);assert.equal(sheet.count,0)
  v.impact=4;drift.step(v,stepTime)
  assert.equal(drift.total,0);assert.equal(sheet.lost[0],true)
  turn(0,1);turn(1,1)
  assert.equal(sheet.count,0)
  drift.bank()
  assert.equal(sheet.count,2)
  turn(0,.7);drift.bank()
  assert.equal(sheet.count,2)
  turn(2,.05);drift.bank()
  assert.equal(sheet.count,2)
  turn(2,1);drift.step(v,0,false);drift.bank()
  assert.equal(sheet.count,2)
  v.place(nanase.at(55))
  sheet.record(v,431,1);sheet.close(true)
  assert.equal(sheet.count,2)
  assert.ok(sheet.scores[0].seconds>1.69&&sheet.scores[0].angle>27)
})

test('the drift guide calls for earlier braking in rain, and names the active controls',()=>{
  const v=new Vehicle(cars[2]),sheet=new BendSheet()
  const b=switchbacks[0]
  v.place(nanase.at(b.start-46,-1.5),25)
  assert.equal(hairpinCue(v,0,sheet,false)!.brake,false)
  assert.equal(hairpinCue(v,1,sheet,false)!.brake,true)
  v.place(nanase.at(b.start-1,-1.5),18)
  assert.match(hairpinCue(v,1,sheet,false)!.tip,/SPACE/)
  assert.match(hairpinCue(v,1,sheet,true)!.tip,/X/)
})

test('expert requires all seven bends and the same target is attainable with both drivetrains',()=>{
  const id=events.findIndex(e=>e.route===sevenBends&&e.mode==='drift')
  assert.deepEqual([0,1,2].map(i=>eventAtLevel(id,i,0).bends),[2,4,7])
  for(const wet of [0,1])for(const car of [0,3]){
    const v=new Vehicle(cars[car])
    v.setup=preset(v.spec,1);v.assist=driftAssist
    const r=new Race(eventAtLevel(id,2,wet),v)
    const d=new Driver(r.spec.route,v,.82);d.lateral=-1.7;d.specialist=new SlidePilot(v)
    for(let i=0;i<28000&&!r.outcome;i++)r.tick(d.think(wet),wet)
    assert.equal(r.outcome,'won')
    assert.equal(r.drift.bends!.count,7)
    const straight=new Race(eventAtLevel(id,2,wet),v)
    straight.elapsed=144;straight.drift.total=51024
    const progress=straight.spec.route.length-1.2
    straight.progress=progress
    v.place(straight.spec.route.at(progress),17)
    for(let i=0;i<4&&!straight.outcome;i++)straight.tick(idle,wet)
    assert.equal(straight.outcome,'lost')
  }
})

test('the rock gallery follows the tangent and leaves a drier line behind the pier row',()=>{
  const {start,end}=gallery
  assert.ok(start>switchbacks[2].end+56&&end<switchbacks[3].start-56)
  for(let s=start-6;s<=end+6;s+=.5){
    const fromEnd=Math.min(s-start,end-s)
    for(const d of [-4.4,-2.1,0,2.1,4.4]){
      const pt=nanase.at(s,d)
      const p=nearest(pt.x,pt.z)!
      const g=gallerySite(pt.x,pt.z)
      const y=galleryHeight(g.u)
      assert.ok(Math.abs(g.u+gallery.center-s)<.00005&&Math.abs(g.v-d)<.00005)
      assert.ok(Math.abs(y-pt.y)<.00013)
      assert.equal(underCover(nanase,s),fromEnd>=0)
      const rain=surfaceWater(1,p)
      if(fromEnd>=16){
        assert.ok(enclosure(p)>.96)
        assert.ok(d>0?rain<.14:rain<.57)
      }else if(fromEnd< -1)assert.ok(!enclosure(p)&&rain===1)
      assert.equal(surfaceWater(0,p),0)
      assert.ok(Math.abs(rain-galleryWater(1,s,d))<.000001)
    }
  }
  assert.ok(galleryWater(1,998,-4.51)>galleryWater(1,998,4.51)*3)
})

test('each contact patch picks up the spray and grip transition at its own position',()=>{
  const c=cars[2],v=new Vehicle(c)
  for(const s of [940,946,997,1049,1056]){
    const spot=nanase.at(s,-2.876)
    v.place(spot)
    v.step(idle,1,stepTime)
    for(let i=0;i<4;i++){
      const d=(i%2===0?-1:1)*c.track*.5
      const run=v.frontAxle-(i>=2?c.wheelbase:0)
      const patch=nanase.at(s+run,d-2.876)
      const rain=galleryWater(1,patch.s,d-2.876)
      const mm=filmAt(patch.x,patch.z,d-2.876,rain,runoff(spot.slope,spot.bank))
      assert.ok(Math.abs(v.filmMm[i]-mm)<.000002,'tire '+i+' at '+s)
    }
  }
})

test('the chase car does not follow a distant slide across both lanes on a wet corner',()=>{
  const car=new Vehicle(cars[6])
  const race=new Race(event,car,rivalPaces[2])
  const pilot=new Driver(event.route,car,.835)
  pilot.lateral=-1.75
  let clearance=9
  let exit=false
  for(let i=0;i<10240&&!exit;i++){
    race.tick(pilot.think(1,race.driver!.vehicle),1)
    if(race.progress<685)continue
    clearance=Math.min(clearance,4.825-Math.abs(car.road!.offset))
    assert.equal(car.impactCooldown,0)
    exit=race.progress>904
  }
  assert.ok(exit&&clearance>.36,'outer clearance '+clearance.toFixed(2))
})
