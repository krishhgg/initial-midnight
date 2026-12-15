import {roads,nearest,elevation} from '../src/sim/roads'
import {distance} from '../src/sim/math'
const worst=new Map<string,number[]>()
const soil=new Map<string,number[]>()
const check=(pairs:Map<string,number[]>,id:string,err:number,s:number,x:number,z:number,h=0)=>{
  if(!pairs.has(id)||pairs.get(id)![0]<err)pairs.set(id,[err,s,x,z,h])
}
for(const r of roads){
  for(let s=0;s<r.length;s+=.88)for(const side of [-.5,-.28,0,.28,.5]){
    const p=r.at(s,r.width*side)
    const q=nearest(p.x,p.z,r)
    if(q&&q.edge<-.015)check(worst,r.id+' > '+q.road.id,Math.abs(p.y-q.y),s,p.x,p.z,p.y)
    const x=Math.floor(p.x/3)*3,z=Math.floor(p.z/3)*3
    const u=(p.x-x)/3,v=(p.z-z)/3
    const a=elevation(x,z),b=elevation(x+3,z),c=elevation(x,z+3),d=elevation(x+3,z+3)
    const h=a*(1-Math.max(u,v))+d*Math.min(u,v)+(u>=v?b:c)*Math.abs(u-v)
    if(p.y-h<.07)check(soil,r.id,h-p.y,s,p.x,p.z,p.y)
  }
}
for(const [id,stats] of worst)if(stats[0]>.025)console.log('joint',id,...stats.map(v=>+v.toFixed(3)))
for(const [id,stats] of soil)console.log('dirt',id,...stats.map(v=>+v.toFixed(3)))
