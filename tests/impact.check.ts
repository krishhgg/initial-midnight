import {Matrix4,PerspectiveCamera,Vector3} from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import {cars} from '../src/sim/cars'
import {Vehicle,stepTime} from '../src/sim/dynamics'
import {collision,impactWindow,scarFloats,yawInertia} from '../src/sim/impact'
import {random} from '../src/sim/math'
import {contact} from '../src/sim/race'
import {karasu} from '../src/sim/roads'
import {Session} from '../src/sim/session'
import {Replay} from '../src/sim/replay'
import {pilotOffset,scarOffset} from '../src/render/wheels'
import {Effects} from '../src/render/effects'
import {chassis,addCar} from '../src/render/camera'
import type {DrawList} from '../src/render/draw'

const near=(v:number,q:number,t=1e-7)=>assert.ok(Math.abs(v-q)<t,v+' expected '+q)
const energy=(v:Vehicle)=>.5*(v.spec.mass*(v.vx**2+v.vz**2)+yawInertia(v)*v.yaw**2)
const angular=(v:Vehicle)=>v.spec.mass*(v.x*v.vz-v.z*v.vx)+yawInertia(v)*v.yaw
const normalSpeed=(v:Vehicle,nx:number,nz:number)=>v.vx*nx+v.vz*nz+v.yaw*(v.z*nx-v.x*nz)

test('the coupled contact impulse dissipates energy and conserves both forms of momentum',()=>{
  const rng=random(4921)
  const ball=()=>rng()*2-1
  let count=0
  for(let k=0;k<2400;k++){
    const a=new Vehicle(cars[k%7]),b=new Vehicle(cars[(k+3)%7])
    const angle=6.283*rng(),nx=Math.cos(angle),nz=Math.sin(angle)
    for(const v of [a,b]){
      const arm=(v===a?-1:1)*(.74+1.56*rng()),side=ball()*1.16
      v.x=arm*nx-side*nz;v.z=arm*nz+side*nx;v.a=ball()*3.14
      v.vx=27*ball();v.vz=27*ball();v.yaw=ball()*2
    }
    const momentum=()=>[a.spec.mass*a.vx+b.spec.mass*b.vx,a.spec.mass*a.vz+b.spec.mass*b.vz,angular(a)+angular(b)]
    const before=momentum()
    const E=energy(a)+energy(b)
    const approach=()=>normalSpeed(a,nx,nz)-normalSpeed(b,nx,nz)
    const closing=approach()
    collision(a,b,0,0,nx,nz)
    momentum().forEach((n,i)=>near(n,before[i]))
    assert.ok(energy(a)+energy(b)<=E+1e-7)
    if(closing<=0){near(approach(),closing);near(a.impact,0);continue}
    assert.ok(approach()<.0001)
    if(closing>3.17){
      count++
      near(approach(),-.211*closing)
      near(a.impact,closing);near(b.impact,closing)
    }
  }
  assert.ok(count>930)
})

test('a square rear-end strike leaves both cars straight and marks opposite bumpers',()=>{
  const a=new Vehicle(cars[0]),b=new Vehicle(cars[3])
  b.z=-a.center+b.center-(a.spec.length+b.spec.length)*.5+.014
  a.vz=-26;b.vz=-12
  assert.ok(contact(a,b))
  near(a.yaw,0);near(b.yaw,0);near(a.impact,14)
  near(a.scars[2],-a.spec.length*.5,1e-6)
  near(b.scars[2],b.spec.length*.5,1e-6)
  near(a.scars[5],-1);near(b.scars[5],1)
  near(b.vz-a.vz,-.211*14)
  assert.ok(a.scars[3]>.1&&a.scars[6]>.6)
})

test('a sideswipe transfers yaw where the front fender overlaps the other quarter panel',()=>{
  const a=new Vehicle(cars[1]),b=new Vehicle(cars[1])
  b.x=a.spec.width-.012;b.z=-a.spec.length+.48
  a.vx=4.6;a.vz=-28;b.vz=-25
  assert.ok(contact(a,b))
  near(a.scars[0],a.spec.width*.5,1e-6)
  near(a.scars[2],-a.spec.length*.5+.24,1e-6)
  near(b.scars[2],-a.scars[2],1e-6)
  assert.ok(a.yaw<-.1&&b.yaw<-.1)
  assert.ok(a.scars[7]<0&&b.scars[7]<0)
})

test('a spinning nose makes contact even at rest and a glancing scrape keeps forward motion',()=>{
  const v=new Vehicle(cars[2])
  v.yaw=2.35
  const E=energy(v)
  v.hit(-1,0,.003,1.28)
  near(v.impact,2.35*1.28)
  assert.ok(energy(v)<E&&v.vx<0&&v.yaw<2.35)
  near(v.scars[0],v.spec.width*.5,1e-6)
  const w=new Vehicle(cars[4])
  w.vx=-3.25;w.vz=-33
  w.hit(1,0,.007,0)
  assert.ok(w.vz> -33&&w.vz< -31)
  near(w.vx,3.25*.145)
  near(w.scars[7],1)
  near(w.scars[0],-w.spec.width*.5,1e-6)
})

test('each driver keeps five distinct patches, deepens a repeat strike and resets the body on recovery',()=>{
  const data=new Float32Array(pilotOffset(6)+1).fill(-999)
  for(let j=0;j<6;j++){
    const v=new Vehicle(cars[j])
    for(let k=0;k<6;k++){
      v.impactCooldown=0
      v.registerImpact(5+j,{x:.91,z:(k-2.5)*.61-v.center,nx:1,nz:0,slip:3,wall:true})
    }
    const d=v.scars
    assert.equal(d.length,scarFloats)
    near(d[34],-.915,1e-6)
    const fold=d[3]
    v.impactCooldown=0
    v.registerImpact(5+j,{x:.91,z:1.55-v.center,nx:1,nz:0,slip:1,wall:true})
    assert.ok(d[3]>fold)
    near(d[34],-.915,1e-6)
    addCar({add:()=>{}} as unknown as DrawList,v,[1,1,1],false,j,data)
    assert.deepEqual(data.slice(pilotOffset(j)+scarOffset,pilotOffset(j+1)),d)
    assert.equal(data[pilotOffset(j+1)],-999)
    v.place(karasu.at(81))
    assert.ok(v.scars.every(n=>!n))
  }
})

test('a fractional replay cut plays the sound and creates marks at the original collision step',()=>{
  const game=new Session()
  game.begin(26)
  const r=game.race!,film=game.recording!
  for(let j=0;j<=18;j++){
    r.elapsed=j*stepTime
    for(const [i,v] of [r.car,r.rivals[1].vehicle].entries()){
      v.impactCooldown=Math.max(0,v.impactCooldown-stepTime)
      if(j===3+5*i)v.registerImpact(12,{x:v.x+.89,z:v.z,nx:1,nz:0,slip:.2,wall:true})
    }
    film.capture(game.forecast,r.elapsed,0,game.practice)
  }
  const q=new Replay(film)
  for(const i of [1,0,1]){
    const car=i?q.rivals[1]:q.player
    q.seek((3+5*i-.01)*stepTime)
    near(car.impact,0);near(car.impactCooldown,0)
    assert.ok(car.scars.every(n=>n===0))
    q.seek((3+5*i)*stepTime)
    near(car.impactCooldown,impactWindow)
    near(car.impact,12)
    assert.deepEqual(car.scars,(i?r.rivals[1].vehicle:r.car).scars)
  }
})
test('sparks start on the struck panel, even across the centre line, and align with ballistic travel',()=>{
  const v=new Vehicle(cars[5]),fx=new Effects()
  v.place(karasu.at(215,-2),25)
  const nx=Math.cos(v.a),nz=Math.sin(v.a)
  v.registerImpact(12,{x:v.x+.89*nx,z:v.z+.89*nz,nx,nz,slip:-22,wall:true})
  fx.update(stepTime,v,0)
  const p=new Vector3().fromArray(v.scars).applyMatrix4(chassis(v))
  const sparks=fx.points.filter(p=>p.mode===21)
  assert.ok(sparks.length>24&&sparks.every(s=>s.pos.distanceTo(p)<.089))
  const a=sparks[0],vy=a.velocity.y
  fx.update(.07,v,0)
  near(a.velocity.y,vy-.07*9.8)
  assert.equal(fx.points.filter(p=>p.mode===21).length,sparks.length)
  const camera=new PerspectiveCamera(),matrices:Matrix4[]=[]
  const list={add:(name:string,m:Matrix4,_t:unknown,d:number[])=>{
    if(name==='puff'&&d[0]===21)matrices.push(m)
  }} as unknown as DrawList
  fx.draw(list,camera,.07)
  assert.equal(matrices.length,sparks.length)
  const m=matrices.find(m=>new Vector3().setFromMatrixPosition(m).distanceTo(a.pos)<1e-6)!
  const axis=new Vector3().setFromMatrixColumn(m,1).normalize()
  const dir=a.velocity.clone().setZ(0).normalize()
  near(axis.dot(dir),1)
})

test('a replay recovery cuts the particle history after many between-frame contacts',()=>{
  const game=new Session()
  game.begin(26)
  const r=game.race!,film=game.recording!,v=r.car
  const recovery=677
  for(let j=0;j<=702;j++){
    r.elapsed=j*stepTime
    v.impactCooldown=Math.max(0,v.impactCooldown-stepTime)
    if(j%34===3)v.registerImpact(7,{x:v.x+.82,z:v.z,nx:1,nz:0,slip:13,wall:true})
    if(j===recovery){film.nextCut=true;v.place(karasu.at(219))}
    film.capture(game.forecast,r.elapsed,0,game.practice)
  }
  const q=new Replay(film)
  q.seek(696*stepTime)
  let seconds=0
  q.history(3.23,(dt)=>{seconds+=dt;assert.ok(q.time>recovery*stepTime)})
  near(seconds,19*stepTime)
  near(q.time,696*stepTime)
})
