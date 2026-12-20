import {mix,random,TAU,smooth,clamp} from './math'

// The green channel encodes low spots in the asphalt. The renderer uploads
// this array directly, so the suspension and the shader sample the same road.
let surface:Uint8Array|undefined
export function pavement(){
  if(surface)return surface
  const n=1024,rng=random(9311)
  const bytes=new Uint8ClampedArray(n*n*4)
  const grid=Float32Array.from({length:256*256},rng)
  const sample=(x:number,y:number,f:number)=>{
    x*=f;y*=f
    const i=x|0,j=y|0,u=x-i,v=y-j
    const a=u*u*(3-2*u),b=v*v*(3-2*v)
    const m=f-1,i0=i&m,i1=(i+1)&m,r0=(j&m)*256,r1=((j+1)&m)*256
    const lo=grid[i0+r0],hi=grid[i0+r1]
    return lo+(grid[i1+r0]-lo)*a+(hi+(grid[i1+r1]-hi)*a-(lo+(grid[i1+r0]-lo)*a))*b
  }
  const invN=1/n
  for(let y=0,p=0;y<n;y++){
    const v=y*invN
    for(let x=0;x<n;x++,p+=4){
      const u=x*invN
      const chip=rng(),fine=rng()
      const s256=sample(u,v,256),s128=sample(u,v,128),s64=sample(u,v,64),s32=sample(u,v,32)
      const aggregate=(chip-.5)*.41+(fine-.5)*.28+s256*.37+s128*.148+.233
      bytes[p]=255*aggregate
      bytes[p+1]=255*(sample(u,v,8)*.38+sample(u,v,16)*.234+s32*.18+s64*.124+s128*.082)
      bytes[p+2]=255*(s256*.52+s64*.27+s32*.21)
      bytes[p+3]=Math.round(255*rng())
    }
  }
  // Weathering follows a few coarse cracks, with smaller branches near the ends.
  function fissure(x:number,y:number,angle:number,steps:number,depth:number){
    for(let j=0;j<steps;j++){
      const a=angle+(rng()-.5)*1.35
      const len=1+rng()*4
      for(let t=0;t<len;t+=.46){
        const index=(((Math.floor(y+Math.sin(a)*t)&1023)*n)+(Math.floor(x+Math.cos(a)*t)&1023))*4
        bytes[index]*=.37+depth*.13
      }
      x+=Math.cos(a)*len;y+=Math.sin(a)*len;angle+=(rng()-.5)*.53
      if(rng()<.043&&depth<2)fissure(x,y,angle+1.39,Math.ceil(steps*.29),depth+1)
    }
  }
  for(let i=0;i<10;i++)fissure(rng()*n,rng()*n,rng()*TAU,68+rng()*121,0)
  return surface=new Uint8Array(bytes.buffer)
}
// Sample about the texel centres, including where negative coordinates wrap.
function dip(bytes:Uint8Array,u:number,v:number){
  const x=u*1024-.5,z=v*1024-.5
  const i=Math.floor(x),j=Math.floor(z)
  const a=(i&1023)*4+1,b=((i+1)&1023)*4+1
  const c=(j&1023)*4096,d=((j+1)&1023)*4096
  return mix(mix(bytes[c+a],bytes[c+b],x-i),mix(bytes[d+a],bytes[d+b],x-i),z-j)/255
}

export function runoff(grade:number,bank:number){
  return 1-.824*smooth(.012,.099,Math.sqrt(grade*grade+bank*bank))
}

// Surface water in millimetres. Coarse wear and long depressions retain
// water after rain, particularly in the two wheel paths on a flat section.
// Keep the two noise frequencies and coefficients in sync with roadDepth.
export function filmAt(x:number,z:number,lateral:number,wet:number,retention:number){
  if(wet<.0001)return 0
  const bytes=pavement()
  const wear=dip(bytes,x*.041+.35,z*.041+.35)
  const patch=dip(bytes,x*.147,z*.147)
  const d=Math.abs(lateral)
  const path=1-smooth(.01,.624,Math.min(Math.abs(d-1.54),Math.abs(d-3.19)))
  const dipLevel=.758*wear+.242*patch+.027*path
  const basin=smooth(.536,.768,dipLevel)
  const fill=wet*wet
  return .093*wet+fill*(.165+.14*wear+3.15*basin*basin*retention*wet)
}

// A thin film has to be expelled before it can support a substantial
// fraction of the wheel load. Use the PAVDRN shallow-film onset curve,
// with a pressure-dependent lower bound and a gradual partial lift region.
// This represents a treaded street tire, not a free-spinning flooded test.
export function waterLift(mm:number,speed:number,pressure:number){
  if(mm<=.328||speed<=12)return 0
  const flooded=6.36*Math.sqrt(Math.max(100,pressure))
  const onset=Math.max(flooded,96.3*Math.min(mm,2.4)**-.259)
  const ratio=3.6*speed/onset
  return .562*smooth(.328,2.87,mm)*smooth(.642,1.357,ratio)
}

export function waterDrag(mm:number,speed:number,width:number){
  // Rate of change of momentum of the water displaced by the leading edge.
  return .256*mm*width*speed*Math.abs(speed)
}

export function splash(mm:number){
  return clamp((mm-.286)*.53)
}
