import {Box3,Triangle,Vector3} from 'three'
import {parking,rise,deckY,parkingBoundary} from '../src/sim/parking'
import type {World} from '../src/render/mesh'

const {base,front,rear,right,slot,east,gate,edge,lip,stairs,top}=parking
const pitch=1.25,dx=gate,dz=front
const columns=Math.floor((right-gate)/pitch),rows=Math.floor((rear-front)/pitch)

// Cover the drivable footprint with vertical boxes, including both sides
// of a flight, all four open corners and the practice area on the roof.
// The tyre rails are 0.15 m outside the safety margin. A triangle can
// pass through a box with all three of its vertices well outside it.
export function deckClearance(w:World){
  const cells:Box3[][]=[]
  let samples=0,checks=0
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
    const cell:Box3[]=[]
    cells.push(cell)
    const x=dx+(i+.5)*pitch,z=dz+(j+.5)*pitch
    const uphill=z<slot&&x<east
    for(let k=0;k<=stairs;k++){
      if(k===0&&!uphill||k>0&&x<edge||k===stairs&&uphill)continue
      const level=deckY(k)+(uphill?rise(x):0)
      if(k===stairs&&z<slot+lip&&x<east+.77)continue
      const wall=parkingBoundary(x,z,level)
      if(!wall||wall.clearance<.688)continue
      const half=Math.min(.625,(wall.clearance-.185)*Math.SQRT1_2)
      cell.push(new Box3(new Vector3(x-half,level+.161,z-half),new Vector3(x+half,level+2.217,z+half)))
      samples++
    }
  }
  const area=new Box3(new Vector3(dx,base+.071,dz),new Vector3(right,top+2.22,rear))
  const tri=new Triangle(),pts:Vector3[]=[]
  const hits:string[]=[],found=new Set<string>()
  for(const {mesh,matrix,sphere} of w.objects){
    if(!area.intersectsSphere(sphere)||found.has(mesh))continue
    const {vertices,indices}=w.meshes.get(mesh)!
    const xyz=new Float32Array(vertices.buffer,vertices.byteOffset,vertices.byteLength/4)
    for(let i=0;i<xyz.length/8;i++)(pts[i]??=new Vector3()).fromArray(xyz,8*i).applyMatrix4(matrix)
    triangles:for(let t=0;t<indices.length;t+=3){
      const a=pts[indices[t]],b=pts[indices[t+1]],c=pts[indices[t+2]]
      const low=Math.min(a.y,b.y,c.y),high=Math.max(a.y,b.y,c.y)
      if(high<base+.15||low>top+2.22)continue
      const i0=Math.max(0,Math.floor((Math.min(a.x,b.x,c.x)-dx)/pitch))
      const i1=Math.min(columns-1,Math.floor((Math.max(a.x,b.x,c.x)-dx)/pitch))
      if(i0>i1)continue
      const j0=Math.max(0,Math.floor((Math.min(a.z,b.z,c.z)-dz)/pitch))
      const j1=Math.min(rows-1,Math.floor((Math.max(a.z,b.z,c.z)-dz)/pitch))
      if(j0>j1)continue
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
        for(const box of cells[j*columns+i]){
          if(box.min.y>high||box.max.y<low)continue
          checks++
          if(box.intersectsTriangle(tri.set(a,b,c))){
            const corner=box.min.toArray().map(x=>x.toFixed(2))
            hits.push(mesh+' overlaps the lane near '+corner.join(', ')+' at triangle '+t/3)
            found.add(mesh)
            break triangles
          }
        }
      }
    }
  }
  return {samples,checks,hits}
}
