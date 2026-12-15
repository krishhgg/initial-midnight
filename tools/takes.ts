import { Session } from '../src/sim/session'
import {preset} from '../src/sim/setup'
import {SlidePilot} from '../src/sim/slide'
import { Driver,events } from '../src/sim/race'
import { SlidingDriver } from './drift-run'
import { ChaseDriver } from './pair-driver'

export type Segment={
  stage:number, car:number, weather:number, start:number, duration:number,
  view?:number, replay?:number, difficulty?:number, pace?:number,
  brake?:number, hide?:boolean, focus?:number, clock?:number, slow?:boolean
}

// The capture and the timing sheet use the same driver and 120 Hz physics.
// Inputs go through the standard tyre, drivetrain, race and contact logic.
export function prepare(game:Session,s:Segment){
  game.settings.difficulty=s.difficulty??0
  game.condition(s.weather,true)
  game.changeCar(s.car)
  if((events[s.stage].bends||events[s.stage].pair)&&!s.brake){
    game.settings.steering=3
    game.settings.setups[s.car]=preset(game.player.spec,1)
    game.tune()
  }
  game.settings.camera=s.view??0
  game.headlights=0
  game.begin(s.stage)
  const race=game.race!
  const pilot:Driver=race.tandem?new ChaseDriver(race,s.pace??.824):(race.spec.mode==='drift'&&!race.spec.bends)||s.brake?
    new SlidingDriver(race,s.pace??.814,s.brake??.36):
    new Driver(race.spec.route,race.car,s.pace??.84)
  if(events[s.stage].bends&&!s.brake)pilot.specialist=new SlidePilot(race.car)
  if(!race.tandem)pilot.lateral=-1.7
  if(race.field){pilot.field=race.field;pilot.lane.side=pilot.lane.bias=-1}
  const tick=game.tick.bind(game)
  return ()=>tick(pilot.think(game.forecast.current.wet,race.driver?.vehicle))
}
if(typeof process!=='undefined'&&process.argv[1]?.endsWith('takes.ts')){
  const shots:string[]=process.argv.slice(2)
  for(const id of shots){
    const [stage,car,weather,brake,pace,difficulty]=id.split(',').map(Number)
    const game=new Session()
    const step=prepare(game,{stage,car,weather,brake,pace,difficulty,start:0,duration:0})
    const v=game.player,r=game.race!
    let speed=0,last=0,steep=0
    let slide=0,peak=0,angle=0,dist=0,begin=0
    const segments=[],impacts:number[]=[]
    const report=Number(process.env.EVERY??0)
    for(let i=0;i<110000&&!r.outcome;i++){
      const previous=v.impactCooldown
      step()
      if(v.impactCooldown>previous)impacts.push(+r.elapsed.toFixed(1))
      if(v.kmh>speed){speed=v.kmh;last=r.elapsed}
      if(r.elapsed<0)continue
      if(report&&i%(120*report)===0)console.log([Math.round(r.elapsed),Math.round(r.progress),Math.round(v.kmh),Math.round(v.y),Math.round(v.slip*57.296),v.road?.road.id,Math.round(v.road?.s??0),r.position].join(' '))
      if(v.isDrifting){
        if(!slide){begin=r.elapsed;dist=r.progress}
        const a=Math.abs(v.slip)
        if(a>angle){angle=a;peak=r.elapsed;steep=v.kmh}
        slide++
      }else if(slide){
        if(slide>30)segments.push({from:+begin.toFixed(2),at:+peak.toFixed(2),len:+(slide/120).toFixed(2),
           angle:Math.round(angle*57.296),speed:Math.round(steep),s:Math.round(dist)})
        slide=0;angle=0
      }
    }
    console.log(id,r.spec.title,Math.round(speed)+'km/h at '+last.toFixed(1)+'s',impacts.length+' impacts',impacts.slice(0,3))
    console.log(segments.sort((a,b)=>b.len-a.len).slice(0,5).map(s=>s.from+'-'+(s.from+s.len).toFixed(2)+'s '+s.angle+'deg/'+s.speed+'km/h at '+s.at+'s ('+s.s+'m)').join(' | '))
  }
}
