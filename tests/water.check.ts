import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import {brookX,brookY,halfStream,reaches} from '../src/sim/brook'
import { riverX, waterLine } from '../src/sim/roads'
import { DrivingCamera } from '../src/render/projection'
import { basins,chartIndex,sheet,locate,clearance,depthAt } from '../src/render/soundings'
import { WaterView,spectrum,margin } from '../src/render/water-view'
import { skyGrid } from '../src/render/skylight'

const chart=gunzipSync(readFileSync('./src/render/bakes/soundings.bin'))
test('An opaque street frontage hides the lake but a gap or an elevated camera reveals it',()=>{
  const {width,height,north,west,step}=skyGrid
  const base=(792-north)/step*width
  const mask=new Uint8ClampedArray(width*height)
  const c=new DrivingCamera(52,16/9,.09,12800)
  const rig=new WaterView(chart,mask)
  const visible=(y:number)=>{
    c.position.set(-90,y,715)
    c.lookAt(-90,4.5,1120)
    c.updateMatrixWorld(true)
    rig.update(c,true)
    return rig.open
  }
  assert.ok(visible(14))
  mask.fill(22,base,base+width*6)
  assert.ok(!visible(14))
  assert.ok(visible(41))
  const lane=(-90-west)/step
  for(let row=base;row<base+width*6;row+=width)mask.fill(0,row+lane-3,row+lane+4)
  assert.ok(visible(14))
})
test('Lake, inlet, split river and Nanase stream occupy disjoint cells on the same chart',()=>{
  assert.equal(chart.length,sheet*sheet*4)
  const cells=new Uint8Array(sheet*sheet)
  for(const [n,b] of basins.entries()){
    for(let j=0;j<b.h;j++)for(let i=0;i<b.w;i++){
      const k=chartIndex(n,i,j)/4
      if(k<0||k>=cells.length||cells[k]!==0)assert.fail('Overlap in bathymetry at '+k)
      cells[k]=1
    }
    assert.equal(chartIndex(n,b.w,0),-1)
    assert.equal(chartIndex(n,0,b.h),-1)
  }
  assert.ok(clearance(chart,-1049,1245)>120)
  assert.ok(clearance(chart,648,1494)>74)
  assert.ok(clearance(chart,-90,971)>50)
  assert.ok(clearance(chart,3024,-511)>30)
  for(const [x,z] of [[-90,1073],[2323,-395],[2119,-397]]){
    assert.ok(depthAt(chart,x,z)>9)
    assert.equal(clearance(chart,x,z),waterLine)
  }
  assert.equal(depthAt(chart,-124,1371),0)
})
test('Flow accelerates through channels, passes both sides of the gorge and stops at exposed ground',()=>{
  const rates=[]
  for(const z of [-500,-52,0,58,177,214,527,651]){
    const x=riverX(z)
    assert.ok(depthAt(chart,x,z)>.51)
    const k=locate(x,z)
    const u=(chart[k+2]-128)/15,v=(chart[k+3]-128)/15
    assert.ok(v>1.7&&v<8.4)
    assert.ok(Math.abs(u)<5)
    rates.push(v)
    assert.equal(chart[locate(x-37,z)+3],128)
    assert.equal(chart[locate(x+37,z)+3],128)
  }
  assert.ok(Math.max(...rates)>Math.min(...rates)*1.83)
})
test('Spectral slopes are periodic in both axes, with frequency from the dispersion relation',()=>{
  const modes=spectrum()
  const used=new Set<string>()
  for(let k=0;k<48;k++){
    const i=Math.floor(k/4)*20+k%4
    const x=modes[i],z=modes[i+4],omega=modes[i+8],m=Math.hypot(x,z)
    for(const n of [x,z]){
      const phase=n*13.5/(2*Math.PI)
      assert.ok(Math.abs(phase-Math.round(phase))<.00001)
    }
    used.add(x+'/'+z)
    assert.ok(Math.abs(omega**2-(9.81*m+.000073*m**3))<.00007)
    assert.ok(modes[i+16]>0)
  }
  assert.equal(used.size,48)
})
test('A point on the waterline stays registered in the mirrored view for off-axis and rolled lenses',()=>{
  const rig=new WaterView(chart)
  const c=new DrivingCamera(47,1.72,.107,14400)
  for(const [z,level,slope] of [[951,4.5,0],[85,53,.075],[-277,90,.075]]){
    const y=level-z*slope,x=riverX(z)
    c.position.set(x-6,y+8,z+25)
    c.lookAt(x,y,z);c.rotateZ(.416)
    c.setViewOffset(2500,1440,312,88,1720,1000)
    c.updateProjectionMatrix();c.updateMatrixWorld(true)
    rig.align(c,slope,level)
    const n=rig.normal
    assert.ok(Math.abs(rig.camera.position.dot(n)+c.position.dot(n)+2*rig.offset)<1e-6)
    for(let i=-4;i<=4;i++){
      const p=new Vector3(x+i,y-i*1.431*slope,z+i*1.431)
      const a=p.clone().project(c),b=p.clone().project(rig.camera)
      assert.ok(Math.hypot(a.x*margin-b.x,a.y*margin-b.y)<1e-7)
      assert.ok(Math.abs(a.z-b.z)<1e-6)
    }
  }
})
test('Water view only runs on visible water, with separate river and lake planes',()=>{
  const rig=new WaterView(chart)
  const c=new DrivingCamera(55,16/9,.107,14400)
  for(const [eye,target,active,river] of [
    [[-486,14,897],[-534,8,956],true,false],
    [[-696,56,65],[-688,50,94],true,true],
    [[121,94,-187],[140,86,-195],true,true],
    [[70,64,8],[79,59,-33],true,true],
    [[89,53,70],[77,53,36],true,true],
    [[2066,14,-362],[2115,11,-399],true,false],
    [[2379,35,-299],[2363,13,-398],true,false],
    [[-717,60,42],[-727,110,-33],false,false],
    [[0,14,541],[0,13,366],false,false],
    [[0,515,-2017],[0,0,901],false,false],
  ] as const){
    c.position.fromArray(eye)
    c.lookAt(new Vector3().fromArray(target));c.updateMatrixWorld(true)
    rig.update(c,true)
    assert.equal(rig.open,active,String(eye))
    if(active)assert.equal(rig.river,river)
    rig.update(c,false)
    assert.equal(rig.open,false)
  }
})

test('Nanase flows continuously through both arches and slows in the catchment',()=>{
  for(let z=-199;z<268;z++){
    const x=brookX(z),w=halfStream(z)
    let deep=0,flux=0
    for(let i=-12;i<=12;i++){
      const k=locate(x+i*w/12,z)
      assert.ok(k>=0)
      deep=Math.max(deep,chart[k]/20)
      flux+=chart[k]*(chart[k+3]-128)
    }
    assert.ok(deep>.499&&flux>0,'dry section at '+z)
    if(z<-198)continue
    const fall=brookY(z-1)-brookY(z)
    assert.ok(fall>=-1e-5&&fall<.242)
  }
  const speed=(z:number)=>chart[locate(brookX(z),z)+3]-128
  assert.ok(speed(-33)>3*speed(250))
  assert.ok(speed(34)>3*speed(250))
})
test('The reflection camera follows each section of the mountain stream',()=>{
  const rig=new WaterView(chart)
  const c=new DrivingCamera(54,16/9,.11,13700)
  for(const r of reaches){
    const z=(r.lo+r.hi)*.5
    const x=brookX(z),y=brookY(z)
    c.position.set(x+4.73,y+8.434,z+5.37)
    c.lookAt(x,y,z)
    c.updateMatrixWorld(true)
    rig.update(c,true)
    assert.ok(rig.open&&rig.river)
    assert.ok(Math.abs(rig.normal.z/rig.normal.y-r.slope)<.00001)
    const p=new Vector3(x,y,z)
    assert.ok(Math.abs(rig.normal.dot(p)+rig.offset)<.00001)
  }
})
