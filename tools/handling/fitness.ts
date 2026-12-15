import {cars} from '../../src/sim/cars'
import {manualLink} from './manual'
import {pressure} from './pressure'
import {boundaryFit,earlyTurn} from './boundary'
import {trimFit,swingFit} from './trim'
import {longTurn} from './longTurn'
import {sustainedFit} from './sustained'
import {roadPanel} from './roadGrip'
import {releaseFit} from './regrip'
import {roadRun} from './drivers'
import {keyboardLine} from '../keyline'
import {corner,slide,straight,trailBrake,throttlePair,type Model,type Trial} from './probes'

// These are targets chosen for the game. Units and reference notes live in
// docs/driving-references.md. Neither film pixels nor drift points enter the loss.
export const learn:Trial[]=[
  {car:0,wet:0,speed:16.8},
  {car:1,wet:.57,speed:20.6,left:true},
  {car:3,wet:0,speed:16.4,left:true},
  {car:5,wet:0,speed:18},
  {car:6,wet:.73,speed:20.8},
]
export const check:Trial[]=[
  {car:0,wet:.84,speed:19.4,left:true,pull:.262},
  {car:1,wet:0,speed:17,pull:.318},
  {car:2,wet:.17,speed:18,pull:.42},
  {car:2,wet:.91,speed:15.8,left:true},
  {car:3,wet:1,speed:19.1},
  {car:4,wet:0,speed:18,left:true},
  {car:4,wet:.67,speed:18.8,pull:.321},
  {car:5,wet:.74,speed:16.8,left:true,setup:1,assist:.9},
  {car:5,wet:0,speed:23.6,pull:.243,manual:true},
  {car:6,wet:0,speed:16.3,left:true},
]
export type Section='entry'|'throttle'|'recovery'|'links'|'grip'|'road'|'brakes'|'pedal'|'counter'|'balance'|'speed'|'manual'|'line'
export interface Suite {level:number,validate?:boolean,track?:boolean,detail?:boolean}
export function evaluate(m:Model,{level,validate=false,track=true,detail=false}:Suite){
  const extended=level>=3,broad=level>=4,robust=level>=5,durable=level>=6,grippy=level>=8,road=level>=9
  const results={entry:0,throttle:0,recovery:0,links:0,grip:0,road:0,brakes:0,pedal:0,counter:0,balance:0,speed:0,manual:0,line:0}
  const trials=validate?check:learn
  const log:{id:string,key:Section,error:number}[]=[]
  let id=''
  const cost=(key:Section,x:number,min:number,max:number,unit:number,w=1)=>{
    const d=Math.max(min-x,x-max,0)/unit
    // A smoothed absolute penalty. Large misses stay visible without
    // allowing a single spin to dwarf the steering and throttle tests.
    const error=w*(Math.hypot(1,d)-1)
    results[key]+=error
    if(detail&&error>.03)log.push({id,key,error})
  }
  for(const t of trials){
    const c=cars[t.car],awd=!!c.awd
    id=c.id+'@'+t.speed
    const {low,mid,high:h,authority,inversion}=throttlePair(t,m)
    cost('entry',h.peak,awd?19:22,35,6)
    cost('entry',h.onset,.34,.57, .085)
    cost('entry',h.yaw,55,91,14)
    cost('entry',h.entry,.78,.94,.08)
    cost('entry',h.slew,0,346,112,.55)
    cost('entry',h.spin?1:0,0,0,.053)
    cost('throttle',low.hold,-1,5,5,.8)
    cost('throttle',mid.hold,awd?0:10,awd?12:22,6,.94)
    cost('throttle',h.hold,awd?3:19,awd?20:30,6,1.55)
    cost('throttle',authority,awd?2:14,awd?22:32,6,1.1)
    cost('throttle',inversion,0,.55,3.5,1.3)
    cost('throttle',h.jitter,0,4.5,3)
    cost('throttle',h.carry,.89,awd?1.65:1.30,.128)
    cost('throttle',h.drift,awd?.5:1.65,2.6,.59)
    for(const a of [low,mid,h]){
      cost('recovery',a.settle,0,.98,.24)
      cost('recovery',a.bounce,0,2,2.35)
      cost('recovery',a.reverseYaw,0,30,14)
      cost('recovery',a.recoverYaw,0,380,127,.36)
      cost('recovery',a.spin?1:0,0,0,.08)
    }
    const link=slide({...t,duration:awd?1.12:1.82},m,.91,.36,'link')
    cost('links',link.angleEnd,11,32,8,1.15)
    cost('links',link.opposite,18,36,7)
    cost('links',link.oppositeTime,.3,1.16,.23)
    cost('links',link.spin?1:0,0,0,.08)
    cost('links',link.flips,1,1,.55)
    if(link.linked){
      cost('links',link.speedFlip,.85,1.07,.077)
      cost('links',link.transition,.26,.54,.105)
      cost('links',link.cross,.31,.81,.18)
      cost('links',link.neutral,0,.24,.15)
    }else cost('links',0,1,1,.335)
    const grip=corner({...t,keys:t.car%2===0,speed:t.speed*1.36},m,.47)
    cost('grip',grip.ninety,.131,.26,.055)
    cost('grip',grip.overshoot,0,.24,.124,.88)
    cost('grip',grip.undershoot,0,4,3)
    cost('grip',grip.settle,0,.47,.21)
    cost('grip',grip.beta,0,7.45,3)
    cost('grip',grip.g,(t.car%2===0?.82:.4)*(1-.26*t.wet),1.18,.157)
    cost('grip',grip.retained,.92,1.22,.047)
    if(extended&&!awd){
      const before=slide(t,m,.92,.36)
      const correction=slide(t,m,.92,.36,'correct')
      const lift=slide(t,m,.92,.36,'ease')
      const from=before.afterCorrection
      cost('counter',before.before,14,31,5)
      cost('counter',from-correction.afterCorrection,4,16,4)
      cost('counter',correction.afterCorrection,0,21,6)
      cost('counter',correction.angleEnd-before.angleEnd,-29,3,5)
      cost('counter',from-lift.afterCorrection,2.6,15,5)
      cost('counter',lift.angleEnd,-2,10,6)
      // Small trigger changes are deliberately separate from the three
      // original set points. Large jumps and reversed response both hurt.
      let prev=low.hold
      for(const gas of [.47,.58,.69,.8,.92,1]){
        const a=gas===.69?mid:gas===.92?before:gas===1?h:slide(t,m,gas,.36)
        cost('pedal',a.hold-prev,-.5,9,4,.78)
        cost('pedal',a.peak,15,35,7,.4)
        if(gas===.58)cost('pedal',a.hold,3,17,6,.83)
        if(gas===.8)cost('pedal',a.hold,12,26,6,.71)
        prev=a.hold
      }
      const ordinary=slide({...t,duration:1.55},m,.76,.46,'power')
      cost('balance',ordinary.peak,0,10+t.wet*8,6,.8)
      const grip=corner({...t,speed:t.speed*1.13,keys:true},m,1)
      cost('balance',grip.g,.9*(1-t.wet*.26),1.21,.108,.93)
      cost('balance',grip.beta,0,8,3.5)
      cost('balance',grip.settle,0,.54,.19)
      const sport=slide({...t,assist:.57},m,.814,.24)
      cost('balance',sport.peak,14,44,8)
      cost('balance',sport.bounce,0,5,4)
    }
    if(t.car===0||t.car===1||validate){
      const b=straight(t,m,false)
      const distance=39.5*(1+.31*t.wet)/c.grip
      cost('brakes',b.distance,distance,distance*1.139,2,.75)
      cost('brakes',b.peakYaw,0,1.67,2)
    }
  }
  for(const key of Object.keys(results) as Section[])results[key]/=trials.length
  if(track){
    // Entries and shift points depend on the real road grade. The driver
    // reads the road and changes keys at most once per 150 ms.
    const cases=validate?[[2,4,.74],[6,2,0],[1,0,.22],[4,3,.53],[0,5,.37],[2,1,1],[3,4,0],[5,6,.82]]:
      [[0,0,0],[4,1,.57],[1,3,1],[6,5,0],[3,6,.57]]
    for(const [bend,car,wet] of cases){
      id='turn'+bend+' '+cars[car].id
      const run=keyboardLine(bend,car,wet,cars[car].awd?.437:.287,1,18,false,m)
      const s=1/cases.length
      cost('road',+run.win,1,1,.168,s)
      cost('road',run.offset,0,2.95,1.06,s)
      cost('road',run.angle,18,38,9,s)
      cost('road',run.drift,cars[car].awd?.42:.84,3.2,.52,s*.77)
    }
  }
  if(track&&extended){
    const entries=validate?[[5,0,.66],[1,2,.83],[3,2,.44],[0,4,.5],[6,3,.26],[4,6,.18],[5,1,0]]:
      [[2,0,0],[5,5,.57],[3,1,0],[6,3,1],[0,5,0],[1,6,.57]]
    for(const [bend,car,wet] of entries){
      id='pad'+bend+' '+cars[car].id
      const line=roadRun({car,wet,bend},m)
      const w=1/entries.length
      cost('road',+line.rail,0,0,.088,w)
      cost('road',+line.cleared,1,1,.37,w)
      cost('road',line.offset,0,2.45,1.1,w)
      cost('road',line.anglePeak,17,35,8,w)
      if(line.runout)cost('road',line.retained,.71,1.23,.17,w)
    }
  }
  if(broad){
    for(const t of (validate?[
      {car:0,speed:33,wet:.5},{car:1,speed:40,wet:.8},{car:2,speed:46,wet:0},
      {car:5,speed:40,wet:1},{car:6,speed:35,wet:0},
    ]:[
      {car:5,speed:45,wet:0},{car:0,speed:39,wet:.95},{car:4,speed:42,wet:.34},
    ])){
      const a=corner({...t,keys:true},m,1)
      const grip=cars[t.car].grip*(1-.255*t.wet)
      id='speed'+t.car
      cost('speed',a.g,.72*grip,1.06*grip,.067,.29)
      cost('speed',a.beta,0,6.2,2,.31)
      cost('speed',a.undershoot,0,4.1,3,.32)
      cost('speed',a.overshoot,0,.38,.17,.22)
      cost('speed',a.settle,0,.61,.18,.24)
    }
    for(const wet of [0,validate?.8:.47]){
      const t={car:5,speed:validate?19.3:18,wet,manual:true,setup:1}
      const a=manualLink(t,m)
      id='manual'
      cost('manual',a.peak,19,49,5,.33)
      cost('manual',a.other,19,49,7,.39)
      cost('manual',a.transition,.265,.54,.15,.39)
      cost('manual',a.retained,.825,1.055,.076,.32)
      cost('manual',a.reverse,0,4,3,.25)
      cost('manual',a.end,0,1.36,.23,.22)
    }
    for(const car of (validate?[1,6]:[0,5])){
      const t={car,speed:18,wet:validate?.6:0}
      let previous=0
      for(const level of [.44,.52,.6,.68,.76,.84]){
        const a=slide(t,m,level)
        id='progression'+car
        cost('pedal',a.hold-previous,-.34,7.5,3.1,.38)
        cost('pedal',a.jitter,0,5,3,.11)
        previous=a.hold
      }
      id='lift-link'+car
      const link=slide({...t,duration:1.85},m,.9,.36,'flick')
      cost('links',link.opposite,17,36,7,.3)
      cost('links',link.transition,.32,.68,.21,.29)
    }
    if(track){
      const matrix=validate?[[3,2,0,1],[6,0,.36,0],[0,4,.75,0],[1,6,.1,1],[5,1,1,1],
        [2,3,.61,0],[1,2,1,1],[0,6,1,0],[3,5,0,0],[2,0,.8,1],[6,6,.43,0]]:
        [[0,5,0,1],[6,5,.57,1],[2,0,0,1],[4,2,.57,1],[6,3,.57,1],
         [3,6,1,1],[1,4,1,0],[5,0,1,0],[5,4,1,0],[1,1,1,0],[5,6,1,0]]
      for(const [bend,car,wet,key] of matrix){
        const a=roadRun({car,bend,wet,keys:!!key},m)
        id='line'+bend+'/'+car
        const w=1/matrix.length
        cost('line',+a.rail,0,0,.088,w)
        cost('line',+a.cleared,1,1,.213,w)
        cost('line',a.offset,0,2.86,1.2,w)
        cost('line',a.anglePeak,16,36,9,w*.57)
        cost('line',a.slide,cars[car].awd?.51:.85,4,.52,w*.51)
      }
    }
  }
  if(robust){
    for(const car of (validate?[1,3,4]:[0,2,5,6])){
      const wet=car%2===0?1:0
      const t={car,speed:validate?27.4:30,wet,left:car%2===1}
      const brake=trailBrake(t,m)
      const grip=cars[car].grip*(1-.255*wet)
      id='trail'+car
      cost('brakes',brake.reverse,0,3.1,2,.16)
      cost('brakes',brake.peakBeta,0,5.26,2,.21)
      cost('brakes',brake.g,.8*grip,1.1*grip,.048,.15)
      cost('brakes',brake.brakeG,.78*grip,1.12*grip,.092,.2)
      cost('brakes',brake.rearLock,0,.025,.12,.26)
    }
    const variable=validate?[
      [4,1,.41,0,14,.7],[0,3,0,1,17,1.44],[4,2,.31,0,16,-.67],
      [3,6,.36,1,19,1.67],[5,4,.67,0,13,.21],[2,6,.73,0,11,-1.31],
    ]:[
      [5,5,0,0,12,0],[5,0,.66,0,12,0],[2,0,.1,0,16,-1.7],[5,0,.95,0,16,-1.7],
      [5,5,.55,0,16,-1.7],[2,5,.57,1,14,1.75],[3,5,1,1,14,1.75],[0,5,0,1,14,1.75],
      [2,3,1,1,16,-1.7],[6,3,0,0,16,-1.7],[1,3,.57,1,16,-1.7],[1,1,.26,0,13,1.23],
    ]
    if(track)for(const [bend,car,wet,key,reaction,late] of variable){
      const a=roadRun({car,bend,wet,keys:!!key,late,reaction},m)
      const w=1/variable.length
      id='vary'+bend+'/'+car
      cost('line',+a.rail,0,0,.089,w)
      cost('line',+a.cleared,1,1,.335,w)
      cost('line',a.offset,0,3.01,1,w*.98)
      cost('line',a.anglePeak,15,38,9,w*.55)
    }
  }
  if(durable)Object.assign(results,pressure(m,validate))
  if(grippy){
    const release=releaseFit(m,validate)
    Object.assign(results,{support:release.support*2.9,unwind:release.unwind*2.32,coast:release.coast*3.2,
      correction:release.control*2.6,unload:release.power*1.7})
  }
  if(road){
    const turn=roadPanel(m,validate)
    Object.assign(results,{turn:turn.turnIn*3,straighten:turn.center*2,swerve:turn.lane*2,slow:turn.slow*2.5})
    const cases=validate?
      [[5,3,.88,1,16,-.61],[0,3,1,0,11,.89],[3,2,.56,0,15,-.32],[5,6,.96,1,18,.17],
        [1,6,.37,1,15,1.13],[6,2,.1,0,14,-1],[0,0,.82,0,13,-1.2]]:
      [[5,3,1,0,12,0],[5,6,0,1,18,0],[5,0,1,0,12,0],[5,4,.57,0,12,0],
        [2,3,1,0,16,-1.7],[6,2,0,0,16,-1.7],[5,3,.45,0,16,-1.7],[5,1,1,0,16,-1.7],[5,2,.57,0,16,-1.7]]
    if(track)for(const [bend,car,wet,key,reaction,late] of cases){
      const a=roadRun({car,bend,wet,keys:!!key,reaction,late},m)
      id='road'+bend+'/'+car
      const w=1/cases.length
      cost('line',a.impact,0,.85,.46,w*1.5)
      cost('line',+a.cleared,1,1,.37,w)
      cost('line',a.slide,.58,4,.131,w)
      cost('line',a.offset,0,2.79,.95,w)
      cost('line',a.anglePeak,18,34,6,w)
    }
  }
  if(level>=11)Object.assign(results,sustainedFit(m,validate,track))
  if(level>=12)Object.assign(results,longTurn(m,validate,track))
  if(level>=13&&track)Object.assign(results,boundaryFit(m,validate))
  if(level>=14)Object.assign(results,trimFit(m,validate),{early:track?earlyTurn(m,validate):0})
  if(level>=15)Object.assign(results,{swing:swingFit(m,validate)})
  const score=Object.values(results).reduce((s,x)=>s+x,0)
  return {score:Number.isFinite(score)?score:1e6,results,log}
}
