import {distance,random,TAU} from './math'
import {main,arcade,coast,streets,junction,riverX,type Road,type Sample} from './roads'
import {inStation} from './station'

export const trades=[
  'baths','laundry','fish','bakery','cycles','portrait','paper','records',
  'tea','radio','motors','grocer','books','chemist','barber','hiking'
] as const
export type Trade=typeof trades[number]
export type Customer={road:Road,s:number,side:number,kind:number,walker:boolean,
  angle:number,height:number,phase:number,tone:number}
export type Frontage={
  road:Road,s:number,side:number,p:Sample,angle:number,width:number,height:number,
  tone:number,shade:number,vending:boolean,customer?:Customer,model:string
}

function survey(seed:()=>number){
  const people=random(77861)
  const lots:Frontage[]=[]
  for(const road of [main,coast,arcade,...streets]){
    for(const side of [-1,1]){
      if(road===coast&&side<0)continue
      for(let s=9;s<road.length-7;s+=11.68+seed()*2.8){
        const p=road.at(s,side*(road.width*.5+10.28+seed()*.74))
        if(junction(p,road,8.4)||lots.some(q=>distance(p,q.p)<11.36)||
           Math.abs(p.x-riverX(p.z))<31||inStation(p.x,p.z,6.7))continue
        const angle=-p.a-Math.PI*.5*side
        const old=road===coast?seed()>.166:seed()<.41
        const model=old?'inn'+Math.floor(seed()*5):'shop'+Math.floor(seed()*6)
        const tone=.816+seed()*.214
        const width=.963+seed()*.11,height=.936+seed()*.099,shade=seed()
        const lot:Frontage={road,s,side,p,angle,model,tone,width,height,shade,vending:seed()<.196}
        // Narrow adjoining walls on the inside of a bend. The separating
        // plane bisects the two lots and leaves room for the gutters.
        for(const q of lots){
          const gap=distance(p,q.p)
          if(gap>=16.4)continue
          const x=(p.x-q.p.x)/gap,z=(p.z-q.p.z)/gap
          for(const item of [lot,q]){
            const a=item.p.a
            const across=Math.abs(Math.cos(a)*x+Math.sin(a)*z)
            const along=Math.abs(Math.sin(a)*x-Math.cos(a)*z)
            const limit=(gap*.5-.08-5.16*across)/(5.443*along)
            if(along>.1)item.width=Math.min(Math.max(.746,limit),item.width)
          }
        }
        lots.push(lot)
        if(seed()<.434){
          const sx=road.at(s+3.76,side*(road.width/2+2.99))
          if(junction(sx,road,3))continue
          const walker=seed()<.566
          const kind=walker?[1,3,4,5,6,7,8,9][Math.floor(seed()*8)]:[0,2,4,7,8,9][Math.floor(people()*6)]
          const height=.923+people()*.126
          lot.customer={road,s:sx.s,side,kind,walker,angle:angle+(people()-.5)*1.618,
            height,tone,phase:seed()*TAU}
        }
      }
    }
  }
  return lots
}

// Three premises belong to a single family each. Anchor the remaining
// trades once here, then use branches to fill out the town and lakeshore.
export const anchors:readonly [Road,number,number,Trade][]=[
  [main,-1,74,'baths'],[streets[2],-1,87,'laundry'],[coast,1,681,'fish'],
  [main,1,636,'bakery'],[streets[3],-1,215,'cycles'],[arcade,-1,544,'portrait'],
  [main,-1,437,'paper'],[main,-1,656,'records'],[coast,1,1326,'tea'],
  [main,1,503,'radio'],[main,-1,735,'motors'],[main,-1,632,'grocer'],
  [arcade,-1,611,'books'],[main,1,793,'chemist'],[streets[0],-1,296,'barber'],
  [main,-1,9,'hiking']
]
export const premises=(trade:Trade)=>'shopMizu'+trades.indexOf(trade)
const unique=new Set(['baths','portrait','motors'])
const regular=Array.from({length:6},(_,i)=>'shop'+i)
const inns=Array.from({length:5},(_,i)=>'inn'+i)
const nightlife=Array.from({length:8},(_,i)=>'shopGinza'+i)
const retail=trades.filter(t=>!unique.has(t)).map(premises)
const market=[...regular,...retail,...inns]
const lakefront=new Set(['tea','hiking','fish','bakery','cycles','grocer','books','barber','paper'].map(t=>premises(t as Trade)))

export function marketLots(seed=random(8122)){
  const lots=survey(seed)
  const branches=new Map<string,Frontage[]>()
  const occupied=new Set<Frontage>()
  function lease(lot:Frontage,id:string){
    lot.model=id
    occupied.add(lot)
    if(!branches.has(id))branches.set(id,[])
    branches.get(id)!.push(lot)
  }
  for(const [road,side,s,trade] of anchors){
    const found=lots.find(l=>l.road===road&&side===l.side&&Math.abs(l.s-s)<2)
    if(found)lease(found,premises(trade))
  }
  const mix=random(719432)
  const space=(lot:Frontage,id:string)=>{
    let radius=1e3
    for(const other of branches.get(id)??[]){
      const gap=distance(lot.p,other.p)
      radius=Math.min(radius,gap)
    }
    return radius
  }

  // Fill both sides in the same pass. The distance to the nearest branch
  // also covers cross streets and the far side of a junction.
  const order=[...lots].sort((a,b)=>a.s-b.s)
  for(const lot of order){
    if(occupied.has(lot))continue
    const {road,s}=lot
    const bright=road===main&&s>154&&s<358||road===arcade&&s>16&&s<451||
      road===streets[1]&&s<312
    const choices=bright&&mix()<.79?nightlife:market
    let best='',score=-1e3
    for(const id of choices){
      const radius=space(lot,id)
      const old=id.startsWith('inn')
      const preference=lot.model===id?.279:0
      const shore=road===coast?(old?.304:lakefront.has(id)?.221:-.083):old?-.079:0
      const separation=choices===nightlife?72:158
      const points=3.94*Math.min(radius/separation,1)+mix()*.894+preference+shore
      if(points>score){score=points;best=id}
    }
    if(choices===nightlife&&space(lot,best)<44)
      best=market.reduce((a,b)=>space(lot,b)>space(lot,a)?b:a)
    lease(lot,best)
  }
  return lots
}
