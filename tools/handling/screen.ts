import {readFileSync,writeFileSync} from 'node:fs'
import {arc} from './arc'
import {trim,correct} from './trim'
import {evaluate} from './fitness'
import {highway,holdSummary,mountainCases,standard,stress,variableTaps} from './validation'
import type {Handling} from '../../src/sim/handling'

type Search={seed:number,step:number,best:{model:Handling},elite:{model:Handling}[],finalists:{model:Handling}[]}
const seed=38173
const roots=process.argv.slice(2)
if(!roots.length)throw Error('Pass the paths to hill climb checkpoints')
function quick(m:Handling){
  const cases=mountainCases()
  const mountain=holdSummary(m,cases)
  const extended=holdSummary(m,cases.map(t=>({...t,duration:5})))
  const dry=arc({car:0,speed:18,wet:0,arc:29,keys:true},m)
  const pulse=trim({car:0,speed:18,wet:0,keys:true},m,correct)
  const pass=mountain.clean===84&&mountain.over10===84&&dry.rear>.61&&dry.spin<.43&&
    dry.angle>=20&&dry.angle<=28&&Math.abs(dry.departure)<1.1&&pulse.min>6&&pulse.finish>=18
  const train=evaluate(m,{level:15}).score
  const check=evaluate(m,{level:15,validate:true}).score
  return {pass,train,check,rank:train+check,clean:mountain.clean,extended:extended.clean,slip:dry.angle,
    force:dry.rear,spin:dry.spin,departure:dry.departure,trim:pulse.min,back:pulse.finish}
}
function full(m:Handling){
  const r=standard(m)
  const lines=stress(m,seed)
  const power=highway(m,seed)
  const variable=holdSummary(m,variableTaps(seed))
  return {school:r.school,shifted:r.shifted,mixed:lines.overall,highway:power,variable}
}
const screened=[]
for(const path of roots){
  const file=JSON.parse(readFileSync(path,'utf8')) as Search
  const options=[file.best,...file.elite.slice(1),...file.finalists.slice(-3)]
  const tested=new Set<string>()
  const selection=[]
  for(const [id,{model}] of options.entries()){
    if(tested.has(JSON.stringify(model)))continue
    tested.add(JSON.stringify(model))
    const r=quick(model)
    console.log(file.seed,file.step,id,r.pass?'ok':'review',r.clean,r.extended,r.trim.toFixed(1),
      r.back.toFixed(1),r.train.toFixed(3),r.check.toFixed(3))
    selection.push({seed:file.seed,step:file.step,id,model,...r})
  }
  // Always retain the training winner and also check the strongest
  // alternative that clears the basic grip and steering requirements.
  const next=selection.slice(1).filter(x=>x.pass).sort((a,b)=>a.rank-b.rank)[0]
  const finalists=[selection[0],...next?[next]:[]]
  for(const test of finalists){
    const r=full(test.model)
    console.log('Expanded',file.seed,test.id,'school',r.school.cleared,r.school.any,
      'timing',r.shifted.cleared,r.shifted.any,'setups',r.mixed.cleared,r.mixed.any,
      'fast',r.highway.over10,'holds',r.variable.clean)
    screened.push({...test,...r})
    writeFileSync(process.env.OUT??'artifacts/screen.json',JSON.stringify(screened,null,2)+'\n')
  }
}
