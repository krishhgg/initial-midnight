import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {World, library} from '../src/render/mesh'
import {terrain} from '../src/render/terrain'
import {streets} from '../src/render/streets'
import {place} from '../src/render/place'

import {Vector3} from 'three'
import {nearest} from '../src/sim/roads'
Object.assign(globalThis,{window:{KASANE_MESH:readFileSync('./public/kasane.mesh').toString('base64')}})
const world=new World(await library())
for(const make of [terrain,streets,place])make(world)
const groups=new Map<string,{count:number,low:number,track:number,high:number,worst:number,location:string}>()
const point=new Vector3()
for(const o of world.objects){
  if(!/^(azalea|susuki|bracken|sasa|cedar|maple|matsu|rock|sakura|take)\d/.test(o.mesh))continue
  const name=o.mesh.replace(/\d+$/,'')
  if(!groups.has(name))groups.set(name,{count:0,low:0,track:0,high:0,worst:Infinity,location:''})
  const stats=groups.get(name)!
  stats.count++
  const m=o.matrix.elements
  const p=nearest(m[12],m[14])
  if(!p||p.edge>o.sphere.radius+2||p.road.urban)continue
  const mesh=world.meshes.get(o.mesh)!
  const a=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.length/4)
  const dir=Math.sign(p.offset),x=Math.cos(p.a),z=Math.sin(p.a)
  let gap=Infinity,ceiling=Infinity,spot=''
  for(let i=0;i<a.length;i+=8){
    point.fromArray(a,i).applyMatrix4(o.matrix)
    const dx=point.x-m[12],dz=point.z-m[14]
    const side=dir*(x*dx+z*dz)
    if(p.edge+side>1.74)continue
    const height=point.y-p.y-p.slope*(dx*z-dz*x)-p.bank*side*dir
    if(height>2.78||height<-.21)continue
    if(height>1.07&&p.edge+side>.286)continue
    if(p.edge+side>Math.max(gap,ceiling)+.34)continue
    const q=nearest(point.x,point.z,undefined,point.y)
    if(!q||point.y-q.y>2.45||point.y-q.y<-.23)continue
    if(point.y-q.y<1.04&&q.edge<gap){
      gap=q.edge
      spot=q.road.id+' '+Math.round(q.s)+'m'
    }
    if(q.edge<ceiling)ceiling=q.edge
  }
  if(process.env.REPORT&&gap<.05&&name!=='azalea')console.log(o.mesh,spot,[m[12],m[13],m[14],p.edge,p.y,p.s,m[5],gap].map(t=>t.toFixed(2)).join(' '),p.road.id)
  if(gap<1.045)stats.low++
  if(gap<.05)stats.track++
  if(ceiling<.05)stats.high++
  if(gap<stats.worst){
    stats.worst=+gap.toFixed(3);stats.location=spot
  }
}
console.table(Object.fromEntries(groups))
assert(groups.size>=7,'Missing geometry groups in the clearance check')
for(const [species,stats] of groups){
  assert.equal(stats.low,0,species+' in the guardrail near '+stats.location)
  assert.equal(stats.high,0,species+' above the carriageway near '+stats.location)
}
