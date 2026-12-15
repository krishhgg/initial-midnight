import { mix, wrap } from './math'
import { eastPortal, westPortal, railHead, railZ } from './valley'

// Distance along the alignment. The passing train, its sound, the contact
// wire and the sleepers use the same chainage including the hidden approach.
const tunnel=158
const arc=new Float64Array(eastPortal-westPortal+1+2*tunnel)
for(let i=1;i<arc.length;i++){
  const x=westPortal-tunnel+i
  arc[i]=arc[i-1]+Math.hypot(1,railZ(x)-railZ(x-1))
}
export const viaductLength=arc[arc.length-1-tunnel]-arc[tunnel]
export function railAt(s:number,offset=0){
  const chain=s+arc[tunnel]
  let l=0,r=arc.length-1
  while(r>l+1){
    const j=l+r>>1
    if(arc[j]<=chain)l=j
    else r=j
  }
  const x=westPortal-tunnel+l+(chain-arc[l])/(arc[r]-arc[l])
  const a=Math.atan2(1,railZ(x-.5)-railZ(x+.5))
  return {x:x+offset*Math.cos(a),z:railZ(x)+offset*Math.sin(a),y:railHead,a,s}
}
export const coaches=5, coachLength=20.14
export function service(t:number){
  const speed=25.47
  const elapsed=(viaductLength+coaches*coachLength+72)/speed+6
  const tick=wrap(t+26.2,elapsed*2)
  const sign=tick<elapsed?1:-1
  const d=(tick%elapsed)*speed-28
  const s=sign===1?d:viaductLength-d
  return {s,sign,speed:speed*sign}
}
export function trainAt(t:number,index:number){
  const {s,sign,speed}=service(t)
  const center=s-index*coachLength*sign
  const p=railAt(center-6.68),q=railAt(center+6.68)
  const reverse=(index===coaches-1)!==(sign<0)
  const a=Math.atan2(q.x-p.x,p.z-q.z)+(reverse?Math.PI:0)
  return {x:mix(p.x,q.x,.5),z:mix(p.z,q.z,.5),y:railHead,s:center,speed,a}
}
