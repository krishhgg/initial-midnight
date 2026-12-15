import {keyboard,baseline} from '../src/sim/calibration'
import {cars} from '../src/sim/cars'
import {Vehicle,idle,stepTime,type Input} from '../src/sim/dynamics'
import {eventAtLevel,Race,events} from '../src/sim/race'
import {skyDeck} from '../src/sim/parking-road'
import {fourTurns} from '../src/sim/roads'
import {preset,driftAssist} from '../src/sim/setup'
import {pullTime} from '../src/sim/school'
import {paceAt} from '../src/sim/hairpins'

import {angle,clamp} from '../src/sim/math'

// Digital controls from the real start line through all the turns.
// Decisions are held between reactions and the steering still has to
// slew through centre when the next hairpin goes the other way.
export function complete(car:number,wet:number,reaction=20,tune=1,trace=false,line=1,indoor=false,advance=cars[car].awd?5.24:4.86){
  const v=new Vehicle(cars[car])
  v.assist=tune?driftAssist:1
  v.setup=preset(v.spec,tune)
  const event=eventAtLevel(events.findIndex(s=>s.bends&&s.route===(indoor?skyDeck:fourTurns)),2,wet)
  const r=new Race(event,v)
  const linkedTurns=r.drift.bends!.turns
  let input:Input=idle
  let axis=0,hits=0,last=-1
  const entries:number[]=[]
  const down=linkedTurns.map(()=>-1)
  const pull=pullTime(v)
  for(let k=0;k<120*(indoor?195:105)&&!r.outcome;k++){
    if(k%reaction===0){
      const p=v.road!
      const id=linkedTurns.findIndex(q=>q.end+6>p.s)
      const b=linkedTurns[id]
      const slipWet=indoor&&id<linkedTurns.length-1?0:wet
      const side=b?.side??1
      const along=side*angle(v.a+v.slip-p.a)
      const predicted=p.offset*side+Math.sin(along)*v.speed*.715
      let hand=false,gas=false,brake=false,steer=0,at=0,goal=0
      if(b&&down[id]<0&&p.s>=b.start+(indoor?-advance:1)){
        down[id]=r.elapsed
        entries.push(Math.round(v.kmh))
      }
      if(b&&down[id]>=0){
        at=r.elapsed-down[id]
        const {target}=paceAt(b,slipWet,car===5)
        goal=target
        const need=side*p.bend*12.3-predicted*.219-along*2.42-side*v.yaw*.177
        hand=at<pull-stepTime
        steer=at<pull+(v.spec.awd?.25:.184)?1:need>.075?1:need<-.28?-1:0
        const slip=-side*v.slip
        gas=!hand&&(slip<.65||v.spec.awd>0)&&(p.s>b.end-5.3||v.speed<target-.43||at<pull+.25)
        if(slip>.729)steer=Math.min(steer,0)
      }else{
        const aim=b?-line:0
        const need=(aim-predicted)*.104-along*2.062-side*v.yaw*.2
        steer=Math.abs(need)>.142?Math.sign(need):0
        const entry=b?paceAt(b,slipWet,car===5).entry:32
        const remaining=b?clamp(b.start-p.s-11,0,84):54
        goal=Math.min(30,Math.sqrt(entry**2+remaining*9.1*(1-.275*slipWet)))
        gas=v.speed<goal-.17
        if(indoor&&!tune&&v.spec.front<.46){
          // As the rear grips after an exit, unwind early to limit the pendulum.
          const correct=need+.717*side*v.slip-.115*side*v.yaw
          steer=Math.abs(correct)>.198?Math.sign(correct):0
          if(Math.abs(v.slip)>.34)gas=false
        }
        brake=v.speed>goal+.725
      }
      input={brake:Number(brake),steer:steer*side,handbrake:Number(hand),throttle:Number(gas)}
      if(trace&&(last!==id||down[id]>=0&&at<2.4||v.impact>.3||Math.abs(p.offset)>3.64)){
        console.log(id,Math.round(p.s),r.elapsed.toFixed(1),v.kmh.toFixed(),Math.round(goal*3.6),p.offset.toFixed(2),Math.round(v.slip*57.3),steer,hand?'H':'',brake?'S':gas?'W':'')
      }
      last=id
    }
    const cooldown=v.impactCooldown
    axis=keyboard(axis,input.steer,baseline.turn,stepTime)
    r.tick({...input,steer:axis},wet)
    if(v.impactCooldown>cooldown)hits++
  }
  const sheet=r.drift.bends!
  return {car:v.spec.id,wet,reaction,tune,entries:entries.join(' '),hits,score:r.drift.total,count:sheet.count,turns:sheet.scores.map(q=>Math.round(q.score)).join(' '),result:r.outcome}
}
if(process.argv[1]?.endsWith('four.ts')){
  const report=[]
  const indoor=!!process.env.ROOF
  if(process.argv.length>2){
    const [car,wet,reaction,tune,verbose]=process.argv.slice(2).map(Number)
    console.log(complete(car,wet,reaction,tune,!!verbose,1,indoor))
  }
  else for(let car=0;car<7;car++)for(const wet of [0,.57,1])for(const tune of [0,1])report.push(complete(car,wet,Number(process.env.REACTION??20),tune,false,1,indoor))
  if(report.length)console.table(report)
}
