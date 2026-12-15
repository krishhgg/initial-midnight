import {lessons,demonstration} from '../src/sim/school'
import {Forecast} from '../src/sim/weather'
const weather=new Forecast()
for(const l of lessons){
  let bad=0,lowest=Infinity,peak=0,slow=0
  const logs=[]
  for(let i=0;i<23;i++){
    if(i<7)weather.select(i,true)
    else{
      weather.select(4,true)
      weather.step((i-7)*22.38)
    }
    const t=performance.now()
    const {demo,impact,angle}=demonstration(l,weather,0,0)
    const r=demo.race
    logs.push([Math.round(impact),r.drift.total,Math.round(angle*57.2958)])
    bad+=Number(impact>.5||r.outcome!=='won')
    lowest=Math.min(lowest,r.drift.total)
    peak=Math.max(peak,angle)
    slow=Math.max(slow,performance.now()-t)
  }
  console.log(l.id+1,l.bend.side,'errors',bad,'min',lowest,'peak',Math.round(peak*57.296),'ms',slow.toFixed(),bad?JSON.stringify(logs):'')
}
