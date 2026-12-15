import {cars} from '../../src/sim/cars'
import {stepTime,idle} from '../../src/sim/dynamics'
import {command,ready,type Model,type Trial,type Trace} from './probes'

const rad=180/Math.PI
export type Hold=Trial & {raw?:number,gas?:number,from?:number,until?:number,arc?:number}

// Read the change in the direction of *travel* from successive world
// velocities. Body rotation alone cannot make this number improve. Place a
// circle tangent to that trajectory at the start of the measured interval.
export function arc(t:Hold,m:Model,trace?:Trace){
  const v=ready(t,m),sign=t.left?-1:1
  const from=Math.round((t.from??1.4)/stepTime),until=Math.round((t.until??3.6)/stepTime)
  const input={...idle},control={...t,duration:until*stepTime}
  let centerX=0,centerZ=0,radius=0,inside=0,wide=0,departure=0
  let entry=0,speed=0,angle=0,peak=0,variance=0,drift=0,force=0,travel=0
  let heading=0,spin=0,rear=0,front=0,loss=0,maxSlip=0,torque=0,yaw=0,varianceG=0
  let headingMin=Infinity,headingMax=-Infinity,minAngle=Infinity,sliding=0,back=0,stalled=false
  const grip=cars[t.car].grip*(1-.255*t.wet)
  const n=until-from
  for(let k=0;k<until;k++){
    command(control,k,'carry',t.gas??1,t.raw??(t.keys?1:.42),input)
    const before=Math.atan2(v.vx,-v.vz)
    if(k===from){
      entry=Math.hypot(v.vx,v.vz)
      radius=t.arc??entry**2/(.862*grip*9.80665)
      centerX=v.x+sign*radius*Math.cos(before)
      centerZ=v.z+sign*radius*Math.sin(before)
    }
    v.step(input,t.wet,stepTime,true)
    trace?.(k,v,input)
    const slip=-sign*v.slip*rad
    peak=Math.max(peak,slip)
    stalled||=Math.abs(slip)>63||v.u<1
    if(k<from)continue
    const diff=Math.atan2(v.vx,-v.vz)-before
    const turn=sign*Math.atan2(Math.sin(diff),Math.cos(diff))
    const r=turn/stepTime
    speed=Math.hypot(v.vx,v.vz)
    const g=r*(speed+v.speed)/2/9.80665
    const s=Math.abs(v.longitudinalSlip[2]+v.longitudinalSlip[3])*.5
    const rearN=Math.max(1,v.loads[2]+v.loads[3])
    const frontN=Math.max(1,v.loads[0]+v.loads[1])
    heading+=turn
    headingMax=Math.max(headingMax,r*rad)
    headingMin=Math.min(headingMin,r*rad)
    minAngle=Math.min(minAngle,slip)
    force+=g/n
    varianceG+=g*g/n
    yaw+=sign*v.yaw*rad/n
    travel+=speed*stepTime
    drift+=+v.isDrifting/n
    angle+=slip/n
    variance+=slip*slip/n
    loss+=Math.abs(v.v)*stepTime
    rear+=sign*(v.tireFy[2]+v.tireFy[3])/rearN/n
    front+=sign*(v.tireFy[0]+v.tireFy[1])/frontN/n
    torque+=v.traction/n
    spin+=s/n
    maxSlip=Math.max(maxSlip,s)
    sliding+=+(s>.145)*stepTime
    departure=Math.hypot(v.x-centerX,v.z-centerZ)-radius
    wide=Math.max(wide,departure)
    inside=Math.max(inside,-departure)
    back=Math.max(back,-sign*v.yaw*rad)
  }
  return {entry,speed,retained:speed/entry,overall:speed/t.speed,loss,heading:heading*rad,
    force,forceSD:Math.sqrt(Math.max(0,varianceG-force*force)),headingMin,headingMax,minAngle,angle,peak,yaw,
    angleSD:Math.sqrt(Math.max(0,variance-angle*angle)),drift,spin,maxSlip,torque,rear,front,sliding,stalled,
    measured:travel/Math.max(.01,heading),radius,departure,wide,inside,back}
}
