import { Vector3,Triangle,Ray } from 'three'
import {exhaustLayout} from '../src/sim/outlets'
import type {Car} from '../src/sim/cars'
import type {MeshData} from '../src/render/mesh'

// Check the finished, indexed mesh. A strip of wheelhouse or an inner
// bumper pressing can otherwise close part of a pipe without touching its axis.
export function pipeClearance(mesh:MeshData,car:Car){
  const data=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.byteLength/4)
  const v=(i:number,k:number)=>data[i*8+k]
  const tri=new Triangle(),near=new Vector3(),origin=new Vector3()
  const ray=new Ray(new Vector3(),new Vector3(0,0,-1))
  const indices=mesh.indices
  return exhaustLayout(car).map(({x,y,z,radius:r})=>{
    const bundle=Array.from({length:73},(_,i)=>{
      const theta=i*Math.PI/12
      const span=i?Math.ceil(i/24)*r*.242:0
      return {origin:new Vector3(x+span*Math.cos(theta),y+span*Math.sin(theta),z+.053),cap:-Infinity}
    })
    const hits=new Map<string,number[]>()
    const note=(index:number)=>{
      const surface=mesh.vertices.slice(index*32+16,index*32+20).join(',')
      const list=hits.get(surface)
      if(list)list[0]++
      else hits.set(surface,[1,...[tri.a,tri.b,tri.c].flatMap(p=>p.toArray().map(n=>Math.round(n*10000)/10000))])
    }
    let cap=-Infinity,min=1
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2]
      if(Math.max(v(a,2),v(b,2),v(c,2))<z-.115)continue
      if(Math.min(v(a,0),v(b,0),v(c,0))>x+r||Math.max(v(a,0),v(b,0),v(c,0))<x-r)continue
      if(Math.min(v(a,1),v(b,1),v(c,1))>y+r||Math.max(v(a,1),v(b,1),v(c,1))<y-r)continue
      tri.a.fromArray(data,a*8);tri.b.fromArray(data,b*8);tri.c.fromArray(data,c*8)
      for(const p of bundle){
        ray.origin.copy(p.origin)
        if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,near)){
          if(near.z>z-.10895)note(a)
          p.cap=Math.max(p.cap,near.z-z)
          cap=Math.max(cap,p.cap)
        }
      }
      for(let j=-4;j<=14;j++){
        origin.set(x,y,z-.007*j)
        tri.closestPointToPoint(origin,near)
        const dist=near.distanceTo(origin)/r
        if(near.z>z-.10895)min=Math.min(min,dist)
        if(dist<.72&&near.z>z-.10895){
          note(a)
          break
        }
      }
    }
    return {x,cap,deep:Math.min(...bundle.map(p=>p.cap)),min,hits:Object.fromEntries(hits)}
  })
}
