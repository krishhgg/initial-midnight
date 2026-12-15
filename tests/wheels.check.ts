import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import type {DrawList} from '../src/render/draw'
import {addCar} from '../src/render/camera'
import {pilotFloats,pilotOffset} from '../src/render/wheels'
import {cars} from '../src/sim/cars'
import {Vehicle, idle,stepTime} from '../src/sim/dynamics'
import {roads,pass,wearingCourse} from '../src/sim/roads'
import {surfaceAt} from '../src/sim/yard'
import {inStation} from '../src/sim/station'
import {Driver,events,Race} from '../src/sim/race'
import {Forecast} from '../src/sim/weather'
import {Practice} from '../src/sim/cones'
import {Recording,Replay} from '../src/sim/replay'

test('corner loads keep the tyre contact patches on camber, under braking and in the garage',()=>{
 const u=new Float32Array(pilotOffset(6))
 const wheels:Matrix4[]=[]
 const list={add:(id:string,matrix:Matrix4)=>{if(id.endsWith('_wheel'))wheels.push(matrix)}} as DrawList
 let hits=0,maxError=0
 for(const [i,c] of cars.entries()){
   const slot=i%6,v=new Vehicle(c)
   wheels.length=0
   v.y=714;v.x=2916;v.z=-217
   addCar(list,v,[1,1,1],false,slot,u)
   for(const [j,m] of wheels.entries()){
     assert.ok(Math.abs(m.elements[13]-v.y-u[pilotOffset(slot)+47+j*12])<.003)
   }
   for(const r of roads)for(let s=57;s<r.length;s+=167.35){
     v.place(r.at(s,1.26))
     v.roll.x+=.041
     v.pitch.x-=.023
     v.loads=[5650,3780,2870,977]
     wheels.length=0
     addCar(list,v,[1,1,1],false,slot,u)
     assert.equal(wheels.length,4)
     const base=pilotOffset(slot)
     assert.equal(pilotOffset(slot+1)-base,pilotFloats)
     assert.ok(u[base+47]<u[base+47+36])
     for(const [i,matrix] of wheels.entries()){
       const pos=new Vector3().setFromMatrixPosition(matrix)
       const contact=surfaceAt(pos.x,pos.z,v.y)!
       const q=base+36+i*12
       const ground=new Vector3().fromArray(u,q+8)
       const axis=new Vector3().fromArray(u,q+4)
       assert.ok(Math.abs(ground.dot(axis))<.179)
       assert.ok(new Vector3().fromArray(u,q).distanceTo(pos)<.00026)
       const y=contact.y+(inStation(pos.x,pos.z)?.009:wearingCourse(contact.road))
       maxError=Math.max(maxError,Math.abs((pos.y-y)*ground.y-u[q+11]))
       hits++
     }
   }
 }
 assert.ok(hits>7000)
 assert.ok(maxError<.008,'wheel contact error '+maxError)
})
test('disc energy rises during deceleration, is front biased and falls with cooling airflow',()=>{
  for(const c of cars){
    const v=new Vehicle(c)
    v.place(pass.at(63),42)
    for(let i=0;i<750&&v.speed>1;i++)v.step({...idle,brake:1},0,stepTime,true)
    const [front,,rear]=v.discCelsius
    assert.ok(front>92&&front<137)
    assert.ok(rear>44&&rear<front)
    for(let i=0;i<3600;i++)v.step(idle,1,stepTime,true)
    assert.ok(v.discCelsius[0]<front*.83)
    v.place(pass.at(61))
    for(let i=0;i<500;i++)v.step({...idle,handbrake:1},0,stepTime,true)
    assert.ok(v.discCelsius.every(t=>Math.abs(t-21)<.0001))
  }
})
test('replay restores all four corner loads, dampers and disc temperatures when scrubbing backwards',()=>{
 const v=new Vehicle(cars[2])
 const race=new Race(events[0],v)
 const pilot=new Driver(events[0].route,v,.81)
 const take=new Recording(race),w=new Forecast(),yard=new Practice()
 const frames=[]
 const sample=(v:Vehicle)=>[...v.loads,...v.compression,...v.discCelsius,...v.tread,...v.carcass]
 for(let i=0;i<3600;i++){
  race.tick(pilot.think(.32,race.driver?.vehicle),.32)
  const n=take.frames.length
  take.capture(w,i*stepTime,0,yard)
  if(take.frames.length>n)frames.push({t:race.elapsed,values:sample(v)})
 }
 const play=new Replay(take)
 for(const f of frames.reverse()){
  play.seek(f.t)
  assert.ok(sample(play.player).every((n,j)=>Math.abs(n-f.values[j])<.002))
 }
 assert.ok(frames.some(f=>f.values[8]>30))
})
