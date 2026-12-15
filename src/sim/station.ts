import { clamp, smooth } from './math'

// All dimensions below are the footprint in metres at the base of the curbs.
// Model placement, the radar and vehicle contacts use the same rectangles.
export const station={left:221,right:305,front:547.29,back:592,x:263,z:567.5,s:723}
export type Box=[number,number,number,number]
const {left,right,front,back}=station
export const islands:Box[]=[]
for(const x of [251,275])for(const z of [560,575])islands.push([x-5.3,z-1.04,x+5.3,z+1.04])
export const serviceIsles:Box[]=[...islands,[258,front,268,550.5],[226,583.5,245,back],[284,583.5,300,back]]
const limits:Box[]=[...serviceIsles,[left-12,front,left,back+8],[right,front,right+12,back+8],[left-4,back,right+4,back+14]]
export const inStation=(x:number,z:number,pad=0)=>x>=left-pad&&x<=right+pad&&z>=front-pad&&z<=back+pad
export const underCanopy=(x:number,z:number)=>x>=239.4&&x<=286.6&&z>=553.6&&z<=581.4
export const roofDepth=(x:number,z:number)=>smooth(0,3.5,Math.min(23.6-Math.abs(x-station.x),13.9-Math.abs(z-station.z)))
export function stationBoundary(x:number,z:number){
  if(!inStation(x,z,4.1))return null
  return boxContact(limits,x,z)
}
export function boxContact(limits:Box[],x:number,z:number){
  let clearance=Infinity,nx=0,nz=0
  for(const [a,b,c,d] of limits){
    const u=x-clamp(x,a,c),v=z-clamp(z,b,d)
    if(u===0&&v===0){
      // A wheel may be inside the curb immediately after a hard impact.
      const shortest=Math.min(x-a,c-x,z-b,d-z)
      if(-shortest>=clearance)continue
      clearance=-shortest
      nx=x-a===shortest?-1:c-x===shortest?1:0
      nz=nx===0?(z-b===shortest?-1:1):0
      continue
    }
    const sq=u*u+v*v
    if(clearance<0||sq>=clearance*clearance)continue
    clearance=Math.sqrt(sq)
    nx=u/clearance;nz=v/clearance
  }
  return {nx,nz,clearance}
}
