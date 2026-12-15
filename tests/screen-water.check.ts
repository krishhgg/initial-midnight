import assert from 'node:assert/strict'
import test from 'node:test'
import {Windscreen,blade,bladeBins,bladeRadius,glass,intercepted,lastWipe,maxBeads,sweptRange,sweepAngle} from '../src/sim/screen-water'
import {Matrix4,PerspectiveCamera,Vector3} from 'three'
import type {DrawList} from '../src/render/draw'
import {Cabin} from '../src/render/cabin'
import {Vehicle} from '../src/sim/dynamics'
import {cars} from '../src/sim/cars'
import {westBore} from '../src/sim/tunnel'

const still={speed:0,rain:0,lateral:0,corner:0}
const rain={...still,rain:.91,speed:34}
const close=(x:number,y:number,eps=.00001)=>assert.ok(Math.abs(x-y)<eps,x+' vs '+y)

test('blade sectors include both reversals and measure time since the last crossing',()=>{
  for(const phase of [.045,.162,.479,.5,.639,.965]){
    const a=sweepAngle(phase)
    for(const base of [0,blade.second]){
      const r=bladeRadius(40),x=base+r*Math.cos(a),y=r*Math.sin(a)
      assert.equal(intercepted(sweptRange(phase-.016,phase+.016),x,y),base?bladeBins+40:40)
      close(lastWipe(x,y,phase+.014),.014)
    }
  }
  const edge=sweepAngle(.5)
  assert.ok(intercepted(sweptRange(.45,.554),.51*Math.cos(edge),.51*Math.sin(edge))>=0)
  assert.ok(intercepted(sweptRange(.938,.071),.51*Math.cos(blade.park),.51*Math.sin(blade.park))>=0)
  assert.equal(intercepted(sweptRange(.938,.071),.03,.51),-1)
  assert.equal(lastWipe(.55,.729,.842),Infinity)
  assert.equal(lastWipe(0,.041,.014),Infinity)
})

test('a runnel collects its neighbour across a cell boundary conserving volume and momentum',()=>{
  const f=new Windscreen()
  f.create(glass.left+.119,.256,2,.3,.4,.15)
  f.create(glass.left+.121,.256,1,.32)
  f.create(.331,.472,1)
  f.merge()
  assert.equal(f.count,2)
  assert.equal(f.unions,1)
  close(f.r[0]**3,9)
  close(f.vx[0],.4*8/9);close(f.vy[0],.15*8/9)
  close(f.x[0],glass.left+.119+.002/9)
})

test('small beads pin, running drops follow gravity then reverse with sufficient airspeed',()=>{
  for(const speed of [0,56]){
    const f=new Windscreen()
    f.create(-.311,.401,.73)
    f.create(-.299,.491,3.512)
    const start=f.y[0]
    for(let i=0;i<18;i++)f.advance({...still,speed},0,1/60)
    close(f.y[0],start)
    if(speed)assert.ok(f.y[1]>.551)
    else assert.ok(f.y[1]<.469)
  }
})

test('storm water reaches both rubber strips at 30 and 120 Hz without exhausting the pool',()=>{
  for(const hz of [30,120]){
    const f=new Windscreen()
    f.reset(.912,rain)
    let max=0
    const hit=[0,0]
    const n=hz*3
    for(let i=1;i<=n;i++){
      const phase=(.912+1.204*i/hz)%1
      f.advance(rain,phase,1/hz)
      assert.equal(f.previous,phase)
      max=Math.max(max,f.count)
      for(let j=0;j<f.load.length;j++)if(f.load[j]>0)hit[j<bladeBins?0:1]++
    }
    assert.ok(hit.every(n=>n>0))
    assert.ok(f.captures>1500&&f.unions>96)
    assert.ok(max>2000&&max<maxBeads)
    for(let i=0;i<f.count;i++){
      assert.ok(f.x[i]>glass.left&&f.x[i]<glass.right&&f.y[i]>glass.bottom&&f.y[i]<glass.top)
      assert.ok(f.r[i]>0&&f.r[i]<4.541)
    }
  }
})

test('a pause freezes the field and the last sweep parks under the roof as the remaining water dries',()=>{
  const f=new Windscreen(),c=new Cabin(),v=new Vehicle(cars[1])
  c.wash(v,1,.289,false)
  f.reset(c.phase,rain)
  const initial=f.count
  f.advance(rain,c.phase,0)
  assert.equal(f.count,initial)
  assert.equal(f.clock,0)
  v.place(westBore.road.at((westBore.start+westBore.end)*.5))
  for(let i=0;i<700;i++){
    c.wash(v,1,1/60,false)
    assert.equal(c.liquid,0)
    f.advance(still,c.phase,1/60)
    if(i===94)assert.ok(c.phase===0&&f.count>0&&f.count<initial)
  }
  assert.equal(f.count,0)
})

test('the side seals remove water in steps and leave the glass clean on the way back up',()=>{
  const right=new Windscreen(1)
  right.reset(.73,rain)
  const full=right.count
  assert.ok(full>1100)
  for(const travel of [.12,.5,1]){
    right.advance({...still,travel},.78,1/60)
    for(let i=0;i<right.count;i++)assert.ok(right.y[i]>=travel*.438)
    assert.ok(right.count<full*(1.05-travel))
  }
  assert.equal(right.count,0)
  for(let i=59;i>=0;i--)right.advance({...still,travel:i/60},.82,1/60)
  assert.equal(right.count,0)
  right.advance(rain,.97,1/60)
  assert.ok(right.count>0&&right.count<17)
})
test('each door catches a different rain pattern and airflow takes the large drops towards the rear',()=>{
  const left=new Windscreen(-1),right=new Windscreen(1)
  left.reset(.4,rain);right.reset(.4,rain)
  assert.notEqual(left.x[2],right.x[2])
  for(const door of [left,right]){
    door.count=0
    door.create(.51,.337,3.96)
    for(let i=0;i<19;i++)door.advance({...still,speed:48},.689,1/60)
    assert.ok(door.x[0]>.622&&door.y[0]<.302)
    assert.equal(door.captures,0)
    assert.equal(door.load.reduce((a,b)=>a+b),0)
  }
})

test('both cockpit wiper meshes trace the wet field on either driving side',()=>{
  for(const car of cars){
    const v=new Vehicle(car),c=new Cabin()
    const camera=new PerspectiveCamera()
    for(const phase of [0,.103,.25,.5,.71,.9]){
      c.phase=phase
      const a=sweepAngle(phase)
      const arms:Matrix4[]=[]
      c.add({add:(name:string,t:Matrix4)=>{if(name==='wiper')arms.push(t)}} as DrawList,v,camera)
      assert.equal(arms.length,2)
      for(const [j,m] of arms.entries())for(const r of [blade.near,.439,blade.far]){
        const p=new Vector3(-r,0,0).applyMatrix4(m).applyMatrix4(c.pane)
        close(-c.hand*p.x,r*Math.cos(a)+j*blade.second)
        close(p.y,r*Math.sin(a))
        close(p.z,0)
      }
    }
  }
})
