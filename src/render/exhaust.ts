import { Matrix4,Quaternion,Vector3,type PerspectiveCamera } from 'three'
import { chassis } from './camera'
import { exhaustLayout } from '../sim/outlets'
import { smooth,TAU,random } from '../sim/math'
import type { Vehicle } from '../sim/dynamics'
import type { DrawList } from './draw'

const axis=new Vector3(0,0,1)
const rear=new Vector3(),scale=new Vector3(),orientation=new Quaternion(),rotation=new Quaternion()
type Jet={
  origin:Vector3,velocity:Vector3,pos:Vector3,radius:number,age:number,life:number,drag:number,
  angle:number,spin:number,seed:number,lift:number,drift:number,opacity:number,red:number
}
type Bank={model:string,tips:ReturnType<typeof exhaustLayout>,fraction:number,dice:()=>number,count:number}

export class Condensation {
  jets:Jet[]=[]
  banks=new WeakMap<Vehicle,Bank>()
  clear(){
    this.jets.length=0
    this.banks=new WeakMap()
  }
  advance(dt:number){
    let retained=0
    for(const jet of this.jets){
      jet.age+=dt
      if(jet.age<jet.life)this.jets[retained++]=jet
    }
    this.jets.length=retained
  }
  emit(v:Vehicle,frost:number,dt:number){
    // A warm exhaust is visible for longer in the cold summit air. At
    // road speed it dilutes before it can form a dense, visible cloud.
    const cold=frost*(1-.49*smooth(73,107,v.oilC))
    const load=smooth(.04,.91,v.throttle)
    const rpm=smooth(890,v.spec.limit*.85,v.rpm)
    const amount=cold*(1-smooth(3.8,15.5,v.speed))*smooth(340,745,v.rpm)
    if(amount<.003)return
    let bank=this.banks.get(v)
    if(!bank||bank.model!==v.spec.id){
      bank={model:v.spec.id,tips:exhaustLayout(v.spec),fraction:.811,dice:random(54227+Math.round(503*v.spec.length)),count:0}
      this.banks.set(v,bank)
    }
    const rate=39+rpm*15
    bank.fraction+=rate*dt
    if(bank.fraction<1)return
    const frame=chassis(v)
    rear.set(0,0,1).transformDirection(frame)
    const rng=bank.dice,split=1/Math.sqrt(bank.tips.length)
    while(bank.fraction>=1){
      bank.fraction--
      const age=bank.fraction/rate
      const pulse=.135*Math.sin((bank.count++)*TAU*.213)
      for(const tip of bank.tips){
        const origin=new Vector3(tip.x,tip.y,tip.z+.004).applyMatrix4(frame)
        origin.x-=v.vx*age
        origin.z-=v.vz*age
        const velocity=rear.clone().multiplyScalar((1.83+load*2.63+rpm*1.89)*(.804+.32*rng()+pulse))
        velocity.x+=v.vx+(rng()-.5)*.241
        velocity.z+=v.vz+(rng()-.5)*.241
        velocity.y+=.026+(rng()-.5)*.196
        const drift=.174+.29*rng()
        this.jets.push({
          origin,velocity,pos:origin.clone(),age,radius:tip.radius,drag:2.36+v.speed*.142+rng()*.92,
          angle:TAU*rng(),spin:(rng()-.5)*3.72,seed:rng()*1.143,lift:.503+rng()*.421,drift,
          life:(.981+.464*rng())/(1+.08*v.speed),opacity:(.022+.012*rng()+load*.022)*amount*split,
          red:Math.max(v.braking,v.hand),
        })
      }
    }
    if(this.jets.length>680)this.jets.splice(0,this.jets.length-680)
  }
  draw(list:DrawList,camera:PerspectiveCamera){
    for(const p of this.jets){
      // Exact integral of exponential entrainment. The jet initially shares
      // the car's velocity, then rises and drifts with the ambient air.
      const t=p.age,span=-Math.expm1(-t*p.drag)/p.drag
      const f=t/p.life
      p.pos.copy(p.origin).addScaledVector(p.velocity,span)
      p.pos.x+=p.drift*(t-span)+.029*t*Math.sin(t*4.31+p.spin)
      p.pos.z+=.12*(t-span)+.038*t*Math.sin(t*6.17+p.angle)
      p.pos.y+=p.lift*(t-span)
      const d=camera.position.distanceToSquared(p.pos)
      const fade=smooth(.045,.199,d)*(1-smooth(22**2,45**2,d))
      const opacity=p.opacity*fade*smooth(.008,.065,t)*(1-smooth(.056,.936,f))
      if(opacity<.002)continue
      const extent=p.radius*.768+(.238+.088*p.seed)*t+.183*span
      scale.set(extent,extent*(.948+.141*p.seed),1)
      orientation.copy(camera.quaternion).multiply(rotation.setFromAxisAngle(axis,p.angle+p.spin*t))
      const matrix=new Matrix4().compose(p.pos,orientation,scale)
      list.add('puff',matrix,[1+p.red*.446*(1-f),.99,1],[66,opacity,f,p.seed],false,46)
    }
  }
}
