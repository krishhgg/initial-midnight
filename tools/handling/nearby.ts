import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import type {Handling} from '../../src/sim/handling'
import B13 from '../../src/sim/B13.json'
import {evaluate} from './fitness'
import {holdSummary,mountainCases,stress,variableTaps,highway} from './validation'
import {trim,correct} from './trim'
import {arc} from './arc'

const {env}=process
const path=env.CHECKPOINT??'artifacts/B13-nearby.json'
const base='artifacts/B13-start.json'
mkdirSync('artifacts',{recursive:true})
if(!env.CHECKPOINT){
  writeFileSync(base,JSON.stringify({best:{model:B13}}))
  execFileSync(process.execPath,['--import','tsx','tools/handling/tune.ts'],{
    stdio:'inherit',env:{...env,SEED:'118037',RADIUS:'.007',STEPS:'29',BATCH:'14',MIN_STEP:'.00055',
      WORKERS:env.WORKERS??'4',FROM:base,LEVEL:'15',TRACK:'1',OUT:path},
  })
}
const snapshot=JSON.parse(readFileSync(path,'utf8'))
const {step,generations,seed,width,level,radius,minStep,first,best,gains}=snapshot
assert.equal(step,generations)
assert.equal(level,15)
assert.deepEqual({...first.model,name:B13.name},B13)

// Fit only to the training loss. Keep the other corners and these
// randomized entry conditions out of the optimizer and its tie breaks.
const validationSeed=1203157
function check(model:Handling){
  const t={car:0,wet:0,speed:18,keys:true}
  const {angle,rear,spin,force,retained}=arc(t,model)
  const {entry,min,finish}=trim(t,model,correct)
  const mountain=mountainCases()
  const original=holdSummary(model,mountain)
  const extended=holdSummary(model,mountain.map(t=>({...t,duration:5})))
  const shaky=holdSummary(model,variableTaps(validationSeed))
  const grip=highway(model,validationSeed)
  const mixed=stress(model,validationSeed).overall
  const checkLoss=evaluate(model,{level,validate:true}).score
  return {checkLoss,arc:{angle,rear,spin,force,retained},correction:{entry,min,finish},
    original,extended,shaky,grip,mixed}
}
const current=check(B13),proposed=check(best.model)
const report={seed,generations,width,level,radius,minStep,gains,validationSeed,
  current:{loss:first.score,...current},proposed:{loss:best.score,model:{...best.model,name:'B13-trial'},...proposed}}
writeFileSync(env.OUT??'artifacts/B13-nearby-check.json',JSON.stringify(report,null,2)+'\n')
for(const r of [report.current,report.proposed]){
  console.log('Loss',r.loss.toFixed(5),'check',r.checkLoss.toFixed(5),
    'clean',r.original.clean,r.extended.clean,r.shaky.clean,'mixed',r.mixed.cleared,r.mixed.any,
    'grip',r.grip.over10,'angle',r.arc.angle.toFixed(3),'correction',r.correction.min.toFixed(3))
}
