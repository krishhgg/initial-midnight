import {TAU} from '../sim/math'
import {nearest,shiosai} from '../sim/roads'
import {underShiosai} from '../sim/sakae'
import type {MeshData,World} from './mesh'

// Horizontal support of the branches, from the soil to each height band.
// Measure a conservative upper bound between directions using both adjacent
// projections. A low twig can be much wider than the trunk at its height.
const sectors=32
const bands=144
const sectorCos=new Float64Array(sectors),sectorSin=new Float64Array(sectors)
for(let k=0;k<sectors;k++){
  sectorCos[k]=Math.cos(k*TAU/sectors)
  sectorSin[k]=Math.sin(k*TAU/sectors)
}
function profile(mesh:MeshData){
  const table=new Float32Array(sectors*bands)
  const p=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.length/4)
  let height=0
  for(let i=0;i<p.length;i+=8){
    const x=p[i],y=p[i+1],z=p[i+2]
    if(y>height)height=y
    let band=Math.floor(y*4)
    if(band<0)band=0;else if(band>=bands)band=bands-1
    for(let k=0,off=band;k<sectors;k++,off+=bands){
      const proj=sectorCos[k]*x+sectorSin[k]*z
      if(proj>table[off])table[off]=proj
    }
  }
  for(let k=0;k<sectors;k++){
    const start=k*bands
    for(let i=1;i<bands;i++){
      const prev=table[start+i-1]
      if(prev>table[start+i])table[start+i]=prev
    }
  }
  const b=mesh.bounds
  return {table,height,bounds:b,reach:b.radius+Math.hypot(b.center.x,b.center.z)}
}
const pattern=/^(?:cedar|maple|matsu|sakura|sasa|bracken|azalea|susuki|take)\d$/
export function clearVerge(world:World){
  const profiles=new Map<string,ReturnType<typeof profile>>()
  for(const [name,mesh] of world.meshes)if(pattern.test(name))profiles.set(name,profile(mesh))
  const objects=world.objects
  for(let i=0;i<objects.length;i++){
    const o=objects[i]
    const plant=profiles.get(o.mesh)
    if(!plant)continue
    const m=o.matrix.elements
    const x=m[12],z=m[14],y=m[13]
    const road=nearest(x,z)
    if(!road||road.edge>10||road.road.urban)continue
    const dimensions=plant.bounds
    const r=Math.hypot(m[0],m[2]),height=m[5]
    if(!r||height<=0||road.edge>r*plant.reach+1.34)continue
    let width=1,vertical=1,turn=0
    if(road.road===shiosai&&underShiosai(x,z)&&y<road.y-4.4){
      // These trees grow between the streets under the elevated deck.
      vertical=Math.min(1,(road.y-3.67-y)/(plant.height*height))
      width=vertical
    }else{
      if(road.edge<1.211)continue
      const s=-Math.sign(road.offset)
      const u=Math.cos(road.a)*s,v=Math.sin(road.a)*s
      const yaw=Math.atan2(u*m[8]+v*m[10],u*m[0]+v*m[2])
      const direction=Math.floor(yaw*sectors/TAU)+sectors
      const band=(y0:number)=>Math.min(bands-1,Math.max(0,Math.floor(4*(road.y+y0-y)/height)))
      const low=band(1.53),high=band(2.89)
      const t=plant.table
      const available=(angle:number,h:number,d:number)=>{
        const a=angle%sectors,b=(a+1)%sectors
        return d/(.01+Math.max(t[a*bands+h],t[b*bands+h])*r*1.005)
      }
      const free=(a:number)=>Math.min(available(a,low,road.edge-1.194),available(a,high,road.edge-.287),1)
      width=free(direction)
      // Turn a lopsided crown away from the rail before narrowing it.
      if(width<.907){
        for(let j=1;j<=16&&width<.997;j++){
          for(const k of [j,-j]){
            const w=free(direction+k)
            if(w>width){width=w;turn=k*TAU/sectors}
          }
        }
      }
    }
    if(width>=1&&!turn)continue
    const c=width*Math.cos(turn),s=width*Math.sin(turn)
    for(let j=0;j<3;j++){
      const a=m[j],b=m[j+8]
      m[j]=a*c-b*s;m[j+8]=a*s+b*c;m[j+4]*=vertical
    }
    o.sphere.copy(dimensions).applyMatrix4(o.matrix)
    // The full tree and its distant representation share one frame.
    const far=world.objects[i+1]
    if(far?.matrix===o.matrix)far.sphere.copy(world.meshes.get(far.mesh)!.bounds).applyMatrix4(o.matrix)
  }
}
