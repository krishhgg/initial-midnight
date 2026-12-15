import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {evaluate} from './fitness'
import {clamp} from '../../src/sim/math'
import type {Correction} from '../../src/sim/handling'
import {arc} from './arc'
import {roadRun} from './drivers'
import {slide} from './probes'

// Two parameters multiply the rearward torque transfer and the time
// constant of the front clutch on the more front-heavy AWD layout.
// The rear-biased layout uses the unscaled values. Keep all tire,
// throttle and steering parameters fixed during this search.
function fit(model:Correction,check=false){
  const penalty=(v:number,lo:number,hi:number,u:number)=>Math.hypot(1,Math.max(0,lo-v,v-hi)/u)-1
  let line=0,control=0,drive=0
  const lines=check?
    [[5,.96,-1.46,15,0],[3,.66,-1.41,17,0],[0,.46,.2,12,0],[1,.85,1.27,19,1],
     [6,.25,-1.1,14,1],[2,.92,-.56,13,0],[4,.34,-1.02,12,0]]:
    [[2,1,-1.7,16,0],[5,1,-1.7,16,0],[5,.57,-1.7,16,0],[1,.57,-1.7,16,0],[4,0,0,12,0],
     [6,1,0,12,0],[2,.58,.42,14,0],[5,1,1.75,14,1],[0,0,-1.7,16,1],[3,.57,0,18,1]]
  for(const [bend,wet,late,reaction,keys] of lines){
    const r=roadRun({car:3,bend,wet,late,reaction,keys:!!keys},model)
    // The gate score never enters this fit. Measure the slide itself,
    // command authority, exit speed and whether the car stays on course.
    line+=3*Number(r.brush)+6*Number(r.spun)+penalty(r.slide,keys?1.16:.61,3.9,.105)
      +.61*penalty(r.offset,0,2.54,.68)+.35*penalty(r.retained,.797,1.171,.105)
      +.52*penalty(r.anglePeak,17,30.6,3.97)
  }
  const trials=check?[[19.43,.72],[16.36,.43],[21,.18]]:[[17.4,0],[18.2,.57],[16.7,1],[19.1,.91]]
  for(const [speed,wet] of trials){
    const t={car:3,speed,wet,pull:.38}
    const low=slide(t,model,.52),high=slide(t,model,1)
    const other=slide(t,model,.91,.36,'link')
    const arcRun=arc({...t,keys:true},model)
    control+=.36*penalty(low.hold,-1,6,3)+.44*penalty(high.hold,10,21,4)+.35*penalty(high.peak,16,34,4)
      +penalty(high.settle,0,.93,.22)+.64*penalty(high.bounce,0,2.45,2)
      +.67*penalty(other.transition,.21,.66,.145)+Number(high.spin||other.spin)*5
    drive+=penalty(arcRun.angle,16,25.55,3.02)+.82*penalty(arcRun.retained,.96,1.221,.075)
      +.83*penalty(arcRun.force,.81*(1-.255*wet),1.2,.055)+.54*penalty(arcRun.spin,.08,.54,.17)
  }
  const score=line/lines.length*4.6+(drive+control)/trials.length
  return {model,score,line:line/lines.length,drive:drive/trials.length,control:control/trials.length}
}

const path=process.argv[2],out=process.env.OUT??'artifacts/axle.json'
const parent=JSON.parse(readFileSync(path,'utf8'))
const base:Correction={...parent.best.model,name:'B13'}
const first=fit(base)
let best=first
const history=[first.score]
let count=0
const cache=new Set<string>()
function test(transfer:number,lag:number){
  const coupling=Number((clamp(transfer,.33,.634)/base.spread).toFixed(6))
  const freewheel=Number((clamp(lag,.194,.369)/base.frontReturn).toFixed(6))
  const id=coupling+'/'+freewheel
  if(cache.has(id))return
  cache.add(id);count++
  const profile={...base,coupling,freewheel}
  const attempt=fit(profile)
  if(attempt.score<best.score)best=attempt
}
for(const u of [.34,.39,.44,.49,.54,.59,.63])
  for(const v of [.2,.23,.26,.29,.32,.35,.368])test(u,v)
history.push(best.score)
for(let i=0;i<8;i++){
  const {spread,coupling,frontReturn,freewheel}=best.model
  const scale=Math.pow(.56,i)
  for(const du of [-1,0,1])for(const dv of [-1,0,1]){
    if(du||dv)test(spread*coupling+du*.028*scale,frontReturn*freewheel+dv*.017*scale)
  }
  history.push(best.score)
}
const checks=[first,best].map(t=>({axle:fit(t.model,true).score,
  train:evaluate(t.model,{level:15}).score,check:evaluate(t.model,{level:15,validate:true}).score}))
assert.ok(best.model.spread*best.model.coupling<.64&&best.model.frontReturn*best.model.freewheel<.37)
const snapshot={seed:parent.seed,step:parent.step,count,first,best,history,checks}
writeFileSync(out,JSON.stringify(snapshot,null,2)+'\n')
console.log(parent.seed,parent.step,count,'proposals',history.map(x=>x.toFixed(5)).join(' '))
console.log('Coupling',best.model.coupling,'return scale',best.model.freewheel,checks)
