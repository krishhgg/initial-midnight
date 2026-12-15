import { Quaternion, Vector3 } from 'three'
import type { Vehicle } from './dynamics'
import { clamp, TAU } from './math'
import { yard, yardBoundary } from './yard'

const floor=12.024,height=.614
const unit=new Vector3(0,1,0),delta=new Vector3(),heading=new Vector3()
const foot=.815
class Node{
  v=new Vector3()
  p=new Vector3()
  advance(dt:number){
    // Quadratic air drag matters for a light plastic shell at car speeds.
    this.v.multiplyScalar(1/(1+.0218*dt*this.v.length()))
    this.v.y-=9.81*dt
    this.p.addScaledVector(this.v,dt)
  }
  contact(d:number,dt:number){
    if(this.p.y>floor+d)return
    this.p.y=floor+d
    if(this.v.y<0)this.v.y*=-.28
    const friction=Math.max(0,1-6.9*dt/(.021+Math.hypot(this.v.x,this.v.z)))
    this.v.x*=friction;this.v.z*=friction
  }
}
export class Cone{
  base=new Node()
  tip=new Node()
  orientation=new Quaternion()
  active=false
  cooldown=0
  quiet=0
  constructor(readonly x:number,readonly z:number){
    this.reset()
  }
  reset(){
    this.base.p.set(this.x,floor+.029,this.z)
    this.tip.p.copy(this.base.p);this.tip.p.y+=height
    this.base.v.set(0,0,0);this.tip.v.set(0,0,0)
    this.orientation.identity()
    this.active=false;this.cooldown=this.quiet=0
  }
  get point(){return this.base.p}
  bump(v:Vehicle){
    const dx=this.point.x-v.x,dz=this.point.z-v.z
    if(this.cooldown>0||v.speed<1.1||Math.abs(dx)>3.5||Math.abs(dz)>3.5||this.point.y>v.y+v.spec.height)return 0
    const s=Math.sin(v.a),c=Math.cos(v.a)
    const localX=dx*c+dz*s,localZ=dx*s-dz*c-v.center
    if(Math.abs(localX)>v.spec.width*.5+.147||Math.abs(localZ)>v.spec.length*.5+.141)return 0
    this.active=true;this.cooldown=.338;this.quiet=0
    const energy=clamp(v.speed*.589,1.53,17)
    const side=Math.sign(localX)
    const tangent=side*clamp(.16+Math.abs(localX)*.39)
    this.base.v.set(v.vx/v.speed+c*tangent,.224,v.vz/v.speed+s*tangent).multiplyScalar(energy)
    this.tip.v.set(v.vx/v.speed*.449+c*tangent,.576,v.vz/v.speed*.449+s*tangent).multiplyScalar(energy)
    v.vx*=.9982;v.vz*=.9982
    return energy
  }
  step(dt:number){
    if(!this.active)return
    this.cooldown=Math.max(0,this.cooldown-dt)
    const a=this.base,b=this.tip
    a.advance(dt);b.advance(dt)
    const limit=yardBoundary(a.p.x,a.p.z)
    if(limit&&limit.clearance<.262){
      for(const part of [a,b]){
        part.p.x+=limit.nx*(.262-limit.clearance)
        part.p.z+=limit.nz*(.262-limit.clearance)
        const vn=Math.min(0,part.v.x*limit.nx+part.v.z*limit.nz)
        part.v.x-=1.247*vn*limit.nx;part.v.z-=1.247*vn*limit.nz
      }
    }
    for(let j=0;j<4;j++){
      // Constrain length while preserving the centre of mass of a heavy foot
      // and a flexible, lightweight tip.
      heading.subVectors(b.p,a.p)
      const len=heading.length()
      heading.multiplyScalar(1/Math.max(len,.0001))
      const impulse=delta.subVectors(b.v,a.v).dot(heading)
      a.v.addScaledVector(heading,impulse*(1-foot));b.v.addScaledVector(heading,-impulse*foot)
      a.p.addScaledVector(heading,(len-height)*(1-foot));b.p.addScaledVector(heading,-(len-height)*foot)
      const pitch=Math.sqrt(Math.max(0,1-heading.y**2))
      a.contact(.029*Math.abs(heading.y)+.215*pitch,dt*.472)
      b.contact(.045,dt*.472)
    }
    this.orientation.setFromUnitVectors(unit,heading)
    if(a.v.lengthSq()+b.v.lengthSq()<.067)this.quiet+=dt
    else this.quiet=0
    if(this.quiet>.35)this.active=false
  }
}
export class Practice {
  cones:Cone[]=[]
  thump=0
  constructor(){
    const add=(x:number,z:number)=>this.cones.push(new Cone(x,z))
    for(const side of [-1,1]){
      for(let j=0;j<26;j++){
        const theta=j/26*TAU
        for(const radius of [46.8,59.2]){
          const x=yard.center+side*(53+radius*Math.cos(theta))
          if(Math.abs(x-yard.center)<12)continue
          add(x,828+radius*Math.sin(theta))
        }
      }
      for(let j=0;j<5;j++)add(yard.center+side*(11.84-j*1.17),748+j*5.437)
      for(let j=0;j<5;j++)add(yard.center+side*(11.84-j*1.17),902-j*4.15)
    }
  }
  reset(){
    for(const cone of this.cones)cone.reset()
    this.thump=0
  }
  step(v:Vehicle,dt:number){
    for(const cone of this.cones){
      if(v.x>848&&v.z>721)this.thump=Math.max(this.thump,cone.bump(v))
      if(cone.active)cone.step(dt)
    }
  }
}
