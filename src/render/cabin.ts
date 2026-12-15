import {poseArms,steeringRotation} from './articulation'
import config from '../sim/arms.json'
import { snowCover } from "../sim/alpine"
import { Euler, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import type { Vehicle } from '../sim/dynamics'
import { clamp, smooth } from '../sim/math'
import { blade, sweepAngle } from '../sim/screen-water'
import {gaugeValue} from '../sim/telemetry'
import { seat } from '../sim/seat'
import { enclosure,surfaceWater } from '../sim/tunnel'
import { transform,white } from './mesh'
import { sweep } from './instruments'
import type { DrawList } from './draw'

const positions=new Map<string,ReturnType<typeof seat>>()
function layout(v:Vehicle){
  const id=v.spec.id
  let part=positions.get(id)
  if(!part){part=seat(v.spec);positions.set(id,part)}
  return part
}
type Face=Pick<ReturnType<typeof seat>['tach'],'x'|'y'|'z'|'r'>
export function forEachDial(v:Vehicle,write:(face:Face,angle:number)=>void){
  const p=layout(v)
  const angle=(f:number)=>sweep*(1-2*clamp(f))
  write(p.tach,angle(v.rpm/p.tach.full))
  write(p.speed,angle(v.kmh/p.speed.full))
  for(const g of p.dials)write(g,angle((gaugeValue(v,g.kind)-g.low)/(g.high-g.low)))
}
export function uploadInstruments(u:Float32Array,offset:number,driver:Vehicle){
  const p=layout(driver)
  u[offset]=p.y+.013-config.drop
  u[offset+1]=driver.windowTravel
  poseArms(u,offset+16,driver,p)
  let i=offset+4
  forEachDial(driver,(_,angle)=>{u[i++]=angle})
}
const scale=new Vector3(1,1,1)
const rotation=new Euler(0,0,0,'YXZ')
export function driverFrame(v:Vehicle){
  const eyes=layout(v)
  const cx=v.x+v.center*Math.sin(v.a),cz=v.z-v.center*Math.cos(v.a)
  return transform(cx,v.y+.026+v.pitch.x*v.center+v.setup.ride*.001,cz,-v.a,1,v.pitch.x,v.roll.x).multiply(
    new Matrix4().makeTranslation(eyes.x,eyes.y,eyes.z))
}

export function inCar(camera:PerspectiveCamera,v:Vehicle,speed:number,drift:number,turn:number,glance=0){
  const frame=driverFrame(v)
  const x=clamp(-v.ay*.00132,-.017,.017)
  const y=clamp(-v.heave.v*.0015,-.014,.014)
  const z=.087+clamp(v.ax*.0019,-.018,.016)
  const shift=clamp(drift*.338,-.219,.219)+clamp(turn*.035,-.041,.041)
  rotation.set(-.129-v.pitch.x*.116,-shift-glance*.749,-v.roll.x*.351,'YXZ')
  frame.multiply(new Matrix4().makeTranslation(x,y,z)).multiply(new Matrix4().makeRotationFromEuler(rotation))
  frame.decompose(camera.position,camera.quaternion,scale)
  camera.fov=66.4+speed*4.9
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

export class Cabin {
  pane=new Matrix4()
  driver=new Vector3()
  phase=0
  liquid=0
  hand=0
  previous=''
  wash(v:Vehicle,rain:number,dt:number,paused:boolean){
    const exposure=rain>0?Math.min(1-enclosure(v.road),surfaceWater(1,v.road)):0
    const intensity=this.liquid=rain*smooth(.081,.989,exposure)*(1-.883*snowCover(v.y,v.z))
    if(this.previous!==v.spec.id){this.phase=0;this.previous=v.spec.id}
    if(!paused&&(this.phase>0||intensity>.071)){
      this.phase+=dt*(.559+.708*intensity)
      if(this.phase>=1)this.phase=intensity>.071?this.phase%1:0
    }
  }
  add(list:DrawList,v:Vehicle,camera:PerspectiveCamera){
    const {spec}=v,position=layout(v)
    const model=spec.id
    const frame=driverFrame(v)
    const sign=Math.sign(position.x)
    const pivot=frame.clone().multiply(transform(0,-config.drop,-config.forward,0,1,-config.tilt))
    const warning=Number(v.hand>.15)+2*Number(v.fuel<.131)+4*Number(v.rpm>v.spec.limit*.914)+8*Number(v.gear<0)
    list.add(model+'_dash',frame,white,[24,v.odometer*.01,warning,v.throttle],false)
    const rotation=steeringRotation(v.steer)
    list.add(model+'_steering',pivot.clone().multiply(new Matrix4().makeRotationZ(rotation)),white,[24,0,0,0],false)
    list.add('hands',pivot,white,[25,rotation,0,0],false)
    forEachDial(v,(g,angle)=>{
      const local=transform(g.x,g.y,g.z+.0062,0,g.r,0,angle)
      list.add('dial_needle',local.premultiply(frame),white,[24,0,0,0],false)
    })
    // Both real blades and the wet glass use coordinates on this same plane.
    // Let the motor return to park before stopping when the rain clears.
    const angle=-sign*sweepAngle(this.phase)
    const plane=frame.clone().multiply(transform(.541*sign-position.x,-.337,-.937,0,1,.731))
    this.pane.copy(plane).invert()
    this.driver.copy(camera.position).applyMatrix4(this.pane)
    this.hand=sign
    for(const offset of [0,-blade.second]){
      const blade=plane.clone().multiply(transform(offset*sign,0,0,0,[sign,1,1],0,angle))
      list.add('wiper',blade,white,[26,0,0,0],false)
    }
  }
  upload(data:Float32Array,inverse:Matrix4,active:boolean){
    this.pane.clone().multiply(inverse).toArray(data,444)
    this.driver.toArray(data,460)
    data[463]=active?this.hand:0
    data[464]=this.phase
  }
}
