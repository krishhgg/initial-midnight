import { Matrix4,Vector3 } from 'three'
import { surfaceAt } from '../sim/yard'
import { wearingCourse } from '../sim/roads'
import { inStation } from '../sim/station'
import type { Vehicle } from '../sim/dynamics'
import { clamp } from '../sim/math'
import {scarFloats} from '../sim/impact'
import {depositFloats} from '../sim/deposits'
import {tirePressure} from '../sim/thermal'

export const depositOffset=148
export const scarOffset=depositOffset+depositFloats
export const pilotFloats=scarOffset+scarFloats
export const pilotOffset=(slot:number)=>532+slot*pilotFloats

// The upright follows the actual road plane independently of body roll.
// At each hub, the rubber carries the corner load through a finite patch.
export function upright(v:Vehicle,i:number,body:Matrix4){
  const c=v.spec
  const side=i%2?1:-1
  const axle=i<2?-1:1
  const rest=c.mass*9.80665*(axle<0?c.front:1-c.front)*.5
  const load=v.loads[i]||rest
  const pressure=tirePressure(v,i)/(axle<0?241:236)
  const flex=clamp(load/((c.id==='ae86'?167000:211000)*Math.sqrt(pressure)),.0035,.036)
  const pos=new Vector3(c.track*.5*side,c.radius-.026+v.travel[i],axle*c.wheelbase*.5).applyMatrix4(body)
  const contact=v.road&&surfaceAt(pos.x,pos.z,v.y)
  const normal=new Vector3(0,1,0)
  let ground=v.y
  if(contact){
    const {slope,bank,a}=contact
    normal.set(-Math.sin(a)*slope-Math.cos(a)*bank,1,Math.cos(a)*slope-Math.sin(a)*bank).normalize()
    ground=contact.y+(inStation(pos.x,pos.z)?.009:wearingCourse(contact.road))
  }
  // Keep a small overlap for the render mesh between adjacent road samples.
  const gap=c.radius-flex
  const datum=ground+(gap-.0029)/normal.y
  pos.y=clamp(datum,pos.y-.101,pos.y+.089)
  const camber=clamp(-(i<2?v.setup.nose:v.setup.tail)*Math.PI/180+v.compression[i]*.226,-.015,.089)
  const joint=body.clone().setPosition(pos)
    .multiply(new Matrix4().makeRotationY(-v.wheelSteer[i]+(side<0?Math.PI:0)))
    .multiply(new Matrix4().makeRotationZ(camber))
  const radial=new Vector3().setFromMatrixColumn(joint,0)
  return {joint,pos,axis:radial,normal,side,flex,gap,ground}
}

export function uploadWheel(u:Float32Array,slot:number,v:Vehicle,i:number,w:ReturnType<typeof upright>){
  const base=pilotOffset(slot)
  const d=base+36+12*i
  if(i===0){
    const c=v.spec
    u.set([c.width*.5,c.length*.5,c.wheelbase*.5,c.track*.5],base+32)
    u[base+14]=v.center
    u[base+15]=v.pitch.x
    u.set(v.deposits,base+depositOffset)
    u.set(v.scars,base+scarOffset)
  }
  w.pos.toArray(u,d)
  u[d+3]=-w.side*v.wheelSpeed[i]
  w.axis.toArray(u,d+4)
  u[d+7]=v.spec.radius
  w.normal.toArray(u,d+8)
  u[d+11]=w.gap
}
