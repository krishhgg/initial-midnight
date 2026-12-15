import { type PerspectiveCamera,Vector3 } from 'three'
import type { Vehicle } from '../sim/dynamics'
import {clamp} from '../sim/math'

const glass=[18,24,28,35,40,50,58,70,85,105,135,200]
const iris=[1,1.4,1.8,2,2.8,4,5.6,8,11,16,22]
const sizes=['Window','2560 px','3840 px']
const names=['Focal length','Aperture','Focus','Exposure','Roll','Horizontal shift','Vertical shift','Export width']
export const photoRays=64

// A thin lens with a 36 mm gate. Move the camera over the entrance
// pupil, then shift projection so all rays agree on the focus plane.
export function aperture(c:PerspectiveCamera,focus:number,f:number,stop:number,sample:number){
  const radius=f*.0005/stop
  const theta=sample*2.399963229728653
  const r=radius*Math.sqrt((sample*.7548776662466927+.236)%1)
  const x=r*Math.cos(theta),y=r*Math.sin(theta)
  c.translateX(x);c.translateY(y)
  const p=c.projectionMatrix.elements
  p[8]-=x*p[0]/focus
  p[9]-=y*p[5]/focus
}
export function circleOfConfusion(c:PerspectiveCamera,focus:number,stop:number){
  const f=.018*c.projectionMatrix.elements[0]
  return f*f/(Math.max(.13,focus-f)*stop*2*.036)
}
export class Lens{
  selected=0
  panel=false
  guide=false
  hidden=false
  busy=false
  controls=[3,4,0,0,0,0,0,0]
  bounds=[[0,glass.length-1],[0,iris.length-1],[-28,40],[-12,12],[-35,35],[-28,28],[-28,28],[0,sizes.length-1]]
  count=0
  key=''
  distance=0
  target=new Vector3()
  get length(){return this.controls.length}
  get exposure(){return 2**(this.controls[3]*.25)}
  get focus(){return Math.max(.6,this.distance*2**(this.controls[2]/12))}
  get focal(){return glass[this.controls[0]]}
  get stop(){return iris[this.controls[1]]}
  get width(){return [0,2560,3840][this.controls[7]]}
  reset(){
    this.controls=[3,4,0,0,0,0,0,0]
    this.count=0
  }
  adjust(delta:number){
    const j=this.selected,[min,max]=this.bounds[j]
    this.controls[j]=clamp(this.controls[j]+delta,min,max)
  }
  labels(){
    const unit=(n:number)=>n>0?'+'+n:String(n)
    const focus=this.controls[2]===0?'Car':this.focus.toFixed(1)+' m'
    const values=[this.focal+' mm','f/'+this.stop,focus,unit(this.controls[3]*.25)+' EV',
      unit(this.controls[4])+'°',unit(this.controls[5])+'%',unit(this.controls[6])+'%',sizes[this.controls[7]]]
    return names.map((name,i)=>[name,values[i]])
  }
  apply(c:PerspectiveCamera,vehicle:Vehicle,scale:number){
    this.target.set(vehicle.x+vehicle.center*Math.sin(vehicle.a),vehicle.y+.702,vehicle.z-vehicle.center*Math.cos(vehicle.a))
    this.distance=c.position.distanceTo(this.target)
    const key=[...this.controls,...c.position.toArray(),c.aspect,scale,vehicle.a].map(v=>v.toFixed(5)).join('|')
    if(this.key!==key){this.key=key;this.count=0}
    this.count++
    c.fov=360/Math.PI*Math.atan(18/this.focal/c.aspect)
    c.rotateZ(this.controls[4]*Math.PI/180)
    c.updateProjectionMatrix()
    c.projectionMatrix.elements[8]+=this.controls[5]*.02
    c.projectionMatrix.elements[9]+=this.controls[6]*.02
    aperture(c,this.focus,this.focal,this.stop,this.count)
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    c.updateMatrixWorld()
  }
}
