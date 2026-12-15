import {heldRun} from './holdLine'
import {roadRun} from './drivers'
import {arc} from './arc'
import {slide,type Model} from './probes'

// Unlike the damage flag, brush includes the first positional correction
// at the rail. Fit a margin as well so a glancing contact can't steer the
// car back onto a good exit line and improve the objective.
export function boundaryFit(m:Model,validate:boolean){
  let margin=0,exit=0,response=0,feel=0
  const loss=(x:number,a:number,b:number,u:number)=>Math.hypot(1,Math.max(a-x,x-b,0)/u)-1
  const tests=validate?[
    [2,.341,.86],[5,.324,.39],[6,.301,1],[1,.165,.37],[3,.179,.65],[4,.187,.92],
    [5,.266,.83],[0,.228,.48],[3,.275,.27],[4,.247,.29],
  ]:[
    [2,.35,1],[2,.29,1],[5,.35,1],[5,.29,1],[5,.35,0],[5,.29,.57],[5,.35,.57],
    [4,.15,1],[1,.15,1],[4,.15,0],[2,.35,0],[6,.35,.57],
  ]
  for(const [bend,tap,wet] of tests){
    const r=heldRun({car:0,bend,tap,wet,duration:3.58},m)
    margin+=1.62*Number(r.brush)+1.38*Number(r.rail)+.63*loss(r.inside,0,3.71,.445)
    margin+=.54*loss(r.outside,0,3.71,.45)+.21*loss(r.mean,16.7,28.2,3.3)
  }
  const bends=validate?[[1,.22,.34],[0,.275,.73],[6,.325,.84],[3,.245,0],[4,.26,.88]]:
    [[5,.29,0],[5,.29,1],[2,.29,0],[2,.29,1],[3,.29,1],[6,.29,0],[1,.29,1],[4,.29,0]]
  for(const [bend,tap,wet] of bends){
    const r=heldRun({car:0,bend,tap,wet,duration:6.45},m)
    exit+=.66*Number(r.brush)+loss(r.inside,0,3.91,.71)+loss(r.outside,0,3.91,.81)
    exit+=.4*loss(r.finish,12,28,6.1)+.28*loss(r.retained,.876,1.094,.083)
  }
  for(const [car,bend,wet,keys] of validate?[[0,1,.73,0],[4,4,.69,0],[6,5,.09,1],[2,3,.44,1]]:
    [[5,2,.57,0],[0,0,1,0],[4,1,1,0],[6,1,1,0],[4,5,0,1],[3,5,1,0],[6,5,0,1]]){
    const r=roadRun({car,bend,wet,keys:!!keys},m)
    response+=Number(r.brush)+Number(!r.cleared)+.15*loss(r.offset,0,3.08,1.15)
  }
  for(const car of (validate?[1,2,6]:[0,3,4,5])){
    const t={car,wet:validate?.66:0,speed:validate?19.4:18}
    const angles=[.57,.69,.81,.89,.94,1].map(g=>slide(t,m,g).hold)
    for(let j=1;j<angles.length;j++)feel+=.085*loss(angles[j]-angles[j-1],-.69,8.45,3.8)
    if(car===0||car===5){
      const a=arc({...t,keys:true},m)
      feel+=.78*loss(a.rear,.631,.84,.09)+.58*loss(a.force,.847,1,.057)
      feel+=.44*loss(a.angle,20.5,26.38,3.25)+.61*loss(a.retained,.961,1.044,.073)
    }
  }
  return {margin:margin/tests.length*4.58,longExit:exit/bends.length*2.78,
    heldControls:response*.307,pedalCurve:feel}
}

// An early handbrake pull can leave the all-wheel drive cars straight
// before the first gate. Include short slides as well as wide exits.
export function earlyTurn(m:Model,validate:boolean){
  const lines=validate?[[3,2,.85,-1.21,16],[2,4,.7,-1.32,14],[3,5,.94,-1.78,15],[5,6,.48,.84,11]]:
    [[3,2,1,-1.7,16],[3,5,1,-1.7,16],[3,1,.57,-1.7,16],[2,5,.57,-1.7,16],
      [3,5,.67,-1.23,15],[2,2,.33,-.77,12]]
  let loss=0
  for(const [car,bend,wet,late,reaction] of lines){
    const r=roadRun({car,bend,wet,late,reaction,keys:false},m)
    loss+=.41*Number(r.brush)+.12*Number(!r.cleared)
    loss+=.28*(Math.hypot(1,Math.max(0,.78-r.slide)/.205)-1)
    loss+=.29*(Math.hypot(1,Math.max(0,r.anglePeak-32)/4.82)-1)
  }
  return loss/lines.length
}
