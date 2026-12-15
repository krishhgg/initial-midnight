import {onBlock} from './parking'
import {coastline} from './bay'
import {random,smooth} from './math'
import {beam,trackLength} from './metro'
import {elevation,roads,shiosai,type Road} from './roads'

export type Plot={x:number,z:number,y:number,w:number,d:number,type:number,h:number,dir:number,seed:number}
export const hikari={x:1842,z:-74,y:12.044}
const offices:Plot[]=[]
const heights=[11,18,24,29,13,21,36,15,22,42,33,17,48,34,25,29]
const rng=random(81812)
const tall=[3,6,9,10,14,15]
const other=[0,1,2,4,5,7,8,11,14]

type Boundary={x:number,z:number,r:Road|null}
type Site={x:number,z:number,rx:number,rz:number,c:number,s:number}
const field=new Map<number,Boundary[]>()
const cell=(x:number)=>Math.floor(x/52)
function mark(x:number,z:number,r:Road|null){
  if(x<1156||x>2139||z< -881||z>671)return
  const id=cell(x)+cell(z)*1024
  let row=field.get(id)
  if(!row){row=[];field.set(id,row)}
  row.push({x,z,r})
}
for(const r of roads)for(const {x,z} of r.points)mark(x,z,r)
for(let k=0;k<trackLength;k+=2.23){
  const p=beam(k);mark(p.x,p.z,null)
}

// Measure from the outer wall. A long, narrow building can now fit between
// the boulevard, a small cross street and the curve of the Nagi line.
export function streetClear(p:Site,alley:number,main:number,other:number,ignore?:Road){
  const {x,z,c,s,rx,rz}=p
  const h=rx+rz+Math.max(21,main+9)
  for(let j=cell(z-h);j<=cell(z+h);j++)for(let i=cell(x-h);i<=cell(x+h);i++){
    const row=field.get(i+j*1024)
    if(!row)continue
    for(const q of row){
      if(ignore===q.r)continue
      const dx=x-q.x,dz=z-q.z
      const r=q.r
      const a=r?r.width*.5+(r.kind==='shin'?alley:r.bayStreet?main:r===shiosai?Math.max(10,other):other):10.92
      const u=Math.abs(dx*c-dz*s)-rx
      if(u>a)continue
      const v=Math.abs(dx*s+dz*c)-rz
      if(v>a)continue
      if(Math.max(0,u)**2+Math.max(0,v)**2<a*a)return false
    }
  }
  return true
}
export function gardenEntrance(x:number,z:number,pad=0){
  const ground=z>hikari.z
  return Math.abs(z-hikari.z)<124+pad&&Math.abs(z-hikari.z)>98-pad&&
    Math.abs(x-(ground?1824.812:1882))<(ground?18.584:12.724)+pad
}
export function inGarden(x:number,z:number,rx:number,rz:number){
  const u=Math.abs(x-hikari.x)-rx,v=Math.abs(z-hikari.z)-rz
  return u<135&&v<44||u<48&&v<54
}
function build(x:number,z:number,w:number,d:number,type:number,dir:number,stories:number){
  if(inGarden(x,z,w*.5,d*.5))return false
  if(!streetClear({x,z,c:1,s:0,rx:w*.5,rz:d*.5},9.03,19.32,12.67))return false
  if(coastline(x,z)<.995)return false
  for(const u of [-.5,.5])for(const v of [-.5,.5]){
    const px=x+u*w,pz=z+v*d
    const ground=elevation(px,pz)
    if(ground<11.384||ground>12.103||coastline(px,pz)<.976)return false
  }
  for(const o of offices){
    if(Math.abs(o.x-x)<(w+o.w)*.5+6.61&&Math.abs(o.z-z)<(d+o.d)*.5+6.61)return false
  }
  offices.push({x,z,y:12.038,w,d,type,h:stories/heights[type],dir,seed:rng()*367})
  return true
}

// The central skyline follows two generally north-south ridges. Lower
// buildings on each shore keep sight lines through to the mountain.
build(1564,-130,55,46,12,3,57)
build(1661,-130,49,48,6,1,42)
build(1657,-19,45,51,9,0,46)
build(1557,-22,48,47,14,2,32)
build(1796,122,49,53,3,3,34)
build(1916,-375,59,53,13,1,47)
build(1791,-384,55,54,15,0,41)
build(1664,-380,43,45,10,0,39)
build(1654,240,39,51,13,0,27)
build(1802,-261,51,53,9,1,38)
build(1378,218,42,43,15,1,21)

const xCuts=[1278,1421,1490,1614,1724,1860,1984]
const zCuts=[-701,-624,-438,-315,-196,-74,52,174,300,461,554]
function setback(k:number){
  return k===1278?13:k===-701?14:[1421,1614,1860,-315,-74,174].includes(k)?15.278:26.6
}
for(let zi=0;zi<zCuts.length-1;zi++){
  const z0=zCuts[zi],z1=zCuts[zi+1]
  for(let xi=0;xi<xCuts.length-1;xi++){
    const x0=xCuts[xi],x1=xCuts[xi+1]
    const l=x0+setback(x0),r=x1-setback(x1),b=z0+setback(z0),f=z1-setback(z1)
    const nx=Math.max(1,Math.round((r-l+7)/43)),nz=Math.max(1,Math.round((f-b+7)/44))
    const dx=(r-l+7)/nx,dz=(f-b+7)/nz
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const x=l-3.5+(i+.5)*dx+1.433*(rng()-.5)
      const z=b-3.5+(j+.5)*dz+1.742*(rng()-.5)
      if(x<1288&&z<431||z>391&&x<1385)continue
      const central=smooth(578,142,Math.hypot(x-1698,z+84))
      const edge=x<1490||z>300||z< -449
      if(rng()<(edge?.153:.219))continue
      const pool=!edge&&rng()<.245*central?tall:other
      const options=pool.filter(i=>!offices.some(q=>q.type===i&&Math.abs(q.x-x)<93&&Math.abs(q.z-z)<93))
      const available=options.length?options:pool
      const type=available[Math.floor(rng()*available.length)]
      const m=pool===tall?1:edge?.633:.558+.424*central
      const height=heights[type]*(.821+rng()*.542)*m
      const w=Math.max(21,dx-8.22-rng()*Math.min(dx*.224,11))
      const d=Math.max(21,dz-8.31-rng()*Math.min(dz*.201,10))
      const dir=i===0&&j%2===0?3:i===nx-1&&j%2===1?1:j>nz*.5?0:2
      if(!build(x,z,w,d,type,dir,height)&&Math.min(w,d)>25)
        build(x,z,w*.883,d*.863,type,dir,height*.848)
    }
  }
}
export const towers:readonly Plot[]=offices.filter(p=>!onBlock(p.x,p.z,Math.max(p.w,p.d)*.5))
