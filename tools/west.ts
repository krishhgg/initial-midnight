import {roads,networkLength,nearest, elevation} from '../src/sim/roads'
console.log(networkLength)
for(const road of roads.slice(14)){
 let worst=0,d=0,where=0
 const intercepts=[]
 let near=false
 let close=false
 for(const p of road.points){
   const hit=nearest(p.x,p.z,road)
   const dy=hit&&hit.edge<1?Math.abs(p.y-hit.y):0
   if(dy>d){d=dy;where=p.s}
   if(hit&&hit.edge<12){
     if(!near)intercepts.push([p.s.toFixed(1),hit.road.id,hit.s.toFixed(1)])
     near=true
   }else near=false
   worst=Math.max(Math.abs(p.slope),worst)
   const u=p.x+1610
   if(Math.abs(p.z-(130-.523*u+.00022*u*u-42*Math.sin(.006*u)))<10){
     if(!close)intercepts.push([Math.round(p.s),'RAIL',...[p.x,p.z,p.y].map(Math.round)])
     close=true
   }else close=false
 }
 console.log(road.id,road.length,{worst,d,where},intercepts)
 console.log(Array.from({length:Math.ceil(road.length/110)},(_,i)=>{
  const p=road.at(110*i)
  return (i*110)+'~'+[p.x,p.z,p.y].map(Math.round).join(',')
 }).join(' '))
}
for(let x=-2440;x<=-1080;x+=50){
 const u=x+1610,z=130-.523*u+.00022*u*u-42*Math.sin(.006*u)
 console.log(x,Math.round(z),Math.round(elevation(x,z)))
}
