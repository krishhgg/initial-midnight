import test from 'node:test'
import assert from 'node:assert/strict'
import { World, Geometry, transform } from '../src/render/mesh'
import { makeField, encodeHeight, shoreOccluders, skyGrid } from '../src/render/skylight'

test('skylight elevation stores submeter clearance at the coast and at the summit',()=>{
  for(const altitude of [-96,-29.875,0,13.21,341.73,517,700,880.22]){
    assert.ok(Math.abs(encodeHeight(altitude)/64-96-altitude)<=1/128)
  }
  assert.equal(encodeHeight(-98),0)
  assert.equal(encodeHeight(1024),65535)
})
test('sky field rasterizes rotated buildings, permeable tree crowns and rock skirts at terrain height',()=>{
  const w=new World(new Map())
  w.horizon.fill(27.625)
  const n=Math.sqrt(w.horizon.length)
  // Above the expressway, the ridge sampler is centred farther north
  // than the finely sampled skylight field.
  const i=n/2+(361+512)/4,j=n/2+(1536-1695)/4
  for(let y=Math.floor(j)-2;y<=j+2;y++)for(let x=Math.floor(i)-2;x<=i+2;x++)w.horizon[x+y*n]=370.5
  w.distantTrees.push(155,27.625,73,15)
  const box=new Geometry()
  box.box([0,5,0],16,10,6,[0x897656])
  for(const name of ['office0','matsu1','crag0','trafficLight'])w.define(name,box)
  w.add('office0',transform(1,27.625,1,Math.PI/2,[1.5,1.4,1]))
  w.add('matsu1',transform(45,27.625,1))
  w.add('crag0',transform(-45,27.625,1))
  w.add('trafficLight',transform(85,27.625,1))
  w.add('office0',transform(-95,7,1))
  const cells=makeField(w)
  const at=(x:number,z=1)=>{
    const {west,north,width,step}=skyGrid
    const i=4*(Math.floor((x-west)/step)+Math.floor((z-north)/step)*width)
    return Array.from(cells.subarray(i,i+4))
  }
  const empty=[encodeHeight(27.625),0,0,0]
  assert.deepEqual(at(85),empty)
  assert.equal(at(361,-1695)[0],encodeHeight(370.5))
  assert.equal(at(155,73)[1],encodeHeight(42.625))
  assert.ok(at(155,73)[3]>136)
  assert.equal(at(-95)[1],0)
  assert.equal(at(1,9)[1],encodeHeight(41.625))
  assert.ok(at(1,9)[2]>237&&at(1,9)[2]<=255)
  assert.deepEqual(at(13),empty)
  assert.ok(at(5)[3]>0&&at(5)[3]<at(1)[3])
  assert.ok(at(45)[2]>256)
  assert.ok((at(45)[2]&255)<at(1)[2])
  assert.ok(at(45)[1]>at(49)[1])
  assert.ok(at(-45)[2]>(at(45)[2]&255)&&at(-45)[2]<256)
  assert.ok(at(-45)[3]>at(45)[3])
  const cover=shoreOccluders(cells)
  const index=(x:number,z=1)=>Math.floor((x-skyGrid.west)/2)+Math.floor((z-skyGrid.north)/2)*skyGrid.width
  assert.equal(cover[index(1)],39)
  assert.equal(cover[index(45)],26)
  assert.equal(cover[index(-95)],26)
  assert.equal(cover[index(361,-1695)],255)
})
