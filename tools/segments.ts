import {roads,junction} from '../src/sim/roads'
for(const r of roads){
  if(r.length<514)continue
  const turns:number[]=[],intersections:number[]=[],straight:number[][]=[]
  let last=0
  for(let s=0;s<r.length;s+=1){
    const p=r.at(s)
    if(Math.abs(p.bend)>.019&&s-(turns.at(-1)??-51)>58)turns.push(s)
    if(junction(p,r,.1)&&s-(intersections.at(-1)??-51)>33)intersections.push(s)
    if(Math.abs(p.bend)>.006||r.length-s<=1){
      if(s-last>103)straight.push([last,s])
      last=s
    }
  }
  console.log(r.id,Math.round(r.length),'cross',intersections.join(' '),'bends',turns.join(' '),'fast',straight.map(a=>a.join('-')).join(' '))
}
