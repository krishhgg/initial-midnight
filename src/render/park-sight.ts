import {Box3,Vector3,type Sphere} from 'three'
import {parking,deckY,rise} from '../sim/parking'
import type {World,Instance} from './mesh'

// A column may be over four metres tall but only 0.45 m wide. A beam has
// the opposite proportions. Use each part's own bounds to test whether a
// sheet of concrete hides it, even on stacked ramps with the same X and Z.
export interface DeckBounds {
  x:number,y:number,z:number,w:number,h:number,d:number
}
export function measureGarage(w:World,start:number){
  const raw=new Map<string,Box3>()
  const v=new Vector3()
  for(let i=start;i<w.objects.length;i++){
    const item=w.objects[i]
    let b=raw.get(item.mesh)
    if(!b){
      b=new Box3()
      const {vertices}=w.meshes.get(item.mesh)!
      const xyz=new Float32Array(vertices.buffer,vertices.byteOffset,vertices.byteLength/4)
      for(let j=0;j<xyz.length;j+=8)b.expandByPoint(v.fromArray(xyz,j))
      raw.set(item.mesh,b)
    }
    const {min:l,max:r}=b.clone().applyMatrix4(item.matrix)
    const inset=item.mesh.startsWith('local')?.28:.038
    item.deck={x:(l.x+r.x)*.5,y:(l.y+r.y)*.5,z:(l.z+r.z)*.5,
      w:(r.x-l.x)*.5+inset,h:(r.y-l.y)*.5+inset,d:(r.z-l.z)*.5+inset}
  }
}

class Panel {
  // t is affine in the position of the target. In a perspective view
  // t = 1 on the panel. In a shadow map t is distance along sunlight.
  tx=0;ty=0;tz=0;offset=0
  left=0;right=0;near=0;far=0
  ul=0;ur=0;vn=0;vf=0
  wall=false
  first=1
  project(eye:Vector3,sun:Vector3|undefined,wall:boolean,slope:number,y:number,
    x0:number,x1:number,v0:number,v1:number){
    this.wall=wall
    const source=sun??eye
    const den=(wall?source.z:source.y)-slope*source.x-(sun?0:y)
    if(Math.abs(den)<.0001)return false
    const sign=(sun?-1:1)/den
    this.tx=-slope*sign
    this.ty=wall?0:sign
    this.tz=wall?sign:0
    if(sun){
      this.first=.001;this.offset=-y*sign
      this.left=x0;this.right=x1;this.near=v0;this.far=v1
      this.ul=this.ur=-sun.x
      this.vn=this.vf=wall?-sun.y:-sun.z
    }else{
      this.first=1.00001
      this.tx*=-1;this.ty*=-1;this.tz*=-1
      this.offset=1+y*sign
      this.left=this.right=eye.x
      this.near=this.far=wall?eye.y:eye.z
      this.ul=x0-eye.x;this.ur=x1-eye.x
      this.vn=v0-this.near;this.vf=v1-this.near
    }
    return true
  }
  masks(x:number,y:number,z:number,w:number,h:number,d:number){
    const t=this.tx*x+this.ty*y+this.tz*z+this.offset
    if(t<=this.first)return false
    const e=Math.abs(this.tx)*w+Math.abs(this.ty)*h+Math.abs(this.tz)*d
    if(t-e<this.first||x-w<this.left+this.ul*t+Math.abs(this.ul)*e||
      x+w>this.right+this.ur*t-Math.abs(this.ur)*e)return false
    const v=this.wall?y:z,r=this.wall?h:d
    return v-r>=this.near+this.vn*t+Math.abs(this.vn)*e&&v+r<=this.far+this.vf*t-Math.abs(this.vf)*e
  }
}

const {west,east,edge,right,slot,front,rear,base,top,canopyEnd}=parking
const slope=(rise(east-11)-rise(west+11))/(east-west-22)
const intercept=rise(west+11)-slope*(west+11)
const north=front-.729,south=rear+.729
const a=edge-.646,b=right+.646
const screen=slot+.292
export class DeckSight{
  private panels:Panel[]=[]
  private n=0
  private sun=new Vector3()
  prepare(eye:Vector3,focus:Vector3,parallel=false){
    this.n=0
    const at=parallel?focus:eye
    if(at.x<a-34||at.x>b+34||at.z<north-34||at.z>south+34||at.y<6||at.y>53)return false
    const light=parallel?this.sun.subVectors(eye,focus).normalize():undefined
    const add=(wall:boolean,slope:number,y:number,x0:number,x1:number,v0:number,v1:number)=>{
      const p=this.panels[this.n]??=new Panel()
      if(p.project(eye,light,wall,slope,y,x0,x1,v0,v1))this.n++
    }
    add(true,0,screen,west+.048,east-.048,base+.058,top-.071)
    const first=at.z<=screen
    const slabs=(x0:number,x1:number,z0:number,z1:number,m=0,q=0,count=5)=>{
      const cy=at.y-m*at.x-q
      const level=Math.floor((cy-base+.12)/parking.storey)
      const plane=(i:number)=>add(false,m,deckY(i)-.126+q,x0,x1,z0,z1)
      if(light){
        // An illuminated upper floor will occlude geometry below it.
        // Also include the nearest lower slab at grazing sun angles.
        plane(count)
        if(level<count&&level>0)plane(level)
      }else{
        if(level<count)plane(Math.max(1,level+1))
        if(level>0)plane(Math.min(level,count))
      }
    }
    for(const lead of [first,!first]){
      if(lead){
        // The middle of each ramp has a constant grade. Stop before
        // the eased landings where the planar test would be invalid.
        slabs(west+11,east-11,north,screen,slope,intercept,4)
        slabs(a,west-.02,north,screen)
        slabs(east+.019,b,north,south)
        add(false,0,top-.126,a,canopyEnd-.081,north,screen)
      }else{
        // Leave the full stair void open, including the returns.
        slabs(a,b,503.125,south)
        slabs(1769.14,b,slot+.393,south)
        slabs(a,1761.854,slot+.393,south)
      }
    }
    return true
  }
  hidden(s:Sphere,part?:Instance['deck']){
    const x=part?.x??s.center.x,y=part?.y??s.center.y,z=part?.z??s.center.z
    const w=part?.w??s.radius,h=part?.h??s.radius,d=part?.d??s.radius
    for(let i=0;i<this.n;i++)if(this.panels[i].masks(x,y,z,w,h,d))return true
    return false
  }
}
