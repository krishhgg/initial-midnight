import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cars} from '../src/sim/cars'
import {Vehicle,stepTime} from '../src/sim/dynamics'
import {grade,readMarks,RoadBook,routeFor,sections,stars,startFor} from '../src/sim/records'
import {nearest} from '../src/sim/roads'
import {gates} from '../src/render/timing'

test('Road records keep the car and best score, discard invalid entries, and count each star once',()=>{
  const records=readMarks([{value:193.4,car:2},{value:1,car:-1},{value:NaN,car:1},{value:-10,car:0},null,{},'1'])
  assert.equal(records.length,sections.length)
  assert.equal(stars(records),3)
  assert.ok(records.slice(1).every(n=>n.value===0))
  const book=new RoadBook(records)
  const v=new Vehicle(cars[4])
  assert.equal(book.post(sections[0],186,v),false)
  assert.deepEqual(records[0],{value:193.4,car:2})
  assert.equal(book.post(sections[0],195.387,v),true)
  assert.deepEqual(records[0],{value:195.4,car:4})
  assert.equal(stars(records),3)
  for(const s of sections){
    assert.ok(s.targets.every((t,i)=>grade(s,t)===i+1))
    book.post(s,5000,v)
  }
  assert.equal(stars(records),sections.length*3)
})

test('Both approaches lead to the timing line on the correct side of the road, with clocks outside the white line',()=>{
  for(const s of sections){
    for(const d of [1,-1]){
      const pt=startFor(s,d),r=routeFor(s,d)
      assert.equal(pt.direction,d)
      assert.ok(pt.offset!*d<0)
      const entry=pt.road.at(pt.s,pt.offset)
      assert.equal(nearest(entry.x,entry.z,undefined,entry.y)?.road,pt.road)
      const crossing=nearest(entry.x,entry.z,pt.road,entry.y)
      assert.ok(!crossing||crossing.edge>6,s.name+' starts too close to a junction')
      assert.ok(r.length>s.hi-s.lo+22)
      const drive=r.at(r.length)
      assert.ok(Math.abs(s.road.project(drive.x,drive.z).s-(d>0?s.hi:s.lo))<.52)
    }
    const active=gates.filter(g=>g.s===s)
    assert.equal(active.length,s.kind==='speed'?1:2)
    for(const g of active)for(const m of g.bases){
      const x=m.elements[12],z=m.elements[14]
      const r=nearest(x,z)!
      assert.equal(r.road.id,s.road.id)
      assert.ok(r.edge>.436)
    }
  }
})

test('One timing line triggers from both directions when moving forward, with no scores from spawn, reverse, impact or teleport',()=>{
  const car=new Vehicle(cars[3])
  const s=sections[0]
  for(const d of [-1,1]){
    const book=new RoadBook(readMarks([]))
    const point=(dist:number)=>{
      const p=s.road.at(s.lo+dist*d,d*-1.5)
      if(d<0)p.a+=Math.PI
      car.place(p,46.49)
    }
    point(0)
    assert.equal(book.step(car),false)
    point(-11.4);book.step(car);point(-11);book.step(car)
    assert.ok(book.approaching)
    point(1);book.step(car)
    assert.equal(Boolean(book.result),false)
    for(const hit of [false,true]){
      point(-.26);book.step(car)
      point(.12)
      if(hit)car.impact=2.9
      else car.gear=-1
      assert.equal(book.step(car),false)
      assert.equal(book.marks[0].value,0)
    }
    book.clear()
    point(-.16);book.step(car)
    point(.22);assert.equal(book.step(car),true)
    assert.deepEqual(book.marks[0],{value:167.4,car:3})
    assert.equal(book.result?.stars,2)
    assert.equal(book.step(car),false)
    book.clear()
    assert.equal(Boolean(book.result),false)
    assert.equal(book.marks[0].value,167.4)
  }
})

test('Average speed uses the fractional first and last tick and stays on course across intersecting streets',()=>{
  const s=sections[11]
  const v=new Vehicle(cars[2])
  for(const d of [-1,1]){
    const book=new RoadBook(readMarks(null))
    const speed=31.433
    const ds=speed*stepTime
    for(let at=-ds*.37;at<s.hi-s.lo+ds;at+=ds){
      const p=s.road.at((d>0?s.lo:s.hi)+at*d,-1.67*d)
      if(d<0)p.a+=Math.PI
      v.place(p,speed)
      book.step(v)
    }
    assert.equal(book.result?.cancelled,false)
    assert.equal(book.result?.value,Math.round(speed*36)*.1)
  }
})

test('A crash, leaving the route, a long stop or doubling back cancels the attempt and preserves the previous best',()=>{
  const s=sections[14]
  const v=new Vehicle(cars[5])
  for(const why of ['crash','shortcut','timeout','back','warp']){
    const book=new RoadBook(readMarks(null))
    book.post(s,242,v)
    book.clear()
    const frame=(at:number,hit=false)=>{
      v.place(s.road.at(s.lo+at),20)
      v.slip=.46;v.yaw=-.25
      if(hit)v.impact=3.3
      book.step(v)
    }
    for(let i=-3;i<120;i++)frame(i/6)
    assert.ok(book.current>130)
    if(why==='warp')book.clear()
    if(why==='crash')frame(20,true)
    if(why==='shortcut')frame(175)
    if(why==='back')for(let i=119;i>60;i--)frame(i/6)
    if(why==='timeout')for(let i=0;i<854;i++)frame(20)
    assert.equal(book.active,undefined)
    if(why!=='warp')assert.equal(book.result?.cancelled,true)
    assert.equal(book.marks[14].value,242)
  }
})
