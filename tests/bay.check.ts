import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cars} from '../src/sim/cars'
import {Vehicle,stepTime} from '../src/sim/dynamics'
import {nankoGP} from '../src/sim/circuit'
import {contact,Driver,resolveWalls} from '../src/sim/race'
import {angle,distance} from '../src/sim/math'
import {beam,beamY,carPitch,coachAt,crossSection,metroCars,metroPeriod,metroSound,separation,shuttle,stationS,trackLength} from '../src/sim/metro'
import {directions} from '../src/sim/navigation'
import {towers} from '../src/sim/plots'
import {bayStreets,bayshoreLap,harumi,nearest,shiosai,elevation,Route} from '../src/sim/roads'
import {surfaceAt} from '../src/sim/yard'
import {enclosure,minatoBore,surfaceWater} from '../src/sim/tunnel'
import {pillars} from '../src/render/metro'

test('Harumi crosses beneath Shiosai without creating an invisible ramp or a spurious collision',()=>{
  const lower=harumi.project(1249,302)
  const upper=shiosai.project(lower.x,lower.z)
  assert.ok(upper.y-lower.y>10)
  for(const [r,p] of [[harumi,lower],[shiosai,upper]] as const){
    const v=new Vehicle(cars[2])
    const route=new Route([[r,p.s-91,p.s+84]])
    const ai=new Driver(route,v,.8)
    v.place(route.at(0,1.38),13)
    let y=v.y
    for(let i=0;i<2400&&ai.s<route.length-3;i++){
      v.step(ai.think(.5),.5)
      resolveWalls(v)
      assert.equal(v.road?.road,r)
      assert.ok(v.impact<1&&Math.abs(v.y-y)<.04)
      y=v.y
    }
    assert.ok(ai.s>route.length-5)
    for(let k=-25;k<25;k+=.43){
      for(let j=-6;j<=6;j+=.43){
        const q=r.at(p.s+k,j)
        const h=surfaceAt(q.x,q.z,q.y)!
        assert.equal(h.road,r)
        assert.ok(Math.abs(h.y-q.y)<.025)
      }
    }
  }
  const a=new Vehicle(cars[4]),b=new Vehicle(cars[3])
  a.place(upper);b.place(lower)
  b.x=a.x;b.z=a.z
  assert.equal(contact(a,b),false)
  const path=directions(lower,upper)
  assert.ok(path&&path.length>250)
  assert.ok(elevation(upper.x,upper.z)<lower.y+.04)
})
test('The Minato tunnel has a 390 m dry core with a gradual change through both portals',()=>{
  const t=minatoBore
  assert.ok(Math.abs(t.end-t.start-390)<.02)
  for(const [s,dir] of [[t.start,1],[t.end,-1]]){
    let last=1
    for(let d=-6;d<87;d+=.125){
      const p=shiosai.at(s+dir*d)
      const hit=nearest(p.x,p.z)!
      assert.equal(hit.road,shiosai)
      const wet=surfaceWater(1,hit)
      assert.ok(wet<=last+.0001&&Math.abs(last-wet)<.008)
      if(d>31)assert.ok(enclosure(hit)>.999&&wet<.056)
      if(d< -3)assert.ok(enclosure(hit)===0&&wet===1)
      last=wet
    }
  }
})
test('The eastern expressway supports a full-speed braking run in both directions',()=>{
  const a=shiosai.project(2384,112).s,b=shiosai.project(2384,-944).s
  assert.ok(b-a>1055)
  for(const wet of [0,1])for(const sign of [-1,1]){
    const v=new Vehicle(cars[2])
    const line=new Route([[shiosai,...(sign>0?[a,b]:[b,a])] as [typeof shiosai,number,number]])
    v.place(line.at(0,-5.38),63.1)
    v.gear=5
    let t=0
    while(v.speed>.35&&t<12){
      v.step({brake:1,throttle:0,steer:0,handbrake:0},wet)
      resolveWalls(v)
      assert.equal(v.road?.road,shiosai)
      assert.ok(v.impact<.5)
      t+=stepTime
    }
    assert.ok(t>3&&t<11)
  }
})
test('The two street laps and express loop join in the same direction',()=>{
  for(const path of [bayshoreLap,nankoGP]){
    const d=path===nankoGP?nankoGP.lapLength:path.length
    assert.ok(distance(path.at(0),path.at(d))<.01)
    assert.ok(Math.abs(angle(path.at(.04).a-path.at(d-.04).a))<.014)
    for(let s=1;s<d;s+=.832){
      const a=path.at(s),b=path.at(s+.64)
      assert.ok(Math.abs(angle(a.a-b.a))<.125)
      assert.ok(distance(a,b)<.657)
    }
  }
})
test('City lots and guideway foundations clear every traffic lane',()=>{
  for(const q of towers){
    for(const road of bayStreets){
      for(const p of road.points){
        const d=Math.hypot(Math.max(0,Math.abs(q.x-p.x)-q.w*.5),Math.max(0,Math.abs(q.z-p.z)-q.d*.5))
        assert.ok(d>road.width*.5+9)
      }
    }
  }
  for(const p of pillars)assert.ok((nearest(p.x,p.z)?.edge??100)>6)
  for(let s=0;s<=trackLength;s+=.671){
    const a=crossSection(s,-separation),b=crossSection(s,separation)
    assert.ok(Math.abs(distance(a,b)-separation*2)<.0001)
    for(const p of [a,b]){
      assert.ok(beamY>elevation(p.x,p.z)+6.5)
      for(const o of towers){
        if(Math.abs(p.x-o.x)<o.w*.5+5)assert.ok(Math.abs(p.z-o.z)>o.d*.5+5)
      }
    }
  }
})
test('Monorail shuttles stop at every platform. The bogies follow the correct radius and doors shut before departure',()=>{
  for(const side of [-1,1]){
    const period=metroPeriod(side)
    const visited=new Set<number>()
    let previous=shuttle(-1/30,side)
    for(let i=0;i<period*30;i++){
      const t=i/30,trip=shuttle(t,side)
      const v=(trip.s-previous.s)*30
      assert.ok(Math.abs(trip.speed-v)<.031)
      assert.ok(Math.abs(trip.speed-previous.speed)*30<1.72)
      assert.ok(Math.abs(shuttle(period+t,side).s-trip.s)<.0001)
      previous=trip
      if(trip.doors>.001){
        visited.add(trip.station)
        assert.equal(Math.abs(trip.speed),0)
        const front=beam(trip.s,side*separation)
        assert.ok(distance(front,crossSection(stationS[trip.station],side*separation))<.001)
      }
      let last:ReturnType<typeof coachAt>|undefined
      for(let j=0;j<metroCars;j++){
        const p=coachAt(trip.s,side,j)
        if(last)assert.ok(Math.abs(distance(last,p)-carPitch)<.021)
        last=p
        const start=beam(p.s-3.862,side*separation),end=beam(p.s+3.862,side*separation)
        assert.ok(Math.abs(Math.hypot(p.x-start.x,p.z-start.z)-3.862)<.002)
        assert.ok(Math.abs(Math.hypot(p.x-end.x,p.z-end.z)-3.862)<.002)
      }
    }
    assert.equal(visited.size,4)
  }
})
test('Metro sound follows its source and falls silent inland',()=>{
  const v=new Vehicle(cars[2])
  v.place(harumi.at(66))
  assert.equal(metroSound(v,6.1),null)
  const p=beam(shuttle(0,-1).s,-separation)
  v.x=p.x-20;v.z=p.z;v.y=12;v.a=0
  const mix=metroSound(v,0)!
  assert.ok(mix.volume>.08&&mix.pan>.48&&mix.pitch>.92)
  v.a=Math.PI
  assert.ok(metroSound(v,0)!.pan<-.48)
})

import {farLanding,ferryPeriod,maruZ,nearLanding,prow,sail,harborSound} from '../src/sim/inlet'
import {waterLine} from '../src/sim/roads'
test('Both ferry landings clear the hull. The ramps lower after mooring and deck masts clear Shiosai',()=>{
  let last=sail(-.05)
  const moored=new Set<number>()
  const v=new Vehicle(cars[4])
  v.x=1982;v.z=maruZ;v.a=0;v.y=12
  let audible=0,passes=0
  for(let t=0;t<ferryPeriod;t+=.05){
    const p=sail(t)
    assert.ok(Math.abs(p.x-sail(t+ferryPeriod).x)<.0001)
    assert.ok(Math.abs((p.x-last.x)/.05-p.speed)<.012)
    last=p
    const gap=Math.min(p.x-nearLanding,farLanding-p.x)
    assert.ok(gap>=prow-.00001)
    if(p.boarding>.001){
      assert.ok(Math.abs(gap-prow)<.001)
      assert.equal(Math.abs(p.speed),0)
      moored.add(p.dir)
    }
    const road=nearest(p.x,p.z)
    if(road&&road.edge<38){
      passes++
      assert.equal(road.road,shiosai)
      assert.ok(waterLine+24+38*Math.abs(p.pitch)+Math.abs(p.heave)<road.y-4)
    }
    if((harborSound(v,t)?.horn??0)>.05)audible++
  }
  assert.ok(passes>248&&audible>46)
  assert.equal(moored.size,2)
})
