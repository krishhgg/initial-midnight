import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Chart, atlas,maxZoom } from '../src/ui/chart'
import { events } from '../src/sim/race'
import { random,distance } from '../src/sim/math'
import {separate} from '../src/ui/spacing'
import { spawnSites } from '../src/sim/session'

test('Map zoom holds the cursor over the same place and respects the survey extents',()=>{
  const map=new Chart()
  const rng=random(12345)
  for(let n=0;n<175;n++){
    map.magnify(1)
    const u=rng(),v=rng(),point=map.locate(u,v)
    map.magnify(7.2+rng()*9,point)
    assert.ok(distance(point,map.locate(u,v))<1e-8)
    assert.ok(map.zoom<=maxZoom)
    map.center(rng()*6700-3350,rng()*4300-2150)
    assert.ok(map.top>=atlas.z-1e-6&&map.top+map.height<=atlas.z+atlas.h+1e-6)
    assert.ok(map.left>=atlas.x-1e-6&&map.left+map.width<=atlas.x+atlas.w+1e-6)
  }
  for(const site of spawnSites){
    const p=site.road.at(site.s,site.offset)
    map.show(p)
    assert.ok(Math.abs(map.x-p.x)<map.width/2&&Math.abs(map.z-p.z)<map.height/2,site.name)
  }
})
test('Event chart covers every start, split and finish, with room for icons',()=>{
  for(const e of events){
    const {route}=e,map=new Chart().fit(route)
    for(let s=0;s<route.length+4;s+=4){
      const p=route.at(Math.min(route.length,s))
      assert.ok(Math.abs(p.x-map.x)<.48*map.width&&Math.abs(p.z-map.z)<.478*map.height,e.title)
    }
  }
})

test('Every destination disc has a clear centre and remains distinct across zoom levels',()=>{
  const pins=spawnSites.map(p=>p.road.at(p.s,p.offset))
  for(let i=0;i<pins.length;i++)for(const zoom of [1,1.3,1.69,2.41,4,8,16]){
    const dots=pins.map(({x,z},j)=>({x,z,radius:i===j?91:77,occupied:i===j}))
    const out=separate(dots,zoom)
    const pos=out.map(({x,z},j)=>({x:x+zoom*dots[j].x,z:z+zoom*dots[j].z}))
    for(let k=1;k<pos.length;k++)for(let j=0;j<k;j++){
      assert.ok(distance(pos[k],pos[j])>dots[k].radius+dots[j].radius+10)
    }
  }
})
