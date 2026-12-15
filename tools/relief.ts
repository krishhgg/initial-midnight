// Render a shaded relief sheet in map coordinates. The same texture is sampled
// below the radar and the SVG, so the river banks line up at any zoom.
import { readFileSync, writeFileSync } from 'node:fs'
import { crc32,deflateSync } from 'node:zlib'
import {atlas} from "../src/ui/chart"
import {brookX,halfStream,brookY} from '../src/sim/brook'
import {inMill} from '../src/sim/timber'
import {snowCover} from '../src/sim/alpine'
import { field,furrow,terraceWidth } from '../src/sim/valley'
import { elevation, nearest, riverX, waterLine } from '../src/sim/roads'
import { smooth, clamp, mix, noise } from '../src/sim/math'
import { library,World } from '../src/render/mesh'
import { place } from '../src/render/place'
import { Matrix4, Vector3 } from 'three'

Object.assign(globalThis,{window:{KASANE_MESH:readFileSync('public/kasane.mesh').toString('base64')}})
const world=new World(await library())
place(world)
const unit=2.5,w=atlas.w/unit,h=atlas.h/unit,west=atlas.x,north=atlas.z
const zMap=new Float32Array(w*h),town=new Float32Array(w*h),tint=new Float32Array(w*h),water=new Float32Array(w*h)
const raw=Buffer.alloc(h*(w*3+1))
const towers=new Uint8Array(w*h)
const inv=new Matrix4(),q=new Vector3()
const footprints=new Map<string,number[]>()
function footprint(name:string){
  let box=footprints.get(name)
  if(box)return box
  const bytes=world.meshes.get(name)!.vertices
  const values=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4)
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity
  for(let k=0;k<values.length;k+=8){
    minX=Math.min(minX,values[k]);maxX=Math.max(maxX,values[k])
    minZ=Math.min(minZ,values[k+2]);maxZ=Math.max(maxZ,values[k+2])
  }
  box=[minX,minZ,maxX,maxZ]
  footprints.set(name,box)
  return box
}
for(const ob of world.objects){
  if(!/^(hamaya|funaya\d|teaHouse|teaShop|teaWorks|sugiShed|sugiGate|sugiTruck|sugiLogs|sugiBoards|mioShed|mioTank|bonded|chome\d|sakae\d|inn|shop|tower|jinja|pagoda|ryokan|sento|minka|polyhouse|kura|hakuroLab|ropewayBase|ginza|warehouse|nanko\d|nagiStation|hikariHall)/.test(ob.mesh))continue
  const [x,y,z]=ob.matrix.elements.slice(12,15)
  const ix=Math.round((x-west)/unit),iz=Math.round((z-north)/unit)
  inv.copy(ob.matrix).invert()
  const high=/^(mioShed|mioTank|bonded|tower|ropewayBase|hakuroLab|warehouse|nanko|nagiStation|hikariHall)/.test(ob.mesh)
  const [left,front,right,back]=footprint(ob.mesh)
  const r=Math.ceil(Math.hypot(Math.max(-left,right),Math.max(-front,back))*ob.matrix.getMaxScaleOnAxis()/unit)
  for(let j=Math.max(iz-r,0);j<=Math.min(iz+r,h-1);j++)for(let i=Math.max(ix-r,0);i<=Math.min(ix+r,w-1);i++){
    q.set(i*unit+west,y,j*unit+north).applyMatrix4(inv)
    if(q.x>left&&q.x<right&&q.z>front&&q.z<back)towers[j*w+i]=high?2:1
  }
}
for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=j*w+i,x=west+i*unit,z=north+j*unit,p=nearest(x,z)
  const a=zMap[k]=elevation(x,z,p)
  const riverWidth=12+4*smooth(178,744,z)+1.2*Math.sin(z*.025)
  const creek=x>47&&x<168&&z> -217&&z<284?
    smooth(2.1,-1.73,Math.abs(x-brookX(z))-halfStream(z))*smooth(1.1,-.16,a-brookY(z)):0
  water[k]=Math.max(creek,smooth(riverWidth+2.5,riverWidth-2.5,Math.abs(x-riverX(z)))*smooth(-90,-33,z),
    (x>=1220||z>=738?1:0)*smooth(1.01,-1.13,a-waterLine))
  town[k]=inMill(x,z)?1.94:p?.road.urban?smooth(72,16,p.edge):0
  tint[k]=noise(i*.31,j*.31)*3.3+noise(i*.11,j*.11)*4
}
const read=(x:number,z:number)=>zMap[clamp(x,0,w-1)+w*clamp(z,0,h-1)]
for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=j*w+i,x=west+i*unit,z=north+j*unit
  const a=zMap[k],urban=town[k],lake=water[k]
  const grad=(s:number)=>((read(i+s,j)-read(i-s,j))+(read(i,j+s)-read(i,j-s))*.68)/(s*5)
  const slope=grad(3)*.57+grad(9)*.37+grad(1)*.2
  const hillshade=24*Math.tanh(slope*1.67)
  const level=Math.round(a/17)
  const reach=1.6+Math.min(1.2,Math.abs(grad(1)))
  const contour=(1-smooth(.11,reach,Math.abs(a-level*17)))*(level%5?9:21)*smooth(15,32,a)
  const light=hillshade+contour+tint[k]-3.8
  const line=Number((x%250===0||z%250===0))*8
  const block=towers[k]*17+field(x,z)*(9+3*Math.sin(6.28*furrow(x,z)/terraceWidth))
  const height=smooth(19,255,a)
  const snow=snowCover(a,z)*(.78+.22*noise(i*.054,j*.046))
  const r=mix(18+light*.682+height*19+urban*7+block+snow*18,22,lake)
  const g=mix(48+light+height*21+urban*3+block+snow*11,85,lake)
  const b=mix(50+light*.963+height*18+urban*10+block+snow*31,115,lake)
  const pos=j*(w*3+1)+1+i*3
  for(const [n,v] of [r,g,b].entries())raw[pos+n]=clamp(Math.round((v+line)/2)*2,1,255)
}
function chunk(id:string,b:Buffer){
  const body=Buffer.concat([Buffer.from(id),b])
  const length=Buffer.alloc(4),check=Buffer.alloc(4)
  length.writeUInt32BE(b.length)
  check.writeUInt32BE(crc32(body))
  return Buffer.concat([length,body,check])
}
const hdr=Buffer.alloc(13)
hdr.writeUInt32BE(w)
hdr.writeUInt32BE(h,4)
hdr[8]=8;hdr[9]=2
const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',hdr),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
writeFileSync('src/render/bakes/relief.png',png)
console.log('Elevation contours, blocks and shoreline',png.length,'bytes')
