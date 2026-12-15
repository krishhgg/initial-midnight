import {roads,elevation} from '../src/sim/roads'
for(const road of roads){
 if(road.urban)continue
 const stats=[0,0,0],raw:number[]=[]
 for(const p of road.points){
   const heights=[-1,1].map(d=>{
     const x=p.x+Math.cos(p.a)*d*26,z=p.z+Math.sin(p.a)*d*26
     return elevation(x,z,null)-p.y
   })
   stats[heights.filter(h=>h>4).length]++
   raw.push(...heights)
 }
 raw.sort((a,b)=>a-b)
 console.log(road.kind,'5 25 50 75 95 percentiles',...[.05,.25,.5,.75,.95].map(q=>raw[Math.floor(raw.length*q)].toFixed(1)),'uphill sides (0,1,2)',stats)
}
