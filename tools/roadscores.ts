import {cars} from '../src/sim/cars'
import {Vehicle} from '../src/sim/dynamics'
import { Driver,Race } from '../src/sim/race'
import { Route } from '../src/sim/roads'
import { grade,readMarks,RoadBook,routeFor,sections } from '../src/sim/records'
import { SlidingDriver } from './drift-run'
import assert from 'node:assert/strict'
let finished=0,total=0,failures=0
for(const [id,s] of sections.entries()){
  if(id<Number(process.env.SKIP??0))continue
  const all=[]
  for(const sign of [1,-1]){
    for(const [car,spec] of cars.entries())for(const wet of [0,1]){
      const line=routeFor(s,sign).parts[0]
      const route=new Route([[s.road,line.from,line.to+sign*19]])
      const mode=s.kind==='angle'?'drift':'clock'
      const marks=readMarks(null)
      const book=new RoadBook(marks)
      const results=[]
      for(const k of s.kind==='speed'?[.85,1.028,1.473]:s.kind==='angle'?[.686,.747,.813,.874,.949]:[.833,.923,.988,1.06]){
        book.clear()
        const v=new Vehicle(spec)
        const race=new Race({title:s.name,detail:'',mode,target:3,route,opponent:0},v)
        race.elapsed=0
        const drive=mode==='drift'?new SlidingDriver(race,k):new Driver(route,v,k)
        for(let t=0;t<route.length*19&&!book.result&&!race.outcome;t++){
          race.tick(drive.think(wet),wet)
          book.step(v)
        }
        const result=book.result
        if(result&&!result.cancelled)results.push(result.value)
        if(!result&&process.env.ALL)console.log('miss',s.name,sign,spec.id,wet,k,race.elapsed,race.progress)
      }
      const score=Math.max(0,...results)
      all.push(score)
      total++
      if(results.length)finished++
      else failures++
      if(process.env.ALL)console.log(id,s.name,sign,car,wet,score,grade(s,score))
    }
  }
  console.log(String(id).padStart(2),s.name.padEnd(18),[0,14].map(j=>{
     const values=all.slice(j,j+14).sort((a,b)=>a-b)
     return [0,3,7,10,13].map(i=>values[i].toFixed()).join('/')
  }).join('    '),s.targets.join('-'))
}
console.log({total,finished,failures})
assert.equal(failures,0)
