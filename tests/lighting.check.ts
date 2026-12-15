import { strict as assert } from 'node:assert'
import {test} from 'node:test'
import {glossScale,localLights,tilePitch,movingLights} from '../src/render/illumination'
import type {World} from '../src/render/mesh'
import {random} from '../src/sim/math'

const rng=random(74)
const fixtures:World['lights']=[]
for(let i=0;i<90;i++)fixtures.push({pos:[rng()*140-79,2+rng()*16,rng()*75-22],
  color:[rng(),rng(),rng()],range:rng()*28+1})

test('every surface in the lighting grid sees all lamps in range, including car highlights',()=>{
  const {grid,radiance}=localLights(fixtures)
  assert.equal(radiance.length,fixtures.length*8)
  const [west,north,width,rows]=new Int32Array(grid.buffer,0,4)
  assert.equal(grid[4],width*rows*2+1)
  assert.equal(grid[4+width*rows*2]+4,grid.length)
  for(let i=0;i<2000;i++){
    const x=rng()*276-151,z=rng()*155-98
    const ix=Math.floor(x/tilePitch)-west,iz=Math.floor(z/tilePitch)-north
    if(ix<0||iz<0||ix>=width||iz>=rows)continue
    const k=4+(iz*width+ix)*2
    for(let m=0;m<2;m++){
      const zone=grid.subarray(4+grid[k],4+grid[k+1+m])
      assert.equal(new Set(zone).size,zone.length)
      for(const [j,lamp] of fixtures.entries()){
        const near=Math.hypot(x-lamp.pos[0],z-lamp.pos[2])<lamp.range*(m?glossScale:1)
        if(near)assert.equal(zone.includes(j),true)
      }
    }
  }
})

test('a dense light cluster keeps more than a uniform array of lamps',()=>{
  const {grid}=localLights(Array.from({length:151},()=>fixtures[0]))
  const [west,north,width]=new Int32Array(grid.buffer,0,4)
  const [x,,z]=fixtures[0].pos
  const k=4+2*((Math.floor(z/tilePitch)-north)*width+Math.floor(x/tilePitch)-west)
  assert.equal(grid[k+1]-grid[k],151)
})

test('moving light masks retain every visible part of ten headlamp and tail light cones',()=>{
  const view=new Float32Array(368)
  const mask=new Uint32Array(view.buffer,192*4,161)
  const lookup=(x:number,z:number)=>{
    const i=Math.floor((x-view[80])/3)+12,j=Math.floor((z-view[82])/3)+10
    if(i<0||j<0||i>=24||j>=20)return mask[160]
    const cell=24*j+i
    return (mask[Math.floor(cell/3)]>>>(10*(cell%3)))&1023
  }
  const rnd=random(534)
  for(let shot=0;shot<80;shot++){
    view[80]=rnd()*4800-2400
    view[82]=rnd()*4000-2920
    view[87]=10
    for(let i=0;i<5;i++){
      const x=view[80]+rnd()*78-39,z=view[82]+rnd()*64-32
      const yaw=rnd()*Math.PI*2,dx=Math.sin(yaw),dz=Math.cos(yaw)
      view.set([x+3.4*dx,13,z+3.4*dz,1/81],112+i*16)
      view.set([x-2.6*dx,13,z-2.6*dz,1/15],120+i*16)
    }
    movingLights(view)
    for(let i=0;i<10;i++){
      const k=112+i*8,other=112+(i^1)*8
      const a=Math.atan2(view[k]-view[other],view[k+2]-view[other+2])
      const half=Math.acos(i%2?.19:.477)
      for(let j=0;j<220;j++){
        const yaw=a+(j%2?-1:1)*half*(j<2?1:rnd())
        const radius=(j<4?1:rnd())/Math.sqrt(view[k+3])
        const x=view[k]+Math.sin(yaw)*radius,z=view[k+2]+Math.cos(yaw)*radius
        assert.ok(lookup(x,z)&(1<<i))
      }
    }
    const active=Array.from(mask.subarray(0,160)).reduce((sum,m)=>sum+m.toString(2).replaceAll('0','').length,0)
    assert.ok(active<480)
  }
  view[87]=0
  movingLights(view)
  assert.ok(mask.every(x=>x===0))
})
