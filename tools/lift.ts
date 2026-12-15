import { overUnkai,unkaiSpan } from '../src/sim/alpine'
import { wireAt,haulRadius,sheave,stanchions } from '../src/sim/ropeway'
import { elevation,nearest } from '../src/sim/roads'
import { cableHeight } from '../src/render/unkai'
for(let j=0;j<stanchions.length-1;j++){
  const p=sheave(j)
  const top=[Infinity,0,0,0]
  for(let k=0;k<=500;k++){
    const t=(stanchions[j][0]*(500-k)+stanchions[j+1][0]*k)/500
    for(const s of [-haulRadius,haulRadius]){
      const q=wireAt(t,s)
      let h=elevation(q.x,q.z)
      if(overUnkai(q.x,q.z))h=Math.max(h,unkaiSpan.y+cableHeight(q.x-unkaiSpan.x))
      const d=q.y-h
      if(d<top[0])top.splice(0,4,d,t,q.x,q.z)
    }
  }
  console.log(j,p.x.toFixed(),p.z.toFixed(),(p.y-elevation(p.x,p.z)).toFixed(),nearest(p.x,p.z)?.edge.toFixed(),top.map(q=>q.toFixed(2)).join(' '))
}
