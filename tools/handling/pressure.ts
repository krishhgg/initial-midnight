import {roadRun,type Line} from './drivers'
import {slide,type Model} from './probes'

// Include fast and slow handbrake releases and both sides of a digital
// input boundary. No adjustment to the driver is made for a given profile.
export const timings:Partial<Line>[]=[
  {},{late:-1.7,reaction:16},{late:1.75,reaction:14},{hold:.08,reaction:12},
]
const standard=[
  [5,0,0,1],[5,0,.57,1],[5,5,.57,1],[5,3,.57,1],[0,2,0,0],[0,5,0,0],[0,5,1,0],
  [5,5,0,0],[5,5,.57,0],[6,5,0,1],[3,6,.57,1],[3,1,.57,0],[6,1,1,0],
]
const edge=[
  [0,2,0,0,1],[0,5,0,0,1],[0,5,1,0,1],[0,2,.57,0,1],
  [5,2,.57,0,1],[5,5,.57,0,1],[3,1,.57,1,1],[3,5,1,1,1],
  [3,6,0,1,1],[2,5,1,0,1],[3,1,1,0,1],[2,1,.57,0,1],
  [5,6,0,1,2],[5,0,1,1,2],[5,3,.57,1,2],[5,5,1,1,3],
]
const supplemental=[
  [0,5,.37,0],[5,2,.88,1],[3,6,.59,0],[4,2,.23,0],[2,5,.55,1],
  [6,5,.25,1],[1,0,.41,0],[4,4,.41,0],[0,0,.65,1],[2,1,.66,0],
]

export function pressure(m:Model,validate:boolean){
  let verge=0,power=0,velocity=0
  const penalize=(x:number,lo:number,hi:number,unit:number)=>Math.hypot(1,Math.max(0,lo-x,x-hi)/unit)-1
  // Smooth progression into oversteer with no handbrake or clutch. Wet
  // pavement moves the onset down the pedal, independent of the tire fit.
  for(const car of (validate?[0,6]:[5,1])){
    for(const wet of (validate?[.23,.77]:[0,1])){
      let prev=0
      const speed=validate?18.4:18
      for(let k=0;k<=10;k++){
        const command=.5+.05*k
        const a=slide({car,wet,speed,duration:2.05,left:car===1},m,command,validate?.58:.55,'power')
        if(k>0)power+=.165*penalize(a.peak-prev,-.46,6,2.7)
        const factor=command+wet*.106
        if(factor<.733)power+=.21*penalize(a.peak,0,7.7,3.1)
        if(factor>.75&&factor<.836)power+=.14*penalize(a.peak,4.1,18.2,5.8)
        if(k===10)power+=.48*penalize(a.peak,15.5,35,6.2)
        power+=.18*penalize(a.bounce,0,2,2.5)
        prev=a.peak
      }
    }
  }
  for(const car of (validate?[4,6]:[0,5])){
    const t={car,wet:validate?.6:.23,speed:validate?21.4:17.6}
    const y=slide(t,m,.96)
    // 350 ms of countersteer should change the angle, even with most
    // of the gas pedal held. A full lift should bring the car back.
    const z=slide(t,m,.96,.36,'correct')
    velocity+=.64*penalize(y.afterCorrection-z.afterCorrection,5,19,3)
    velocity+=.35*penalize(y.settle,0,.96,.27)
    velocity+=.25*penalize(z.bounce,0,2.4,2)
  }
  for(const [car,bend,wet,key,schedule] of validate?supplemental:[...standard,...edge]){
    const setup=validate?{late:(car%3-1)*1.465,reaction:13+(bend%3)}:timings[schedule??0]
    const r=roadRun({car,bend,wet,keys:!!key,...setup},m)
    const w=validate?1.25:schedule?.43:1
    verge+=w*(.21*penalize(r.offset,0,2.88,1.16)+.21*penalize(r.impact,0,0,.85)
      +1.6*Number(r.rail)+.96*Number(!r.cleared)+3.1*Number(r.spun))
  }
  return {verge,power,velocity}
}
