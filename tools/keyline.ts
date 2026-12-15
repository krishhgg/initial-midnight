import type {Handling} from '../src/sim/handling'
import {keyboard,baseline} from '../src/sim/calibration'
import {lessons,rollingStart} from '../src/sim/school'
import {cars} from '../src/sim/cars'
import {angle} from '../src/sim/math'
import {Vehicle,idle,stepTime,type Input} from '../src/sim/dynamics'
import {paceAt} from '../src/sim/hairpins'

// Binary key changes at most once per reaction interval. No direct changes
// to the car or the simulation after the standard rolling start.
export function keyboardLine(id:number,car:number,wet:number,tap=.28,trigger=1,reaction=18,trace=false,model?:Handling){
  const lesson=lessons[id],v=new Vehicle(cars[car]),b=lesson.bend
  v.handling=model
  const {target}=paceAt(b,wet,car===5)
  const r=rollingStart(lesson,v,wet,0)
  let axis=0,down=-1,input:Input=idle,crashed=false
  let angleMax=0,drift=0,offset=0,entry=0
  const controls:string[]=[]
  for(let k=0;k<2400&&!r.outcome;k++){
    const p=v.road!
    if(v.impact>2.1){crashed=true;break}
    if(k%reaction===0){
      const side=b.side
      if(down<0&&p.s>=b.start+trigger){down=r.elapsed;entry=v.kmh}
      const time=r.elapsed-down
      if(down>=0){
        const along=side*angle(v.a+v.slip-p.a)
        const predicted=p.offset*side+Math.sin(along)*v.speed*.715
        const exiting=p.s>b.end-5.3
        const need=side*p.bend*13-predicted*.32-along*1.9-side*v.yaw*.143
        const hold=time<tap
        const steer=time<tap+.184?1:need>.052?1:need<-.203?-1:0
        const gas=!hold&&(exiting||v.speed<target-.33||time<tap+.23)
        input={...idle,steer:side*steer,handbrake:Number(hold),throttle:Number(gas)}
        if(trace)controls.push([time.toFixed(1),Math.round(p.s-b.start),p.offset.toFixed(1),Math.round(v.kmh),Math.round(v.slip*57.296),
          ((hold?'H':'')+(gas?'W':'')+(steer>0?'IN':steer<0?'OUT':'')||'-')].join(' '))
      }
    }
    axis=keyboard(axis,input.steer,baseline.turn,stepTime)
    r.tick({...input,steer:axis},wet)
    if(v.isDrifting){drift+=stepTime;angleMax=Math.max(angleMax,Math.abs(v.slip))}
    offset=Math.max(offset,Math.abs(p.offset))
  }
  if(trace)console.log(controls.join('\n'))
  return {win:r.outcome==='won'&&!crashed,entry,drift,angle:angleMax*57.296,offset,score:Math.round(r.drift.bends!.scores[id].score)}
}
if(process.argv[1]?.endsWith('keyline.ts')){
  for(const wet of [0,.57,1]){
    for(const i of cars.keys()){
      const rows=lessons.map(({id})=>{
        const q=keyboardLine(id,i,wet,Number(process.env.TAP??.28),Number(process.env.START??1),Number(process.env.RATE??18),
          process.env.TRACE===[id,i,wet].join(','))
        return q.win?q.score:'-'+Math.round(q.angle)
      })
      console.log(wet,cars[i].id,rows.join(' '))
    }
  }
}
