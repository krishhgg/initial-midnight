import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cars} from '../src/sim/cars'
import {Vehicle} from '../src/sim/dynamics'
import {landmark} from '../src/sim/session'
import {courier,lantern,nankoGP} from '../src/sim/circuit'
import {separated,yardPoint} from '../src/sim/houses'
import {angle,distance} from '../src/sim/math'
import {directions,pin} from '../src/sim/navigation'
import {towers} from '../src/sim/plots'
import {elevation,laneways,nearest,shin} from '../src/sim/roads'
import {shoppingStreets} from '../src/sim/shin'
import {crossings,lamp,offset} from '../src/sim/signals'
import {commercialBase,tenants} from '../src/sim/storefronts'
import {backlots} from '../src/sim/backlots'

test('All eight shopping streets connect at both ends and every pair has a continuous GPS route',()=>{
  assert.equal(shin.length,8)
  for(const road of shin){
    for(const s of [0,road.length]){
      const p=road.at(s)
      assert.ok(laneways.some(q=>distance(p,q)<.42),road.id+' '+s)
      assert.ok(Math.abs(nearest(p.x,p.z,road)!.y-p.y)<.007)
    }
    const p=road.at(road.length*.417)
    const start=pin(p.x,p.z)
    const v=new Vehicle(cars[0])
    v.place(p)
    assert.equal(landmark(v)?.name,start.name)
    assert.equal(start.name,shoppingStreets[shin.indexOf(road)].name)
    for(const r of shin){
      const target=r.at(r.length*.848)
      const route=directions(start,{road:r,s:target.s})
      assert.ok(route.length<=2220)
      assert.ok(distance(route.at(0),p)<.04&&distance(route.at(route.length),target)<.04)
      for(const part of route.parts.slice(1)){
        assert.ok(distance(route.at(part.start-.01),route.at(part.start+.01))<.17)
      }
    }
  }
})
test('Every shopping street junction has one coordinated signal and no conflicting green light',()=>{
  assert.equal(laneways.length,25)
  for(const q of laneways){
    const active=crossings.filter(p=>distance(p,q)<.45)
    assert.equal(active.length,1)
    const c=active[0]
    assert.ok(c.roads.length>=2)
    for(const p of c.roads)for(const r of c.roads){
      if(Math.abs(Math.cos(p.a-r.a))>.3)continue
      for(let t=0;t<=36;t+=.2){
        if(lamp(t,offset(c,p.a))==='green')
          assert.equal(lamp(t,offset(c,r.a)),'red')
      }
    }
  }
})
test('The new timed run and both street races stay on the asphalt and clear the barriers',()=>{
  for(const route of [courier,lantern,nankoGP]){
    assert.ok(distance(route.at(0),route.at(route.lapLength))<.02)
    assert.ok(route.barriers.length>11)
    for(const s of route.gates){
      assert.ok(crossings.every(p=>distance(route.at(s),p)>21),route.parts[0].road.id+' gate '+s)
    }
    for(let s=0;s<route.lapLength;s+=.731){
      const p=route.at(s),q=nearest(p.x,p.z)!
      assert.ok(q.edge<-.75&&Math.abs(q.y-p.y)<.066)
      assert.ok(elevation(p.x,p.z)<p.y-.053)
      assert.ok(Math.abs(angle(p.a-route.at(s+.36).a))<.118)
      for(const b of route.barriers){
        const u=p.x-b.x,v=p.z-b.z
        const across=u*b.dz-v*b.dx
        if(Math.abs(across)<b.span+.8)
          assert.ok(Math.abs(u*b.dx+v*b.dz)>2.97)
      }
    }
  }
})
test('Kiosks and offices keep their walls and projecting signs behind the kerb',()=>{
  const occupied=commercialBase()
  const leases=tenants(occupied)
  assert.equal(new Set(leases.map(p=>p.kind)).size,24)
  for(const road of shin)assert.ok(leases.filter(p=>p.road===road).length>18)
  assert.ok(towers.length>97&&new Set(towers.map(p=>p.type)).size===16)
  for(const tower of towers)for(const r of shin)for(const p of r.points){
    const u=Math.max(0,Math.abs(p.x-tower.x)-tower.w*.5)
    const v=Math.max(0,Math.abs(p.z-tower.z)-tower.d*.5)
    assert.ok(Math.hypot(u,v)>r.width*.5+8.9)
  }
  for(const p of leases){
    for(const q of occupied)if(q!==p)assert.ok(separated(p,q))
    for(const u of [-1,0,1])for(const v of [-1,0,1.25]){
      const a=yardPoint(p,p.rx*u,p.rz*v)
      const road=nearest(a.x,a.z)
      assert.ok(!road||road.edge>2.015,p.road.id+' '+p.station)
    }
  }
})

test('Apartment blocks, parking bays and public gardens leave streets and frontages clear',()=>{
  const occupied=commercialBase()
  tenants(occupied)
  const {apartments,courtyards,squares}=backlots(occupied)
  assert.ok(apartments.length>=140&&courtyards.length>=8&&squares.length>=70)
  assert.equal(new Set(apartments.map(b=>b.kind)).size,12)
  for(const p of [...apartments,...courtyards,...squares]){
    for(const q of occupied)assert.ok(separated(p,q))
    for(const u of [-1,0,1])for(const v of [-1,0,1]){
      const a=yardPoint(p,p.rx*u,p.rz*v)
      const road=nearest(a.x,a.z)
      assert.ok(!road||road.edge>5.81,'verge at '+a.x+' '+a.z)
    }
    occupied.push(p)
  }
})
