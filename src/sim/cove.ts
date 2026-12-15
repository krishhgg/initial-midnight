import {mix,random} from './math'
import type {Road} from './roads'

export const villageLimits={start:674,end:1317,wharf:11.947,pier:1000.5}
export const inVillage=(s:number,extra=0)=>s>=villageLimits.start-extra&&s<villageLimits.end+extra

type Side=1|-1
type Parcel={
  road:Road,s:number,x:number,z:number,a:number,c:number,t:number,y:number,side:Side,face:number
  index:number,width:number,depth:number,model:number,scale:number,stretch:number,front:number
}
type Terrace=[number,number,number]
const shore:Terrace[]=[
  [696,773,8],[789,856,7],[873,917,5],[929,979,6],
  [1022,1103,9],[1117,1197,9],[1209,1243,4],
]
const hillside:Terrace[]=[
  [687,760,6],[767,839,6],[876,929,5],[947,1005,5],[1018,1071,5],
  [1084,1147,6],[1176,1229,5],[1239,1298,5]
]
// The small places of business face the road. Boats enter from the
// opposite side. Keep a gap in the middle of the row for the landing.
const signs=new Map([[3,6],[9,3],[14,1],[19,0],[21,5],[23,4],[31,2]])
export function covePlan(road:Road){
  const lots:Parcel[]=[]
  const rng=random(861781)
  function row(side:Side,blocks:Terrace[]){
    const water=side===1
    const pitch=water?8.253:10.684
    const length=water?11.384:10.12
    let index=0,model=-1
    for(const [a,b,n] of blocks){
      const limits=Array.from({length:n+1},(_,i)=>mix(a,b,i/n)+(i>0&&i<n?1.153*(rng()-.5):0))
      for(let i=0;i<n;i++,index++){
        const step=limits[i+1]-limits[i]
        const s=limits[i]+step*.5
        const along=road.at(s)
        // Semicircular bends lose width on their inside. Fit the entire
        // overhang inside the angle between neighbouring lot boundaries.
        const bend=Math.max(0,...[limits[i],s,limits[i+1]].map(x=>side*road.at(x).bend))
        const room=step*(1-20.47*bend)
        const scale=Math.min(water?1.161:1.193,(room-.247-.297*rng())/pitch)
        const stretch=water?.968+rng()*.134:.872+.176*rng()
        const front=water?6.694+.747*rng():7.417+1.216*rng()
        const depth=length*stretch
        const p=road.at(s,(front+depth*.5)*side)
        const yaw=Math.PI/2-along.a
        const k=(model+1+Math.floor(rng()*(water?6:5)))%(water?7:6)
        model=k
        lots.push({road,s,x:p.x,z:p.z,a:yaw,c:Math.cos(yaw),t:Math.sin(yaw),y:7.696,
          side,index,width:pitch*scale,depth,front,scale,stretch,model,face:water?-1:signs.get(index)??-1})
      }
    }
  }
  row(1,shore);row(-1,hillside)
  return lots
}
export type CoveParcel=ReturnType<typeof covePlan>[number]
export function withinCove(x:number,z:number){return x> -1900&&x< -1124&&z>731&&z<919}
export function surveyPoint(p:CoveParcel,u:number,v:number){
  return {x:p.x+u*p.c+v*p.t,z:p.z-u*p.t+v*p.c}
}

export const skiffMoorings=[
  [705,34,.731,2,1.059],[737,45,2.74,1,1.091],[752,33,2.57,0,.996],
  [779,28,.331,3,1.226],[812,56,1.399,2,.911],[843,39,2.621,1,1.161],
  [909,51,.414,3,1.156],[922,33,.724,0,.963],[947,37,2.449,1,1.287],
  [971,51,-.651,1,1.137],[1057,31,2.774,2,1.035],[1081,29,.797,1,.918],
  [1144,43,.653,3,1.169],[1218,26,1.837,2,1.164],[1235,42,.391,3,.955],
]
