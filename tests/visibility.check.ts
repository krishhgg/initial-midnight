import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Sphere,Vector3} from 'three'
import {Geometry,transform,white,World} from '../src/render/mesh'
import {StreetOcclusion,TerrainOcclusion,lowerBound} from '../src/render/occlusion'
import {sections} from '../src/render/sections'
import {tree,treeRange,crowns} from '../src/render/trees'

test('A tree and its shadow keep both models active throughout the blend on a steep bank',()=>{
  const world=new World(new Map())
  crowns(world)
  const trunk=new Geometry()
  trunk.box([0,12,0],1,26,1,[0x453932])
  world.define('cedar2',trunk)
  const eye=new Vector3()
  for(const scale of [.39,1,1.28]){
    tree(world,'cedar2',-74,372,259,.316,[scale,scale*1.13,scale])
    const [near,far]=world.objects.slice(-2)
    const root=new Vector3().setFromMatrixPosition(near.matrix)
    for(const shadow of [true,false]){
      const start=shadow?34:near.data[2]
      for(const y of [-.962,-.537,0,.537,.962]){
        const ray=new Vector3(Math.sqrt(1-y*y),y,0)
        for(let d=0;d<=103;d+=.217){
          eye.copy(root).addScaledVector(ray,d)
          const show=(o:typeof near)=>eye.distanceTo(o.sphere.center)<=o.max+o.sphere.radius&&treeRange(o,eye,shadow)
          assert.equal(show(near),d<=start+2)
          assert.equal(show(far),d>=start-11)
        }
      }
    }
  }
})

test('Street batches preserve index offsets, triangle winding and bounds across cell edges',()=>{
  const g=new Geometry()
  for(const x of [191,-71,6,-9,142,-49,3,58])
    g.box([x,2.5,x*.43],19.1,12,14.3,[0xdceefe],x)
  const mesh=g.mesh('shinWalk')
  const size=mesh.indices.length,start=27
  const output=new Uint32Array(start+size+12).fill(0xffffffff)
  const grouped=sections(mesh,output,start)!
  const point=new Vector3()
  assert.ok(grouped.length>=5)
  let next=start
  for(const group of grouped){
    assert.equal(group.start,next)
    assert.equal(group.size%3,0)
    for(const id of output.subarray(group.start,group.start+group.size))
      assert.ok(group.bounds.containsPoint(point.fromArray(g.floats,id*8)))
    next+=group.size
  }
  assert.equal(next,start+size)
  assert.ok(output.subarray(0,start).every(id=>id===0xffffffff))
  assert.ok(output.subarray(next).every(id=>id===0xffffffff))
  function triangles(buffer:Uint32Array){
    const result:string[]=[]
    for(let i=0;i<buffer.length;i+=3)result.push(buffer.subarray(i,i+3).join('/'))
    return result.sort()
  }
  assert.deepEqual(triangles(output.subarray(start,next)),triangles(mesh.indices))
  assert.equal(sections(g.mesh('unrelated'),output,start),undefined)
})

test('The solid rear walls in Mizuno hide the next block without covering the shop windows',()=>{
  for(const name of ['shop0','shopGinza1','office2','inn0']){
    const world=new World(new Map())
    const model=new Geometry()
    model.box([0,3,0],9,6,8,[0xff0000,17])
    world.define(name,model)
    const location=transform(-279,12,704,Math.PI/2,[.974,1.07,1])
    world.add(name,location,433)
    const cull=new StreetOcclusion(world)
    const point=(x:number,y:number,z:number)=>new Vector3(x,y,z).applyMatrix4(location)
    assert.ok(cull.project(point(0,2,41),320))
    assert.ok(cull.hidden(new Sphere(point(0,2,-84),2.5)),name)
    assert.ok(!cull.hidden(new Sphere(point(0,2,4),1)),name)
    assert.ok(!cull.hidden(new Sphere(point(0,85,-27),2)),name)
    assert.ok(!cull.hidden(new Sphere(point(47,2,-50),1)),name)
  }
})

function shop(yaw=0,scale=1){
  const world=new World(new Map())
  const model=new Geometry()
  model.box([0,6,-2.451],7.2,12,4.24,[0x6f747b,110])
  world.define('shopShin12',model)
  const location=transform(1600,12,0,yaw,scale)
  world.add('shopShin12',location,824,white,[45,0,0,0])
  const cull=new StreetOcclusion(world)
  const local=(x:number,y:number,z:number)=>new Vector3(x,y,z-2.451).applyMatrix4(location)
  const test=(x:number,y:number,z:number,radius=1)=>cull.hidden(new Sphere(local(x,y,z),radius))
  return {cull,local,test}
}

test('A front wall hides the next block but leaves the roofline, shop sides and foreground visible',()=>{
  // Check both sides of the atan2 wrap, grazing views, scaled and rotated storefronts.
  for(const a of [-1.571,-1.561,1.57,.71,0,Math.PI,5.532]){
    for(const k of [.88,1,1.16]){
      const {cull,local,test}=shop(a,k)
      assert.equal(cull.project(local(0,1.8,20),320),true)
      assert.equal(test(0,3,-32),true)
      assert.equal(test(0,4,-202),true)
      assert.equal(test(0,4,7),false)
      assert.equal(test(0,34,-32),false)
      assert.equal(test(9.43,3,-32,1.71),false)
      assert.equal(test(0,2,-32,11*k),false)
      assert.equal(cull.project(local(0,15,20),320),false)
      assert.equal(cull.project(local(0,1.8,20),10),false)
      assert.equal(cull.project(local(0,1.8,0),320),false)
    }
  }
})
test('Visibility uses the nearest corner of a target and the farthest corner of its occluder',()=>{
  const {cull,local,test}=shop()
  assert.ok(cull.project(local(0,1,60),326))
  assert.ok(!test(0,1,1))
  assert.ok(!test(0,1,-19,4))
  assert.ok(test(0,1,-28,1))
  assert.ok(!cull.project(new Vector3(0,18,-300),326))
})

test('A ridge hides an object only if the entire bounding sphere is below the skyline',()=>{
  const stride=224
  const grid=new Float32Array(stride*stride).fill(13)
  const eye=new Vector3(0,16,0)
  const row=(x:number)=>112+x
  const hill=(x:number,z:number)=>row(x)+stride*row(z)
  for(let z=-28;z<=28;z++)for(let x=11;x<17;x++)grid[hill(x,z)]=25
  const cover=new TerrainOcclusion(lowerBound(grid,stride,-112,-112,3))
  assert.ok(cover.project(eye))
  const hidden=(x:number,y:number,z:number,r=1)=>cover.hidden(new Sphere(new Vector3(x,y,z),r))
  assert.ok(hidden(136,26,1))
  assert.ok(hidden(136,26,-1))
  assert.ok(!hidden(25,18,0))
  assert.ok(!hidden(136,53,0))
  assert.ok(!hidden(94,32,0,12))
  assert.ok(!hidden(136,24,365))
  // A diagonal open gap is more than one full sector at this distance.
  for(let x=11;x<17;x++)for(let z=-1;z<=1;z++)grid[hill(x,z)]=13
  const split=new TerrainOcclusion(lowerBound(grid,stride,-112,-112,3))
  assert.ok(split.project(eye))
  assert.ok(!split.hidden(new Sphere(new Vector3(136,17,1),1)))
  assert.ok(split.hidden(new Sphere(new Vector3(136,20,60),2)))
})
test('Ground bounds round downward even where the grid folds across a diagonal',()=>{
  const n=21,h=new Float32Array(n*n)
  for(let i=0;i<n*n;i++)h[i]=41+Math.cos(i*.38)*13+Math.sin(i*2.53)*8
  const map=lowerBound(h,n,0,0,3)
  for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){
    const k=j*n+i
    for(const z of [-1,0,1])for(const x of [-1,0,1])assert.ok(map.floor[k]<=h[k+x+z*n])
  }
})
