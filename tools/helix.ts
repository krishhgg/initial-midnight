import {helix,quay,court,shiosai,docks,nearest,elevation,networkLength} from '../src/sim/roads'
import {distance} from '../src/sim/math'
const fmt=(...ns:number[])=>ns.map(n=>n.toFixed(2).padStart(7)).join(' ')
console.log('metres',networkLength)
for(const r of [quay,helix,court]){
  console.log(r.id,'length',r.length,'max grade',Math.max(...r.points.map(p=>Math.abs(p.slope))),'minimum radius',1/Math.max(...r.points.map(p=>Math.abs(p.bend))))
  for(const q of [helix,shiosai,docks,quay,court]){
    let last=-500
    for(let i=0;i<r.points.length-1;i++){
      if(r===q&&i<45)continue
      const p=r.points[i],other=q.project(p.x,p.z,0,r===q?i-40:q.points.length-1)
      if(other.d>1.5||p.s-last<32)continue
      last=p.s
      console.log(' cross',q.id,fmt(p.s,other.s,p.x,p.z,p.y,other.y,p.y-other.y))
    }
  }
  let jump=0,below=100,switches=0,minGap=99
  for(let i=0;i<r.points.length;i++){
    const p=r.points[i]
    if(r===helix&&process.env.VERBOSE&&i%10===0)console.log(fmt(p.s,p.x,p.z,p.y,p.slope*100,1/p.bend,elevation(p.x,p.z)))
    if(i>32&&r===helix){
      const other=r.project(p.x,p.z,0,i-29)
      if(other.edge<8.4)minGap=Math.min(minGap,Math.abs(p.y-other.y))
    }
    for(const bias of [-1,-.61,0,.61,1]){
      const point=r.at(p.s,bias*(r.width/2+.86))
      const g=nearest(point.x,point.z,undefined,p.y)
      below=Math.min(below,point.y-elevation(point.x,point.z))
      if(!g||g.road!==r){switches++;continue}
      jump=Math.max(jump,Math.abs(g.y-point.y))
    }
  }
  console.log('err H, road, closest deck',fmt(jump,below,minGap),'other',switches)
}
