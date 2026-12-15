import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Matrix4, Vector3} from 'three'
import {Headlamps, optics, beamOffset, headlightFloats} from '../src/render/headlights'
import {chassis} from '../src/render/camera'
import {Vehicle} from '../src/sim/dynamics'
import {cars} from '../src/sim/cars'
import {tsukimi} from '../src/sim/roads'
import {skies} from '../src/sim/weather'

test('lamp projections stay attached to both bowls on a banked, steep slope',()=>{
  const pair=new Headlamps()
  const data=new Float32Array(beamOffset+headlightFloats)
  for(const spec of cars){
    const v=new Vehicle(spec)
    v.place(tsukimi.at(834))
    v.roll.x=-.118
    v.pitch.x=.164
    v.a+=.45
    pair.aim(v,data)
    const [x,y,z]=optics[spec.id]
    const inverse=chassis(v).clone().invert()
    for(const [i,c] of pair.bulbs.entries()){
      const offset=beamOffset+i*20
      const p=new Vector3().fromArray(data,offset+16)
      const local=p.clone().applyMatrix4(inverse)
      assert.ok(local.distanceTo(new Vector3(i===0?-x:x,y,z))<.0002)
      const clip=new Matrix4().fromArray(data,offset)
      for(const depth of [0,.45,.99,1])for(const u of [-1,1])for(const t of [-1,1]){
        const corner=new Vector3(u,t,depth)
        const world=corner.clone().unproject(c)
        const q=world.clone().sub(p).applyMatrix4(clip)
        assert.ok(q.distanceTo(corner)<.003)
        const volume=world.project(pair.volume)
        assert.ok(Math.abs(volume.x)<1&&Math.abs(volume.y)<1&&volume.z>0&&volume.z<1)
      }
    }
  }
})

test('switching off pop-ups never lowers the other drivers’ lights',()=>{
  const pair=new Headlamps()
  const data=new Float32Array(beamOffset+headlightFloats)
  const carsHere=cars.slice(0,6).map(c=>new Vehicle(c))
  const run=(mode:number,quality=1)=>pair.update(data,carsHere,skies[3],mode,quality,.12,false,false)
  assert.equal(run(0),1)
  assert.ok(pair.active)
  assert.equal(run(2),1)
  assert.equal(data[beamOffset+43],1)
  const falling=run(3)
  assert.ok(falling<1&&falling>0)
  run(3);run(3)
  assert.equal(run(3),0)
  assert.equal(pair.active,false)
  for(let i=1;i<6;i++)assert.equal(data[beamOffset+44+i],1)
  assert.equal(pair.update(data,carsHere,skies[1],1,0,1,true,false),1)
  assert.equal(pair.active,false)
  assert.equal(data[beamOffset+50],0)
  for(let i=1;i<6;i++)assert.equal(data[beamOffset+44+i],0)
})
