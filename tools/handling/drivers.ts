import {baseline,stick} from '../../src/sim/calibration'
import {Vehicle,stepTime,idle,type Input} from '../../src/sim/dynamics'
import {lessons,rollingStart,pullTime} from '../../src/sim/school'
import {cars} from '../../src/sim/cars'
import {bendPoints,paceAt} from '../../src/sim/hairpins'
import {angle,clamp} from '../../src/sim/math'
import {preset} from '../../src/sim/setup'
import {filter,type Model,type Trial} from './probes'

export interface Line {
  car:number
  bend:number
  wet:number
  keys?:boolean
  late?:number
  hold?:number
  reaction?:number
  setup?:number
  assist?:number
  turnMs?:number
  delta?:number // km/h relative to the rolling start
}
export const surfaces=[0,.57,1]

// A feedback driver, not a steering assist. It sees only current telemetry
// and road geometry. Set frozen to replay an identical input history instead.
export function roadRun(s:Line,model:Model,record=false,frozen?:Input[]){
  const l=lessons[s.bend],b=l.bend,c=cars[s.car],side=b.side
  const v=new Vehicle(c),wet=s.wet
  v.handling=model
  v.assist=s.assist??1
  v.setup=preset(c,s.setup??0)
  const r=rollingStart(l,v,wet,0,s.delta)
  const trial:Trial={...s,speed:v.speed}
  const {target}=paceAt(b,wet,c.id==='s15')
  const sample=s.reaction??(s.keys?18:12)
  const tap=pullTime(v)+(s.hold??0)
  let anglePeak=0,yaw=0,offset=0,slide=0,first=-1,entry=0,runout=0,speedMin=Infinity
  let impact=0,rail=false,brush=false,spun=false,stickAxis=0,request=0,held=0,throttle=0,gas=0
  const inputs:Input[]=[],input={...idle}
  for(let k=0;k<2400&&!r.outcome;k++){
    const p=v.road!
    if(first<0&&k%sample===0&&p.s>=b.start+1+(s.late??0)){
      first=k;entry=v.kmh
    }
    if(!frozen){
      if(k%sample===0){
        const t=(k-first)*stepTime,early=t<tap-1e-5
        if(first>=0){
          const heading=side*angle(v.a+v.slip-p.a)
          const projected=p.offset*side+Math.sin(heading)*v.speed*.715
          const exiting=p.s>b.end-5.3
          const bend=side*p.bend
          const turn=bend*13-projected*.32-heading*1.9-side*v.yaw*.143
          held=+early
          if(s.keys){
            request=side*(t<tap+.184?1:turn>.052?1:turn<-.203?-1:0)
            gas=+(!early&&(exiting||v.speed<target-.33||t<tap+.23))
          }else{
            request=side*(t<tap+.171?.986:clamp(turn*1.4,-1,1))
            gas=early?0:exiting?.994:t<tap+.24?.948:clamp(.28+(target-v.speed)*.378,.035,1)
          }
        }
      }
      if(s.keys){stickAxis=request;throttle=gas}
      else{
        stickAxis+=clamp(request-stickAxis,-stepTime*8.2,stepTime*8.2)
        throttle+=clamp(gas-throttle,-stepTime*11,stepTime*9)
      }
      input.steer=filter(trial,input.steer,stickAxis)
      input.throttle=stick(throttle,baseline.trigger)
      input.handbrake=held
    }
    const cmd=frozen?frozen[k]??idle:input
    if(record)inputs.push({...cmd})
    r.tick(cmd,wet)
    brush||=v.touchedWall
    impact=Math.max(impact,v.impact)
    if(v.impact>2.1)rail=true
    if(v.u<0||Math.abs(v.slip)>1.15)spun=true
    offset=Math.max(offset,Math.abs(v.road!.offset))
    const beta=Math.abs(v.slip)*180/Math.PI
    anglePeak=Math.max(anglePeak,beta)
    yaw=Math.max(yaw,Math.abs(v.yaw)*180/Math.PI)
    if(v.isDrifting)slide+=stepTime
    if(first>=0&&p.s<b.end)speedMin=Math.min(speedMin,v.kmh)
    if(p.s>=b.end&&!runout)runout=v.kmh
    if(rail||spun)break
  }
  // Match Attempt.sample. A slide outside the marked bend cannot rescue a short score.
  const score=r.drift.bends!.scores[s.bend].score
  const cleared=!!r.outcome&&Math.round(score)>=bendPoints&&!rail&&!spun
  return {cleared,rail,brush,spun,entry,runout,retained:entry>0?runout/entry:0,
    speedMin,anglePeak,yaw,offset,slide,inputs,elapsed:r.elapsed,score,impact}
}

export function grid(model:Model,keys:boolean,change:Partial<Line>={}){
  const runs:(Line & ReturnType<typeof roadRun>)[]=[]
  for(const wet of surfaces)for(const car of cars.keys())for(const bend of lessons.keys()){
    const t={car,bend,wet,keys,...change}
    runs.push({...t,...roadRun(t,model)})
  }
  const count=(f:(r:typeof runs[number])=>boolean)=>runs.filter(f).length
  const mean=(f:(r:typeof runs[number])=>number)=>runs.reduce((s,r)=>s+f(r),0)/runs.length
  return {cleared:count(r=>r.cleared),contact:count(r=>r.rail),impact:count(r=>r.impact>0),spin:count(r=>r.spun),
    angle:mean(r=>r.anglePeak),drift:mean(r=>r.slide),offset:mean(r=>r.offset),runs}
}
