import {Driver,type Race} from '../src/sim/race'
import {SlidePilot} from '../src/sim/slide'
import {clamp} from '../src/sim/math'

// Test driver. The steering and slide controller use the same route and
// vehicle state as the real lead car. Speed corrections use the bumper gap.
export class ChaseDriver extends Driver {
  constructor(readonly race:Race,pace=.827,readonly clearance=race.spec.pair==='parking'?9.5:5.6){
    super(race.spec.route,race.car,pace)
    this.lateral=0
    this.specialist=new SlidePilot(race.car)
  }
  override think(wet:number){
    const cmd=super.think(wet)
    const r=this.race,t=r.tandem!,v=r.car,leader=r.driver!.vehicle
    const curve=t.current?.entry
    const entering=curve&&curve.start-r.progress<39&&curve.end-r.progress>0
    const range=t.gap-this.clearance
    const forward=leader.speed+1.27*range
    if((entering&&t.gap>1.1)||t.gap>19||t.gap< -3.1)return cmd
    const speed=forward-v.speed
    return {...cmd,throttle:Math.min(cmd.throttle,clamp(.21+speed*.397)),
      brake:Math.max(cmd.brake,clamp(-speed*.219))}
  }
}
