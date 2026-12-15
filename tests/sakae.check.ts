import {test} from 'node:test'
import assert from 'node:assert/strict'
import {elevation,harumi,kozue,momiji,nearest,rooftopRun,Route,sakae,shiosai,umekita} from '../src/sim/roads'
import {directions} from '../src/sim/navigation'
import {surfaceAt} from '../src/sim/yard'
import {cars} from '../src/sim/cars'
import {businesses,housing,separated,yardPoint} from '../src/sim/houses'
import {Vehicle} from '../src/sim/dynamics'
import {Driver,resolveWalls} from '../src/sim/race'

test('Terraces fit the hill, stay outside the driveable road and have distinct shopfronts',()=>{
  assert.ok(housing.length>690)
  assert.ok(housing.filter(p=>p.street).length>272)
  assert.equal(new Set(businesses.values()).size,8)
  for(let i=0;i<housing.length;i++){
    const p=housing[i]
    assert.ok(p.y>p.bottom&&p.rx>4.86)
    for(let j=0;j<i;j++)assert.ok(separated(p,housing[j]))
    if(!p.street)continue
    const at=p.street.at(p.station),door=yardPoint(p,0,p.rz)
    const dir=(at.x-door.x)*p.s+(at.z-door.z)*p.c
    assert.ok(dir>p.street.width*.5+3.13&&dir<p.street.width*.5+5.09)
    for(let k=-4;k<=4;k++){
      const q=yardPoint(p,k*p.rx/4,p.rz)
      const edge=nearest(q.x,q.z,undefined,p.y)
      assert.ok(!edge||edge.edge>2.691)
    }
  }
})

test('Both levels of Sakae underpass are driveable, with no route across the decks',()=>{
  const low=sakae.project(1276,-445)
  const high=shiosai.project(low.x,low.z)
  assert.ok(high.d<.7&&high.y-low.y>51)
  assert.ok(directions(low,high).length>1250)
  for(const r of [sakae,shiosai]){
    const s=r===sakae?low.s:high.s
    for(const direction of [-1,1]){
      const run=new Route([[r,s-direction*115,s+direction*113]])
      const v=new Vehicle(cars[5]),d=new Driver(run,v,.81)
      v.place(run.at(0,-1.433),18)
      for(let i=0;i<2000&&d.s<run.length-2;i++){
        const prev=v.y
        v.step(d.think(.71),.71)
        resolveWalls(v)
        assert.ok(v.road?.road===r)
        assert.ok(v.impact<.2&&Math.abs(v.y-prev)<.05)
      }
      assert.ok(d.s>run.length-5)
    }
    for(let u=-44;u<=44;u+=.57)for(let v=-r.width/2;v<=r.width/2+.1;v+=.549){
      const p=r.at(s+u,v)
      const hit=surfaceAt(p.x,p.z,p.y)
      assert.ok(hit?.road===r&&Math.abs(hit.y-p.y)<.01)
      assert.ok(elevation(p.x,p.z)<p.y-.074)
    }
  }
  for(let s=13;s<shiosai.length;s+=41.34){
    const p=shiosai.at(s)
    if(p.z> -330||p.z< -590||p.x>1400)continue
    assert.ok(sakae.project(p.x,p.z).d>12.73)
  }
})
test('Every signed link reaches the correct side of the neighbourhood',()=>{
  assert.ok(rooftopRun.length>1500)
  for(const [r,s,q] of [[sakae,0,momiji],[sakae,sakae.length,umekita],[kozue,0,sakae],[kozue,kozue.length,harumi]] as const){
    const p=r.at(s)
    const conn=q.project(p.x,p.z)
    assert.ok(conn.d<.14&&Math.abs(conn.y-p.y)<.023)
    assert.ok(directions({road:r,s:s?8:r.length-8},conn).length<=r.length+1)
  }
  for(const r of [sakae,kozue]){
    for(let s=16;s<=r.length-16;s+=1.1){
      const m=r.at(s)
      assert.ok(Math.abs(m.bend)<1/18.5&&Math.abs(m.slope)<.081)
      for(const offset of [-5.4,-3,0,3,5.4]){
        const p=r.at(s,offset),hit=nearest(p.x,p.z,undefined,p.y)
        assert.ok(hit&&Math.abs(hit.y-p.y)<.092,`${r.id} ${s} at ${offset} height`)
        assert.ok(elevation(p.x,p.z)<=p.y-.049,`${r.id} ${s} at ${offset} terrain`)
      }
    }
  }
})
