import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {grid,roadRun} from './drivers'
import {timings} from './pressure'
import {summarize,variedLines} from './validation'
import {evaluate} from './fitness'
import type {Handling} from '../../src/sim/handling'

const parent=JSON.parse(readFileSync(process.argv[2],'utf8'))
const base:Handling=parent.best.model
const {env}=process
const test=(n:number)=>({...base,supportGain:n})
function controller(m:Handling,assist:number,i:number){
  const runs=[true,false].flatMap(keys=>grid(m,keys,{...timings[i],assist}).runs)
  return summarize(runs)
}
function variations(m:Handling,seed:number,assist:number){
  return summarize(variedLines(seed).filter(t=>t.assist===assist).map(t=>({...t,...roadRun(t,m)})))
}
function panel(n:number){
  const m=test(n),school=controller(m,.57,0),mixed=variations(m,38173,.57)
  const score=[school,mixed].reduce((s,r)=>s+r.hard*4+r.any*1.5+r.spin*7+r.total-r.cleared+
    Math.max(0,31-r.angle)+Math.max(0,1.4-r.drift),0)
  console.log(n,score.toFixed(2),school.cleared,school.any,school.angle.toFixed(1),mixed.cleared,mixed.any)
  return {n,score,school,mixed}
}
const runs=(env.REFINE?[1,1.125,1.25]:[0,.25,.5,.75,1]).map(panel)
const best=()=>runs.reduce((a,b)=>b.score<a.score?b:a)
for(const distance of env.REFINE?[]:[.125,.0625,.03125,.015625]){
  const x=best().n
  for(const n of [x-distance,x+distance]){
    if(n<=0||n>1||runs.some(t=>t.n===n))continue
    runs.push(panel(n))
  }
}
const gain=best().n
const selected=test(gain)
const validation=(env.REFINE?runs.map(r=>test(r.n)):[base,selected]).map(m=>{
  // Hold these different timings and mixed setups back until selection.
  const check=[.57,.9].map(assist=>({
    assist,shifted:timings.slice(1).map((_,i)=>controller(m,assist,i+1)),
    varied:[718371,351385,478426].map(seed=>variations(m,seed,assist)),
  }))
  const train=evaluate(m,{level:15}).score
  const other=evaluate(m,{level:15,validate:true}).score
  console.log('Validation',m.supportGain??0,train.toFixed(4),other.toFixed(4))
  for(const part of check){
    const stats=(results:ReturnType<typeof summarize>[])=>results.reduce((a,r)=>[a[0]+r.total,
      a[1]+r.cleared,a[2]+r.any,a[3]+r.hard],[0,0,0,0])
    console.log(part.assist,stats(part.shifted),stats(part.varied))
  }
  const init=m.supportGain??0
  const sum=check.flatMap(a=>[...a.shifted,...a.varied]).reduce((p,r)=>
    p+4*r.hard+1.5*r.any+7*r.spin+(r.total-r.cleared),0)
  return {init,check,train,other,sum}
})
const chosen=env.REFINE?test(validation.reduce((a,b)=>b.sum<a.sum?b:a).init):selected
assert.ok((chosen.supportGain??0)<=1.25)
mkdirSync('artifacts',{recursive:true})
writeFileSync(env.OUT??'artifacts/assist.json',JSON.stringify({runs,validation,best:{model:chosen}},null,2)+'\n')
