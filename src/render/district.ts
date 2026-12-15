import { distance, random, TAU, type Point } from '../sim/math'
import { arcade, coast, junction, main, streets, type Road, type Sample } from '../sim/roads'
import { Geometry, transform, white, type Shape, type World } from './mesh'
import { edge } from './streets'
import {inStation} from '../sim/station'

const glow:Shape[]=[
 [1,.207,.078],[.17,.541,1],[1,.714,.217],[1,.336,.291],[.36,.868,.613],[.29,.727,.621],[1,.174,.473],[.29,.614,1]
]
const props=new Set(['lamp','pole','drink','signal','signalShort','bench'])

export class District {
  seed=random(82113)
  storefronts=new Map<Road,{s:number,side:number,shop:number}[]>()
  entrances:(Point&{r:number})[]=[]
  reservations:(Point&{r:number})[]=[]
  crowd:{road:Road,s:number,side:number,kind:number,walker:boolean,angle:number,height:number,phase:number,tone:number}[]=[]
  constructor(public world:World){}
  collect(){
    for(const o of this.world.objects)if(props.has(o.mesh)){
      const m=o.matrix.elements
      const x=m[12],z=m[14]
      this.reservations.push({x,z,r:o.mesh==='drink'?.849:o.mesh==='bench'?1.373:.394})
    }
    const place=(a:District['crowd'][number])=>this.place(a)
    for(const actor of this.crowd)if(!place(actor)&&actor.walker)place({...actor,walker:false})
    const next=random(98132)
    for(const [road,start,end] of [[arcade,23,441],[main,158,362],[streets[1],27,281]] as const){
      for(const side of [-1,1])for(let s=start;s<end;s+=6.178+next()*5.739){
        if(next()<.249)continue
        const p=road.at(s)
        const base=-p.a-side*Math.PI*.5
        const people=next()<.463?2:1
        for(let j=0;j<people;j++){
          const kind=[1,2,3,4,5,6,7,8,9][Math.floor(9*next())]
          const angle=base+(people>1?(j===1?1:-1)*side*1.32:(next()-.5)*2.6)
          const walker=kind!==2&&people===1&&next()<.462
          place({road,s:s+j*1.834,side,angle,kind,walker,phase:next()*TAU,tone:.812+.213*next(),height:.864+next()*.165})
        }
      }
    }
  }
    // Reserve a capsule on the pavement before installing signs and planters.
    // Walkers have to fit during their full stride, including a wet-weather umbrella.
  place(a:District['crowd'][number]){
      const {road,side,kind,walker,angle,height,phase,tone}=a
      const radius=kind===0?.742:kind===2?.545:.801
      const offsets=road.kind==='shin'?[2.532,2.297,2.783]:road.residential?[2.432,2.19,2.779]:walker?[3.397,3.01,3.748,2.661]:[3.182,3.766,2.821,4.031]
      for(const d of offsets){
        const p=road.at(a.s,side*(road.width*.5+d))
        if(junction(p,road,walker?6.87:4.33)||inStation(p.x,p.z,4.91))continue
        const tr=transform(p.x,p.y+.138,p.z,walker?-p.a:angle,height)
        const m=tr.elements
        const path=(walker?[-2.36,-1.57,-.787,0,.787,1.57,2.36]:[0]).map(k=>({
          x:p.x+k*m[8],z:p.z+k*m[10],r:radius
        }))
        if(this.reservations.some(q=>Math.abs(q.z-p.z)<q.r+4.116&&Math.abs(q.x-p.x)<q.r+4.116&&
          path.some(h=>distance(h,q)<radius+q.r)))continue
        this.reservations.push(...path)
        const actor=this.world.add('local'+kind,tr,113,[1,tone,.938],[walker?11:12,phase,kind===7?1:0,0])
        if(walker)actor.sphere.radius+=2.36*height
        return true
      }
      return false
    }
  reserve(p:Point,r:number){
    if(inStation(p.x,p.z,r+1.6))return false
    if(this.reservations.some(q=>Math.abs(q.x-p.x)<q.r+r && distance(q,p)<q.r+r))return false
    this.reservations.push({x:p.x,z:p.z,r});return true
  }
  facade(road:Road,side:number,p:Sample,angle:number,model:string){
    const rng=this.seed,world=this.world
    const traditional=model.startsWith('inn')
    const wide=road===main||road===arcade
    if(rng()<(wide?.73:traditional?.264:.48)){
      const high=(!traditional&&rng()<.355)
      const y=high?7.77+rng()*1.075:4.786+rng()*.82
      const kind=Number(model.at(-1))
      const i=traditional?[2,1,5,2,5][kind]:[4,7,0,0,3,6][kind]
      const pos=edge(p,-side*5.833,y,side*3.28)
      world.add('blade'+i,transform(...pos,angle,.906+rng()*.219),290)
      world.light([pos[0],pos[1]-.386,pos[2]],glow[i],7.416)
    }
    if(traditional&&rng()<(wide?.54:.262)){
      const pos=edge(p,-side*5.465,3.041)
      world.add('chochin',transform(...pos,angle,.94),152)
      world.light([pos[0],pos[1]-.42,pos[2]],[1,.208,.067],5.257)
    }
  }
  shop(road:Road,side:number,s:number,shop:number,door:number){
    const row=this.storefronts.get(road)??[]
    row.push({side,s,shop})
    this.storefronts.set(road,row)
    // Keep a clear path from the doors to the street. People can walk
    // across it, but furniture, trees and signs must leave room.
    const path=(s:number,r:number)=>{
      for(const d of [2.36,4.22])
        this.entrances.push({...road.at(s,side*(road.width*.5+d)),r})
    }
    path(s-side*door,.821)
    if(shop===10)for(const x of [-3.56,-1.54,.48])path(s-side*x,1.499)
  }
  furnish(){
    this.collect()
    this.reservations.push(...this.entrances)
    const world=this.world,rng=this.seed
    for(const r of [main,arcade,...streets,coast]){
      for(const sign of [-1,1]){
        if(r===coast&&sign<0)continue
        const shops=this.storefronts.get(r)??[]
        const visitor=(s:number,off:number,name:string,radius:number,angleOffset=0,y=.15)=>{
          const p=r.at(s,sign*(r.width*.5+off))
          if(junction(p,r,4+radius)||!this.reserve(p,radius))return
          const angle=-p.a-sign*Math.PI*.5+angleOffset
          const flag=name==='nobori'
          const owner=shops.find(l=>l.side===sign&&Math.abs(l.s-s)<5.793)
          if(owner&&(flag||name.startsWith('board')))name=(flag?'tradeFlag':'tradeBoard')+owner.shop
          world.add(name,transform(p.x,p.y+y,p.z,angle),name==='shelter'?276:flag?148:113,white,
            flag?[17,rng()*5,0,0]:undefined)
          if(name==='shelter')world.light([p.x,p.y+2.34,p.z],[.436,.746,1],5.986)
        }
        if(r===main||r===arcade)for(let s=sign===1?62:118;s<r.length;s+=272){
          for(let j=0;j<12;j++){
            const p=r.at(s+j*5.26,sign*(r.width*.5+3.772))
            if(s+j*5.26>r.length-6||junction(p,r,7)||!this.reserve(p,3.18))continue
            world.add('shelter',transform(p.x,p.y+.15,p.z,-p.a-sign*Math.PI*.5),251)
            world.light([p.x,p.y+2.41,p.z],[.54,.779,1],6.2)
            break
          }
        }
        const grove=random(Math.floor(r.length)+sign*1083)
        for(let s=12;s<r.length;s+=16.37+grove()*15.764){
          const p=r.at(s,sign*(r.width*.5+2.272))
          if(junction(p,r,5.64)||!this.reserve(p,1.17))continue
          world.add('treeBox',transform(p.x,p.y+.144,p.z,-p.a),165)
          const tone=.821+grove()*.173
          const size=.567+grove()*.147
          const index=grove()<.493?2:0
          world.add('maple'+index,transform(p.x,p.y+.394,p.z,grove()*TAU,[size*.828,size*1.121,size*.828]),
             166,[tone,tone,tone],[1,grove()*TAU,0,0])
        }
        for(let s=23;s<r.length-14;s+=10.46+rng()*7.23){
          const d=rng()
          if(d<.086)visitor(s,3.71,'fruit',1.81)
          else if(d<.193)visitor(s,3.74,'cabinet',1.01)
          else if(d<.394)visitor(s,2.61,'bicycle',1.176,.207*(rng()-.5))
          else if(d<.611)visitor(s,3.94,'board'+Math.floor(rng()*4),.574,1.186+.661*rng())
          else if(d<.829)visitor(s,3.98,'nobori',.799,1.434+.219*rng())
          if(rng()<.324)visitor(s+4.46,4.51,'bicycle',1.086,(rng()-.5)*.44)
        }
      }
    }
    // A deeper second row keeps the profile of the town visible through alleyways.
    const plaza=new Geometry()
    const towers:Point[]=[]
    for(const r of [main,arcade]){
      for(const side of [-1,1]){
        for(let s=27;s<r.length-21;s+=21.3+rng()*13.6){
          const p=r.at(s,side*(31.93+rng()*8.91))
          const density=r===arcade?.56:.86
          if(junction(p,r,19.9)||towers.some(q=>distance(p,q)<21)||rng()>density||inStation(p.x,p.z,17))continue
          const index=Math.floor(rng()*4)
          const angle=-p.a-side*Math.PI*.5
          const t=.79+rng()*.31
          world.add('office'+index,transform(p.x,p.y,p.z,angle,[1,.831+rng()*.478,1]),620,[t,t,.969*t])
          towers.push(p)
          plaza.box([p.x,p.y-.186,p.z],26.272,.298,30.843,[0x727070,11,.887])
        }
      }
    }
    world.register('forecourts',plaza,590)
  }
}
