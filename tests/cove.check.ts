import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {cars} from '../src/sim/cars'
import {Vehicle,idle} from '../src/sim/dynamics'
import {resolveWalls} from '../src/sim/race'
import {overlook,lookout,lookoutBoundary,lookoutIsles,onLookout,overlookAxes,overlookPoint} from '../src/sim/lookout'
import {surveyPoint,covePlan,villageLimits} from '../src/sim/cove'
import {depthAt} from '../src/render/soundings'
import {tsubaki} from '../src/sim/roads'
import {directions,pin} from '../src/sim/navigation'
import {Session,spawnSites,landmark} from '../src/sim/session'
import {surfaceAt} from '../src/sim/yard'
import {distance} from '../src/sim/math'

const lots=covePlan(tsubaki)
test('All houses fit inside their bays and leave the road, ferry ramp and sidewalks clear',()=>{
  assert.equal(lots.length,91)
  assert.deepEqual(lots.filter(p=>p.face>=0).map(p=>p.face).sort(),[0,1,2,3,4,5,6])
  const corners=(lot:typeof lots[number])=>[-1,1].flatMap(i=>[-1,1].map(j=>surveyPoint(lot,i*lot.width*.5,j*(lot.depth+1.5)*.5)))
  for(const side of [1,-1]){
    const row=lots.filter(p=>p.side===side)
    for(const [i,p] of row.entries()){
      if(p.side===1)assert.ok(Math.abs(villageLimits.pier-p.s)>p.width*.5+18)
      for(const q of corners(p)){
        const road=tsubaki.project(q.x,q.z)
        assert.ok(side*road.offset>5.76)
      }
      if(!i)continue
      const prev=row[i-1]
      const a=tsubaki.at(.5*(prev.s+p.s)).a
      const station=(q:{x:number,z:number})=>q.x*Math.sin(a)-q.z*Math.cos(a)
      assert.ok(Math.min(...corners(p).map(station))-Math.max(...corners(prev).map(station))>.186)
    }
  }
})
const bearing=Math.PI-overlook.a
function drop(v:Vehicle,u:number,d:number,a:number,speed:number){
  const q=overlookPoint(u,d)
  v.place({...surfaceAt(q.x,q.z)!,...q,a},speed)
}
test('Every chassis crosses the turning apron in both directions on wet concrete without an impact or height discontinuity',()=>{
  for(const model of cars)for(const u of [-8.47,-5,-1,1,5,9.776])for(const exit of [true,false]){
    const car=new Vehicle(model)
    drop(car,u,exit?22:0,bearing+(exit?Math.PI:0),15)
    for(let i=0;i<173;i++){
      const h=car.y
      car.step({...idle,throttle:.123},1)
      resolveWalls(car)
      assert.equal(car.impactCooldown,0,model.id+' at '+u+' going '+(exit?'out':'in'))
      assert.ok(Math.abs(h-car.y)<.017)
    }
    const local=overlookAxes(car.x,car.z)
    assert.ok(exit?local.v<3.7:local.v>18.1)
    assert.equal(onLookout(car.x,car.z),!exit)
    assert.ok(Math.abs(local.u-u)<.63)
  }
})
test('Cove curbs, rear rail and four planting islands reject a sideways or head-on car',()=>{
  for(const [l,b,r,d] of lookoutIsles){
    const p=overlookPoint((l+r)*.5,(b+d)*.5)
    assert.ok(lookoutBoundary(p.x,p.z)!.clearance<0)
  }
  for(const [u,d,a] of [[7,50,0],[-22,31,Math.PI/2],[26,31,-Math.PI/2],[-13,1,0],[21,1,0],[28,32,0],[-24,32,0]]){
    const car=new Vehicle(cars[3])
    drop(car,u,d,bearing+a,23)
    for(let i=0;i<68&&!car.impactCooldown;i++){
      car.step(idle,0)
      resolveWalls(car)
    }
    assert.ok(car.impactCooldown>0,JSON.stringify({u,d,a}))
    assert.ok(surfaceAt(car.x,car.z)!.edge<.8)
  }
})
test('Tsubaki lookout connects through its entrance and can be reached or left with GPS, fast travel and reset',()=>{
  const game=new Session()
  const stop=spawnSites.findIndex(s=>s.road===lookout)
  const dest=spawnSites[stop]
  const start=spawnSites.find(s=>s.road===tsubaki)!
  assert.ok(dest)
  const route=directions(start,dest)
  assert.ok(Math.abs(route.length-452)<.08)
  assert.ok(Math.abs(route.length-directions(dest,start).length)<.001)
  assert.ok(distance(route.at(route.length-43),lookout.at(0))<.01)
  game.warp(stop)
  assert.equal(landmark(game.player),dest)
  assert.equal(game.player.road?.road,lookout)
  assert.equal(pin(game.player.x,game.player.z).road,lookout)
  game.reset()
  assert.equal(game.player.road?.road,lookout)
  assert.ok(Math.cos(game.player.a-lookout.at(0).a)<-.99)
})
test('The lookout sits on solid fill, with a navigable channel beyond the railing',()=>{
  const water=gunzipSync(readFileSync('src/render/bakes/soundings.bin'))
  for(const u of [-18,-5,4,23]){
    const p=overlookPoint(u,31)
    assert.equal(depthAt(water,p.x,p.z),0)
    for(let d=64;d<164;d+=6.313){
      const q=overlookPoint(u,d)
      assert.ok(depthAt(water,q.x,q.z)>3.6)
    }
  }
})
