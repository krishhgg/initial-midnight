import assert from 'node:assert/strict'
import { cars } from '../src/sim/cars'
import { Vehicle } from '../src/sim/dynamics'
import { events,Driver,Race,eventAtLevel,rivalPaces } from '../src/sim/race'

import { SlidingDriver } from './drift-run'
import {SlidePilot} from '../src/sim/slide'
import {preset,driftAssist} from '../src/sim/setup'

let runs=0,stuck=0,losses=0,recoveries=0
for(const level of [0,1,2])for(const id of events.keys()){
  if(process.env.ONLY&&!process.env.ONLY.split(',').includes(String(id)))continue
  let wins=0,finishers=0
  for(const spec of cars)for(const wet of [0,1]){
    const event=eventAtLevel(id,level,wet)
    const car=new Vehicle(spec)
    const race=new Race(event,car,rivalPaces[level])
    const ai=event.mode==='drift'&&!event.bends?new SlidingDriver(race):new Driver(event.route,car,Number(process.env.PACE??.835))
    if(event.bends){
      car.setup=preset(car.spec,1)
      car.assist=driftAssist
      ai.specialist=new SlidePilot(car)
    }
    ai.lateral=-1.75
    if(ai instanceof Driver){ai.field=race.field;ai.lane.side=ai.lane.bias=-1}
    let hits=0,misroute=0,rescues=0,worst=0
    for(let i=0;i<event.route.length*14&&!race.outcome;i++){
      const prev=car.impactCooldown,off=race.offRoute
      race.tick(ai.think(wet,race.driver?.vehicle),wet)
      if(car.impactCooldown>prev)hits++
      if(race.offRoute>0)misroute++
      if(race.offRoute===0&&off>2.96)rescues++
      worst=Math.max(worst,Math.abs(race.progress-ai.s))
    }
    runs++
    if(!race.outcome)stuck++
    if(race.outcome==='won')wins++
    if(race.outcome==='lost')losses++
    if(race.progress>=event.route.length-1)finishers++
    recoveries+=rescues
    if(!race.outcome||rescues||process.env.ALL)
      console.log(level,event.title,spec.id,wet?'wet':'dry',race.outcome||'STUCK',race.elapsed.toFixed(1),race.progress.toFixed(),'hits',hits,'out',misroute,rescues,'gap',worst.toFixed(),...(event.bends?['score',race.drift.total,'turns',race.drift.bends!.count,...race.drift.bends!.scores.map(r=>Math.round(r.score))]:[]))
  }
  console.log(level,events[id].title,{wins,finishers})
}
console.log({runs,losses,stuck,recoveries})
assert.equal(stuck,0)
