import {mix} from '../sim/math'
import {Geometry,type Surface,type World} from './mesh'

type Corner={x:number,z:number,u:number,v:number}
type Side=(p:Corner)=>number
type Floor=NonNullable<World['ground']>
function clip(corners:Corner[],edge:Side){
  let a=corners.at(-1)
  if(!a)return []
  let left=edge(a)
  const points:Corner[]=[]
  for(const b of corners){
    const right=edge(b)
    if((left>0&&right<0)||(left<0&&right>0)){
      const f=left/(left-right)
      points.push({x:mix(a.x,b.x,f),z:mix(a.z,b.z,f),u:mix(a.u,b.u,f),v:mix(a.v,b.v,f)})
    }
    if(right>=0)points.push(b)
    a=b;left=right
  }
  return points
}

// A decal spanning a ridge can sink into the ground even if all four
// corners touch it. Cut each polygon where the ground changes gradient.
// This helper is for the regular three-metre terrain cells inside town
// and on the passes, before the horizon grid widens.
export function drape(o:Geometry,ground:Floor,corners:Corner[],paint:Surface,lift:number){
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
  for(const p of corners){
    minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x)
    minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z)
  }
  function push(pts:Corner[]){
    if(pts.length<3)return
    const i=o.n
    for(const p of pts){
      const g=ground(p.x,p.z)!
      o.vertex([p.x,g.y+lift,p.z],[-g.dx,1,-g.dz],paint,p.u,p.v)
    }
    for(let k=2;k<pts.length;k++)o.tri(i,i+k-1,i+k)
  }
  for(let x=Math.floor(minX/3)*3;x<maxX;x+=3){
    const band=clip(clip(corners,p=>p.x-x),p=>x+3-p.x)
    for(let z=Math.floor(minZ/3)*3;z<maxZ;z+=3){
      const cell=clip(clip(band,p=>p.z-z),p=>z+3-p.z)
      if(cell.length<3)continue
      push(clip(cell,p=>(p.x-x)-(p.z-z)))
      push(clip(cell,p=>(p.z-z)-(p.x-x)))
    }
  }
}
