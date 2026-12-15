import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Mix, relativeSound } from '../src/sim/sound'
import { Session } from '../src/sim/session'
import { Vehicle } from '../src/sim/dynamics'
import { cars } from '../src/sim/cars'
import { karasu, pass } from '../src/sim/roads'

const source=readFileSync(new URL('../src/sim/motor.worklet.js',import.meta.url),'utf8')
function worklet(hz:number){
  const create=new Function('sampleRate','AudioWorkletProcessor','registerProcessor',source)
  let processor:any
  create(hz,class{port={}},(_:string,P:any)=>{processor=new P()})
  return processor
}

test('a passing car pans across the listener and falls in pitch',()=>{
  const a=new Vehicle(cars[1]),b=new Vehicle(cars[2])
  a.a=0;b.vx=24;b.x=-10
  const left=relativeSound(a,b,false)
  b.x=10
  const right=relativeSound(a,b,false)
  assert.ok(left.pitch>1&&left.pan<-.6&&right.pitch<1&&right.pan>.6)
  b.x=135
  assert.equal(relativeSound(a,b,false).volume,0)
})

test('garage previews rev the selected engine independently of the player',()=>{
  const s=new Session(),mix=new Mix()
  s.screen='garage'
  const player=s.player.rpm
  for(let car=0;car<7;car++){
    let peak=0
    for(let i=0;i<124;i++){
      const d=mix.sample(s,1/60,car,1)
      assert.equal(d.tone,car)
      peak=Math.max(peak,d.rpm)
    }
    assert.ok(peak>=cars[car].limit&&peak<cars[car].limit+120)
    assert.equal(s.player.rpm,player)
  }
})

test('seven distinct worklet voices remain audible without clipping at common sample rates',()=>{
  for(const hz of [44100,48000,96000]){
    const voices=new Set<string>()
    const s=new Session()
    s.screen='drive'
    s.settings.traffic=0
    s.traffic.cars=[]
    const mix=new Mix()
    s.player.place(pass.at(24))
    for(let i=0;i<7;i++){
      s.player.spec=cars[i]
      const p=worklet(hz)
      const buffer=[new Float32Array(128),new Float32Array(128)]
      const data={...mix.sample(s,.016),rpm:4780,gas:.9,speed:28,volume:.63}
      p.port.onmessage({data})
      let sum=0,peak=0
      for(let k=0;k<80;k++){
        p.process([],[buffer])
        for(const x of buffer[0]){
          peak=Math.max(peak,Math.abs(x))
          sum+=x*x
        }
      }
      voices.add(createHash('sha1').update(buffer[0]).digest('hex'))
      assert.ok(Math.sqrt(sum/10240)>.035&&peak<.999)
    }
    assert.equal(voices.size,7)
  }
})

test('stereo tunnel echoes remain stable, then decay when muted',()=>{
  const s=new Session(),mix=new Mix(),synth=worklet(48000)
  s.screen='drive';s.player.place(karasu.at(550),26)
  s.traffic.cars=[]
  const car=new Vehicle(cars[3])
  car.place(karasu.at(555,-3),20)
  const data={...mix.sample(s,.016),rival:relativeSound(s.player,car,true),rpm:6750,gas:1,volume:.734,slip:.6}
  assert.equal(data.tunnel,1)
  synth.port.onmessage({data})
  const channels=[new Float32Array(128),new Float32Array(128)]
  let separation=0,peak=0
  for(let k=0;k<950;k++){
    if(k===620)synth.port.onmessage({data:{...data,volume:0}})
    synth.process([],[channels])
    for(let i=0;i<128;i++){
      peak=Math.max(peak,Math.abs(channels[0][i]))
      separation+=Math.abs(channels[0][i]-channels[1][i])
    }
  }
  assert.ok(peak<1&&separation>200)
  assert.ok(channels[0].every(x=>Math.abs(x)<.0001))
})

test('thunder follows distant lightning and stays below clipping in a passing train',async()=>{
  const {squall}=await import('../src/sim/weather')
  assert.equal(squall(7.501,1).peal,0)
  assert.ok(squall(7.501,1).flash>.5)
  assert.ok(squall(11.37,1).peal>.441)
  assert.equal(squall(11.37,0).peal,0)
  assert.equal(squall(11.37,1).flash<.001,true)
  const v=new Session(),sample=new Mix(),synth=worklet(48000)
  const {inaho}=await import('../src/sim/roads')
  v.player.place(inaho.at(1030))
  v.screen='drive';v.traffic.cars=[];v.condition(2,true)
  v.settings.audio=10
  const buffer=[new Float32Array(480),new Float32Array(480)]
  let peak=0
  for(let i=0;i<500;i++){
    v.worldTime=7+i*.01
    synth.port.onmessage({data:sample.sample(v,.01)})
    synth.process([],[buffer])
    for(const ch of buffer)for(const x of ch)peak=Math.max(peak,Math.abs(x))
  }
  assert.ok(peak>.11&&peak<.997)
})

import {evening, program,duration} from '../src/sim/evening'
test('the boardwalk lights the shore before the report reaches the listener',()=>{
  const [x,y,z,start]=program[0]
  const v={x:x-173,y,z:z-40,a:0}
  const d=Math.hypot(x-v.x,z-v.z)
  const early=evening(start+.17,v,1)
  assert.ok(early.light>.28)
  assert.equal(early.gain,0)
  const t=start+d/343+.01
  const pulse=evening(t,v,1)
  assert.ok(pulse.gain>.5&&pulse.pan>0)
  assert.equal(evening(t,v,0).gain,0)
  assert.ok(evening(t,{...v,a:Math.PI},1).pan<0)
  assert.ok(Math.abs(pulse.gain-evening(t+duration,v,1).gain)<.001)
  assert.equal(evening(t,{...v,z:-1120},1).light,0)
})

import {Replay} from '../src/sim/replay'
import {idle} from '../src/sim/dynamics'

test('the replay microphone tracks the camera, with a neutral pitch in chase view',()=>{
  const s=new Session(),m=new Mix()
  s.begin(1)
  for(let i=0;i<680;i++)s.tick({...idle,throttle:1})
  s.screen='replay'
  const replay=s.replay=new Replay(s.recording!)
  const v=replay.car
  const eye={x:0,y:0,z:0,a:0,mode:-1,phase:0}
  v.y=v.z=0;v.x=-34;v.vx=36
  const toward=m.sample(s,1/60,0,0,eye)
  v.x=-1
  const near=m.sample(s,1/60,0,0,eye)
  v.x=14
  const away=m.sample(s,1/60,0,0,eye)
  assert.ok(toward.pitch>1.1&&toward.pan<-.7&&away.pitch<.92&&away.pan>.7)
  assert.ok(near.levelAtCar===1&&toward.levelAtCar<.47)
  const chase=m.sample(s,1/60,0,0,{...eye,mode:0})
  assert.equal(chase.levelAtCar,1);assert.equal(chase.pitch,1)
  const cabin=m.sample(s,1/60,0,0,{...eye,mode:3,phase:.384})
  assert.equal(cabin.cabin,1);assert.equal(cabin.glass,.384)
})

test('a closed cabin damps high frequencies, and rear slide can continue with little front scrub',()=>{
  const s=new Session(),mix=new Mix()
  s.screen='drive';s.traffic.cars=[];s.condition(2,true)
  const v=s.player
  v.place(pass.at(120),22)
  v.v=6;v.u=20;v.wheelSteer.fill(Math.atan2(6,20),0,2)
  const d=mix.sample(s,1/60)
  assert.ok(d.scrub<.05&&d.scrape>5.6)
  const noise=[0,1].map(cabin=>{
    const p=worklet(48000)
    p.port.onmessage({data:{...d,cabin,volume:.56,rpm:4620,gas:.46}})
    const bus=[new Float32Array(128),new Float32Array(128)]
    let last=0,delta=0,energy=0
    for(let i=0;i<158;i++){
      p.process([],[bus])
      if(i<64)continue
      for(const x of bus[0]){delta+=(x-last)**2;energy+=x*x;last=x}
    }
    return delta/energy
  })
  assert.ok(noise[1]<noise[0]*.5)
})

test('The cove whistle reaches the roadside in stereo and stays out of the garage',async()=>{
  const {tsubaki}=await import('../src/sim/roads')
  const {lookout}=await import('../src/sim/lookout')
  const {departure}=await import('../src/sim/cruise')
  const {villageLimits}=await import('../src/sim/cove')
  const session=new Session(),mix=new Mix(),synth=worklet(48000)
  session.screen='drive'
  session.traffic.cars=[]
  session.condition(1,true)
  session.player.place(tsubaki.at(villageLimits.pier))
  session.worldTime=departure-1.75
  const d=mix.sample(session,1/60)
  assert.ok(d.ship&&'launch' in d.ship&&d.ship.horn>.4)
  assert.ok(d.gulls>.86&&d.coast>.95)
  const block=[new Float32Array(256),new Float32Array(256)]
  synth.port.onmessage({data:{...d,volume:.7}})
  const spectra=block.map(()=>new Float64Array(16384))
  for(let j=-32;j<64;j++){
    synth.process([],[block])
    if(j>=0)for(let i=0;i<2;i++)spectra[i].set(block[i],j*256)
  }
  function peak(hz:number,k:number){
    const samples=spectra[k]
    let x=0,y=0
    for(let i=0;i<samples.length;i++){
      const a=2*Math.PI*i*hz/48000
      x+=samples[i]*Math.cos(a)
      y+=samples[i]*Math.sin(a)
    }
    return Math.hypot(x,y)/samples.length
  }
  for(const hz of [365.443,436.267]){
    assert.ok(peak(hz,1)>.005)
    assert.ok(peak(hz,1)>peak(hz,0)*2.2)
    assert.ok(peak(hz,1)>peak(hz+33,1)*2.2)
  }
  session.player.place(lookout.at(33),19)
  session.condition(3,true)
  const wet=mix.sample(session,1/60)
  assert.ok(wet.gulls<.01&&wet.coast>.8)
  assert.equal(wet.verge,0)
  session.screen='garage'
  const muted=mix.sample(session,1/60)
  assert.equal(muted.ship,null)
  assert.equal(muted.coast+muted.gulls,0)
})

test('An open window admits wind and road noise without changing the external mix',()=>{
  const s=new Session(),mix=new Mix()
  s.screen='drive';s.traffic.cars=[]
  s.condition(1,true);s.player.place(pass.at(210),31)
  const d=mix.sample(s,1/60)
  const measure=(cabin:number,opening:number,regulator=0)=>{
    const p=worklet(48000)
    p.port.onmessage({data:{...d,cabin,opening,regulator,volume:.69,rpm:4540,gas:.42}})
    const bus=[new Float32Array(128),new Float32Array(128)]
    let last=0,high=0,rms=0,width=0
    for(let i=0;i<226;i++){
      p.process([],[bus])
      if(i<62)continue
      for(let k=0;k<128;k++){
        const x=bus[0][k]
        high+=(x-last)**2;last=x
        rms+=x*x
        width+=(x-bus[1][k])**2
      }
    }
    return {high:high/rms,width,rms}
  }
  const closed=measure(1,0),vent=measure(1,.12),open=measure(1,1)
  assert.ok(open.high>closed.high*1.44&&open.high>vent.high&&vent.high>closed.high)
  assert.ok(open.width>closed.width*1.3)
  assert.deepEqual(measure(0,0),measure(0,1,.537))
  assert.notEqual(measure(1,.5).rms,measure(1,.5,.537).rms)
})

test('trackside crowds stay on their terrace, respond to slides and pan across a moving camera',async()=>{
  const {lookouts,railSound}=await import('../src/sim/galleries')
  for(const site of lookouts){
    const p=site.road.at(site.s)
    const ear={...p,vx:0,vz:0}
    const car={...p,speed:24}
    const go=railSound(ear,car,4,true,1)!
    const reverse=railSound({...ear,a:p.a+Math.PI},car,4,true,1)!
    const idle=railSound(ear,car,4,false,1)!
    const moving=railSound({...ear,vx:18*Math.cos(p.a)*site.side,vz:18*Math.sin(p.a)*site.side},car,4,true,0)!
    assert.ok(go.pan*site.side>.965&&reverse.pan*site.side<-.965)
    assert.equal(go.pitch,1)
    assert.ok(moving.pitch>1.04)
    assert.ok(go.volume>.32&&go.volume<.51)
    assert.equal(idle.cheer,0)
    if(site.press)assert.equal(go.cheer,0)
    else assert.ok(go.cheer>moving.cheer&&go.cheer>1)
    assert.equal(railSound(ear,{...car,speed:0},4,true,1)!.shutter,null)
    assert.equal(railSound(ear,car,4+1/.388,true,1)!.shutter,go.shutter!+8)
  }
  const s=new Session(),mix=new Mix()
  assert.equal(mix.sample(s,1/60).gallery,null)
  const p=lookouts[0]
  s.player.place(p.road.at(p.s),12)
  assert.ok(mix.sample(s,1/60).gallery)
  s.screen='garage'
  assert.equal(mix.sample(s,1/60).gallery,null)
})

test('applause and camera shutter keep a distinct side and decay on departure',()=>{
  const blank=new Mix().sample(new Session(),1/60)
  for(const rate of [44100,48000,96000]){
    const a=worklet(rate),b=worklet(rate)
    const wave=()=>[new Float32Array(256),new Float32Array(256)]
    const front=wave(),rear=wave()
    const rms=[0,0]
    let peak=0,tail=0,samples=0
    const scene={...blank,volume:.57,levelAtCar:1,forest:0,rain:0}
    const block=Math.ceil(rate/256)
    for(let k=0;k<2*block;k++){
      const gallery=k<block?{volume:.47,pan:-.965,cheer:1.1,pitch:1,capture:1,shutter:k<73?2:10}:null
      a.port.onmessage({data:{...scene,gallery}})
      b.port.onmessage({data:{...scene,gallery:null}})
      a.process([],[front]);b.process([],[rear])
      for(let j=0;j<2;j++)for(let i=0;i<256;i++){
        const d=front[j][i]-rear[j][i]
        peak=Math.max(peak,Math.abs(front[j][i]))
        if(k<block)rms[j]+=d*d
        if(k>1.9*block)tail=Math.max(tail,Math.abs(d))
      }
      if(k<block)samples+=256
    }
    const diff=Math.sqrt(rms[0]/samples)
    assert.ok(diff>.006&&diff<.088,'crowd level '+rate+' '+diff)
    assert.ok(rms[0]>rms[1]*21)
    assert.ok(peak<.99&&tail<.00001,'output peak '+peak+' tail '+tail)
  }
})
