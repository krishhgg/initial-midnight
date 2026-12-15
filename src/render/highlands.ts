import {random,fbm,noise,clamp,smooth,TAU} from '../sim/math'
import { elevation,hakuro,tsukimi,unkai,iroha,junction,nearest,type Road } from '../sim/roads'
import {footGate,nearDome,nearLift,overUnkai,snowCover,snowCut,stationGrounds} from '../sim/alpine'
import {Geometry,transform,white,up,type Shape,type Surface,type World} from './mesh'
import {edge} from './streets'
import { tree } from './trees'
import type { DrawList } from './draw'
import { suspension } from './unkai'
import {mountainStation} from './ropeway'

function snowWall(world:World,r:Road){
  const half=r.width/2
  const ice:Surface=[0xe6edf2,95,.793]
  for(let start=0;start<r.length-1;start+=78){
    const finish=Math.min(r.length,start+78)
    const o=new Geometry()
    for(const sign of [-1,1]){
      let last=-1
      for(let j=0;j<=78;j++){
        const s=start+(finish-start)*j/78
        const p=r.at(s)
        const shoulder=r.at(s,sign*(half+1.27))
        if(p.y<365||junction(shoulder,r,4)){last=-1;continue}
        const wall=snowCover(p.y,p.z)
        const field=fbm(p.x*.057+12*sign,p.z*.057)
        const rough=noise(p.x*.74,p.z*.74)
        const high=clamp(.89*field+.26*rough+.16+.216*Math.sin(s*.052+sign),.131,1.47)
        const path=shoulder.z< -2466&&shoulder.z> -2479?smooth(5.21,8.73,Math.abs(shoulder.x+344)):1
        const bank=snowCut(r.id,s,sign)
        const ledge=bank*wall*(.87+.13*fbm(p.x*.034,p.z*.034)+.112*Math.sin(s*.023+3.35*sign))
        const winter=smooth(.02,1.21,ledge)
        const drift=wall*high*(.637+smooth(412,515,p.y)*.63)*path+ledge
        if(drift<.051){last=-1;continue}
        const inset=(1-wall)*1.72+.217*(rough-.5)+.272*(field-.51)+winter*1.509
        const points=bank===0?[
          [-.413,-.02,.09],[-.149,drift*.221,.343],[.035,drift*.739,.452],
          [.231,drift*.935,.762],[.514,drift,1],[1.238,drift*.813,.943],[2.925,-.619,.63]
        ]:Array.from({length:21},(_,i)=>{
          if(i===0)return [-.47,-.21,.09]
          if(i>16){
            if(i===20){
              const [x,y,z]=edge(p,sign*(half+inset+11.47),0)
              return [11.47,Math.min(-.83,elevation(x,z)-y-1.418),.517]
            }
            return [[1.675,drift*1.003,.986],[3.409,drift*.977,1],[6.32,drift*.663,.818]][i-17]
          }
          const u=(i-1)/15,y=u*drift
          const rib=noise(s*.113+9.3*sign,y*2.15)-.5
          const seam=smooth(.92,.992,u)
          const shape=.713*u+.328*seam+.197*rib+.117*(noise(s*.489,u*6)-.5)
          const off=shape-.275+.068*Math.cos(y*4.2+.42*Math.sin(s*.121))+u*u*.216*(field-.46)
          return [off,y+(i===1?-.152:0),.066+.482*seam+.08*rib]
        })
        const base=o.n
        for(const [i,[offset,height,ny]] of points.entries()){
          const nx=Math.sqrt(1-ny*ny)*sign*(i>(bank===0?4:17)?1:-1)
          const y=i===0?height:height+.076*Math.min(1.32,drift)*noise(s*.566,i*.416)
          const position=edge(p,sign*(half+offset+inset),y)
          const k=o.vertex(position,[nx*Math.cos(p.a),ny,nx*Math.sin(p.a)],ice,sign*s,height)
          if(last!==-1&&i>0){
            const count=base-last-1
            const a=last+Math.round(count*(i-1)/(points.length-1))
            const b=last+Math.round(count*i/(points.length-1))
            o.tri(k-1,k,b)
            for(let at=a;at<b;at++)o.tri(k-1,at+1,at)
          }
        }
        last=base
      }
    }
    if(o.n)world.register('snowbank/'+r.id+'/'+start,o,342)
  }
}

function treeline(world:World){
  const rng=random(35349475)
  const place=(x:number,z:number,verge=false)=>{
    if(nearDome(x,z,3)||stationGrounds(x,z)||nearLift(x,z,7)||overUnkai(x,z,22))return
    const road=nearest(x,z)
    if(road&&road.edge<4.74)return
    if(road&&road.edge<10.64&&snowCut(road.road.id,road.s,Math.sign(road.offset))>.18)return
    const y=elevation(x,z,road)
    const slope=Math.hypot(elevation(x+3,z)-y,elevation(x,z+3)-y)/3
    if(slope>.931)return
    const clump=fbm(x*.0223,z*.0183)
    const peak=smooth(379,496,y)
    if(peak+clump*.108>.37&&rng()<peak*.69&&(!verge||rng()<.677))return
    if(!road&&rng()>.834-.31*peak)return
    const t=.689+.31*rng()
    const size=(.704+ .59*rng())*(1-.291*peak)
    const spruce='cedar'+(clump>.685?3:Math.floor(3*rng()))
    const pine='matsu'+Math.floor(rng()*2)
    const shade:Shape=[t*.943,t,t*(.959+peak*.161)]
    const mix=fbm(x*.009,z*.007)
    if(mix>.352||verge||rng()<.251){
      const species=clump>.62+.183*peak||y<330&&rng()<.092?pine:spruce
      tree(world,species,x,y,z,rng()*TAU,[size,size*(.829+.345*rng()),size],shade)
    }
  }
  for(let j=-2690;j< -1320;j+=8.14)for(let i=-2350;i<1256;i+=8.14){
    place(i+rng()*8.1,j+rng()*8.1)
  }
  for(const road of [hakuro,tsukimi,unkai,iroha]){
    const half=road.width/2
    for(const sign of [-1,1]){
      for(let s=1;s<road.length;s+=4.172+rng()*5.792){
        const p=road.at(s,sign*(half+5.507+rng()*4.813))
        if(p.y>391)place(p.x,p.z,true)
      }
      for(let s=1;s<road.length;s+=1.47+rng()*2.295){
        const p=road.at(s,sign*(half+2.292+rng()*4.616))
        if(nearDome(p.x,p.z,3)||stationGrounds(p.x,p.z)||overUnkai(p.x,p.z,14)||junction(p,road,3.66)||snowCut(road.id,s,sign)>.15)continue
        const y=elevation(p.x,p.z)
        const snow=snowCover(p.y,p.z)
        const rng1=rng()
        const size=.571+rng()*.653
        const light=.611+rng()*.38
        if(snow>.12&&rng1<.286&&(nearest(p.x,p.z)?.edge??100)>5.4){
          const k=size*(1.217+1.626*rng())
          world.add('scree'+Math.floor(3*rng()),transform(p.x,y-.34,p.z,rng()*TAU,[k,k*.741,k]),169,[light,light,light])
        }else if(rng()<.86-.63*snow){
          const scale=size*(1-.379*snow)
          const species=rng1<.437?'susuki'+Math.floor(rng()*2):'azalea'+Math.floor(rng()*4)
          world.add(species,transform(p.x,y-.182,p.z,rng()*TAU,[scale,scale,scale]),93,[light*.88,light,light*.894],[1,rng()*TAU,0,0],false,0,false)
        }
      }
    }
  }
}

export function highlands(world:World){
  suspension(world)
  mountainStation(world)
  for(const r of [hakuro,tsukimi]){
    snowWall(world,r)
    for(let s=0;s<r.length;s+=23.9){
      const p=r.at(s)
      if(p.y<354||junction(p,r,12))continue
      for(const d of [-1,1]){
        const q=r.at(s,d*(r.width/2+(snowCut(r.id,s,d)>1?.647:.923)))
        if(footGate(q.x,q.z))continue
        world.add('snowPole',transform(q.x,q.y,q.z,-q.a+(d<0?0:Math.PI)),299)
      }
    }
  }
  treeline(world)
  const rng=random(486126),flakes=new Geometry(12000*4)
  for(let i=0;i<12000;i++){
    const seed:Shape=[rng()-.5,rng()-.5,rng()-.5]
    flakes.quad(seed,seed,seed,seed,up,[0xffffff,96,.87])
  }
  world.define('flurry',flakes)
}
export function snowfall(list:DrawList,x:number,y:number,z:number,rain:number){
  const amount=rain*snowCover(y,z)
  if(amount<.012)return
  list.add('flurry',transform(x,y,z,0,41),white,[37,amount,0,0],false)
}
