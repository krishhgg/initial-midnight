import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {cars} from '../../src/sim/cars'
import {events} from '../../src/sim/race'
import {forecasts} from '../../src/sim/weather'
import {Session} from '../../src/sim/session'
import {stepTime} from '../../src/sim/dynamics'
import {prepare} from '../takes'
import candidate from '../../src/sim/candidate'
import type {Model} from './probes'

// The existing race driver from the game's footage tools handles the
// controls. Rivals, traffic rules and event objectives stay unchanged.
const courses=[
  [0,1,0],[12,3,2],[16,2,1],[27,6,3],[30,4,0],[43,0,1],[48,3,1],
  [29,5,1],[29,5,2],[45,5,0],[50,1,3],[8,1,1],
]
// Rotate cars and conditions on the remaining routes. Keep the same
// twelve driving checks, including both dry and wet Seven hairpins.
const allCourses=[...courses,...events.flatMap((event,i)=>{
  if(courses.some(([k])=>k===i))return []
  const car=event.pair?5:event.mode==='drift'?i%2?1:5:(i*3+2)%cars.length
  return [[i,car,(i*3+1)%forecasts.length]]
})]
const rnd=(x:number)=>Number(x.toFixed(3))

export function stage(model:Model,stage:number,car:number,weather:number){
  const g=new Session()
  g.player.handling=model
  const drive=prepare(g,{stage,car,weather,start:0,duration:0})
  const r=g.race!,v=g.player
  let peak=0,speed=0,yaw=0,turns=0,drift=0,spun=0,worst=0
  const hits:number[]=[]
  let previous=0,sign=0,touches=0,contact=false
  for(let k=0;k<120*600&&!r.outcome;k++){
    const before=v.impactCooldown
    drive()
    if(r.elapsed<0)continue
    if(v.impactCooldown>before)hits.push(rnd(r.elapsed))
    if(v.touchedWall&&!contact)touches++
    contact=v.touchedWall
    worst=Math.max(worst,v.impact)
    speed=Math.max(speed,v.kmh)
    peak=Math.max(peak,Math.abs(v.slip)*180/Math.PI)
    yaw=Math.max(yaw,Math.abs(v.yaw)*180/Math.PI)
    if(Math.abs(v.slip)>1.15&&v.speed>6)spun+=stepTime
    if(v.isDrifting){
      if(sign*v.slip<0&&r.elapsed-previous<1.8)turns++
      previous=r.elapsed;sign=Math.sign(v.slip);drift+=stepTime
    }
    if(!Number.isFinite(v.x+v.y+v.z+v.a+v.rpm+v.yaw+v.speed))throw Error('Non-finite motion')
    if(r.opponents.some(c=>!!c.handling))throw Error('Opponent model changed')
  }
  return {name:r.spec.title,stage,car:v.spec.chassis,weather,model:g.model,
    seconds:rnd(r.elapsed),progress:rnd(r.progress/r.spec.route.length),outcome:r.outcome||'timeout',
    speed:rnd(speed),peak:rnd(peak),yaw:rnd(yaw),slide:rnd(drift),opposite:turns,spin:rnd(spun),
    hits,touches,worst:rnd(worst),bends:r.drift.bends?.count,score:r.drift.total}
}

if(process.argv[1]?.endsWith('stages.ts')){
  mkdirSync('artifacts',{recursive:true})
  const {env}=process
  const b=env.FROM?JSON.parse(readFileSync(env.FROM,'utf8')).best.model:candidate
  const runs=[]
  const list:number[][]=env.COURSES?JSON.parse(env.COURSES):env.ALL?allCourses:courses
  for(const [s,c,w] of list){
    for(const model of env.ORIGINAL?[undefined]:env.ONLY?[b]:[undefined,b]){
      const record=stage(model,s,c,w)
      console.log(record.model,s,c,w,record.outcome,record.seconds,record.progress,record.hits.length,record.touches,
        record.worst,record.peak,record.slide,record.bends??'-')
      runs.push(record)
      writeFileSync(env.OUT??'artifacts/stages.json',JSON.stringify(runs,null,2)+'\n')
    }
  }
}
