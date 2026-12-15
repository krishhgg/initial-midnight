import {test} from 'node:test'
import assert from 'node:assert/strict'
import {elevation,azami,katsura,tsubaki,sayo,tsukimi,kogane,coast,nearest,longDescent,fourTurns,coveRun,azamiClimb} from '../src/sim/roads'
import {megane,railAxes,railPoint} from '../src/sim/megane'
import {overhead} from '../src/sim/canopies'
import {farmLanes,teaLots,teaClearance} from '../src/sim/sayo'
import {linkedTurns,surveyWest,katsuraBars,katsuraRibs} from '../src/sim/katsura'
import {angle,distance} from '../src/sim/math'
import {cars} from '../src/sim/cars'
import {Lane,westRuns} from '../src/sim/traffic'
import {complete} from '../tools/four'
import {approach} from '../tools/turnouts'

test('The western climb, pass and shore are continuous at all six junctions',()=>{
  for(const [a,s,b] of [
    [azami,0,tsukimi],[azami,azami.length,katsura],[sayo,0,katsura],
    [sayo,sayo.length,kogane],[tsubaki,0,katsura],[tsubaki,tsubaki.length,coast]
  ] as const){
    const p=a.at(s)
    const q=b.project(p.x,p.z)
    assert.ok(distance(p,q)<.035&&Math.abs(q.y-p.y)<.01)
    assert.ok(Math.abs(q.slope)+Math.abs(q.bank)<.005)
  }
  for(const road of [azami,katsura,tsubaki,sayo]){
    for(const p of road.points){
      assert.ok(Math.abs(p.bend)<.051&&Math.abs(p.slope)<.069)
      const q=nearest(p.x,p.z,undefined,p.y)
      assert.ok(q&&q.d<.1&&Math.abs(q.y-p.y)<.04)
      if(road===tsubaki&&p.s>=695&&p.s<=1300)assert.ok(Math.abs(p.y-7.61)+Math.abs(p.bank)<.00001)
    }
  }
})
test('Hillclimb, descent, uphill and drift distances advance through every route change',()=>{
  for(const event of [azamiClimb,longDescent,coveRun,fourTurns]){
    let s=0
    for(let m=0;m<=event.length;m+=1.37){
      const p=event.at(m),q=event.at(Math.min(m+1.37,event.length))
      const next=event.along(p.x,p.z,s)
      assert.ok(Math.abs(next.s-m)<.04&&Math.abs(angle(q.a-p.a))<.072)
      s=next.s
    }
  }
})
test('Each linked hairpin reaches its designed signed curvature and releases on a straight',()=>{
  assert.deepEqual(linkedTurns.map(t=>t.side),[1,-1,1,-1])
  assert.ok(Math.abs(katsura.project(sayo.points[0].x,sayo.points[0].z).s-surveyWest.fork)<.2)
  for(const b of linkedTurns){
    const p=katsura.at((b.start+b.end)/2)
    assert.ok(Math.abs(p.bend-b.side/b.radius)<.00021)
    assert.ok(b.side*p.bank<-.027)
    assert.ok(Math.abs(katsura.at(b.end+13).bend)<.00002)
  }
})
test('Digital controls and the Drift tune can bank all four corners with each car in dry and wet conditions',()=>{
  for(const i of cars.keys())for(const wet of [0,.57,1]){
    const r=complete(i,wet,20,1)
    assert.ok(r.result&&r.count===4&&!r.hits&&r.score>1150,JSON.stringify(r))
  }
})
test('Local vans can make every turning on both new routes in the rain',()=>{
  for(const route of westRuns)for(const sign of [-1,1]){
    const lane=new Lane(route,sign)
    assert.ok(lane.stops.length>=4)
    for(const part of route.parts)assert.ok(distance(route.at(part.end-.01),route.at(part.end%route.length))<.05)
    for(const i of lane.stops.keys()){
      const r=approach(lane,i)
      assert.ok(r.dist>137&&r.dist<139&&r.impacts===0&&r.maxDeviation<1.31&&r.edge<0,JSON.stringify(r))
    }
  }
})

test('The old railway clears both lanes and only shelters asphalt under the vault',()=>{
  const p=katsura.at(megane.s)
  assert.ok(distance(p,megane)<.001&&Math.abs(p.y-megane.y)<.002)
  for(const d of [-4,-1,0,1,4]){
    const q=katsura.at(megane.s,d)
    const {u,v}=railAxes(q.x,q.z)
    assert.ok(Math.abs(u)<megane.radius-3&&Math.abs(v)<.01)
    assert.ok(distance(railPoint(u,v),q)<.00001)
    assert.ok(overhead(q.x,q.y,q.z)>.36)
    assert.equal(overhead(q.x,q.y+megane.deck,q.z),0)
    for(const sign of [1,-1]){
      const a=katsura.at(megane.s+sign*4.1,d)
      assert.equal(overhead(a.x,a.y,a.z),0)
    }
  }
})

test('Rumble bars lift just the approaching wheels, with clear space between strips',()=>{
  for(const bend of linkedTurns)for(const dir of [1,-1]){
    const entry=dir===1?bend.start:bend.end
    for(const bar of katsuraBars){
      const start=entry-dir*bar.ahead
      const peak=start+dir*bar.length*.5
      assert.ok(Math.abs(katsuraRibs(peak,-dir*1.49)-bar.height)<1e-10)
      assert.equal(katsuraRibs(peak,0),0)
      assert.equal(katsuraRibs(peak,4.2),0)
      assert.equal(katsuraRibs(start-dir*.343,-dir*2.1),0)
    }
  }
})

test('Each tea-field workshop has a graded access path through the planted rows',()=>{
  assert.equal(farmLanes.length,teaLots.length-1)
  for(const lot of teaLots)assert.ok(Math.abs(elevation(lot.x,lot.z)-lot.y)<.2)
  for(const {id,points} of farmLanes){
    const lot=teaLots[id]
    assert.ok(distance(lot,points[0])<lot.l)
    for(const [i,p] of points.entries()){
      const q=points[i-1]
      if(q)assert.ok(Math.abs(p.y-q.y)<distance(p,q)*.19)
      assert.ok(teaClearance(p.x,p.z)<.071)
      assert.ok(Math.abs(elevation(p.x,p.z)-p.y)<.006)
    }
  }
})
