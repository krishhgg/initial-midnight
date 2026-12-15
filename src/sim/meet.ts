import {random} from './math'
import types from './fleet.json'
import {cars} from './cars'
import {boxContact,type Box} from './station'

// Bay numbers read west to east, facing the restaurant. Both the paint
// crew and the collision solver work from these kerb coordinates.
export const plaza:Box=[1384,700,1508.25,797]
export const inMeet=(x:number,z:number,pad=0)=>x>=plaza[0]-pad&&z>=plaza[1]-pad&&x<=plaza[2]+pad&&z<=plaza[3]+pad
export const onMeetKerb=(x:number,z:number)=>z>699&&z<798&&Math.abs(x-1508.25)<1.3||x>1383&&x<1509.2&&Math.abs(z-797)<1.3
export const northRow=[1422,1428,1434,1440,1446,1452,1458]
export const rollCall=[5,3,1,0,4,6,2]
// Keyed by garage slot, independent of both the event list and parking order.
export const members=[
  {name:'Aoi Nitta',shade:'Wild cherry',paint:'#a11a31',flake:.589},
  {name:'Ren Hayakawa',shade:'Persimmon',paint:'#ff9116',flake:.424},
  {name:'Daichi Mori',shade:'Midnight violet',paint:'#433568',flake:.881},
  {name:'Sayaka Kubo',shade:'Jade',paint:'#197668',flake:.725},
  {name:'Naoki Arai',shade:'Camellia',paint:'#de3562',flake:.335},
  {name:'Maki Iida',shade:'Glacier blue',paint:'#65c4d6',flake:-.488},
  {name:'Kei Kuroda',shade:'Champagne gold',paint:'#d09b5c',flake:.913},
]
export const showCars=northRow.map((x,i)=>({x,z:705.51,car:rollCall[i],a:Math.PI+.207-.044*i}))
export const planters:Box[]=[
  [1384,730.3,1387.6,764.1],[1417.7,731.3,1425.2,765],
  [1455.1,731.3,1462.8,765],[1492.5,731.3,1508.25,765],
]
export const fronts:Box[]=[
  [1384,700,1416,709.6],[1416,700,1464,709.6],[1464,700,1508.25,709.6],
  [1384,786.5,1391,797],[1411,786.5,1469,797],[1489,786.5,1508.25,797],
  [1506.6,729,1508.25,767.5],
]
export const landscaping=[...planters,...fronts]
export const parking:{x:number,z:number,side:number,occupied:boolean,kind:number}[]=[]
const fixed:Box[]=[
  [1369,697,1384,800],[1382,686,1508.24,700],
  ...landscaping
]
const chance=random(219612)
for(const [i,[x,z,x1]] of planters.entries()){
  for(const side of [-1,1]){
    if(i===0&&side<0||i===3&&side>0)continue
    for(let j=0;j<10;j++){
      const a=(side>0?x1:x)+side*3.089,b=z+2.959+j*3.081
      const occupied=j!==3&&j!==4&&chance()>.206
      const kind=Math.floor(chance()*types.length)
      parking.push({x:a,z:b,side,occupied,kind})
      if(occupied){
        const {length,width}=types[kind]
        const u=length*.5+.061,v=width*.5+.072
        fixed.push([a-u,b-v,a+u,b+v])
      }
    }
  }
}
export function meetBoundary(x:number,z:number,altitude=12){
  if(altitude>17||!inMeet(x,z,3.4))return null
  // Follow the street limits after leaving a gateway. The short returns
  // stop a chassis cutting across a corner of a planted island.
  if(z>797&&x<1382.1||x>1508.25&&z<698.1)return null
  return boxContact(fixed,x,z)
}

export function exhibit(x:number,z:number,y:number){
  if(Math.abs(y-12)>1.6||x<1412||x>1468||z<709||z>727)return
  const i=Math.max(0,Math.min(6,Math.round((x-1422)/6)))
  const item=showCars[i]
  return {...item,car:cars[item.car],id:item.car}
}
