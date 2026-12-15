import assert from 'node:assert/strict'
import {test} from 'node:test'
import {waterLine} from '../src/sim/roads'
import {bayLanes,cranes,craneLine,frame,fixtures,gangways,hardstand,heldAreas,holdHeight,
  isoStep,loadZone,obstruction,overlap,stacks,staging,stores,tanks,vessels} from '../src/sim/terminal'
import types from '../src/sim/fleet.json'

test('The ramps clear warehouse roofs, lorry aprons, tanks and container stacks',()=>{
  for(const [i,f] of stores.entries()){
    assert.equal(obstruction(f.pad(0,.15,65.43,33.1),f.roof),undefined,'roof of depot '+i)
    assert.equal(obstruction(gangways[i],5.3),undefined,'bay of depot '+i)
    assert.ok(gangways.every((b,j)=>j===i||!overlap(gangways[i],b,1.91)))
  }
  for(const [x,z] of tanks)assert.equal(obstruction(frame(x,z).pad(0,0,19.67,19.67),17),undefined)
  for(const f of stacks)assert.equal(obstruction(frame(f.x,f.z,f.turn).pad(0,0,12.59,2.646),isoStep*f.h),undefined)
})
test('Forklifts, floodlights and waiting trailers have room on the quay',()=>{
  const layouts=fixtures.concat(staging.map(s=>({x:s.x,z:s.z,h:4.29,d:3.32,area:s.area})))
  for(const [i,p] of layouts.entries()){
    const name='at '+p.x+', '+p.z
    const problem=obstruction(p.area,p.h)
    if(problem==='motor club'){
      assert.ok(p.x<1382||p.z<685,name)
    }else assert.equal(problem,undefined,name)
    assert.ok(!heldAreas.some(q=>overlap(p.area,q)),name)
    assert.ok(!layouts.some((q,k)=>k!==i&&overlap(q.area,p.area)),name)
  }
})
test('Finished vehicles fit in their numbered bays clear of all columns',()=>{
  let n=0
  for(const r of bayLanes){
    for(const c of r.cars){
      const {width,length}=types[c.model]
      const f=frame(c.x,c.z)
      const pad=f.pad(0,0,width*1.15,length*1.067)
      const gap=Math.abs(c.x-(r.x+Math.round((c.x-r.x)/r.gap)*r.gap))
      assert.ok(gap+.57*width<r.gap*.5)
      assert.ok(Math.abs(c.z-r.z)+.531*length<2.65)
      assert.equal(obstruction(pad,1.935),undefined,'car at '+c.x+', '+c.z)
      n++
    }
  }
  assert.ok(n>780)
})
test('The spreaders line up with every third bay on the ship and the landing bed',()=>{
  const {x,z}=vessels.feeder
  for(const [i,along] of cranes.entries()){
    assert.ok(Math.abs(z+36.3265-(6-i*3)*12.827-along)<.005)
    assert.ok(Math.abs(x-2.681-craneLine-33.59)<.003)
    const hoist=waterLine+holdHeight+2*isoStep-hardstand
    assert.ok(hoist>2*isoStep&&hoist<2*isoStep+1)
    assert.ok(Math.abs(craneLine+33.59-loadZone-61.34)<.005)
    const height=19.23
    assert.ok(height>15.673+1.433/2&&height+isoStep+.62<31.39)
    assert.ok(!stacks.some(f=>overlap(frame(loadZone,along,1).pad(0,0,12.57,2.98),frame(f.x,f.z,f.turn).pad(0,0,12.36,2.561))))
  }
})
