import {Box3,Sphere,Vector3} from 'three'
import type {MeshData} from './mesh'

// These meshes use absolute world positions. Keep a single vertex buffer
// and reorder only whole triangles, preserving all seams and attributes.
const district=/^(?:harumiWalk|harumiGround|streetFurniture|nagiBeams|nagiExpansion|shio columns|shinWalk|shinBoxes|shinBase|blockSquares|blockDetails|sakaeWalks|mio\/fence|mio\/perimeter|mio\/uprights)$/
export type Section={start:number,size:number,bounds:Sphere}
export function sections(m:MeshData,indices:Uint32Array,offset:number,step=54){
  if(!district.test(m.name))return
  const v=new Float32Array(m.vertices.buffer,m.vertices.byteOffset,m.vertices.byteLength/4)
  const cells=new Map<number,{bounds:Box3,list:number[]}>()
  const p=new Vector3()
  for(let i=0;i<m.indices.length;i+=3){
    const a=m.indices[i]*8,b=m.indices[i+1]*8,c=m.indices[i+2]*8
    const x=Math.floor((v[a]+v[b]+v[c])/(step*3))
    const z=Math.floor((v[a+2]+v[b+2]+v[c+2])/(step*3))
    const key=z*4096+x
    let cell=cells.get(key)
    if(!cell){cell={bounds:new Box3(),list:[]};cells.set(key,cell)}
    cell.list.push(a/8,b/8,c/8)
    cell.bounds.expandByPoint(p.fromArray(v,a))
    cell.bounds.expandByPoint(p.fromArray(v,b))
    cell.bounds.expandByPoint(p.fromArray(v,c))
  }
  // Store consecutive blocks of each street together. Views parallel
  // to the street can submit adjacent sections with one indexed draw.
  const result:Section[]=[]
  for(const key of [...cells.keys()].sort((a,b)=>a-b)){
    const {list,bounds}=cells.get(key)!
    const s=bounds.getBoundingSphere(new Sphere())
    s.radius+=.31
    indices.set(list,offset)
    result.push({start:offset,size:list.length,bounds:s})
    offset+=list.length
  }
  return result
}
