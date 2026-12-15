import { Understory } from '../src/render/understory'
import {readFileSync} from 'node:fs'
import {World, library} from '../src/render/mesh'
import {terrain} from '../src/render/terrain'
import {streets} from '../src/render/streets'
import {place} from '../src/render/place'
Object.assign(globalThis,{window:{KASANE_MESH:readFileSync('./public/kasane.mesh').toString('base64')}})
console.time('meshes')
const world=new World(await library())
console.timeEnd('meshes')
for(const make of [terrain,streets,place]){
 console.time(make.name)
 make(world)
 console.timeEnd(make.name)
 console.log(world.objects.length,'instances',world.meshes.size,'meshes', Math.round([...world.meshes.values()].reduce((sum,m)=>sum+m.vertices.byteLength+m.indices.byteLength,0)/1e6),'MB')
}
for(const o of world.objects)if(!Number.isFinite(o.sphere.radius+o.sphere.center.x+o.sphere.center.y+o.sphere.center.z))throw Error(o.mesh)
console.log('Lights',world.lights.length,'memory',process.memoryUsage().rss/1e6)

const herbs=new Understory(world.ground,new Map(Array.from(world.meshes,([name,mesh])=>[name,mesh.bounds])))
let species=new Map<string,number>(),count=0
for(const plots of herbs.index.values())for(const plot of plots){
  for(const plant of herbs.populate(plot).objects){
    species.set(plant.mesh,1+(species.get(plant.mesh)??0))
    count++
  }
}
console.log(count,'streaming plants',species)
if(process.argv.includes('--sizes')){
const groups=new Map<string,{name:string,count:number}>()
for(const o of world.objects){
 const key=o.mesh.split('/')[0].replace(/\d+$/g,'')
 if(!groups.has(key))groups.set(key,{name:o.mesh,count:0})
 groups.get(key)!.count++
}
for(const {name,count} of groups.values()){
 const o=world.objects.find(o=>o.mesh===name)!
 const mesh=world.meshes.get(name)!
 const min=[1e6,1e6,1e6],max=[-1e6,-1e6,-1e6]
 const arr=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.byteLength/4)
 for(let i=0;i<arr.length;i+=8)for(let j=0;j<3;j++){min[j]=Math.min(min[j],arr[i+j]);max[j]=Math.max(max[j],arr[i+j])}
 const diff=max.map((q,i)=>q-min[i])
 if(diff[1]<1.5||diff[1]>148||diff[0]<1&&diff[2]<1)continue
 console.log(name,count,'size',diff.map(n=>n.toFixed(1)).join(' '),o.min?Math.floor(o.min):'')
}
}
