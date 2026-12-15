import {TAU} from '../sim/math'
import {nearest,shiosai} from '../sim/roads'
import {underShiosai} from '../sim/sakae'
import type {MeshData,World} from './mesh'

// Horizontal support of the branches, from the soil to each height band.
// Measure a conservative upper bound between directions using both adjacent
// projections. A low twig can be much wider than the trunk at its height.
const sectors=32
const bands=144
function profile(mesh:MeshData){
  const table=new Float32Array(sectors*bands)
  const p=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.length/4)
  let height=0
  for(let k=0;k<sectors;k++){
    const c=Math.cos(k*TAU/sectors),s=Math.sin(k*TAU/sectors)
    const start=k*bands
    for(let i=0;i<p.length;i+=8){
      const band=start+Math.min(bands-1,Math.max(0,Math.floor(p[i+1]*4)))
      table[band]=Math.max(table[band],c*p[i]+s*p[i+2])
      height=Math.max(height,p[i+1])
    }
    for(let i=1;i<bands;i++)table[start+i]=Math.max(table[start+i-1],table[start+i])
  }
  return {table,height}
}
const pattern=/^(?:cedar|maple|matsu|sakura|sasa|bracken|azalea|susuki|take)\d$/
export function clearVerge(world:World){
  const profiles=new Map<string,ReturnType<typeof profile>>()
  for(const [name,mesh] of world.meshes)if(pattern.test(name))profiles.set(name,profile(mesh))
  for(let i=0;i<world.objects.length;i++){
    const o=world.objects[i]
    const plant=profiles.get(o.mesh)
    if(!plant)continue
    const m=o.matrix.elements
    const x=m[12],z=m[14],y=m[13]
    const road=nearest(x,z)
    if(!road||road.edge>10||road.road.urban)continue
    const dimensions=world.meshes.get(o.mesh)!.bounds
    const r=Math.hypot(m[0],m[2]),height=m[5]
    if(!r||height<=0||road.edge>r*(dimensions.radius+Math.hypot(dimensions.center.x,dimensions.center.z))+1.34)continue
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
