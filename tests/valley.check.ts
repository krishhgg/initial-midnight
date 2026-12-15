import test from 'node:test'
import assert from 'node:assert/strict'
import {coachLength,coaches,railAt,trainAt,viaductLength} from '../src/sim/express'
import {distance} from '../src/sim/math'
import {location,parcels} from '../src/sim/parcels'
import {inaho,nearest,elevation,roads} from '../src/sim/roads'
import {cars} from '../src/sim/cars'
import {Vehicle} from '../src/sim/dynamics'
import {expressSound} from '../src/sim/sound'
import {piers} from '../src/render/viaduct'
import {railHead} from '../src/sim/valley'

test('road heights match across the whole width of each junction',()=>{
  for(const r of roads){
    for(let s=0;s<r.length;s+=1.93)for(const side of [-.5,-.28,0,.28,.5]){
      const p=r.at(s,r.width*side)
      const q=nearest(p.x,p.z,r)
      if(q&&q.edge<-.015)assert.ok(Math.abs(p.y-q.y)<.04,r.id+' to '+q.road.id+' at '+s)
    }
  }
})

test('every viaduct span clears traffic and has exposed bearing space',()=>{
  const supports=piers()
  let roads=0
  for(let s=0;s<viaductLength;s+=.7){
    const p=railAt(s)
    const hit=nearest(p.x,p.z)
    if(hit&&hit.edge<1.6){
      roads++
      assert.ok(hit.y+13<railHead-2.5)
    }
    assert.ok(elevation(p.x,p.z)<railHead-.55)
  }
  assert.ok(roads>39)
  for(const [i,s] of supports.entries()){
    if(i)assert.ok(s-supports[i-1]<54)
    for(let x=-3.71;x<=3.71;x+=.5){
      const p=railAt(s,x)
      assert.ok((nearest(p.x,p.z)?.edge??100)>2.81)
    }
  }
})

test('coaches follow the curve without uncoupling through either portal',()=>{
  for(let i=0;i<1400;i++){
    const t=i*.1
    let last=trainAt(t,0)
    if(last.s<0||last.s>viaductLength)continue
    for(let c=1;c<coaches;c++){
      const p=trainAt(t,c)
      const step=distance(p,last)
      assert.ok(Math.abs(step-coachLength)<.024)
      last=p
    }
    const next=trainAt(t+.01,0),now=trainAt(t,0)
    assert.ok(Math.abs(100*distance(next,now)-25.47)<.055)
  }
})

test('a moving express passes from one side of the cab to the other with Doppler shift',()=>{
  const v=new Vehicle(cars[1])
  v.place(inaho.at(1029))
  const samples=Array.from({length:700},(_,i)=>expressSound(v,i/10)).filter(p=>!!p)
  assert.ok(samples.some(p=>p.pan<-.48&&p.volume>.026))
  assert.ok(samples.some(p=>p.pan>.48&&p.volume>.026))
  assert.ok(samples.some(p=>p.pitch>1.032)&&samples.some(p=>p.pitch<.965))
  assert.ok(samples.every(p=>p.volume>0&&p.volume<.8))
})

test('built parcels stay outside the usable width of the roads',()=>{
  for(const k of ['hotel','garden','bath','barn','glasshouse','stall','farm']){
    assert.ok(parcels.some(p=>p.use===k))
  }
  for(const site of parcels){
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
      const p=location(site,i*.25*site.w,j*.25*site.d)
      const through=nearest(p.x,p.z)
      assert.ok(!through||through.edge>2.31,site.use+' near '+through?.road.id+' s='+through?.s)
    }
  }
})
