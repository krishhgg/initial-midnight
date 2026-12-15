import assert from 'node:assert/strict'
import test from 'node:test'
import { Vehicle, idle } from '../src/sim/dynamics'
import { main } from '../src/sim/roads'
import { station, stationBoundary, inStation, serviceIsles } from '../src/sim/station'
import { cars } from '../src/sim/cars'
import { Session,spawnSites } from '../src/sim/session'
import { resolveWalls } from '../src/sim/race'
import { enclosure,surfaceWater } from '../src/sim/tunnel'
import { Camera } from '../src/render/camera'

test('cars can enter from the market in either driveway, pass between the pumps and leave',()=>{
  for(const spec of cars){
    for(const x of [232,293]){
      for(const dir of [-1,1]){
        const v=new Vehicle(spec)
        const p=main.at(460+x,dir>0?0:28)
        p.a=dir>0?Math.PI:0
        v.place(p,16)
        for(let i=0;i<224;i++){
          v.step({...idle,throttle:.089},1)
          resolveWalls(v)
          assert.equal(v.impactCooldown,0)
        }
        assert.equal(inStation(v.x,v.z),dir>0)
      }
    }
    const v=new Vehicle(spec)
    v.place(main.at(693,27.5),16)
    for(let i=0;i<439;i++){
      v.step({...idle,throttle:.085},1)
      resolveWalls(v)
      assert.equal(v.impactCooldown,0)
    }
    assert.ok(v.x>286&&v.x<300)
  }
})

test('island curbs, pylons and customer parking have solid boundaries',()=>{
  for(const [a,b,c,d] of serviceIsles){
    assert.ok(stationBoundary((a+c)/2,(b+d)/2)!.clearance<0)
    const v=new Vehicle(cars[0])
    const south=b>=station.front+1
    const p=main.at(460+(a+c)/2,south?b-547:d-533)
    p.a=south?Math.PI:0
    v.place(p,31)
    for(let i=0;i<34&&!v.impactCooldown;i++){
      v.step(idle,0);resolveWalls(v)
    }
    assert.ok(v.impactCooldown>0)
    assert.ok(south?v.z<b:v.z>d)
  }
})
test('garage changes and camera recovery work under a dry canopy',()=>{
  const game=new Session()
  game.warp(spawnSites.findIndex(s=>s.name==='Sora Motors'))
  const camera=new Camera()
  for(let i=0;i<cars.length;i++){
    game.changeCar(i)
    const v=game.player
    assert.ok(inStation(v.x,v.z))
    assert.ok(enclosure(v.road)>.8)
    assert.ok(surfaceWater(1,v.road)<.2)
    camera.orbit=i
    camera.tilt=.994
    camera.display(v,0)
    assert.ok(camera.camera.position.y<16.6)
  }
})
