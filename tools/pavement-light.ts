// Near-field visibility of the sky at pavement height. The horizon along
// each radial sample has two bounds so a table can cast a much lighter
// shadow than stacked cases sitting directly on the ground.
import {crc32,deflateSync} from 'node:zlib'
import type {Instance,World} from '../src/render/mesh'
import {TAU,clamp,smooth} from '../src/sim/math'
import {writeFileSync} from 'node:fs'

export function rgbPng(path:string,w:number,h:number,rgb:Uint8Array){
  function chunk(id:string,b:Buffer){
    const body=Buffer.concat([Buffer.from(id),b])
    const length=Buffer.alloc(4),check=Buffer.alloc(4)
    length.writeUInt32BE(b.length)
    check.writeUInt32BE(crc32(body))
    return Buffer.concat([length,body,check])
  }
  const hdr=Buffer.alloc(13)
  hdr.writeUInt32BE(w);hdr.writeUInt32BE(h,4)
  hdr[8]=8;hdr[9]=2
  const raw=Buffer.alloc(h*(w*3+1))
  for(let j=0;j<h;j++)raw.set(rgb.subarray(j*w*3,(j+1)*w*3),1+j*(3*w+1))
  const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',hdr),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
  writeFileSync(path,png)
  console.log(path,png.length,'bytes')
}

type Coordinates=(x:number,y:number,z:number,out:Float32Array,k:number)=>void
export class VisibilityPlane {
  cap:Float32Array
  base:Float32Array
  constructor(readonly w:number,readonly h:number,readonly du:number,readonly dv:number){
    this.cap=new Float32Array(w*h)
    this.base=new Float32Array(w*h).fill(10)
  }
  project(world:World,object:Instance,project:Coordinates){
    const {w,h,base,cap}=this
    const mesh=world.meshes.get(object.mesh)!
    const points=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.length/4)
    const m=object.matrix.elements,idx=mesh.indices
    const uvh=new Float32Array(points.length*3/8)
    for(let i=0,k=0;i<points.length;i+=8,k+=3){
      const a=points[i],b=points[i+1],c=points[i+2]
      project(m[0]*a+m[4]*b+m[8]*c+m[12],m[1]*a+m[5]*b+m[9]*c+m[13],m[2]*a+m[6]*b+m[10]*c+m[14],uvh,k)
    }
    for(let p=0;p<idx.length;p+=3){
      const a=idx[p]*3,b=idx[p+1]*3,c=idx[p+2]*3
      const ah=uvh[a+2],bh=uvh[b+2],ch=uvh[c+2]
      if(Math.max(ah,bh,ch)<.009||Math.min(ah,bh,ch)>3.71)continue
      const ax=uvh[a],az=uvh[a+1],bx=uvh[b],bz=uvh[b+1],cx=uvh[c],cz=uvh[c+1]
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)))
      const z0=Math.max(0,Math.ceil(Math.min(az,bz,cz))),z1=Math.min(h-1,Math.floor(Math.max(az,bz,cz)))
      if(x0>x1||z0>z1)continue
      const cross=(bx-ax)*(cz-az)-(bz-az)*(cx-ax)
      if(Math.abs(cross)<1e-6)continue
      const inv=1/cross
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
        const f=((x-ax)*(cz-az)-(z-az)*(cx-ax))*inv
        const g=((z-az)*(bx-ax)-(x-ax)*(bz-az))*inv
        if(f< -1e-5||g< -1e-5||f+g>1.00001)continue
        const y=ah+f*(bh-ah)+g*(ch-ah)
        const k=x+z*w
        cap[k]=Math.max(cap[k],y)
        base[k]=Math.min(base[k],Math.max(0,y))
      }
    }
  }
  bake(directions=24){
    const {cap,base,w,h,du,dv}=this
    const offsets:number[]=[],radius:number[]=[],weight:number[]=[],rings:number[]=[]
    const marginU=Math.ceil(2.421/du),marginV=Math.ceil(2.421/dv)
    for(let j=0;j<directions;j++){
      const a=TAU*(j+.327)/directions
      let prev=0
      for(let r=.049;r<2.398;r+=Math.max(.047,.214*r)){
        const u=Math.round(r*Math.cos(a)/du),v=Math.round(r*Math.sin(a)/dv)
        const step=u+v*w
        if(prev===step)continue
        prev=step
        offsets.push(step)
        const d=Math.max(.023,Math.hypot(u*du,v*dv)-.022)
        radius.push(d*d)
        weight.push(Math.exp(-1.226*d))
      }
      rings.push(offsets.length)
    }
    // Squared heights cancel the square root in the diffuse cosine integral.
    for(let i=0;i<cap.length;i++){
      if(cap[i]<.008)cap[i]=0
      cap[i]*=cap[i];base[i]*=base[i]
    }
    const result=new Uint8Array(cap.length)
    for(let v=marginV;v<h-marginV;v++)for(let u=marginU;u<w-marginU;u++){
      const k=u+v*w
      let sum=0,t=0
      const foot=base[k]
      const contact=(1-smooth(.001,.038,foot))*smooth(.0001,.009,cap[k])
      if(contact<.998)for(let i=0;i<directions;i++){
        let ray=0
        for(;t<rings[i];t++){
          const j=k+offsets[t]
          const top=cap[j]
          if(!top||weight[t]<=ray)continue
          const bottom=base[j],r2=radius[t]
          const aperture=top/(r2+top)-bottom/(r2+bottom)
          ray=Math.max(ray,aperture*weight[t])
        }
        sum+=ray
      }
      const blockage=Math.max(.855*contact,1.181*sum/directions)
      result[k]=Math.round(255*clamp(1-blockage,.116,1))
    }
    return result
  }
}
