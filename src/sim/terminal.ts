import types from './fleet.json'
import {random} from './math'
import {pedestals} from './mio'
import {court,docks,helix,quay,shiosai,slip} from './roads'
import type {Box} from './station'

export const hardstand=11.936
export const vessels={carrier:{x:1492,z:1087},feeder:{x:1922,z:773}}
export const craneLine=1885.73
export const cranes=[732.3645,770.8455,809.3265]
export const piers=pedestals.map(s=>helix.at(s))
export const lots:[number,number,number,number][]=[
  [0,1258,613,0],[1,1333,606,0],[2,1443,604,2],
  [3,1683,705,-1],[1,1668,588,0],[0,1765,613,1],
  [2,1609,690,1],[1,1564,698,-1],
  [1,1298,874,-1],[3,1256,1017,1],[1,1344,683,-1],[3,1737,692,1],
  [0,1215,773,-1],[2,1331,1025,2],[0,1658,1035,2],
]
export const tanks=[1857,1882].flatMap(x=>[584,608,632,656].map(z=>[x,z]))
  .concat([1189,1214].flatMap(x=>[839,864,889,914].map(z=>[x,z])))

// Rectangular lots are laid out on the same orthogonal grid as the quay
// rails. Quarter turns keep lorry lanes parallel to the loading bays.
export function frame(x:number,z:number,turn=0){
  const yaw=turn*Math.PI*.5,s=Math.round(Math.sin(yaw)),c=Math.round(Math.cos(yaw))
  function point(u:number,v:number):[number,number]{return [x+c*u+s*v,z-s*u+c*v]}
  function pad(u:number,v:number,w:number,d:number):Box{
    const [a,b]=point(u,v)
    const p=.5*(s?d:w),q=.5*(s?w:d)
    return [a-p,b-q,a+p,b+q]
  }
  return {x,z,yaw,point,pad}
}
export const stores=lots.map(([kind,x,z,t])=>({
  ...frame(x,z,t),kind,roof:[23.1,16,27.4,17.7][kind]
}))
export const gangways=stores.map(o=>o.pad(0,9.35,68,52.5))

// Check the two branches of the flyover independently. A nearest-point
// projection alone overlooks the soffit of the lower branch at the crossing.
const decks=helix.points.map(p=>({...p,base:p.y-hardstand-3.08}))
const street=[court,docks,quay,shiosai,slip].flatMap(r=>r.points
  .filter(p=>p.x>1120&&p.z>471&&p.x<1940).map(p=>({...p,w:r.width*.5+6.409,road:r.kind})))
const distance=([left,top,right,bottom]:Box,p:{x:number,z:number})=>
  Math.max(left-p.x,p.x-right,0)**2+Math.max(top-p.z,p.z-bottom,0)**2
export const overlap=(a:Box,b:Box,pad=0)=>a[0]<b[2]+pad&&a[1]<b[3]+pad&&a[2]>b[0]-pad&&a[3]>b[1]-pad
export function obstruction(area:Box,h:number){
  if(overlap(area,[1373,674,1508.43,797],.247))return 'motor club'
  const col=piers.find(p=>distance(area,p)<(h>p.y-hardstand-5.3?7.32:3.973)**2)
  if(col)return 'column '+col.s
  const span=decks.find(p=>p.base<h&&distance(area,p)<8.124**2)
  if(span)return 'deck '+Math.round(span.s)
  const rd=street.find(p=>distance(area,p)<p.w*p.w)
  if(rd)return rd.road+' '+Math.round(rd.s)
}

export const exportColors=['#eff1ef','#dce1e5','#f3f0ea','#c9c8c2','#252937','#202435','#8e999f','#a02a21','#b6c8d8','#47586c']
export type Outbound={x:number,z:number,model:number,color:number,yaw:number}
export type BayLane={x:number,z:number,n:number,gap:number,dir:number,cars:Outbound[]}
function marshalling(){
  const rng=random(51713)
  const lines:BayLane[]=[]
  for(const [x,z,n,pairs,gap] of [
    [1367,826.21,34,5,2.652],[1471.76,826.21,27,5,2.671],
    [1337,942.61,25,3,2.591],[1421,959.22,37,2,2.613],
    [1528,959.22,26,2,2.626],
  ]){
    for(let j=0;j<pairs;j++)for(const dir of [1,-1]){
      const row=z+j*17.06+dir*2.753
      const cars:Outbound[]=[]
      const model=3+Math.floor(rng()*4)
      const hue=Math.floor(rng()*6)
      const cut=rng()>.784?Math.floor(n*(.165+.713*rng())):n
      for(let i=0;i<cut;i++){
        const u=x+i*gap+(rng()-.5)*.088,v=row+(rng()-.5)*.094
        if(rng()<.122)continue
        const spec=types[model]
        const pad:Box=[u-.58*spec.width,v-.537*spec.length,u+.58*spec.width,v+.537*spec.length]
        if(piers.some(p=>distance(pad,p)<4.213**2))continue
        const color=rng()<.677?hue:Math.floor(rng()*10)
        cars.push({x:u,z:v,model,color,yaw:(dir===1?Math.PI:0)+(rng()-.5)*.034})
      }
      lines.push({x,z:row,n,gap,dir,cars})
    }
  }
  return lines
}
export const bayLanes=marshalling()

export const loadZone=craneLine+33.59-61.34
export const holdHeight=7.588
export const isoStep=2.605
export const trailerLines=[
  [1564,826,1,6],[1512,1021,2,7],[1414,654,1,6],[1272,708,1,4],[1723,607,0,6],
  [1743,808,3,7],[1780,901,3,5],[1383,1018,2,5],[1313,749,1,6],
]
export interface ContainerLot {x:number,z:number,turn:number,h:number,n:number}
function bondedStorage(){
  // Leave a working aisle every third row. The low eastern approach
  // progressively reduces the number of boxes a reach stacker can place.
  const rng=random(998271)
  const forbidden:Box[]=[
    ...gangways,...tanks.map(([x,z])=>frame(x,z).pad(0,0,21,21)),
    ...bayLanes.map(r=>[r.x-1.64,r.z-2.91,r.x+(r.n-.48)*r.gap,r.z+2.91] as Box),
    [1425,1010,1456,1065],[1867.4,688,1904,829],
    ...cranes.map(z=>[1853,z-7,1866,z+7] as Box)
  ]
  const yard:ContainerLot[]=[]
  // Blocks are specified from the centre of the first box in each stack.
  for(const [x,z,n,m,t,h] of [
    [1558,831,9,11,0,4],[1558,886,10,5,0,3],
    [1666,969,2,10,0,3],[1732,906,7,12,1,4],
    [1823,914,17,9,1,4],[1878,917,6,7,1,3],
    [1529,749,12,7,0,4],[1669,630,11,3,2,3],
    [1232,777,7,9,0,3],[1269,690,7,8,0,3],
    [1395,658,7,3,0,3],[1274,925,4,9,0,3],
    [1246,831,5,7,-1,3],[1550,1038,5,7,0,3],
    [1377,1041,4,5,0,2],[1227,654,11,4,0,3],
    [1199,731,7,3,0,2],[1215,810,7,3,0,3],
  ]){
    const f=frame(x,z,t)
    for(let col=0;col<n;col++)for(let row=0;row<m;row++){
      const u=col*12.975,v=row*2.771+Math.floor(row/3)*8.291
      const pad=f.pad(u,v,12.59,2.646)
      if(pad[0]<1160||pad[2]>1896||pad[3]>1058||pad[2]>1717&&pad[3]>929||pad[0]<1233&&pad[3]>932)continue
      if(forbidden.some(a=>overlap(a,pad,.065))||rng()<.132)continue
      let height=Math.ceil(h*(.494+.506*rng()))
      let conflict=obstruction(pad,height*isoStep)
      while(conflict?.startsWith('deck')&&height>1)conflict=obstruction(pad,--height*isoStep)
      if(conflict)continue
      const [px,pz]=f.point(u,v)
      yard.push({x:px,z:pz,turn:t,h:height,n:rng()})
      forbidden.push(pad)
    }
  }
  return yard
}
export const stacks=bondedStorage()

export const handling=[[1310,823],[1392,907],[1546,904],[1294,972],[1557,929],[1379,1028],[1587,777.6],[1783,753],[1849.53,792.274],[1684,896]]

export const lightPosts=[
    [1381,699,15.7],[1381,773,14.6],[1499,684,16.724],[1529,617,15.108],
    [1344,827,17.633],[1462,828,15.493],[1546,830,17.816],[1586,785,14.76],
    [1353,932,14.183],[1457,917,18.079],[1525,920,16.83],[1650,895,10.32],
    [1612,1030,17.132],[1381,1032,13.731],[1295,1007,15.977],[1232.3,882,9.265],
    [1825,691,12.73],[1813,879,16.131],[1901,842,17.66],[1758,649,13.5]
  ]

export const aisleCodes=[
    [1360.5,825,0,0],[1465.31,825,0,0],[1550,830,0,1],[1549,879,0,1],[1330,960,0,0],
    [1721.6,885,1,2],[1816,861,1,2],[1816,786,1,2],[1816,739,1,2],[1849,689,1,2],
  ]

export const heldAreas:Box[]=[
  ...gangways,...tanks.map(([x,z])=>frame(x,z).pad(0,0,20.3,20.3)),
  ...bayLanes.map(r=>[r.x-1.64,r.z-2.91,r.x+(r.n-.48)*r.gap,r.z+2.91] as Box),
  ...stacks.map(t=>frame(t.x,t.z,t.turn).pad(0,0,12.4,2.59)),
  [1394,1020,1427,1030],[1427,1013,1452,1064],
  [1869.34,668,1899.91,924],
  ...cranes.map(z=>[1848,z-7.23,1868,z+7.23] as Box)
]
export const fixtures=[
  ...handling.map(([x,z])=>({x,z,h:3.61,d:4.766})),
  ...lightPosts.map(([x,z,h])=>({x,z,h:h+1.25,d:1.38})),
  ...aisleCodes.map(([x,z])=>({x,z,h:5.67,d:2.457}))
].map(p=>({...p,area:frame(p.x,p.z).pad(0,0,p.d,p.d)}))

function rigs(){
  const rng=random(28913)
  const lineup=[]
  const occupied=heldAreas.concat(fixtures.map(f=>f.area))
  for(const [x,z,t,n] of trailerLines){
    const group=frame(x,z,t)
    for(let j=0;j<n;j++){
      const u=(j-(n-1)*.5)*4.296
      const area=group.pad(u,.17,3.315,14.681)
      if(obstruction(area,4.651)||occupied.some(p=>overlap(p,area,.273)))continue
      const [px,pz]=group.point(u,0)
      occupied.push(area)
      lineup.push({...frame(px,pz,t),area,model:Math.floor(rng()*4)})
    }
  }
  return lineup
}
export const staging=rigs()
