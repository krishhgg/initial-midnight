import {Race,eventAtLevel,rivalPaces} from '../src/sim/race'
import {Vehicle,stepTime} from '../src/sim/dynamics'
import {cars} from '../src/sim/cars'
import {ChaseDriver} from './pair-driver'
import {driftAssist,preset} from '../src/sim/setup'
const run=(event:number,id:number,level:number,wet:number)=>{
  const spec=eventAtLevel(event,level,wet)
  const v=new Vehicle(cars[id])
  v.assist=driftAssist;v.setup=preset(v.spec,1)
  const r=new Race(spec,v,rivalPaces[level]),lead=r.driver!,a=lead.vehicle
  const pilot=new ChaseDriver(r,Number(process.env.PACE??.824),process.env.GAP?Number(process.env.GAP):undefined)
  let min=1e3,max=-1e3,drift=0,scrape=0,rub=0
  const t=r.tandem!,turns=t.turns.map(e=>e.entry)
  const samples=turns.map(()=>({lead:0,car:0,near:999,far:-999,kick:0,fa:0,fb:0}))
  const roles=[]
  for(let i=0;i<26000&&!r.outcome;i++){
    const state=lead.specialist as any
    const was=state.avoid
    const input=pilot.think(wet)
    r.tick(input,wet)
    if(process.env.AVOID&&!was&&state.avoid)console.log('abort',Math.round(lead.s),[state.since,a.kmh,a.u,a.road?.offset,t.gap,state.turn?.start-a.road?.s].map(n=>n?.toFixed(2)).join(' '))
    if(r.elapsed<0)continue
    if(i%60===0&&process.env.TABLE)roles.push([r.elapsed.toFixed(2),Math.floor(r.progress),Math.floor(lead.s),Math.round(v.kmh),Math.round(a.kmh),Math.round(-v.slip*57),Math.round(-a.slip*57),t.gap.toFixed(1),Math.round(t.quality*100),t.score].join(' '))
    min=Math.min(min,t.gap);max=Math.max(max,t.gap)
    scrape=Math.max(scrape,v.impact);rub=Math.max(rub,a.impact)
    drift+=Number(a.isDrifting)*stepTime
    for(const [i,b] of turns.entries()){
      const data=samples[i]
      if(r.progress>=b.start&&r.progress<b.end){
        if(v.isDrifting)data.car+=stepTime
        data.near=Math.min(data.near,t.gap)
        data.far=Math.max(data.far,t.gap)
        if(!data.kick)data.kick=t.gap
        data.fb=Math.max(data.fb,-v.slip*b.side)
      }
      if(lead.s>=b.start&&lead.s<b.end){
        if(a.isDrifting)data.lead+=stepTime
        data.fa=Math.max(data.fa,-a.slip*b.side)
      }
    }
  }
  if(roles.length)console.log(roles.join('\n'))
  const fix=(n:number)=>n.toFixed(1)
  console.log(spec.pair,id,level,wet,r.outcome||'unfinished',fix(r.elapsed),t.score+'/'+spec.target,
    'touch',t.incidents,'max impact',fix(scrape),fix(rub),'gap',fix(min),fix(max),'lead slide',fix(drift))
  for(const [i,d] of samples.entries()){
    const turn=t.turns[i]
    console.log(' #'+(i+1),turn.contact?'X':turn.score,fix(d.lead),fix(d.car),[d.fa,d.fb].map(n=>Math.round(n*57.2958)).join('/'),
      [d.kick,d.near,d.far,turn.length,turn.distance].map(fix).join(' '))
  }
}
for(const arg of process.argv.slice(2)){
  const [st,car,diff,wet]=arg.split(',').map(Number)
  run(st,car,diff,wet)
}
