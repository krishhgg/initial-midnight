import {roads,elevation,nearest} from '../src/sim/roads'
import {piers} from '../src/render/viaduct'
import {railAt} from '../src/sim/express'
import {onLot} from '../src/sim/parcels'

const cache=new Map<number,number>()
const height=(x:number,z:number)=>{
  const k=(x+3000)*8192+z
  if(!cache.has(k))cache.set(k,elevation(x,z))
  return cache.get(k)!
}
function at(x:number,z:number){
  const a=Math.floor(x/3)*3,b=Math.floor(z/3)*3
  const u=(x-a)/3,v=(z-b)/3
  return height(a,b)*(1-Math.max(u,v))+height(a+3,b+3)*Math.min(u,v)+(u>=v?(u-v)*height(a+3,b):(v-u)*height(a,b+3))
}
for(const r of roads){
 let worst=-100,where=0,bad=0,which=0,roadGap=0
 for(let s=0;s<r.length;s+=1.25){
   for(let i=-5;i<=5;i++){
     const p=r.at(s,i*r.width*.1)
     const gap=at(p.x,p.z)-p.y
     if(gap>worst){worst=gap;where=p.s;which=i}
     if(gap>0)bad++
     if(gap>.03&&process.env.TRACE)console.log(r.id,p.s.toFixed(1),i,gap.toFixed(3),onLot(p.x,p.z,5))
     const b=nearest(p.x,p.z,r)
     if(b&&b.edge<0)roadGap=Math.max(roadGap,Math.abs(p.y-b.y))
   }
 }
 console.log(r.id,'surface',worst.toFixed(3),where,which,bad,'max junction gap',roadGap.toFixed(2))
}
for(const s of piers()){
 const p=railAt(s)
 if((nearest(p.x,p.z)?.edge??99)<7)console.log('pier',p)
}
