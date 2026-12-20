import {parking} from './parking'
import {coastline} from './bay'
import {housing,separated} from './houses'
import {random} from './math'
import {hikari,gardenEntrance,inGarden,streetClear,towers} from './plots'
import {elevation,harumi,minato,nanko,shin,umekita,type Road} from './roads'

export type Footprint={x:number,z:number,rx:number,rz:number,s:number,c:number}
export type Shop=Footprint&{height:number,angle:number,kind:number,seed:number,road:Road,side:number,station:number}
const dining=[0,1,2,3,4,5,6,7,23,2,4,0,1]
const music=[8,10,9,11,12,13,14,8,10,11,19,3]
const local=[16,17,15,18,21,22,23,20,0,9,5,7,14]
const luxury=[12,13,14,19,3,15,18,22,8,17,16,23]
const districts=[music,luxury,local,music,dining,luxury,local,dining]
const radius=(u:number,v:number,t:number,s:number)=>Math.abs(t)*u+Math.abs(s)*v

export function commercialBase(){
  const occupied:Footprint[]=housing.filter(o=>o.x>1212).slice()
  const {edge,right,z,outer}=parking
  occupied.push({x:(edge+right)*.5,z,c:1,s:0,rx:(right-edge)*.5+2.05,rz:outer+2.05})
  for(const p of towers)
    occupied.push({x:p.x,z:p.z,c:1,s:0,rx:p.w*.5+1.182,rz:p.d*.5+1.182})
  occupied.push({x:hikari.x+11,z:hikari.z,c:1,s:0,rx:114.5,rz:41.5})
  return occupied
}
export function tenants(occupied:Footprint[]){
  const shops:Shop[]=[]
  const rng=random(46823)
  const pick=(v:number[])=>v[Math.floor(rng()*v.length)]
  const cells=new Map<number,Footprint[]>()
  const insert=(p:Footprint)=>{
    const w=Math.abs(p.c*p.rx)+Math.abs(p.s*p.rz)+.4
    const d=Math.abs(p.s*p.rx)+Math.abs(p.c*p.rz)+.4
    const i0=Math.floor((p.x-w)/36),i1=Math.floor((p.x+w)/36)
    const j0=Math.floor((p.z-d)/36),j1=Math.floor((p.z+d)/36)
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const k=i+j*4096,list=cells.get(k)
      if(list)list.push(p)
      else cells.set(k,[p])
    }
  }
  const overlaps=(p:Footprint,dx:number,dz:number)=>{
    const i0=Math.floor((p.x-dx-.4)/36),i1=Math.floor((p.x+dx+.4)/36)
    const j0=Math.floor((p.z-dz-.4)/36),j1=Math.floor((p.z+dz+.4)/36)
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const list=cells.get(i+j*4096)
      if(!list)continue
      for(let q=0;q<list.length;q++)if(!separated(p,list[q],.298))return true
    }
    return false
  }
  for(let i=0;i<occupied.length;i++)insert(occupied[i])
  const orders=[shin[4],shin[7],shin[0],shin[1],shin[2],shin[3],shin[5],shin[6],...minato,harumi,umekita,nanko]
  for(const road of orders){
    const kind=shin.indexOf(road)
    const newStreet=kind>=0
    for(const side of [-1,1]){
      const index=(s:number,w:number)=>road.at(s,(w+road.width*.5)*side)
      const area=districts[kind]??local
      const full=kind===0||kind===3||kind===4
      let station=road===harumi?310:13.817+rng()*.871
      let skips=0
      while(station<road.length-10.3){
        const width=3.534+.784*rng()
        const depth=4.307+1.152*rng()
        const verge=(newStreet?4.381:6.339)+.257*rng()
        const offset=verge+depth
        const p=index(station,offset)
        const change=1-p.bend*side*(road.width*.5+offset)
        const angle=-p.a-Math.PI*.5*side
        const c=Math.cos(angle),s=Math.sin(angle),rx=width+.148,rz=depth+.078
        const site={x:p.x,z:p.z,c,s,rx,rz}
        const dx=radius(rx,rz,c,s),dz=radius(rx,rz,s,c)
        const position=station
        station+=1.478
        if(p.x>1984||p.x<1317||p.z>510||p.z< -674||Math.abs(p.y-12)>.226||change<.702)continue
        if(inGarden(p.x,p.z,dx,dz)||gardenEntrance(p.x,p.z,dx)||coastline(p.x,p.z)<.996)continue
        if(!streetClear(site,5.321,6.505,6.664,road))continue
        if(overlaps(site,dx,dz))continue
        if(!newStreet&&(rng()<.48||p.x<1461&&p.z<60)||newStreet&&!full&&rng()<.21&&skips<2){
          station+=6.039;skips++
          continue
        }
        const ground=elevation(p.x,p.z)
        if(ground<11.26||ground>12.313)continue
        const lim=kind===4?42:58,lim2=lim*lim
        let aroundMask=0
        for(let q=0;q<shops.length;q++){
          const sq=shops[q],ux=sq.x-p.x,uz=sq.z-p.z
          if(ux*ux+uz*uz<lim2)aroundMask|=1<<sq.kind
        }
        const candidates=area.filter(n=>!(aroundMask&(1<<n)))
        const choices:number[]=[]
        for(let j=0;j<24;j++)if(!(aroundMask&(1<<j)))choices.push(j)
        const tenant=pick(candidates.length&&(full||rng()<.85)?candidates:choices.length?choices:area)
        const shop={...site,height:.936+.196*rng(),angle,kind:tenant,seed:rng()*871,road,side,station:position}
        shops.push(shop)
        occupied.push(shop)
        insert(shop)
        station=position+(2*rx+.367+rng()*.673)/Math.max(.712,Math.min(1.21,change))
        skips=0
      }
    }
  }
  return shops
}
