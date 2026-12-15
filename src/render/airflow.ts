import {smooth} from '../sim/math'
import type {Vehicle} from '../sim/dynamics'
import type {Vector3} from 'three'

type Parcel={pos:Vector3,velocity:Vector3,mode:number,spin:number}

// Use the direction of travel, even when the body is moving sideways.
// A second car entering an existing plume parts the cloud at the nose.
// The two sides roll in opposite directions behind each shoulder.
export function moveAir(parcels:Parcel[],v:Vehicle,dt:number){
  const speed=Math.hypot(v.vx,v.vz)
  if(speed<2||!parcels.length)return
  const fx=v.vx/speed,fz=v.vz/speed
  const sx=-fz,sz=fx
  const a=Math.sin(v.a),b=-Math.cos(v.a)
  const across=Math.abs(a*sx+b*sz),straight=Math.abs(a*fx+b*fz)
  const radius=.5*(v.spec.width*straight+v.spec.length*across)
  const reach=.5*(v.spec.length*straight+v.spec.width*across)
  const h=v.spec.height
  const coupling=1-Math.exp(-dt*(1.857+.043*speed))
  const amount=coupling*Math.min(38,speed)*smooth(2,7,speed)
  for(const point of parcels){
    if(point.mode!==20)continue
    const x=point.pos.x-v.x,z=point.pos.z-v.z,y=point.pos.y-v.y
    if(x*x+z*z>65||y<-.17||y>h+1.63)continue
    const ahead=fx*x+fz*z,side=sx*x+sz*z
    if(ahead>reach+2.15||Math.abs(side)>radius+1.833)continue
    const sign=Math.sign(side)||Math.sign(point.spin)
    const u=Math.abs(side)-radius
    const air=1-smooth(h*.691,h+1.61,y)
    const relative=1-smooth(.09,1,(fx*point.velocity.x+fz*point.velocity.z)/speed)
    const pressure=relative*smooth(-.49,reach*.696,ahead)*(1-smooth(reach,reach+2.11,ahead))*
      (1-smooth(.01,1.16,u))*air
    const turn=smooth(.14,.73,Math.abs(side)/radius)
    const separation=smooth(.02,reach,-ahead)*(1-smooth(reach+1.54,reach+5.34,-ahead))
    const height=y-.49*h
    const roll=separation/(.72+1.76*u*u+height*height)*air
    const spill=amount*(pressure*(.156+.369*turn)+roll*.097*height)*sign
    const pull=amount*(.152*pressure+.092*separation*air*(1-smooth(.088,1.47,u)))
    const up=amount*(pressure*(.283-.215*turn)-roll*.111*u)
    const drag=coupling*pressure*.44
    point.velocity.x+=fx*pull+sx*spill-point.velocity.x*drag
    point.velocity.z+=fz*pull+sz*spill-point.velocity.z*drag
    point.velocity.y+=up-point.velocity.y*drag
  }
}
