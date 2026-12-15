import {Vehicle,idle} from '../src/sim/dynamics'
import {nanase} from '../src/sim/roads'
import {angle,clamp} from '../src/sim/math'
import {cars} from '../src/sim/cars'
import {switchbacks} from '../src/sim/nanase'

export class StepTracer {
  constructor(public car=1,public wet=0,public turn=0,public speed=17.25,public shift=-2,public brake=.281,public hold=.911,public gas=1,public entry=-2.75){}
  run(silent=false){
    const {start,end,side}=switchbacks[this.turn]
    const v=new Vehicle(cars[this.car])
    v.place(nanase.at(start-27,this.entry*side),this.speed)
    v.gear=2
    let since=-1
    let drift=0,farthest=0,best=0,score=0
    if(!silent)console.log('t s kmh steer slip yaw heading velocity offset dBrake dSteer gas')
    for(let k=0;k<=978;k++){
      const p=nanase.project(v.x,v.z)
      const t=k/120
      if(since<0&&p.s>start+this.shift)since=t
      const d=t-since
      const cmd=since<0?{...idle,throttle:.256}:d<this.brake?{...idle,throttle:.25,steer:side,handbrake:1}:{...idle,throttle:this.gas,steer:this.hold*side}
      v.step(cmd,this.wet)
      const beta=v.slip*57.296*side,yaw=v.yaw*57.296*side,heading=angle(v.a-p.a)*side*57.296
      if(v.isDrifting){drift+=1/120;best=Math.max(best,Math.abs(beta));score+=Math.abs(beta)/120}
      farthest=Math.max(farthest,Math.abs(p.offset))
      if(!silent&&k%24===0)console.log([t,p.s-start,v.kmh,v.steer*side*57.296,beta,yaw,heading,heading+beta,side*p.offset,cmd.handbrake,cmd.steer,cmd.throttle].map(x=>x.toFixed(1)).join(' '))
      if(farthest>5||p.s>=end)return {t,max:p.s-start,drift,best,farthest,score}
    }
    return {t:978/120,max:0,drift,best,farthest,score}
  }
}
