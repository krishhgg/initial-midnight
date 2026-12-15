import { gzipSync } from 'node:zlib'
import { readFileSync,writeFileSync } from 'node:fs'
import { World,library } from '../src/render/mesh'
import { place } from '../src/render/place'
import { terrain } from '../src/render/terrain'
import { streets } from '../src/render/streets'
import { riverX,riverY,waterLine } from '../src/sim/roads'
import {brookX,brookY,halfStream} from '../src/sim/brook'
import { basins,chartIndex,moor,sheet } from '../src/render/soundings'
import { clamp,mix,smooth } from '../src/sim/math'

Object.assign(globalThis,{window:{KASANE_MESH:readFileSync('public/kasane.mesh').toString('base64')}})
const world=new World(await library())
terrain(world);streets(world);place(world)
const output=new Uint8ClampedArray(sheet*sheet*4)
const mapped=/^(?:umiPlatform|umiParking|funayaBase|funaya\d|umiPier|mioWall|hill\/|island\d|aoIslet|quay|rock\d|basalt|crag|ledge|nankoSeaWall|nankoCoping|shio columns|shioNeedle|freight docks|islandLanding|parkLanding|parkPier|aoi_|pier|landings|lighthouse|dockCrane|stay\/)/
function rasterize(n:number){
  const chart=basins[n]
  const {x:west,z:north,w,h,pitch}=chart
  const bed=new Float32Array(w*h).fill(-112)
  const cap=new Float32Array(w*h).fill(-112)
  const level=Float32Array.from({length:h},(_,j)=>n===3?brookY(north+(j+.5)*pitch):n===2?riverY(north+(j+.5)*pitch):waterLine)
  for(const obj of world.objects){
    const name=obj.mesh
    if(!mapped.test(name))continue
    const {radius,center}=obj.sphere
    if(center.x+radius<west||center.x-radius>west+pitch*w||center.z+radius<north||center.z-radius>north+pitch*h)continue
    const m=obj.matrix.elements,mesh=world.meshes.get(name)!
    const points=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.length/4)
    const xyz=new Float32Array(points.length/8*3)
    for(let p=0,q=0;p<points.length;p+=8,q+=3){
      const x=points[p],y=points[p+1],z=points[p+2]
      xyz[q]=(m[0]*x+m[4]*y+m[8]*z+m[12]-west)/pitch-.5
      xyz[q+1]=m[1]*x+m[5]*y+m[9]*z+m[13]
      xyz[q+2]=(m[2]*x+m[6]*y+m[10]*z+m[14]-north)/pitch-.5
    }
    const solid=/^(?:umiPlatform|umiParking|mioWall|hill\/|island\d|aoIslet|rock|crag|basalt|quay|nankoSeaWall|freight docks)/.test(name)
    const idx=mesh.indices
    for(let p=0;p<idx.length;p+=3){
      const a=idx[p]*3,b=idx[p+1]*3,c=idx[p+2]*3
      const ax=xyz[a],az=xyz[a+2]
      const bx=xyz[b],bz=xyz[b+2]
      const cx=xyz[c],cz=xyz[c+2]
      const u0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),u1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)))
      const v0=Math.max(0,Math.ceil(Math.min(az,bz,cz))),v1=Math.min(h-1,Math.floor(Math.max(az,bz,cz)))
      if(u0>u1||v0>v1)continue
      const cross=(bx-ax)*(cz-az)-(bz-az)*(cx-ax)
      if(Math.abs(cross)<1e-6)continue
      const inv=1/cross
      for(let j=v0;j<=v1;j++)for(let i=u0;i<=u1;i++){
        const k=i+j*w
        const f=((i-ax)*(cz-az)-(j-az)*(cx-ax))*inv
        const g=((j-az)*(bx-ax)-(i-ax)*(bz-az))*inv
        if(f< -1e-5||g< -1e-5||f+g>1.00001)continue
        const y=xyz[a+1]+f*(xyz[b+1]-xyz[a+1])+g*(xyz[c+1]-xyz[a+1])
        cap[k]=Math.max(cap[k],y)
        if(solid||y<level[j]+1)bed[k]=Math.max(bed[k],y)
      }
    }
  }
  // Leaf cards are vertical. Include their actual crown volumes rather
  // than depending on a triangle with zero area in plan view.
  if(n<2){
    for(let j=0;j<world.distantTrees.length;j+=4){
      const [x,y,z,rise]=world.distantTrees.slice(j,j+4)
      const a=(x-west)/pitch-.5,b=(z-north)/pitch-.5
      if(a<0||a>=w||b<0||b>=h)continue
      const radius=.21*rise/pitch
      for(let row=Math.max(0,Math.ceil(b-radius));row<h&&row<=b+radius;row++){
        for(let i=Math.max(0,Math.ceil(a-radius));i<w&&i<=a+radius;i++){
          const t=((a-i)**2+(b-row)**2)/(radius*radius)
          const k=row*w+i
          if(t<1)cap[k]=Math.max(cap[k],y+rise*(1-t*.411))
        }
      }
    }
  }
  const depth=new Float32Array(w*h),shore=new Float32Array(w*h)
  // Chamfer distances retain the contour around river rocks even where
  // their tops protrude by only a few centimetres.
  for(let k=0;k<bed.length;k++){
    const y=level[Math.floor(k/w)]
    depth[k]=Math.max(0,y-bed[k])
    shore[k]=depth[k]>.037?72:0
  }
  for(const step of [1,-1]){
    for(let j=step>0?1:h-2;j>=0&&j<h;j+=step)for(let i=step>0?1:w-2;i>0&&i<w-1;i+=step){
      const p=i+j*w,q=p-step*w
      shore[p]=Math.min(shore[p],Math.min(shore[q],shore[p-step])+pitch,Math.min(shore[q+1],shore[q-1])+pitch*Math.SQRT2)
    }
  }
  const f=n>=2?riverField(depth,shore,w,h,pitch,north,west,n===3):undefined
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=i+j*w,p=chartIndex(n,i,j)
    output[p]=20*depth[k];output[p+1]=8*shore[k]
    if(f){
      output[p+2]=128+f.x[k]*15
      output[p+3]=128+f.z[k]*15
    }else{
      output[p+2]=Math.ceil(2*(cap[k]-waterLine))
      output[p+3]=255*smooth(.038,6.124,depth[k])
    }
  }
}
function riverField(depth:Float32Array,shore:Float32Array,w:number,h:number,pitch:number,north:number,west:number,brook:boolean){
  // Integrate discharge across each irregular cross-section. Follow a
  // constant share of the flux through the next few sections so currents
  // accelerate in narrow runs and diverge around exposed rocks.
  const flow=new Float32Array(w*h),q=new Float32Array(w*h)
  const x=new Float32Array(w*h),z=new Float32Array(w*h)
  const total=new Float32Array(h)
  for(let j=0;j<h;j++){
    const row=north+(j+.5)*pitch
    const center=brook?brookX(row):riverX(row)
    const radius=brook?halfStream(row):0
    let fraction=0
    for(let i=0;i<w;i++){
      const k=i+j*w
      const bank=Math.abs(west+(i+.5)*pitch-center)
      const rate=(brook?smooth(radius+2.7,radius*.719,bank):smooth(22,13,bank))*smooth(0,2.26,shore[k])
      const dq=rate*Math.min(4.3,depth[k])**1.35
      flow[k]=dq
      q[k]=fraction+.5*dq
      fraction+=dq
    }
    total[j]=Math.max(.5,fraction)
    for(let i=0;i<w;i++)q[i+j*w]/=total[j]
  }
  const left=(fraction:number,j:number)=>{
    let a=0,b=w-1
    while(b-a>1){
      const m=(a+b)>>1
      if(q[j*w+m]<fraction)a=m;else b=m
    }
    return mix(a,b,clamp((fraction-q[j*w+a])/Math.max(1e-4,q[j*w+b]-q[j*w+a])))
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=j*w+i
    if(flow[k]<=0)continue
    const u=Math.max(0,j-6),d=Math.min(h-1,j+6)
    const run=north+(j+.5)*pitch
    const slope=clamp((left(q[k],d)-left(q[k],u))/(d-u),-1.86,1.86)
    const surge=brook?(.462+smooth(-201,-146,run)*.68+.414*smooth(77,107,run))*smooth(277,210,run):1+1.646*smooth(-62,-36,run)*(1-smooth(-19,19,run))
    const rate=Math.min(8.1,(brook?53:192)*flow[k]/(pitch*total[j]*Math.max(.38,depth[k])))*surge
    const speed=Math.min(rate,8.26)/Math.hypot(1,slope)
    x[k]=slope*speed;z[k]=speed
  }
  return {x,z}
}
for(let n=0;n<basins.length;n++)rasterize(n)
const data=Buffer.from(output.buffer)
const {moorings,shifted}=moor(world,data)
console.log(moorings.length,'craft and buoys,',shifted,'relocated')
const compressed=gzipSync(data,{level:9})
writeFileSync('src/render/bakes/soundings.bin',compressed)
console.log(compressed.length,'bytes')
