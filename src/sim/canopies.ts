import {parkingShade} from './parking'
import {archShade} from './megane'
import {clamp,smooth} from './math'
import {shiosai,helix,type Road} from './roads'
import {onDeck} from './bay'

// Rasterise both floors of an overpass in plan view. Each pair encodes
// soffit height in half metres and signed distance from the drip edge.
// A four-metre apron outside the edge keeps the height filter continuous.
// The GPU reads exactly these bytes in the tyre, camera and weather passes.
const size=1024
const x0=1120,z0=-864
export const coverField=new Uint8Array(size*size*4)
function span(road:Road,width:number){
  const ramp=road===helix
  const r=width+4.5
  for(let i=1;i<road.points.length;i++){
    const p=road.points[i-1],q=road.points[i]
    if(ramp?(p.s<115||p.s>road.length-115):!onDeck(p.x,p.z))continue
    if(p.z<z0-17||p.x>x0+size+17)continue
    const layer=ramp&&p.s>1240?2:0
    const dx=q.x-p.x,dz=q.z-p.z,d2=dx*dx+dz*dz
    const left=Math.max(0,Math.floor(p.x-x0-r-3)),right=Math.min(size-1,Math.ceil(p.x-x0+r+3))
    const top=Math.max(0,Math.floor((p.z-z0-r-3)*.5)),bottom=Math.min(size-1,Math.ceil((p.z-z0+r+3)*.5))
    for(let j=top;j<=bottom;j++){
      const z=j*2+z0+1-p.z
      for(let k=left;k<=right;k++){
        const x=k+x0+.5-p.x
        const t=clamp((dx*x+dz*z)/d2)
        const dist=width+4-Math.sqrt((x-dx*t)**2+(z-dz*t)**2)
        if(dist<=0)continue
        const id=(j*size+k)*4+layer
        const wet=Math.round(dist*15)
        if(coverField[id+1]>=wet)continue
        coverField[id+1]=wet
        coverField[id]=Math.round(2*(p.y+t*(q.y-p.y)-.675))
      }
    }
  }
}
span(helix,7.22)
span(shiosai,9.65)

export function overhead(x:number,y:number,z:number){
  if(x<0)return archShade(x,y,z)
  if(x>1731&&x<1881&&z>477&&z<537)return parkingShade(x,y,z)
  const u=x-x0-.5,v=(z-z0)*.5-.5
  if(u<0||u>=size-1||v<0||v>=size-1)return 0
  const i=Math.floor(u),j=Math.floor(v)
  const k=(j*size+i)*4
  const a=u-i,b=v-j
  const sample=(id:number)=>{
    const lo=(1-a)*coverField[id]+a*coverField[id+4]
    const hi=(1-a)*coverField[id+4096]+a*coverField[id+4100]
    return (1-b)*lo+b*hi
  }
  let shade=0
  for(const layer of [k,k+2]){
    const edge=sample(layer+1)/15-4
    if(edge<=0)continue
    const h=sample(layer)*.5-y
    if(h<1.5)continue
    shade=Math.max(shade,smooth(0,5.5,edge)*smooth(1.5,4,h)*(.844-.519*smooth(5,36,h)))
  }
  return shade
}
