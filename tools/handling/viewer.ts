import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cars} from '../../src/sim/cars'
import {stepTime} from '../../src/sim/dynamics'
import candidate,{editions} from '../../src/sim/candidate'
import {heldRun} from './holdLine'
import type {Model} from './probes'

// Keep the plot tied to real controls. A trace ends before the first
// guardrail touch even if the race would let the driver continue.
function trace(model:Model,car:number,wet:number){
  const rows:number[][]=[]
  const result=heldRun({car,wet,bend:0,tap:.225,duration:3.5},model,false,(k,v,i)=>{
    if(k<0||v.touchedWall||k>0&&rows.length!==k)return
    rows.push([(k+1)*stepTime,i.steer,i.throttle,i.brake,i.handbrake,
      Math.abs(v.slip*180/Math.PI),v.kmh,v.yaw*180/Math.PI,
      Math.abs((v.tireFy[2]+v.tireFy[3])/(v.loads[2]+v.loads[3])),
      50*(Math.abs(v.longitudinalSlip[2])+Math.abs(v.longitudinalSlip[3])),
      v.road!.offset,v.steer*180/Math.PI,-v.slip*180/Math.PI,Math.abs(v.v),
      v.roll.x*180/Math.PI,100*(v.loads[0]+v.loads[1])/Math.max(1,v.loads.reduce((s,n)=>s+n)),v.rpm].map(x=>Number(x.toFixed(4))))
  })
  return {rows,touch:result.brush}
}
function series(car:number,wet:number,models:Model[]){
  const traces=models.map(model=>trace(model,car,wet))
  const common=Math.min(...traces.map(t=>t.rows.length))
  const first=traces[0].rows
  assert.ok(common>60)
  for(const t of traces){
    for(let k=0;k<Math.min(first.length,t.rows.length);k++)
      assert.deepEqual(t.rows[k].slice(0,5),first[k].slice(0,5))
  }
  return {car:cars[car].chassis,wet,traces}
}
const profiles=[undefined,...editions]
const names=profiles.map(m=>m?.name??'A')
const tests=cars.flatMap((_,i)=>[0,1].map(w=>series(i,w,profiles)))
const template=readFileSync('tools/handling/viewer.html','utf8')
  .replace('</script>',()=>readFileSync('tools/handling/viewer.js','utf8')+'\n</script>')
function page(inline:boolean){
  const picks=inline?[names.indexOf('B05'),names.indexOf(candidate.name)]:profiles.map((_,i)=>i)
  const data={inline,names:picks.map(j=>names[j]),tests:(inline?[tests[0]]:tests).map(t=>({...t,
    traces:picks.map(j=>({...t.traces[j],rows:t.traces[j].rows.filter((_,k)=>!inline||k%3===2)}))}))}
  return template.replace('/* DATA */null',()=>JSON.stringify(data)).replace('data-appearance="local"',
    inline?'data-appearance="inline"':'data-appearance="local"')
}
mkdirSync('release',{recursive:true})
mkdirSync('artifacts',{recursive:true})
writeFileSync('release/Compare.html',page(false))
writeFileSync('artifacts/compare-inline.html',page(true))
console.log('Handling viewer',names.join(' / '),tests.length,'tracks')
