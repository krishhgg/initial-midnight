import assert from 'node:assert/strict'
import test from 'node:test'
import {cars} from '../src/sim/cars'
import {Vehicle} from '../src/sim/dynamics'
import {Session} from '../src/sim/session'
import {Replay} from '../src/sim/replay'
import {pass,tsukimi} from '../src/sim/roads'
import {Effects} from '../src/render/effects'
import {Rubber,lifetime,type Trace} from '../src/render/rubber'
import {Tracks} from '../src/render/tracks'

function upload(t:Tracks,v:Vehicle){
  const data=new Float32Array(8192*8)
  return data.slice(0,t.write(v,data)*8)
}
const alpha=(data:Float32Array,channel=7)=>data.filter((_,i)=>i%8===channel)
test('each car leaves its own section width and older marks remain on the right deck',()=>{
  const sizes=new Set<number>()
  for(const c of cars){
    const t=new Tracks(),v=new Vehicle(c)
    v.place(pass.at(550),20)
    const y=v.y
    for(let i=0;i<96;i++){
      t.advance(1/120)
      t.leave(v,2,{x:v.x+i*.15,z:v.z},{x:v.x+(i+1)*.15,z:v.z},.75,0,.93)
    }
    const start=upload(t,v)
    assert.ok(Math.abs(start[4]*2-c.tireWidth)<.001)
    sizes.add(start[4])
    t.advance(241)
    const fourMinutes=upload(t,v)
    assert.ok(!t.traces.length&&fourMinutes.length>=8*6&&fourMinutes.length<start.length/4)
    assert.ok(alpha(fourMinutes).every(x=>x>.31&&x<start[7]))
    assert.ok(alpha(fourMinutes,5).every(x=>x===510),'rain wake must have drained')
    v.x-=480
    assert.equal(upload(t,v).length,0)
    v.x+=480;v.y+=6.4
    assert.equal(upload(t,v).length,0,'a bridge cannot take a skid from the road below')
    v.y=y
    assert.deepEqual(upload(t,v),fourMinutes)
    t.advance(lifetime)
    assert.equal(upload(t,v).length,0)
    t.clear()
    assert.equal(t.history.size,0)
  }
  assert.ok(sizes.size>=5)
})

test('compact storage retains a curved stroke, with no lines across a gap',()=>{
  const t=new Tracks(),v=new Vehicle(cars[0])
  v.place(tsukimi.at(813),21)
  const path=(a:number)=>({x:v.x+23*Math.cos(a),z:v.z+23*Math.sin(a)})
  for(let i=1;i<=360;i++){
    t.advance(1/96)
    if(i<=119||i>=140)t.leave(v,3,path((i-1)*.007),path(i*.007),.2,.962,1)
  }
  t.advance(68)
  const data=upload(t,v)
  assert.ok(data.length>30*8&&data.length<163*8)
  assert.ok(alpha(data,6).every(x=>x>.93))
  for(let i=0;i<data.length;i+=8){
    const x=(data[i]+data[i+2])*.5+Math.floor(v.x)-v.x
    const z=(data[i+1]+data[i+3])*.5+Math.floor(v.z)-v.z
    assert.ok(Math.abs(Math.hypot(x,z)-23)<.021)
    const k=Math.atan2(z,x)/.007
    assert.ok(k<120||k>138)
  }
})

test('after a ring wraps, expired spatial links cannot point at new entries',()=>{
  const history=new Rubber()
  const mark:Trace={x:0,z:0,endX:.9,endZ:0,altitude:12,width:.102,time:0,dry:0,rubber:.6,powder:0,lane:0}
  const count=136001
  for(let i=0;i<count;i++){
    mark.x=(i%53)*93
    mark.endX=mark.x+.9
    mark.time=i*.001
    history.add(mark)
  }
  assert.ok(history.size<count&&history.size>64000)
  let total=0
  for(let i=0;i<53;i++){
    history.nearby(i*93,0,137,m=>{
      assert.equal(m.x,i*93)
      total++
      return true
    })
  }
  assert.equal(total,history.size)
  history.clear()
  history.nearby(0,0,137,()=>assert.fail('stale tyre mark after a warp'))
})

test('a replay restores earlier rubber only after its time, and never joins a recovery',()=>{
  const session=new Session()
  session.condition(1,true)
  session.begin(29)
  const {player:v,forecast,practice}=session
  const tape=session.recording!
  const frame=(time:number,s:number,slide:number)=>{
    v.place(pass.at(s),slide?22:0)
    v.a+=slide*.426
    v.skid=slide
    const race=session.race!
    race.elapsed=time
    tape.sample=Math.round(time*120)
    tape.capture(forecast,time+7,0,practice)
  }
  for(let i=0;i<75;i++)frame(i*.05,360+i*1.1,1)
  tape.nextCut=true
  frame(4,826,0)
  frame(148,826,0)
  tape.nextCut=true
  for(let i=0;i<95;i++)frame(152+i*.05,426,0)
  const playback=new Replay(tape)
  const fx=new Effects()
  const move=(t:number)=>{
    playback.seek(t)
    const before=[playback.time,playback.car.x,playback.car.z,playback.forecast.clock]
    fx.restore(playback)
    assert.deepEqual(before,[playback.time,playback.car.x,playback.car.z,playback.forecast.clock])
    return upload(fx.tracks,playback.car)
  }
  const seen=move(156)
  assert.ok(!fx.points.length&&!fx.tracks.traces.length&&seen.length>80)
  assert.ok(alpha(seen).some(k=>k>.75))
  assert.equal(move(100).length,0)
  assert.equal(move(0).length,0)
  assert.deepEqual(move(156),seen)
})
