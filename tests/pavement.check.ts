import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cars} from '../src/sim/cars'
import {main,karasu,roads,shiosai} from '../src/sim/roads'
import {angle} from '../src/sim/math'
import {divisions,intermediate} from '../src/render/streets'
import {filmAt,runoff,splash,waterDrag,waterLift} from '../src/sim/pavement'
import {Vehicle,idle} from '../src/sim/dynamics'
import {Effects} from '../src/render/effects'
import {Mix} from '../src/sim/sound'
import {Session} from '../src/sim/session'

test('The painted road follows every bend in both directions without changing the grade or camber',()=>{
  for(const road of roads){
    const points=road.points
    for(let i=1;i<points.length;i++){
      const p=points[i-1],q=points[i],count=divisions(p,q)
      assert.equal(count,divisions(q,p))
      assert.ok(Math.abs(angle(q.a-p.a))<=count*.031)
      for(let j=0;j<=count;j++){
        const s=intermediate(p,q,j/count)
        const uphill=intermediate(q,p,1-j/count)
        const ground=road.at(s.s)
        assert.ok(Math.hypot(ground.x-s.x,ground.z-s.z)<.071)
        assert.ok(Math.hypot(uphill.x-s.x,uphill.z-s.z)<1e-8)
        assert.ok(Math.abs(s.y-ground.y)+Math.abs(s.bank-ground.bank)<1e-8)
      }
    }
  }
})

test('real road depressions retain water and the exposed pass drains on a gradient',()=>{
  const level=runoff(0,0),hill=runoff(.083,-.017)
  let storm=0,after=0,run=0,deep=0,changes=0,was=0
  for(let i=0;i<8000;i++){
    const p=main.at(i/8,-1.54)
    const mm=(wet:number,drain:number)=>filmAt(p.x,p.z,-1.54,wet,drain)
    const a=mm(1,level),b=mm(.57,level),c=mm(1,hill)
    assert.equal(mm(0,level),0)
    assert.ok(a>=b&&a>=c&&a<3.56)
    if(a>=2.4)deep++
    if((was>=1)!==(a>=1))changes++
    was=a
    storm+=a;after+=b;run+=c
  }
  assert.ok(deep>100&&deep<640&&changes>180)
  assert.ok(run<storm*.72&&after<storm*.37)
  // Both layers of the mask repeat smoothly on either side of a tile edge.
  for(const x of [0,1/.147,-.35/.041,-1/.147]){
    const mm=(d:number)=>filmAt(x+d,22,1.54,1,1)
    assert.ok(Math.abs(mm(-1e-6)-mm(1e-6))<.001)
  }
})
test('high pressure raises the speed needed to lift a tire, drag opposes forward and reverse',()=>{
  assert.equal(waterLift(3,9,170),0)
  assert.equal(waterLift(.2,80,180),0)
  assert.ok(waterLift(2.1,23,200)>waterLift(2.1,23,276))
  assert.ok(waterLift(3,37,228)>.49)
  assert.ok(waterDrag(2,42,.218)>waterDrag(2,28,.218)*2)
  assert.equal(waterDrag(2,-33,.18),-waterDrag(2,33,.18))
  assert.equal(splash(0),0)
  assert.equal(splash(4),1)
})
test('a split puddle takes grip from the affected wheel and throws spray on that side',()=>{
  const s=new Session(),v=s.player
  v.place(main.at(1,-2.32),39)
  const fx=new Effects(),mix=new Mix()
  s.screen='drive'
  s.forecast.select(2,true)
  let left=0,right=0,peak=0
  for(let i=0;i<1770;i++){
    v.step({...idle,throttle:.37},1)
    if(i%2===0)fx.update(1/60,v,1)
    // Remain in the same lane while crossing the side streets where
    // nearest-road selection may briefly follow a perpendicular road.
    assert.ok(Math.abs(main.project(v.x,v.z).offset+2.32)<1.185)
    assert.ok(Math.abs(v.a-Math.PI*.5)<.009)
    const wheels=v.lift
    peak=Math.max(peak,...wheels)
    const audio=mix.sample(s,1/120)
    const jets=fx.prev.get(v)!.spray
    if(wheels[0]>.22&&audio.sprayL-audio.sprayR>.25&&jets[0]>jets[1])left++
    if(wheels[1]>.22&&audio.sprayR-audio.sprayL>.25&&jets[1]>jets[0])right++
  }
  assert.ok(peak>.45&&left>8&&right>8)
})
test('cover prevents standing water in both tunnels even in a storm',()=>{
  const v=new Vehicle(cars[6])
  for(const [r,s] of [[karasu,547],[shiosai,3340]] as const){
    v.place(r.at(s,-2),43)
    for(let i=0;i<180;i++){
      v.step(idle,1)
      assert.ok(v.filmMm.every(mm=>mm<.01)&&v.lift.every(f=>f===0))
    }
    assert.equal(v.splashLeft+v.splashRight,0)
  }
})
