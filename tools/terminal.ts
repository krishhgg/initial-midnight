import {lots,stores,frame,obstruction,gangways,overlap,piers,tanks,bayLanes} from '../src/sim/terminal'
import type {Box} from '../src/sim/station'
import {elevation} from '../src/sim/roads'
function why(i:number,n:number,x:number,z:number,t:number){
  const {pad}=frame(x,z,t)
  const a=pad(0,.15,65.43,33.1)
  const b=pad(0,9.35,68,52.5)
  const other=gangways.findIndex((p,k)=>i!==k&&overlap(b,p,1.91))
  return obstruction(a,stores[i].roof)??obstruction(b,5.3)??(other>=0?'adjacent '+other:undefined)
}
for(const [i,[n,x,z,t]] of lots.entries()){
  const problem=why(i,n,x,z,t)
  const corner=stores[i].pad(0,.15,65.43,33.1)
  let high=0
  for(let x=corner[0];x<corner[2];x+=2)for(let z=corner[1];z<corner[3];z+=2)high=Math.max(high,elevation(x,z))
  const alternatives=[]
  if(problem)for(let dx=-32;dx<=32;dx+=2)for(let dz=-32;dz<=32;dz+=2){
    if(!why(i,n,x+dx,z+dz,t))alternatives.push([x+dx,z+dz,Math.hypot(dx,dz)])
  }
  console.log(i,lots[i],problem??'✓',+high.toFixed(2),alternatives.sort((a,b)=>a[2]-b[2]).slice(0,3).map(p=>p.slice(0,2)))
}
for(const [x,z] of tanks)console.log('tank',x,z,obstruction(frame(x,z).pad(0,0,19.67,19.67),17))
console.log('cars',bayLanes.reduce((n,lot)=>n+lot.cars.length,0))

import {fixtures,heldAreas,staging} from '../src/sim/terminal'
for(const [i,p] of fixtures.entries()){
  function problem(a:Box){
    const k=heldAreas.findIndex(r=>overlap(a,r))
    if(k>=0)return k+' '+heldAreas[k].map(t=>t.toFixed(1)).join(',')
    const other=fixtures.findIndex((f,j)=>j!==i&&overlap(a,f.area,.535))
    if(other>=0)return 'fixture'+other
    const bad=obstruction(a,p.h)
    if(bad!=='motor club')return bad
  }
  if(!problem(p.area))continue
  const choices=[]
  for(let k=-10;k<=10;k++)for(let j=-10;j<=10;j++){
    const a=frame(p.x+k,p.z+j).pad(0,0,p.d,p.d)
    if(!problem(a))choices.push([p.x+k,p.z+j,Math.hypot(k,j)])
  }
  console.log('move',p.x,p.z,problem(p.area),choices.sort((a,b)=>a[2]-b[2]).slice(0,2).map(c=>c.slice(0,2)))
}
console.log('staged trailers',staging.length)
