import type {MeshData} from '../src/render/mesh'
import {trades} from '../src/sim/market'

// Project only the solids in front of the lettering onto each fascia.
// The centre 76% of its height contains the Japanese name and subtitle.
export function blockedLetters(mesh:MeshData,i:number,viewSlope=0){
  const bytes=mesh.vertices,coords=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4)
  const indices=mesh.indices
  const sign:number[]=[]
  for(let j=0;j<bytes.length;j+=32){
    if(bytes[j+19]!==234)continue
    const u=1024*coords[j/4+6]-(i%2)*512,v=1024*coords[j/4+7]-Math.floor(i/2)*128
    if(u>=3&&u<=419&&v>=2&&v<=78)sign.push(j/4)
  }
  if(sign.length!==4)throw Error(mesh.name+' expected a single fascia for '+trades[i])
  const x0=Math.min(...sign.map(n=>coords[n])),x1=Math.max(...sign.map(n=>coords[n]))
  const y0=Math.min(...sign.map(n=>coords[n+1])),y1=Math.max(...sign.map(n=>coords[n+1]))
  const depth=coords[sign[0]+2]
  const w=127,h=19
  const cover=new Uint8Array(w*h)
  const sx=w/(x1-x0)/.94,sy=h/(y1-y0)/.76
  const left=x0+.03*(x1-x0),bottom=y0+.12*(y1-y0)
  const X=(a:number)=>sx*(coords[a]-left)
  const Y=(a:number)=>sy*(coords[a+1]+(coords[a+2]-depth)*viewSlope-bottom)
  for(let n=0;n<indices.length;n+=3){
    const a=indices[n]*8,b=indices[n+1]*8,d=indices[n+2]*8
    if(Math.max(coords[a+2],coords[b+2],coords[d+2])<depth+.001)continue
    const x=X(a),u=X(b),s=X(d),y=Y(a),v=Y(b),t=Y(d)
    const ax=Math.max(0,Math.floor(Math.min(x,u,s))),ay=Math.max(0,Math.floor(Math.min(y,v,t)))
    const bx=Math.min(w-1,Math.floor(Math.max(x,u,s))),by=Math.min(h-1,Math.floor(Math.max(y,v,t)))
    if(ax>bx||ay>by)continue
    const den=(u-x)*(t-y)-(s-x)*(v-y)
    if(Math.abs(den)<1e-6)continue
    for(let j=ay;j<=by;j++)for(let k=ax;k<=bx;k++){
      const p=k+.5-x,q=j+.5-y
      const rb=((t-y)*p-(s-x)*q)/den,rd=((u-x)*q-(v-y)*p)/den
      if(rb<0||rd<0||rb+rd>1)continue
      if((1-rb-rd)*coords[a+2]+rb*coords[b+2]+rd*coords[d+2]>depth+.001)cover[j*w+k]=1
    }
  }
  return cover.reduce((a,b)=>a+b,0)/cover.length
}
