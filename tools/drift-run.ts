import { Driver, events, Race } from '../src/sim/race'
import { cars } from '../src/sim/cars'
import { Vehicle, stepTime } from '../src/sim/dynamics'
import { clamp } from '../src/sim/math'

export class SlidingDriver extends Driver {
  start=0;end=0;turn=0;kicks=0
  constructor(public race:Race,pace=.814,public duration=.36){
    super(race.spec.route,race.car,pace)
  }
  override think(wet:number){
    const command={...super.think(wet)},race=this.race,v=this.vehicle
    const bend=this.route.at(race.progress+v.speed*.35)
    if(race.elapsed>this.start+4.6 && Math.abs(bend.bend)>.014 && v.speed>10.8 && Math.abs(v.slip)<.081){
      this.start=race.elapsed;this.end=this.start+this.duration;this.turn=Math.sign(bend.bend)
      this.kicks++
    }
    if(race.elapsed<this.end && this.end>0){
      command.handbrake=1
      command.steer=this.turn
      command.throttle=.21
      command.brake=0
    }else if(this.end>0 && race.elapsed<this.end+.566){
      command.throttle=.685
      command.steer=clamp(.409*this.turn+.59*command.steer,-1,1)
      command.brake=0
    }
    return command
  }
}
export function attempt(car:number,wet:number,duration:number,pace:number,debug=false,id=2) {
  const event=events[id],v=new Vehicle(cars[car])
  const race=new Race(event,v),pilot=new SlidingDriver(race,pace,duration)
  let hits=0,sliding=0,best=0,largest=0,banks=0,maxAngle=0
  for(let i=0;i<39000&&!race.outcome;i++){
    const command=pilot.think(wet)
    const prev=race.drift.total
    const impact=v.impactCooldown
    race.tick(command,wet)
    if(v.isDrifting)sliding+=stepTime
    if(v.impactCooldown>impact)hits++
    if(race.drift.total>prev)banks++
    largest=Math.max(largest,race.drift.last)
    best=Math.max(best,race.drift.chain)
    maxAngle=Math.max(maxAngle,Math.abs(v.slip))
    if(debug && (v.impactCooldown>impact || race.drift.total>prev))console.log(Math.round(race.progress),Math.round(race.elapsed),Math.round(v.kmh),race.drift.total,hits)
  }
  return {car:v.spec.id,wet,duration,pace,time:Math.round(race.elapsed),kicks:pilot.kicks,sliding:+sliding.toFixed(2),hits,banks,largest,best,maxAngle:Math.round(maxAngle*57.296),total:race.drift.total,outcome:race.outcome||'stuck'}
}
if(typeof process!=='undefined'&&process.argv[1]?.endsWith('drift-run.ts')){
const results=[]
for(const duration of [.33,.485,.63])for(const i of [0,1,2,3,4,5,6])for(const wet of [0,1])results.push(attempt(i,wet,duration,.824))
console.table(results)
}
