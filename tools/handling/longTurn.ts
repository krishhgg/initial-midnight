import {heldRun} from './holdLine'
import {arc} from './arc'
import {regrip} from './regrip'
import {slide,type Model} from './probes'

// A second pass concentrates on the driver's reported input, well past
// the first yaw peak. Coasting through the entry would defeat this test.
export function longTurn(m:Model,validate:boolean,track:boolean){
  const loss=(x:number,lo:number,hi:number,unit:number)=>Math.hypot(1,Math.max(lo-x,x-hi,0)/unit)-1
  let support=0,road=0,fine=0,wetRoad=0
  const sustained=validate?
    [[0,19.57,.4,1,.226],[0,15.85,.9,1,.3],[5,19.22,.34,0,.28],[6,17.8,0,1,.27],[4,21.3,.78,1,.295]]:
    [[0,18,0,1,.23],[0,16.1,1,1,.29],[0,20.4,.76,1,.26],[0,17.6,0,0,.27],
     [1,18,0,1,.294],[5,19,1,0,.248],[5,18,.18,1,.31]]
  for(const [car,speed,wet,key,pull] of sustained){
    const t={car,speed,wet,keys:!!key,pull,left:car===1}
    const r=arc({...t,from:2.26,until:5.63},m)
    const grip=1-.255*wet
    support+=loss(r.retained,.932,1.069,.068)+loss(r.angle,key?20.15:14.4,key?26.32:22.48,3.4)
    support+=loss(r.minAngle,key?15.9:11.6,28.73,4.8)+.63*loss(r.angleSD,0,2.44,1.84)
    support+=.52*loss(r.force,.861*grip,1.27,.071)+.71*loss(r.rear,.637*grip,1.19,.085)
    support+=.5*loss(r.spin,.14,.412,.138)+.29*loss(r.departure,-2.18,2.18,2.15)+8*Number(r.stalled)
    const lift=regrip({...t,duration:4.4},m,'lift')
    fine+=.47*loss(lift.a60,-1.4,5.75,3.86)+.58*loss(lift.overshoot,0,1.27,1.95)+.43*loss(lift.settled,0,.86,.23)
  }
  const tests=validate?
    [[6,.239,.48],[2,.276,.31],[1,.269,.72],[0,.256,.12],[3,.335,.94],[4,.274,.6],[5,.285,.22]]:
    [[0,.225,0],[0,.296,1],[2,.23,0],[2,.27,1],[1,.25,0],[1,.28,1],[3,.294,0],
     [4,.264,0],[4,.29,1],[5,.245,0],[5,.315,.57],[5,.269,1],[6,.268,0],[6,.282,1]]
  if(track)for(const [bend,tap,wet] of tests){
    const a=heldRun({car:0,bend,tap,wet,duration:7.7},m)
    const off=loss(a.inside,0,3.52,.704)+loss(a.outside,0,3.61,.72)
    const hit=loss(a.impact,0,0,1.06)+Number(a.impact>0)*1.45
    const exit=loss(a.retained,.884,1.072,.082)+loss(a.mean,18.63,27.18,3.6)+.42*loss(a.finish,10,29,7.5)
    const score=hit+.61*off+.59*exit+.24*loss(a.aim,-17,17,8)
    if(wet>=.57)wetRoad+=score
    else road+=score
  }
  if(track)for(const bend of (validate?[1,6]:[0,3])){
    const t={car:0,bend,wet:validate?.337:0,tap:validate?.242:.225,duration:3.07,at:1.58,release:.205}
    const hold=heldRun(t,m)
    const point=heldRun({...t,adjust:0},m)
    const correct=heldRun({...t,adjust:-1},m)
    fine+=.65*loss(hold.offset-point.offset,.49,2.68,.84)+.76*loss(point.offset-correct.offset,.58,2.78,.92)
    fine+=.45*loss(correct.finish,4.2,23,5.2)+.67*loss(correct.aim,-12.5,6,5.3)
    fine+=.62*loss(hold.finish,17,27,5)+.31*loss(point.velocity-hold.velocity,-1,6,2.8)
  }
  // Preserve progressive power oversteer on the wide-lock setup. These
  // measurements are deliberately separate from the stock road tests.
  for(const car of (validate?[6,0]:[1,5])){
    const t={car,wet:validate?.6:0,setup:1,assist:.9,speed:18,duration:2.05}
    const high=slide(t,m,1,.55,'power')
    const low=slide(t,m,.61,.55,'power')
    fine+=.39*loss(high.peak,11,31.3,5)+.3*loss(high.peak-low.peak,4.5,27.1,4.6)
  }
  return {sustain:support/sustained.length*2.38,unwindLong:fine/sustained.length*2.14,
    longDry:road/tests.length*2.73,longWet:wetRoad/tests.length*2.98}
}
