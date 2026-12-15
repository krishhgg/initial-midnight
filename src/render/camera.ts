import { DrivingCamera } from './projection'
import { Matrix4, Object3D, Vector3 } from 'three'
import { angle, clamp, damp, mix, smooth } from '../sim/math'
import { hoodDepth } from './saloon'
import { inCar } from './cabin'
import { type Vehicle } from '../sim/dynamics'
import { parkingContact } from '../sim/parking-road'
import { underCover } from '../sim/tunnel'
import { snowCut } from '../sim/alpine'
import { bridge } from '../sim/roads'
import { nearTokiwa,riverSpan } from '../sim/tokiwa'
import { surfaceAt } from '../sim/yard'
import {dryingShed,timber} from '../sim/timber'
import { underCanopy } from '../sim/station'
import { type Shape, white } from './mesh'
import { type DrawList } from './draw'
import { upright,uploadWheel } from './wheels'

export class Camera {
  camera=new DrivingCamera(54,16/9,.117,14300)
  heading=0
  height=0
  pitch=0
  speed=0
  swing=0
  glance=0
  lift=0
  returnArm=1
  mode=0
  orbit=-.823
  tilt=.182
  zoom=1
  focus=new Vector3()
  constrain(v:Vehicle,dt:number,snap:boolean,photo=false){
    const pos=this.camera.position
    const length=Math.hypot(pos.x-v.x,pos.z-v.z)
    // A parapet between the last ramp and the open roof is only
    // 0.63 m thick. A long photo arm must not step across it.
    const garage=v.road?.road.kind==='parking'
    const truss=v.road&&nearTokiwa(v.road.road,v.road.s,25)?riverSpan(v.road.road):null
    const steps=garage||truss?Math.max(6,Math.ceil(length/.421)):6
    let allowed=1
    for(let i=1;i<=steps;i++){
      const f=i/steps
      const x=mix(v.x,pos.x,f),z=mix(v.z,pos.z,f)
      const r=surfaceAt(x,z,v.y)
      if(!r)continue
      const high=mix(v.y+.76,pos.y,f)-r.y
      // Keep the full near plane out of the road, including low angles
      // on the uphill side of a hairpin and crests between eye and car.
      if(photo&&high<.204)pos.y+=(.204-high)/f
      const extra=garage?1.16:r.road.urban?1.34:.589
      if(r.edge<extra-.113)continue
      if(photo&&!truss&&bridge(x,z)){
        if(high<1.733)pos.y+=(1.733-high)/f
        continue
      }
      if(photo&&!garage&&!truss&&high>4.537+snowCut(r.road.id,r.s,Math.sign(r.offset))&&r.edge<4.26&&!underCover(r.road,r.s,4))continue
      // Find the outside edge of the safety rail with a short binary search.
      let l=(i-1)/steps,h=f
      for(let j=0;j<8;j++){
        const k=(l+h)*.5
        const a=surfaceAt(mix(v.x,pos.x,k),mix(v.z,pos.z,k),v.y)
        if(a&&a.edge>=extra-.113)h=k
        else l=k
      }
      allowed=l
      break
    }
    this.returnArm=photo||snap?allowed:Math.min(allowed,damp(this.returnArm,1,8.7,dt))
    const raise=1-smooth(1.85,5.13,length*this.returnArm)
    const lift=raise*(photo?5.932:3.527)
    this.lift=photo||snap?lift:Math.max(lift,damp(this.lift,lift,9.4,dt))
    pos.x=mix(v.x,pos.x,this.returnArm)
    pos.z=mix(v.z,pos.z,this.returnArm)
    pos.y+=this.lift
    if(photo&&this.returnArm<.999)pos.y+=length*this.tilt*(this.returnArm-1)*.48
    if(photo){
      const road=surfaceAt(pos.x,pos.z,v.y)
      if(road)pos.y=Math.max(pos.y,road.y+.204)
    }
    if(dryingShed(v.x,v.z)>0||dryingShed(pos.x,pos.z)>0)pos.y=Math.min(pos.y,timber.y+5.773)
    if(underCanopy(pos.x,pos.z)||underCanopy(v.x,v.z))pos.y=Math.min(pos.y,16.41)
    if(truss){
      const {start,end,seat,bay,roof}=truss
      const anchor=v.y+.76
      const n=Math.max(1,Math.ceil(length*this.returnArm/.681))
      for(let j=n;j>0;j--){
        const t=j/n
        const r=surfaceAt(mix(v.x,pos.x,t),mix(v.z,pos.z,t),v.y)
        if(!r)continue
        // The first two portals have knee braces and a suspended sign.
        const u=(Math.min(r.s-start,end-r.s)-seat)/bay
        if(u<.72)continue
        const k=Math.floor(u)
        const clearance=u<1.2?5.964-Math.max(0,r.d-3.65)*.875:mix(roof[k],roof[k+1],u-k)-.925-Math.max(0,r.d-3.6)*.74
        pos.y=Math.min(pos.y,anchor+(r.y+clearance-anchor)/t)
      }
    }else if(garage||v.x>=1706&&v.x<1896&&v.z>448&&v.z<567){
      // The lens may end outside while the line to the car still crosses
      // a shutter, sign or the edge of the foot of the entrance canopy.
      const anchor=v.y+.76
      const n=Math.ceil(length*this.returnArm/1.04)
      for(let j=n;j>0;j--){
        const t=j/n
        const r=parkingContact(mix(v.x,pos.x,t),mix(v.z,pos.z,t),v.y)
        if(!r||r.edge>1.54||!underCover(r.road,r.s,1.18))continue
        pos.y=Math.min(pos.y,anchor+(r.y+2.672-anchor)/t)
      }
    }else if(v.road&&underCover(v.road.road,v.road.s,16)){
      const r=surfaceAt(pos.x,pos.z,v.y)
      if(r&&underCover(r.road,r.s,2))pos.y=Math.min(pos.y,r.y+4.59-Math.max(0,r.d-3.5)*.704)
    }
    return raise
  }
  chase(v:Vehicle,dt:number,back:boolean,snap=false,look=0){
    const c=this.camera,near=this.mode===1,hood=this.mode===2&&!back
    const speed=smooth(0,50,v.speed)
    const drift=clamp(v.slip,-.89,.89)*smooth(2.4,8,v.u)
    const target=v.a+drift*.586
    if(snap){
      this.heading=target;this.pitch=v.pitch.x;this.speed=speed;this.height=v.y
    }
    this.heading+=angle(target-this.heading)*(1-Math.exp(-dt*(7.2+2.1*speed)))
    this.height=damp(this.height,v.y,20,dt)
    this.pitch=damp(this.pitch,clamp(v.pitch.x-.003*v.ax,-.137,.137),6.7,dt)
    this.speed=damp(this.speed,speed,3,dt)
    this.swing=damp(this.swing,clamp(v.ay*.0035,-.037,.037),4.1,dt)
    if(snap||back)this.glance=0
    this.glance=damp(this.glance,back?0:clamp(look,-1,1),12.31,dt)
    if(this.mode===3&&!back){
      inCar(c,v,this.speed,drift,v.yaw,this.glance)
      return
    }
    const yaw=(hood?v.a:this.heading)+(back?Math.PI:hood?0:this.glance*1.618)
    const dir=new Vector3(Math.sin(yaw),this.pitch*(back?-1:1),-Math.cos(yaw))
    const right=new Vector3(Math.cos(yaw),0,Math.sin(yaw))
    const arm=hood?.137-hoodDepth(v.spec)-v.center:(near?5.18:6.49)+this.speed*.71
    c.position.set(v.x,(hood?v.y:this.height)+(hood?1.061:near?1.74:2.247)+(hood?0:this.speed*.173),v.z)
      .addScaledVector(dir,-arm)
    const close=hood?0:this.constrain(v,dt,snap)
    const jolt=clamp(v.impact*.009,0,.133)
    c.position.y+=jolt*(Math.random()-.45)
    c.position.addScaledVector(right,jolt*(Math.random()-.5))
    this.focus.set(v.x,(hood?v.y:this.height)+(hood?.531:near?1.01:1.09),v.z)
      .addScaledVector(dir,hood?12:mix(near?4.1:5.58,.248,close))
      .addScaledVector(right,clamp(v.yaw,-1,1)*.568)
    c.lookAt(this.focus)
    if(hood)c.rotateY(-this.glance*.833)
    c.rotateZ(hood?v.roll.x:-this.swing*.39)
    c.fov=(hood?62:near?55:51.7)+this.speed*9.15+close*16
    c.updateProjectionMatrix();c.updateMatrixWorld()
  }
  finish(v:Vehicle,other:Vehicle|undefined,clock:number){
    // Keep the winner's side of the car visible when two cars finish
    // together. In clear air shoot from the open part of the track.
    const p=v.road
    let side=p&&p.offset*Math.cos(p.a-v.a)>0?-1:1
    if(other&&Math.hypot(other.x-v.x,other.z-v.z)<8){
      const dx=other.x-v.x,dz=other.z-v.z
      const lateral=dx*Math.cos(v.a)+dz*Math.sin(v.a)
      if(Math.abs(lateral)>.68)side=lateral>0?-1:1
    }
    const compact=this.camera.aspect<=1.24
    this.orbit=side*(2.59+.146*Math.sin(.272*clock))
    this.tilt=.133+.064*Math.sin(.211*clock)
    this.zoom=Math.max(.964,1.56/this.camera.aspect)
    this.display(v,compact?-.18:-.329,.077)
  }
  display(v:Vehicle,offset=.17,vertical=0){
    const c=this.camera,yaw=v.a+this.orbit
    const center=new Vector3(v.x+v.center*Math.sin(v.a),v.y+.712,v.z-v.center*Math.cos(v.a))
    const arm=6.98*this.zoom
    let cone=Math.tan(33.4*Math.PI/360)
    if(!v.road){
      // Fit the car into the part of the screen clear of the selector.
      // A three-quarter view is asymmetric because the near wheels project larger.
      const cos=Math.cos(this.orbit),sin=Math.sin(this.orbit),unit=Math.hypot(1,this.tilt)
      const portrait=c.aspect<.91
      let l=1,r=-1
      for(const side of [-1,1])for(const end of [-1,1]){
        const x=side*(v.spec.width*.5+.027),z=end*(v.spec.length*.5+.078)
        const depth=arm*unit-(z*cos-x*sin+.297*this.tilt)/unit
        const projected=(x*cos+z*sin)/depth
        l=Math.min(l,projected)
        r=Math.max(r,projected)
      }
      const targetWidth=portrait?.812:.608
      cone=Math.max(cone,(r-l)*.5/(targetWidth*c.aspect))
      offset=(r+l)*.5/(cone*c.aspect)-(portrait?0:.323)
    }
    c.position.copy(center).add(new Vector3(-Math.sin(yaw)*arm,arm*this.tilt,-Math.cos(yaw+Math.PI)*arm))
    c.position.y+=-arm*v.pitch.x*Math.cos(this.orbit)
    if(v.road)this.constrain(v,0,true,true)
    c.lookAt(center)
    c.fov=2*Math.atan(cone)*180/Math.PI
    c.updateProjectionMatrix()
    c.projectionMatrix.elements[8]=offset
    c.projectionMatrix.elements[9]=vertical
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    c.updateMatrixWorld()
  }
}
const car=new Object3D()
export function chassis(v:Vehicle){
  const cx=v.x+v.center*Math.sin(v.a),cz=v.z-v.center*Math.cos(v.a)
  const y=v.y+v.pitch.x*v.center+v.setup.ride*.001
  car.position.set(cx,y+.013,cz)
  car.rotation.set(v.pitch.x,-v.a,v.roll.x,'YXZ')
  car.updateMatrix()
  return car.matrix
}
export function addCar(list:DrawList,v:Vehicle,tint:Shape,hood=false,rival=0,u?:Float32Array){
  const spec=v.spec
  chassis(v)
  list.add(spec.id,car.matrix.clone(),tint,[rival?6:2,Math.max(v.braking,v.hand),rival,hood?hoodDepth(v.spec):v.gear<0?-1:0])
  if(!hood)list.add(spec.id+'_arms',car.matrix.clone(),white,[rival?6:2,0,rival,0])
  for(let i=0;i<4;i++){
    const w=upright(v,i,car.matrix)
    if(u)uploadWheel(u,rival,v,i,w)
    if(hood)continue
    list.add(spec.id+'_brake',w.joint,white,[rival?8:3,-1-i,rival,v.discCelsius[i]])
    const wheel=w.joint.clone().multiply(new Matrix4().makeRotationX(-v.wheelTurn[i]*w.side))
    list.add(spec.id+'_wheel',wheel,white,[rival?8:3,i+1,rival,v.discCelsius[i]])
  }
}
export function paintRGB(colors:string):Shape{
  const value=parseInt(colors.slice(1),16)
  return [(value>>16)/255,((value>>8)&255)/255,(value&255)/255]
}
