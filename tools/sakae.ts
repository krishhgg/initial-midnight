import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {readFileSync} from 'node:fs'
import {curbAccess,housing,withinPlot,yardPoint,businesses} from '../src/sim/houses'
import {nearest,kozue,sakae,shiosai} from '../src/sim/roads'
import {distance} from '../src/sim/math'
import {World,library} from '../src/render/mesh'
import {terrain} from '../src/render/terrain'
import {streets} from '../src/render/streets'
import {place} from '../src/render/place'

Object.assign(globalThis,{window:{KASANE_MESH:readFileSync('./public/kasane.mesh').toString('base64')}})
const world=new World(await library())
for(const make of [terrain,streets,place])make(world)
const emit=!!process.env.TRACE
const check=world.objects.filter(o=>{
  if(o.sphere.center.x<1080||o.sphere.center.x>1630||o.sphere.center.z< -742||o.sphere.center.z>354)return false
  return /^(lamp|pole|footRail|kozueLimit|sakaeLimit|bulletins|mirror|local\d+)$/.test(o.mesh)
}).map(o=>({o,x:o.matrix.elements[12],z:o.matrix.elements[14],y:o.matrix.elements[13]})).filter(p=>nearest(p.x,p.z,undefined,p.y)?.road.residential)
let obstructions=0
for(const p of check){
  const road=nearest(p.x,p.z,undefined,p.y)!
  if(p.o.mesh==='pole'||p.o.mesh==='lamp'){
    if(curbAccess(road.road,road.s,Math.sign(road.offset),.21)){
      obstructions++
      if(emit)console.log('entrance',p.o.mesh,road.road.id,Math.round(road.s))
    }
  }
}
for(const o of check){
  for(const q of check){
    if(o===q||distance(o,q)>.477||o.x<=q.x)continue
    obstructions++
    if(emit)console.log('collision',o.o.mesh,q.o.mesh,o.x,o.z)
  }
}
let top=-Infinity,edge=Infinity,high=0,buildings=0,gaps=0,touch=0,tree=0,ceiling=Infinity
const probe=new Vector3()
for(const p of housing){
  for(const u of [-1,0,1]){
    for(const v of [-1,0,1]){
      const point=yardPoint(p,p.rx*u,p.rz*v)
      const floor=world.ground!(point.x,point.z)!.y
      if(floor<p.bottom+.1){gaps++;if(emit)console.log('exposed',p.x,p.z,floor-p.bottom)}
      if(floor>p.y+.062){high++;if(emit)console.log('high',p.x,p.z,floor-p.y,p.street?.id,p.station)}
      top=Math.max(top,floor-p.y)
    }
  }
  const h=shiosai.project(p.x,p.z)
  if(h.d<19)ceiling=Math.min(ceiling,h.y-4-p.y-(p.kind<=5?9:13))
}
for(const obj of world.objects){
  if(!/^(sakae\d+|shopHill\d+|power|sakaeSlabs\/.*)$/.test(obj.mesh))continue
  const p=obj.sphere.center
  if(p.x<1050||p.x>1650||p.z< -770||p.z>450)continue
  if(obj.mesh==='power'){
    const m=obj.matrix.elements
    for(let i=1;i<16;i++){
      const f=i/16,x=m[12]+m[8]*f,z=m[14]+m[10]*f
      const hit=housing.find(h=>withinPlot(h,x,z,-.929)&&m[13]+m[9]*f<h.y+8.5)
      if(hit){touch++;if(emit&&touch<10)console.log('line',hit.street?.id,hit.station);break}
    }
    continue
  }
  const mesh=world.meshes.get(obj.mesh)!
  const data=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.length/4)
  const road=nearest(p.x,p.z)
  if(!road||road.edge>12+obj.sphere.radius)continue
  buildings++
  let clearance=Infinity
  const stride=obj.mesh.startsWith('sakaeSlabs')?8:8*19
  for(let i=0;i<data.length;i+=stride){
    probe.fromArray(data,i).applyMatrix4(obj.matrix)
    const at=nearest(probe.x,probe.z,undefined,probe.y)
    if(at&&probe.y<at.y+4.5&&probe.y>at.y-2)clearance=Math.min(clearance,at.edge)
  }
  if(clearance<1.8&&emit)console.log('in road',obj.mesh,clearance,p.x,p.z)
  edge=Math.min(edge,clearance)
}
for(const o of world.objects){
  const x=o.matrix.elements[12],z=o.matrix.elements[14]
  if(o.data[0]!==1||o.data[3]<0||x<1071||x>1680||z< -706||z>364)continue
  if(housing.some(p=>withinPlot(p,x,z,-1.23)))tree++
}
console.log({houses:housing.length-businesses.size,shops:businesses.size,streets:[sakae.length,kozue.length],props:check.length,obstructions,buildings,edge,high,top,gaps,touch,tree,ceiling})

assert.equal(obstructions+touch+tree+gaps+high,0)
assert.ok(edge>2.411&&ceiling>.791)
assert.ok(check.length>300&&businesses.size>=12&&buildings>412)
