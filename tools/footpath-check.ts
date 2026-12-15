import {Triangle,Vector3} from 'three'
import {tsubaki} from '../src/sim/roads'
import {withinCove} from '../src/sim/cove'
import type {World,Instance} from '../src/render/mesh'

// Sweep the resident torso and head volumes over a complete walk cycle.
// Use actual triangles so an open counter is not treated as a solid shop.
export function footpaths(world:World){
  const visitors=world.objects.filter(o=>{
    const m=o.matrix.elements
    return o.mesh.startsWith('local')&&withinCove(m[12],m[14])
  })
  const point=new Vector3(),near=new Vector3(),tri=new Triangle()
  const raw=new Map<Instance,Vector3[]>()
  const objects=world.objects.filter(o=>/^(?:hamaya|funaya\d|tsuba|umiPier|umiKiosk|umiOffice|umiPlan|bicycle|drink|pole|keitoras|fleet_wheel|lamp|toro|shelter|cabinet)/.test(o.mesh))
  const print=(o:Instance)=>{
    const q=tsubaki.project(o.sphere.center.x,o.sphere.center.z)
    return o.mesh+' at '+q.s.toFixed(2)+' m, '+q.offset.toFixed(2)+' m'
  }
  const hits:string[]=[]
  let steps=0
  for(const guest of visitors){
    const n=guest.data[0]===11?22:0,seated=guest.data[3]===3
    const group=objects.filter(o=>o.sphere.distanceToPoint(guest.sphere.center)<guest.sphere.radius+.39)
    for(const other of group){
      const mesh=world.meshes.get(other.mesh)!
      const indices=mesh.indices
      if(!raw.has(other)){
        const pts=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.byteLength/4)
        raw.set(other,Array.from({length:pts.length/8},(_,k)=>new Vector3().fromArray(pts,k*8).applyMatrix4(other.matrix)))
      }
      const v=raw.get(other)!
      let worst=0,at=0,part=0
      const samples=seated
        ? [[.23,.098,.441],[.56,.105,.29],[.607,.149,.052],[.853,.207,0],[1.027,.184,0],[1.219,.122,0]]
        : [[.401,.16,0],[.702,.16,0],[.973,.188,0],[1.216,.218,0],[1.39,.184,0],[1.582,.122,0]]
      for(let j=-n;j<=n;j++)for(const [h,r,d] of samples){
        point.set(0,h,d+j*.1073).applyMatrix4(guest.matrix)
        const x=point.x,y=point.y,z=point.z
        if(other.sphere.distanceToPoint(point)>r)continue
        for(let k=0;k<indices.length;k+=3){
          const a=v[indices[k]],b=v[indices[k+1]],c=v[indices[k+2]]
          if(x+r<Math.min(a.x,b.x,c.x)||x-r>Math.max(a.x,b.x,c.x)||y+r<Math.min(a.y,b.y,c.y)||y-r>Math.max(a.y,b.y,c.y)||z+r<Math.min(a.z,b.z,c.z)||z-r>Math.max(a.z,b.z,c.z))continue
          steps++
          const hit=r-tri.set(a,b,c).closestPointToPoint(point,near).distanceTo(point)
          if(hit>worst){worst=hit;at=j;part=h}
        }
      }
      if(worst>.008){
        hits.push(print(guest)+' at step '+at+' and height '+part+' reaches '+print(other)+' by '+worst.toFixed(3)+' m')
      }
    }
  }
  return {visitors:visitors.length,steps,hits}
}
