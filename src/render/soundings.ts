import { waterLine } from '../sim/roads'
import { type World } from './mesh'
import { random,TAU } from '../sim/math'

// The four channels store water depth, distance from the bank and either
// current velocity in the gorge or clearance above the lake and inlet.
export const sheet=2048
export const basins=[
  {x:-2240,z:704,w:2048,h:656,pitch:2.375,u:0,v:0},
  {x:1152,z:-2000,w:1152,h:1392,pitch:2,u:0,v:656},
  {x:-784,z:-688,w:384,h:2720,pitch:.5,u:1152,v:656},
  {x:51.25,z:-245,w:128,h:640,pitch:.875,u:1920,v:656},
]
export function chartIndex(n:number,i:number,j:number){
  const t=basins[n]
  if(i<0||i>=t.w||j<0||j>=t.h)return -1
  const cut=j>=1392
  return 4*(t.u+i+(cut?t.w:0)+sheet*(t.v+j-(cut?1392:0)))
}
export function locate(x:number,z:number){
  const n=z>=704?0:x>1100?1:x>0?3:2
  const t=basins[n]
  return chartIndex(n,Math.floor((x-t.x)/t.pitch),Math.floor((z-t.z)/t.pitch))
}
export function depthOnly(b:Uint8Array){
  const n=b.length>>>2,out=new Uint8Array(n)
  for(let i=0;i<n;i++)out[i]=b[i<<2]
  return out
}
export function depthAt(b:Uint8Array,x:number,z:number){
  const k=locate(x,z)
  if(k<0)return 0
  return (b.length===sheet*sheet?b[k>>>2]:b[k])/20
}
export function clearance(b:Uint8Array,x:number,z:number){
  const k=locate(x,z)
  if(k<0||x<1100&&z<704)return -100
  return waterLine+b[k+2]*.5
}

export function moor(world:World,b:Uint8Array){
  // Preserve the alignment of boats tied to the marina. Move free buoys
  // and anchored craft onto the closest open water with space to swing.
  const rng=random(50241)
  const moorings:{x:number,z:number,r:number}[]=[]
  let shifted=0
  for(const o of world.objects){
    if(o.data[0]!==16)continue
    const m=o.matrix.elements
    const r=o.mesh==='buoy'?.83:5.347*Math.hypot(m[8],m[10])
    const open=(x:number,z:number)=>{
      if(x>2024&&Math.abs(z+397)<34)return false
      if(x>1382-r&&x<1602+r&&z>1053-r&&z<1121+r||x>1897-r&&x<1946+r&&z>665-r&&z<869+r)return false
      if(moorings.some(a=>(x-a.x)**2+(z-a.z)**2<(a.r+r+1.18)**2))return false
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        const a=x+.953*(m[0]*i+4*m[8]*j)
        const c=z+.953*(m[2]*i+4*m[10]*j)
        const q=locate(a,c)
        if(q<0||b[q]<(r<1?7:21)||b[q+2]>.1)return false
      }
      return true
    }
    let x=m[12],z=m[14]
    if(!open(x,z)){
      const a=rng()*TAU
      for(let j=1;j<=600;j++){
        const distance=4.18*Math.sqrt(j)
        x=m[12]+Math.cos(a+j*2.399963)*distance
        z=m[14]+Math.sin(a+j*2.399963)*distance
        if(open(x,z))break
      }
      if(!open(x,z)){
        // A distant proposal can be completely landlocked by a peninsula.
        for(let j=0;j<600;j++){
          x=-427+rng()*972
          z=1009+171*rng()
          if(open(x,z))break
        }
      }
      if(!open(x,z))throw Error('No clear mooring for '+o.mesh)
      o.sphere.center.x+=x-m[12]
      o.sphere.center.z+=z-m[14]
      m[12]=x;m[14]=z
      shifted++
    }
    moorings.push({x,z,r})
  }
  return {moorings,shifted}
}
