import {katsura,nanase,type Road} from './roads'
import {clamp,smooth} from './math'

export interface Lookout{
  road:Road,s:number,side:1|-1,press?:boolean,shade?:number,crew:number[]
}
// Slots run from the left of the front rail across each terrace. On quiet
// days the huts are open to local visitors and landscape photographers.
export const lookouts:Lookout[]=[
  {road:nanase,s:246,side:-1,crew:[0,3,5,9,10,15,18,21,23,26,28,31,34,36]},
  {road:nanase,s:1164,side:1,press:true,crew:[0,2,3,5]},
  {road:nanase,s:1747,side:1,shade:-2.57,crew:[0,2,4,7,9,11,14,16,19,22,24,25,27,28,31,34]},
  {road:katsura,s:2741,side:-1,press:true,crew:[0,1,3,4,5]},
  {road:katsura,s:3014,side:1,crew:[0,1,4,6,8,11,13,15,21,23,25,27,31,33,34]},
  {road:katsura,s:3456,side:1,shade:1.77,crew:[0,2,6,10,14,16,17,21,23,25,26,30,31,33]},
]

export const shutterPhase=(i:number)=>1.297+i*.863

const sources=lookouts.map(({road,s,side,press},i)=>{
  const p=road.at(s,side*9.83)
  const a=-p.a-side*Math.PI*.5,c=Math.cos(a),b=Math.sin(a)
  const x=press?-2.18:-4.767,z=press?.233:1.124
  const dx=x+lookouts[i].crew[i%2]*(press?.771:.738)
  return {x:p.x,y:p.y+2.16,z:p.z,cameraX:p.x+c*dx+b*z,cameraZ:p.z-b*dx+c*z}
})

type Ear={x:number,y:number,z:number,a:number,vx:number,vz:number}
type Subject={x:number,z:number,speed:number}

export function railSound(ear:Ear,car:Subject,seconds:number,event:boolean,slip:number){
  let which=-1,d2=84*84
  for(let i=0;i<sources.length;i++){
    const p=sources[i]
    const sq=(p.x-ear.x)**2+(p.z-ear.z)**2+(p.y-ear.y)**2
    if(sq<d2){d2=sq;which=i}
  }
  if(which<0)return null
  const p=sources[which]
  const range=Math.sqrt(Math.max(.25,d2))
  const x=p.x-ear.x,z=p.z-ear.z
  const radial=-(x*ear.vx+z*ear.vz)/range
  const pan=clamp((x*Math.cos(ear.a)+z*Math.sin(ear.a))/range,-1,1)
  const pitch=clamp(343/(343+radial),.811,1.221)
  const volume=(1-smooth(42,84,range))/(1+.119*range)
  const near=Math.hypot(car.x-p.x,car.z-p.z)
  const action=smooth(2,9,car.speed)*(1-smooth(16,53,near))
  const cheer=event&&!lookouts[which].press?action*(.71+.41*slip):0
  const dx=p.cameraX-ear.x,dz=p.cameraZ-ear.z
  const d=Math.max(.41,Math.hypot(dx,p.y-ear.y,dz))
  // The pulse starts at the same phase as the hot shoe on screen.
  // Sound reaches the camera after travelling the intervening distance.
  const tick=(seconds-d/343)*.388+shutterPhase(which)*.677
  const camera=Math.hypot(car.x-p.cameraX,car.z-p.cameraZ)
  const capture=smooth(2,7,car.speed)*(1-smooth(15,32,camera))*(1-smooth(19,37,d))
  const shutter=capture>0?Math.floor(tick)*8+which:null
  return {pan,pitch,volume,cheer,shutter,capture}
}
