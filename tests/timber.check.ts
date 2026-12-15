import assert from 'node:assert/strict'
import test from 'node:test'
import {cars} from '../src/sim/cars'
import {Vehicle,idle} from '../src/sim/dynamics'
import {nanase} from '../src/sim/roads'
import {millBoundary,millHeight,millContact,timberPoint,timberSite,timber,loadBeds,inMill} from '../src/sim/timber'
import {millRun,surfaceAt} from '../src/sim/yard'
import {resolveWalls} from '../src/sim/race'
import {Session,spawnSites} from '../src/sim/session'
import {enclosure,surfaceWater} from '../src/sim/tunnel'
import {Camera} from '../src/render/camera'

function drop(car:Vehicle,u:number,v:number,angle:number,speed=15){
  const q=timberPoint(u,v)
  const h=surfaceAt(q.x,q.z)!
  car.place({...h,...q,a:angle+.067},speed)
}
test('a car can enter or leave Hoshino on either side of the gate without a step or an impact',()=>{
  for(const spec of cars)for(const u of [-7,-3.5,0,3.5,7])for(const outward of [false,true]){
    const car=new Vehicle(spec)
    drop(car,u,outward?22:0,outward?Math.PI:0)
    for(let i=0;i<169;i++){
      const last=car.y
      car.step({...idle,throttle:.13},1)
      resolveWalls(car)
      assert.equal(car.impactCooldown,0)
      assert.ok(Math.abs(last-car.y)<.024)
    }
    const local=timberSite(car.x,car.z)
    assert.ok(outward?local.v<3.5:local.v>18.1)
    assert.equal(inMill(car.x,car.z),!outward)
    assert.ok(Math.abs(local.u-u)<.82)
  }
})

test('the shed, sorting pads, mill equipment and retaining walls stop cars on the correct side',()=>{
  for(const [i,[a,b,c,d]] of loadBeds.entries()){
    const p=timberPoint((a+c)/2,(b+d)/2)
    assert.ok(millBoundary(p.x,p.z)!.clearance<0,'unprotected bed '+i)
  }
  const stop=(u:number,v:number,angle:number)=>{
    const car=new Vehicle(cars[2])
    drop(car,u,v,angle,22)
    for(let i=0;i<52&&!car.impactCooldown;i++){
      car.step(idle,0)
      resolveWalls(car)
    }
    assert.ok(car.impactCooldown>0,'expected collision from '+[u,v])
    assert.ok(millBoundary(car.x,car.z)!.clearance>.68)
  }
  for(const u of [-25,26,46.62]){
    stop(u,27,0)
    stop(u,54,Math.PI)
  }
  for(const v of [21,39,56]){
    stop(-43,v,-Math.PI/2)
    stop(56,v,Math.PI/2)
  }
  stop(55,21,Math.PI)
  stop(55,56,0)
  stop(-35,20,Math.PI)
  stop(-35,59,0)
})

test('apron, shed and terrain agree at all gates of the two-lap run',()=>{
  for(let s=0;s<millRun.length;s+=.37){
    const a=millRun.at(s)
    const b=millRun.at((s+millRun.length*.5)%millRun.length)
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.22)
    const h=millContact(a.x,a.z,nanase)!
    assert.ok(Math.abs(h.y-a.y)<1e-4)
    assert.ok(millBoundary(a.x,a.z)!.clearance>4.01)
  }
  for(const u of [-9,1,8]){
    for(let v=4.937;v<timber.front+.5;v+=.023){
      const p=timberPoint(u,v)
      const h=surfaceAt(p.x,p.z)!
      assert.ok(Math.abs(h.y-millHeight(u,v,nanase))<.0001)
      const cross=(millHeight(u,v-.002,nanase)-millHeight(u,v+.002,nanase))/.004
      assert.ok(Math.abs(h.bank-cross)<.0001)
    }
  }
})

test('tires dry under the mill roof, garage swaps and resets stay on the forecourt',()=>{
  const game=new Session()
  game.warp(spawnSites.findIndex(s=>s.name==='Hoshino Timber'))
  const cam=new Camera()
  const v=game.player
  for(let i=0;i<cars.length;i++){
    game.changeCar(i)
    assert.ok(inMill(v.x,v.z)&&!enclosure(v.road))
    drop(v,55,38,0)
    assert.ok(enclosure(v.road)>.61&&surfaceWater(1,v.road)<.14)
    cam.tilt=1.01
    cam.orbit=i
    cam.display(v,0)
    assert.ok(cam.camera.position.y<timber.y+5.89)
    drop(v,22,21,Math.PI)
    assert.equal(surfaceWater(1,v.road),1)
    game.reset()
    assert.ok(inMill(v.x,v.z))
    assert.ok(Math.abs(timberSite(v.x,v.z).v-22.19)<.01)
  }
})
