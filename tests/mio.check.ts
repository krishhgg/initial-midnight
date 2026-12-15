import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cars} from '../src/sim/cars'
import {clubRace,events,opponentFor,resolveWalls} from '../src/sim/race'
import {exhibit,meetBoundary,parking,showCars,members} from '../src/sim/meet'
import {pedestals} from '../src/render/mio'
import {Vehicle,idle} from '../src/sim/dynamics'
import {directions,Navigation} from '../src/sim/navigation'
import {aisles,court,helix,nearest,quay,Route,shiosai} from '../src/sim/roads'
import {surfaceAt} from '../src/sim/yard'
import {palette,prefs} from '../src/sim/session'
import {overhead} from '../src/sim/canopies'
import {surfaceWater} from '../src/sim/tunnel'

test('Tyres follow their own deck at both crossings of Mio junction',()=>{
  assert.ok(helix.length>2700)
  for(let s=14;s<helix.length-14;s+=1.327){
    const p=helix.at(s)
    assert.ok(Math.abs(p.bend)<1/45&&Math.abs(p.slope)<.09)
    for(const d of [-5.63,-2,0,2,5.63]){
      const q=helix.at(s,d)
      const hit=surfaceAt(q.x,q.z,q.y)
      assert.ok(hit&&hit.road===helix&&Math.abs(hit.s-s)<.16&&Math.abs(hit.y-q.y)<.05,'Mio '+s+' m at '+d)
    }
  }
  const route=new Route([[helix]])
  const high=route.at(705.65),low=route.at(1591.7)
  assert.ok(Math.hypot(high.x-low.x,high.z-low.z)<1.5)
  assert.ok(Math.abs(route.along(low.x,low.z,706).s-706)<2)
  assert.ok(Math.abs(route.along(high.x,high.z,1591).s-1591)<2)
  const next={road:helix,s:low.s,name:'Lower ramp'}
  const nav=new Navigation(next,high),v=new Vehicle(cars[3])
  v.place(high)
  assert.ok(nav.remaining>870&&!nav.step(v,.01))
  v.place(low)
  assert.equal(nav.step(v,.01),true)
  assert.ok(high.y-low.y>18&&high.y-low.y<20)
  for(const [r,s] of [[court,69],[court,206],[quay,145],[quay,185],[aisles[4],30]] as const){
    const p=r.at(s),lowHit=surfaceAt(p.x,p.z,p.y)
    assert.ok(lowHit?.road===r)
    assert.ok(surfaceWater(1,lowHit)<.71)
    assert.ok(Math.abs(lowHit.y-12)<.04)
    const above=helix.project(p.x,p.z)
    assert.ok(above.d<1.8&&above.y>lowHit.y+16)
    assert.equal(overhead(above.x,above.y,above.z),0)
  }
  assert.equal(overhead(high.x,high.y,high.z),0)
  assert.ok(overhead(low.x,low.y,low.z)>.56)
})
test('The two halves of the closed expressway meet without a lap detour',()=>{
  const west=shiosai.project(1515,554),east=shiosai.project(1834,554)
  for(const route of [directions(west,east),directions(east,west)]){
    assert.equal(route.parts.length,2)
    assert.ok(Math.abs(route.length-319)<1)
    let q=route.at(0)
    for(let j=1;j<route.length;j++){
      const p=route.at(j)
      assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<1.01)
      q=p
    }
  }
})
test('Concrete columns miss all lower carriageways, including the four entrances',()=>{
  let islands=0
  for(const [i,s] of pedestals.entries()){
    const p=helix.at(s),r=nearest(p.x,p.z,helix,12)
    assert.ok(!r||r.edge>7)
    if(i>0)assert.ok(s-pedestals[i-1]<=48)
    const curb=meetBoundary(p.x,p.z,12)
    if(curb&&p.x>1384){
      assert.ok(curb.clearance< -3.3)
      islands++
    }
    assert.equal(meetBoundary(p.x,p.z,p.y),null)
  }
  assert.equal(islands,3)
  for(const [i,r] of aisles.slice(0,4).entries())for(const d of [-3.69,0,3.69]){
    for(const sign of [-1,1]){
      const entry=i<2?0:r.length
      const v=new Vehicle(cars[4]),at=r.at(entry,d)
      v.place({...at,a:at.a+(sign<0?Math.PI:0)},11.11)
      if((i<2)===(sign<0)){
        const u=r.at(i<2?19:r.length-19,d)
        v.place({...u,a:u.a+(sign<0?Math.PI:0)},11.11)
      }
      for(let k=0;k<208;k++){
        v.step(idle,.89)
        resolveWalls(v)
        assert.ok(v.impact<.1&&Math.abs(v.y-12)<.06,'gate '+i+' at '+d)
      }
    }
  }
})
test('Parking spots match the collision boxes and the nearest exhibits launch the right duels',()=>{
  assert.equal(parking.length,60)
  assert.ok(parking.some(p=>!p.occupied)&&parking.some(p=>p.occupied))
  for(const {x,z,occupied} of parking)assert.equal(meetBoundary(x,z)!.clearance<0,occupied)
  const settings=prefs()
  for(const {x,car} of showCars){
    const race=clubRace(car),event=events[race]
    assert.equal(exhibit(x,718,12)?.id,car)
    assert.equal(exhibit(x,718,34),undefined)
    assert.equal(exhibit(x,742,12),undefined)
    assert.equal(opponentFor(event,car),car)
    assert.equal(event.mode,'duel')
    assert.ok(event.route.length>1820)
    assert.equal(palette(car,settings).length,9)
    settings.victories[race]=true
    assert.equal(palette(car,settings).length,10)
    assert.equal(palette(car,settings).at(-1),members[car].paint)
  }
  assert.equal(new Set(members.map(m=>m.paint)).size,cars.length)
  assert.equal(events.filter(e=>e.club).length,showCars.length)
})
