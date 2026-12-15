import {inVillage} from '../sim/cove'
import {gardenFootprint,nearTeaGate,teaClearance} from '../sim/sayo'
import {inMill} from '../sim/timber'
import {streamClearing} from '../sim/brook'
import {clearBank} from './strata'
import { Sphere, type Vector3 } from 'three'
import { overUnkai, stationGrounds, snowCut } from '../sim/alpine'
import { clamp, noise, random, smooth, TAU } from '../sim/math'
import { onLot, onsen } from '../sim/parcels'
import {onTerrace,stairFoot} from '../sim/nanase'
import { bridge, junction, nearest, pass, roads, type Road, waterLine } from '../sim/roads'
import { underCover } from '../sim/tunnel'
import { field, railClearance } from '../sim/valley'
import { transform, type World } from './mesh'
import type {Cluster} from './visibility'

const step=16
const span=84
type Plot={road:Road,s:number,x:number,z:number,seed:number,active?:Cluster}
const key=(i:number,j:number)=>i*8192+j

// Each strip is deterministic. A new 16 m section enters the working set
// well before its first blade can be seen. Only the road index is global.
export class Understory {
  index=new Map<number,Plot[]>()
  previous:Plot[]=[]
  constructor(readonly ground:World['ground'],readonly bounds:Map<string,Sphere>){
    for(const [i,road] of roads.entries()){
      if(road.urban||road.kind==='helix')continue
      for(let s=0;s<road.length;s+=step){
        if(road.kind==='tsubaki'&&inVillage(s+step*.5,9.711))continue
        const {x,y,z}=road.at(s+step*.5)
        if(y>411||road.kind==='express'&&(z> -793||x>2163&&z> -1187))continue
        const k=key(Math.floor(x/span),Math.floor(z/span))
        const plot={road,s,x,z,seed:Math.imul(i+1,81963421)^Math.imul(s+19,807833)}
        const cell=this.index.get(k)
        if(cell)cell.push(plot)
        else this.index.set(k,[plot])
      }
    }
  }
  move(center:Vector3,clusters:Cluster[]){
    const current:Plot[]=[]
    const reach=span+40
    for(let j=Math.floor((center.z-reach)/span);j<=Math.floor((center.z+reach)/span);j++)
    for(let i=Math.floor((center.x-reach)/span);i<=Math.floor((center.x+reach)/span);i++){
      const plots=this.index.get(key(i,j))
      if(!plots)continue
      for(const plot of plots){
        if((plot.x-center.x)**2+(plot.z-center.z)**2>reach**2)continue
        current.push(plot)
        plot.active??=this.populate(plot)
        if(plot.active.objects.length)clusters.push(plot.active)
      }
    }
    for(const old of this.previous){
      if((old.x-center.x)**2+(old.z-center.z)**2>reach**2)old.active=undefined
    }
    this.previous=current
  }
  populate({s:start,road,seed}:Plot){
    const cluster:Cluster={objects:[],bounds:new Sphere(),range:0,shadow:false,probe:false}
    if(!this.ground)return cluster
    const rng=random(seed)
    const floor=random(seed^0x3ed250a1)
    const half=road.width*.5
    const length=Math.min(road.length,start+step)
    const high=road.id==='tsukimi'||road.id==='hakuro'
    for(const sign of [-1,1]){
      // The first bed hugs the graded shoulder. Farther bands break into
      // small colonies, leaving glimpses of the forest floor between them.
      for(let row=0;row<5;row++){
        const distance=[1.584,2.482,4.431,7.11,11.86][row]
        const spacing=[1.418,1.564,1.848,2.31,2.666][row]
        for(let s=start+rng()*spacing;s<length;s+=spacing*(.816+rng()*.373)){
          const depth=distance+(road.kind==='express'?.728:0)+[.326,1.64,2.98,5.61,10.67][row]*rng()
          if(road===pass&&sign<0&&s<90||onsen(road.id,s,5)||underCover(road,s,5)||high&&snowCut(road.id,s,sign)>.254)continue
          const p=road.at(s,sign*(half+depth))
          if(road.kind==='katsura'&&teaClearance(p.x,p.z)<1.7)continue
          if(road.kind==='nanase'&&(onTerrace(p.x,p.z,.53)||stairFoot(p.x,p.z,.43)||clearBank(s,sign*(half+depth))||streamClearing(p.x,p.z,.3)||inMill(p.x,p.z,1.527)))continue
          if(road.kind==='katsura'&&(gardenFootprint(road.kind,s,sign*(half+depth))||nearTeaGate(s,sign,3.512)))continue
          if(p.y>382||stationGrounds(p.x,p.z)||overUnkai(p.x,p.z,3)||bridge(p.x,p.z))continue
          if(onLot(p.x,p.z,1.234)||field(p.x,p.z)>.401||p.x< -1090&&railClearance(p.x,p.z)<6.4)continue
          if(junction(p,road,3.273))continue
          if(row>=2&&(nearest(p.x,p.z)?.edge??100)<2.26)continue
          const soil=this.ground(p.x,p.z)
          if(!soil||soil.y<waterLine+.129||Math.abs(soil.dx)+Math.abs(soil.dz)>1.257)continue
          const shade=noise(p.x*.051+71.17,p.z*.051+68.96)
          const seedHead=noise(p.x*.087,p.z*.092)
          const colony=noise(p.x*.167,p.z*.167)
          const light=clamp((.813+rng()*.279)*(.812+.311*seedHead),.626,1.216)
          if(row>1&&rng()<smooth(.46,.917,seedHead)*.61)continue
          const edge=row===0
          const bloom=shade>.547&&seedHead<.367&&colony>.507
          const fern=shade<.431||rng()<.223
          const brush=row<2&&colony<.667?'tuft':bloom?'windflower':fern?'bracken':'sasa'
          const mesh=edge?'sedge'+(shade>.791?2:seedHead>.413?0:1):brush+(rng()<.511?0:1)
          const scale=edge?.951+rng()*.189:(.756+rng()*.584)*[1,1,1.1,1.31,1.635][row]
          const h=edge?.591+shade*.635+rng()*.318:1.091-rng()*.316
          const a=edge?-p.a+.147*(rng()-.5):rng()*TAU
          const dx=soil.dx*Math.cos(a)-soil.dz*Math.sin(a)
          const dz=soil.dx*Math.sin(a)+soil.dz*Math.cos(a)
          const matrix=transform(p.x,soil.y-.014,p.z,a,[scale,h*scale,scale],-Math.atan(dz),Math.atan(dx/Math.hypot(1,dz)))
          const sphere=this.bounds.get(mesh)!.clone().applyMatrix4(matrix)
          const range=(edge?47:brush==='tuft'?43:64)+rng()*7.63
          const cast=!edge&&brush!=='tuft'&&row<=3
          const scarlet=mesh==='windflower1'
          cluster.objects.push({mesh,matrix,sphere,max:range,min:0,cast,reflect:false,
            tint:[light*(scarlet?1.02:.938+shade*.157),light,light*(bloom?.98:.826+colony*.189)],
            data:[42,rng()*TAU,range,scale]})
          cluster.bounds.union(sphere)
          cluster.range=Math.max(cluster.range,range)
          cluster.shadow||=cast
          if(row<2||p.y>351||road.kind==='express')continue
          // A damp hollow supports a patch of broad ferns. Blades of
          // coarse grass prefer a gap in the cover. Each scatter follows
          // the grade of the actual triangle that its roots land on.
          const damp=noise(p.x*.073+12.4,p.z*.083-31.47)
          const opening=noise(p.x*.128-7.6,p.z*.134+61)
          const patch=damp>.48?(.418+damp*.65):(.246+.61*opening)
          const deadwood=depth>5.4&&floor()<(.087+.087*damp)
          const count=1+Math.floor(patch*(1.3+3.5*floor()))
          for(let j=0;j<count;j++){
            const debris=j===0&&deadwood
            const bearing=floor()*TAU
            const shift=debris?2.351:.626+floor()*1.784
            const x=p.x+Math.sin(bearing)*shift,z=p.z+Math.cos(bearing)*shift
            const earth=this.ground(x,z)
            if(!earth||earth.y<waterLine+.22||Math.abs(earth.dx)+Math.abs(earth.dz)>1.183)continue
            const point=nearest(x,z)
            if(point&&point.edge<(debris?4.35:1.97))continue
            if(onLot(x,z,1.62)||field(x,z)>.37||bridge(x,z)||x< -1090&&railClearance(x,z)<6.5)continue
            if(road.kind==='katsura'&&teaClearance(x,z)<1.7)continue
            if(road.kind==='nanase'&&(onTerrace(x,z,1.2)||stairFoot(x,z,1.14)||clearBank(s,sign*(half+depth))||streamClearing(x,z,.7)||inMill(x,z,2.4)))continue
            if(stationGrounds(x,z)||overUnkai(x,z,4))continue
            const fronds=damp+.278*floor()>.649
            const fallen=debris&&floor()<.493
            const kind=debris?(fallen?'windfall':'stump')+Math.floor(floor()*3):fronds?'grass0':'grass1'
            const angle=TAU*floor()
            const sine=Math.sin(angle),cosine=Math.cos(angle)
            const across=earth.dx*cosine-earth.dz*sine
            const grade=earth.dx*sine+earth.dz*cosine
            const width=debris?.714+.487*floor():.731+floor()*.818
            if(fallen){
              // On a crest, reject limbs that would bridge a gap in the
              // ground. Both ends must remain within the outer bark.
              const span=width*(kind==='windfall2'?1.51:kind==='windfall0'?.87:1.19)/Math.hypot(1,grade)
              const delta=(d:number)=>(this.ground!(x+sine*d,z+cosine*d)?.y??0)-earth.y-d*grade
              if(Math.max(Math.abs(delta(span)),Math.abs(delta(-span)))>width*.09)continue
            }
            const height=width*(debris?.881+floor()*.182:.561+floor()*.424)
            const m=transform(x,earth.y-.014,z,angle,[width,height,width],-Math.atan(grade),Math.atan(across/Math.hypot(1,grade)))
            const bounds=this.bounds.get(kind)!.clone().applyMatrix4(m)
            const reach=(debris?78:fronds?62:51)+floor()*13
            const shadow=debris||fronds&&row===2&&damp>.733
            const tone=(.682+.369*opening)*(.84+.348*floor())
            cluster.objects.push({mesh:kind,matrix:m,sphere:bounds,max:reach,min:0,cast:shadow,reflect:false,
              tint:[tone*(debris?1:1.08-.16*damp),tone,tone*(.791+.244*damp)],
              data:[debris?56:42,floor()*TAU,reach,fallen?1:0]})
            cluster.bounds.union(bounds)
            cluster.range=Math.max(cluster.range,reach)
            cluster.shadow||=shadow
          }
        }
      }
    }
    return cluster
  }
}
