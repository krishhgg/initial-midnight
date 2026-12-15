import { cars } from '../src/sim/cars'
import { Vehicle } from '../src/sim/dynamics'
import { events,Driver,Race,eventAtLevel,rivalPaces } from '../src/sim/race'
import assert from 'node:assert/strict'

const trace=!!process.env.TRACE
const duels=!!process.env.DUELS
const slots=(key:string,fallback:number[])=>process.env[key]?.split(',').map(Number)??fallback
const runs=[]
for(const id of slots('EVENTS',events.map((e,i)=>(duels?e.mode==='duel':!!e.grid)?i:-1).filter(n=>n!==-1))){
for(const l of slots('LEVELS',[0,1,2]))for(const car of slots('CARS',[1,2,0,4,5,6,3]))for(const wet of slots('WET',[0,1])){
  const event=eventAtLevel(id,l,wet)
  const user=new Vehicle(cars[car])
  const race=new Race(event,user,rivalPaces[l])
  const ai=new Driver(event.route,user,Number(process.env.PACE??(duels?.835:.853)))
  ai.field=race.field
  ai.lateral=duels?-1.75:-1.7;ai.lane={bias:-1,side:-1,hold:0}
  const field=[ai,...race.rivals]
  let hits=0,recoveries=0,force=0,maxIdle=0,stuck=false,passes=0,swaps=0
  const idle=field.map(()=>0)
  let previous=field.slice().reverse()
  let g=99
  const line=(d:Driver)=>{
    const v=d.vehicle,p=event.route.at(d.s)
    const side=(v.x-p.x)*Math.cos(p.a)+(v.z-p.z)*Math.sin(p.a)
    const rate=v.vx*Math.cos(p.a)+v.vz*Math.sin(p.a)
    return [v.spec.id,Math.round(d.s),Math.round(v.kmh),d.lateral.toFixed(1),side.toFixed(1),rate.toFixed(1)].join(':')
  }
  for(let tick=0;tick<event.route.length*16&&!race.outcome;tick++){
    const last=field.map(d=>d.vehicle.impactCooldown)
    const off=race.offRoute
    race.tick(ai.think(wet,race.driver?.vehicle),wet)
    if(race.offRoute<off&&off>=2.98)recoveries++
    if(race.elapsed<=0)continue
    if(trace&&tick%Number(process.env.SAMPLE??240)===0)console.log(race.elapsed.toFixed(2),field.map(line).join(' '))
    if(tick%60===0){
      const order=field.slice().sort((a,b)=>a.finish-b.finish||b.s-a.s)
      if(order[0]!==previous[0])passes++
      swaps+=order.filter((d,i)=>d!==previous[i]).length*.5
      previous=order
    }
    for(let i=0;i<field.length;i++){
      const d=field[i],v=d.vehicle
      if(isFinite(d.finish))continue
      if(v.impactCooldown>last[i]){
        if(trace||process.env.HITS)console.log('hit',id,l,car,wet,race.elapsed.toFixed(2),v.spec.id,v.impact.toFixed(2),field.map(line).join(' '))
        hits++;force=Math.max(force,v.impact)
      }
      idle[i]=v.speed<2?idle[i]+1:0
      maxIdle=Math.max(maxIdle,idle[i])
      if(idle[i]>120*6){
        stuck=true
        console.error('Stuck',id,l,car,wet,race.elapsed,d.vehicle.spec.id,field.map(line).join(' '))
        break
      }
    }
    if(stuck)break
  }
  const result={id,l,car,wet,stuck:stuck||!race.outcome,rec:recoveries,hits,force:+force.toFixed(2),idle:maxIdle,
    place:race.position,time:+race.elapsed.toFixed(2),passes,swaps}
  runs.push(result)
  console.log(JSON.stringify(result))
}}
console.log('runs',runs.length,'stuck',runs.filter(s=>s.stuck).length,'resets',runs.filter(s=>s.rec).length,
  'hits',runs.reduce((n,s)=>n+s.hits,0),'worst',Math.max(...runs.map(r=>r.force)))
assert.ok(!runs.some(r=>r.stuck||r.rec))
