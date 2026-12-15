import {cars} from '../../src/sim/cars'
import {arc} from './arc'
import {heldRun} from './holdLine'
import type {Model} from './probes'

// Separate the intended slide from a failure to turn. A large body
// angle, a spinning axle or a slow donut cannot substitute for cornering.
export function sustainedFit(m:Model,validate:boolean,track:boolean){
  const loss=(x:number,lo:number,hi:number,unit:number)=>Math.hypot(1,Math.max(lo-x,x-hi,0)/unit)-1
  let contact=0,carry=0,progress=0,direction=0,line=0
  const table=validate?[
    [0,19,.18,1,.28],[0,20.2,.55,0,.259],[0,16.1,.84,1,.21],
    [1,21,.78,0,.33],[6,17.1,0,1,.27],[5,23.6,.28,1,.23],[4,20,.58,1,.24],
    [2,17.6,.21,0,.379],[3,19.6,.51,1,.39],
  ]:[
    [0,18,0,1,.29],[0,15,0,1,.25],[0,22,.57,1,.225],[0,18,0,0,.29],[0,18,1,1,.29],
    [5,18,0,1,.28],[5,19,.47,0,.32],[1,17,0,1,.31],[4,18,0,0,.29],[6,21,.37,1,.26],
    [2,18,0,1,.38],[3,18,0,0,.38],
  ]
  let weight=0
  for(const [car,speed,wet,key,pull] of table){
    const c=cars[car],grip=c.grip*(1-.255*wet)
    const keys=!!key,awd=!!c.awd
    const t={car,speed,wet,keys,pull,left:car%2===1}
    const a=arc(t,m)
    const w=car===0?2.4:1
    weight+=w
    const low=awd?keys?15.4:11:keys?21:16
    const high=keys?26.5:22
    contact+=w*(loss(a.force/grip,awd?.73:.831,1.02,.051)+loss(a.rear/grip,awd?.49:.592,.897,.086)
      +.57*loss(a.spin,awd?.13:.19,.434,.145)+.44*loss(a.maxSlip,0,.63,.232))
    carry+=w*(loss(a.angle,low,high,3.6)+loss(a.peak,low,32.6,5.1)
      +loss(a.angleSD,0,awd?4.3:1.93,1.88)+.67*loss(a.forceSD,0,.044,.075)
      +.44*loss(a.minAngle,low-6,high,5.2)+.56*loss(a.drift,awd?.63:.903,1,.23)+8*Number(a.stalled))
    progress+=w*(loss(a.retained,awd?.95:.967,awd?1.23:1.069,.068)+loss(a.overall,.821,awd?1.13:1.026,.088)
      +.56*loss(a.departure,awd?-1.67:-1.03,awd?3.78:1.31,1.28))
    if(!awd&&!keys){
      const modulated=arc({...t,gas:.73},m)
      const adjusted=arc({...t,raw:.64},m)
      direction+=w*(loss(a.angle-modulated.angle,3.8,19,3.5)+loss(adjusted.angle-a.angle,1.03,8,2.31)
        +.44*loss(adjusted.rear/grip,.579,1,.18))
    }
  }

  // Open-loop tests on the road: the driver never steers toward the
  // centerline. Penalize both running wide and cutting across the inside.
  const corners=validate?
    [[0,.247,.33,1.53,1],[1,.23,0,.39,0],[2,.28,.58,.2,1],[3,.195,.3,1.63,0],
     [4,.27,.12,1.82,1],[5,.239,0,.58,1],[6,.304,.77,1.03,0]]:
    [[0,.29,0,1,0],[0,.17,0,1,0],[2,.27,0,1,0],[3,.287,0,1,0],
     [5,.29,0,1,0],[1,.24,0,1,0],[4,.22,0,1,0],[6,.26,.57,1,0],
     [3,.21,1,1,0],[1,.28,0,1,1],[5,.24,.47,1,1]]
  if(track)for(const [bend,tap,wet,late,throttleIn] of corners){
    const a=heldRun({car:0,bend,tap,wet,late,throttleIn},m)
    line+=loss(a.inside,0,3.43,.61)+loss(a.outside,0,3.42,.61)+.48*loss(a.aim,-8.1,8.1,5)
    line+=loss(a.impact,0,0,.46)+3*Number(a.rail)+loss(a.mean,17.5,28.5,4.6)
    line+=.68*loss(a.retained,.923,1.055,.074)+.42*loss(a.drift,2.08,5,.72)
  }
  return {tire:contact/weight*3.18,steady:carry/weight*2.14,arc:progress/weight*3.07,
    lineControl:direction/weight*1.3,held:line/corners.length*2.65}
}
