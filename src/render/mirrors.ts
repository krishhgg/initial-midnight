import {Frustum,Matrix4,Sphere,Vector3,WebGPUCoordinateSystem,type PerspectiveCamera} from 'three'
import {clamp} from '../sim/math'
import type {Vehicle} from '../sim/dynamics'
import {seat} from '../sim/seat'
import {driverFrame} from './cabin'
import {DrivingCamera} from './projection'

export const mirrorWidth=512,mirrorHeight=268

// The upper pane is the wide, planar centre mirror. The two lower
// panes are shorter-focus convex lenses looking out past the rear arches.
// The plane edges are separate so a glance can reveal the passenger side.
export class RearView {
  camera:DrivingCamera
  center=new Vector3()
  pane=new Sphere(this.center,.124)
  direction=new Vector3()
  rect:[number,number,number,number]
  constructor(public side:number){
    this.camera=side?new DrivingCamera(18.9,2,.482,13100):new DrivingCamera(15.45,512/140,.621,13100)
    this.rect=side?[side<0?0:256,140,256,128]:[0,0,512,140]
  }
  update(v:Vehicle,frame:Matrix4,eye:Vector3){
    const driver=seat(v.spec).x
    const s=this.side
    const cam=this.camera
    if(s)this.center.set(s*(v.spec.width*.5+.046)-driver,-.193,-.502)
    else this.center.set(-Math.sign(driver)*.284,.146,-.3884)
    this.center.applyMatrix4(frame)
    // A driver's head moves under braking and cornering. Reflect its
    // displacement about the normal at the centre, with reduced parallax
    // in the convex glass, and place the virtual eye behind the mirror.
    const convergence=s?.27:.564
    const h=(s*.255)-(s?.617:1.47)*eye.x
    const slope=(s?-.067:-.049)-(s?.718:1.69)*eye.y
    this.direction.set(Math.sin(h),slope,Math.cos(h)).transformDirection(frame)
    cam.position.copy(this.center).addScaledVector(this.direction,-convergence)
    cam.up.set(0,1,0).transformDirection(frame)
    cam.lookAt(this.center);cam.updateMatrixWorld()
  }
}

export class Mirrors {
  panes=[new RearView(0),new RearView(-1),new RearView(1)]
  frustum=new Frustum()
  clip=new Matrix4()
  eye=new Vector3()
  mask=0
  update(v:Vehicle,cam:PerspectiveCamera){
    const frame=driverFrame(v)
    this.eye.copy(cam.position).applyMatrix4(frame.clone().invert())
    this.eye.set(clamp(this.eye.x,-.031,.031),clamp(this.eye.y,-.026,.026),this.eye.z)
    this.clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.clip,WebGPUCoordinateSystem,cam.reversedDepth)
    this.mask=0
    for(const [i,pane] of this.panes.entries()){
      pane.update(v,frame,this.eye)
      if(this.frustum.intersectsSphere(pane.pane))this.mask|=1<<i
    }
    return this.mask
  }
}
