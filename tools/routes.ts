import { karasu, momiji, nearest, roads, networkLength } from '../src/sim/roads'
console.log('Road length',networkLength,'metres')
for (const r of [karasu,momiji]){
  const bend=Math.max(...r.points.map(p=>Math.abs(p.bend)))
  const grade=Math.max(...r.points.map(p=>Math.abs(p.slope)))
  let closest=100,at=0
  for(const p of r.points){
    if(p.s>70&&p.s<r.length-70){
      const other=nearest(p.x,p.z,r)
      if(other&&other.d<closest){closest=other.d;at=p.s}
    }
    if(Math.abs(p.bend)>.056 || Math.abs(p.slope)>.092)console.log(Math.floor(p.s),Math.round(p.x),Math.round(p.z),p.slope.toFixed(3),p.bend.toFixed(4))
  }
  console.log(r.id,r.length,'min radius',1/bend,'max grade',grade,'closest',closest,'at',at)
  console.log(r.points.filter(p=>Math.abs(p.a+Math.PI/2)<.051).filter((_,i)=>i%9===0).map(p=>[p.s,p.x,p.z].map(Math.round).join(',')))
}
