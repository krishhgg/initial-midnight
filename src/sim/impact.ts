import type {Vehicle} from './dynamics'
import {clamp,smooth} from './math'

export const impactWindow=.24
export const scars=5
export const scarFloats=8*scars
export const yawInertia=(v:Vehicle)=>v.spec.mass*(v.spec.wheelbase**2+v.spec.track**2)*.173*(v.handling?.progression?v.handling.inertia:1)

// World-space contact point and outward normal. Slip is relative speed
// along the shared tangent. The points in the history move with the shell.
export type Hit={x:number,z:number,nx:number,nz:number,slip:number,wall:boolean}
export function bruise(car:Vehicle,speed:number,hit:Hit){
  const f=Math.sin(car.a),r=Math.cos(car.a),c=car.spec
  const dx=hit.x-car.x,dz=hit.z-car.z
  const x=clamp(dx*r+dz*f,-.5*c.width,.5*c.width)
  const z=clamp(-dx*f+dz*r+car.center,-.5*c.length,.5*c.length)
  const nx=hit.nx*r+hit.nz*f,nz=-hit.nx*f+hit.nz*r
  const height=(hit.wall?.421:.374)*c.height
  const trail=clamp(hit.slip*.084,-1,1)
  const hard=clamp((speed-1.12)/17.1)
  const depth=(.0042+.208*hard**1.46)*(.352+.648*nz*nz)
  const radius=.318+.539*smooth(1.7,18.2,speed)+.271*Math.abs(trail)
  const d=car.scars
  let replace=scarFloats-8
  let fold=depth,size=radius
  for(let j=0;j<scarFloats;j+=8){
    if(d[j+3]===0){replace=j;break}
    if(d[j+4]*nx+d[j+5]*nz<.531)continue
    const dist=Math.hypot(d[j]-x,d[j+2]-z)
    if(dist<.336){
      replace=j
      fold=Math.min(.24,Math.max(depth,d[j+3])+.241*Math.min(depth,d[j+3]))
      size=Math.max(size,d[j+6])
      break
    }
  }
  if(replace>0)d.copyWithin(8,0,replace)
  d[0]=x;d[1]=height;d[2]=z;d[3]=fold
  d[4]=nx;d[5]=nz;d[6]=size;d[7]=trail
}

// A contact arm is relative to the centre of mass. Evaluate the velocity
// at the point of impact, including rotation about that centre.
const cross=(x:number,z:number,nx:number,nz:number)=>x*nz-z*nx
function relative(v:Vehicle,x:number,z:number,nx:number,nz:number){
  return v.vx*nx+v.vz*nz+v.yaw*cross(x,z,nx,nz)
}
function mobility(v:Vehicle,x:number,z:number,nx:number,nz:number){
  return 1/v.spec.mass+cross(x,z,nx,nz)**2/yawInertia(v)
}
function coupling(v:Vehicle,x:number,z:number,nx:number,nz:number){
  return cross(x,z,nx,nz)*(x*nx+z*nz)/yawInertia(v)
}
function push(v:Vehicle,x:number,z:number,ix:number,iz:number){
  v.vx+=ix/v.spec.mass
  v.vz+=iz/v.spec.mass
  v.yaw+=cross(x,z,ix,iz)/yawInertia(v)
}
export function collision(a:Vehicle,b:Vehicle|undefined,x:number,z:number,nx:number,nz:number){
  const ax=x-a.x,az=z-a.z
  const bx=b?x-b.x:0,bz=b?z-b.z:0
  const velocity=(u:number,v:number)=>relative(a,ax,az,u,v)-(b?relative(b,bx,bz,u,v):0)
  const rate=(u:number,v:number)=>mobility(a,ax,az,u,v)+(b?mobility(b,bx,bz,u,v):0)
  const apply=(u:number,v:number)=>{
    push(a,ax,az,-u,-v)
    if(b)push(b,bx,bz,u,v)
  }
  const closing=velocity(nx,nz)
  if(closing<=.0001)return
  const slip=velocity(-nz,nx)
  // An eccentric blow couples the two directions through rotation. Solve
  // for both impulses together so friction cannot undo separation.
  const restitution=(b?.211:.145)*smooth(.41,3.17,closing)
  const bounce=closing*(1+restitution)
  const nn=rate(nx,nz),tt=rate(-nz,nx)
  const nt=coupling(a,ax,az,nx,nz)+(b?coupling(b,bx,bz,nx,nz):0)
  const determinant=nn*tt-nt*nt
  const mu=b?.253:.277
  let hit=(bounce*tt-slip*nt)/determinant
  let friction=(slip*nn-bounce*nt)/determinant
  if(Math.abs(friction)>mu*hit){
    const limit=Math.sign(friction)*mu
    hit=bounce/(nn+limit*nt)
    friction=limit*hit
  }
  apply(nx*hit-nz*friction,nz*hit+nx*friction)
  a.registerImpact(closing,{x,z,nx,nz,slip,wall:!b})
  if(b)b.registerImpact(closing,{x,z,nx:-nx,nz:-nz,slip,wall:false})
}

// Take the middle of the contact patch, not the middle of the cars.
// Cut the overlapping rectangles by the plane halfway into the overlap.
// Each box contributes four limits on distance along the plane tangent.
export function overlapCenter(a:Vehicle,b:Vehicle,dx:number,dz:number,nx:number,nz:number,plane:number){
  let lo=-Infinity,hi=Infinity
  function side(x:number,z:number,half:number,offset:number){
    const tangent=-nz*x+nx*z
    if(Math.abs(tangent)<1e-8)return
    const middle=(offset-plane*(nx*x+nz*z))/tangent
    const span=half/Math.abs(tangent)
    lo=Math.max(lo,middle-span)
    hi=Math.min(hi,middle+span)
  }
  const ax=Math.sin(a.a),az=-Math.cos(a.a),bx=Math.sin(b.a),bz=-Math.cos(b.a)
  side(ax,az,a.spec.length*.5,0)
  side(-az,ax,a.spec.width*.5,0)
  side(bx,bz,b.spec.length*.5,bx*dx+bz*dz)
  side(-bz,bx,b.spec.width*.5,-bz*dx+bx*dz)
  return (lo+hi)/2
}
