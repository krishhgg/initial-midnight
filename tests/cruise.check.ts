import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {skiffMoorings} from '../src/sim/cove'
import {berth,cruise,cruiseSound,departure,pier,sailing,tourPeriod,tourLength} from '../src/sim/cruise'
import {angle,distance} from '../src/sim/math'
import {tsubaki} from '../src/sim/roads'
import {depthAt} from '../src/render/soundings'
import {launchTrail,ferryTrail,wakeHeader} from '../src/render/shipwater'
import {sail} from '../src/sim/inlet'

test('The entire launch clears the quay, the lake bed, the skiffs and their buoys in both turns',()=>{
  const b=gunzipSync(readFileSync('src/render/bakes/soundings.bin'))
  const fixed=skiffMoorings.flatMap(([s,d,r,,size])=>{
    const q=tsubaki.at(s,d),a=Math.PI/2-q.a+r
    return [{x:q.x,z:q.z,r:2.64*size},{x:q.x+3.439*Math.sin(a)*size,z:q.z+3.439*Math.cos(a)*size,r:.41}]
  })
  // Enclose the stem, both outboard motors and the outer faces of all
  // the rubber fenders. Sampling only amidships misses the stern swing.
  for(let t=0;t<tourPeriod;t+=.096){
    const p=cruise(t)
    const x=Math.sin(p.a),z=Math.cos(p.a)
    for(const s of [-2.245,0,2.245])for(const f of [-7,-5,-3,0,3,5,6.84]){
      const q={x:p.x+s*z+f*x,z:p.z-s*x+f*z}
      if(Math.abs(q.x-pier.x)<13.17)assert.ok(q.z>pier.z+33.751+.28)
      assert.ok(depthAt(b,q.x,q.z)>1.29)
      for(const boat of fixed){
        if(Math.abs(boat.x-q.x)<11)assert.ok(distance(q,boat)>4.6+boat.r)
      }
    }
  }
})

test('The launch stops for the gangway, sounds before departure and takes a continuous, speed-limited course',()=>{
  let horn=0,length=0
  const step=.073
  for(let t=0;t<tourPeriod;t+=step){
    const p=cruise(t),q=cruise(t+step)
    const other=cruise(t+tourPeriod)
    assert.ok(distance(p,other)<.0001&&Math.abs(angle(p.a-other.a))<.0001)
    if(p.boarding>.001||p.whistle>.001){
      assert.equal(p.speed,0)
      assert.ok(distance(p,{x:pier.x,z:pier.z+berth})<.0001)
      assert.ok(Math.abs(p.a-Math.PI*.5)<1e-6)
    }
    if(p.whistle>.01){
      assert.equal(p.boarding,0)
      horn+=step
    }
    assert.ok(Math.abs(p.speed-q.speed)/step<.403)
    assert.ok(Math.abs(angle(p.a-q.a))*p.speed/step<1.219)
    assert.ok(Math.abs(p.list)<.116)
    length+=distance(p,q)
  }
  assert.ok(Math.abs(length-tourLength)<.04&&length>1200)
  assert.ok(horn>.81&&horn<1.4)
  assert.equal(cruise(0).boarding,1)
  assert.equal(cruise(departure+sailing+.01).boarding,0)
})

test('Wake history follows the travelled route in metres and preserves adjacent lighting uniforms',()=>{
  const u=new Float32Array(144).fill(-777)
  const k=wakeHeader(u)
  function check(scale:number){
    assert.equal(u[k-1],-777)
    assert.equal(u[u.length-24],-777)
    assert.ok(Math.abs(u[k+3]-scale)<.001)
    for(let j=0;j<=14;j++){
      const i=k+4+j*4
      assert.ok(Math.abs(Math.hypot(u[i+2],u[i+3])-1)<.00001)
      if(j)assert.ok(Math.abs(Math.hypot(u[i]-u[i-4],u[i+1]-u[i-3])/scale-3)<.057)
    }
  }
  for(let t=0;t<tourPeriod;t+=.6){
    const p=cruise(t)
    launchTrail(u,p)
    if(p.wake>.001)check(1)
  }
  for(const t of [0,98]){
    const p=sail(t)
    ferryTrail(u,p)
    check(5.644)
    assert.equal(Math.sign(u[k+6]),p.dir)
  }
})

test('The two outboards change pitch with load and radial speed, with the whistle delayed to the roadside',()=>{
  const t=departure-2.31
  const ear={x:pier.x,z:pier.z,y:8,a:Math.PI/2,vx:0,vz:0}
  const silent=cruiseSound(ear,t)!
  assert.ok(silent.horn<.01&&silent.pan>.99)
  const blast=cruiseSound(ear,t+.44)!
  assert.ok(blast.horn>.38)
  const near=cruiseSound({...ear,vz:17},t)!
  const far=cruiseSound({...ear,vz:-17},t)!
  assert.ok(near.pitch>1&&far.pitch<1)
  assert.ok(cruiseSound(ear,51)!.rpm>blast.rpm*2.5)
  assert.equal(cruiseSound({...ear,x:120},t),null)
})
