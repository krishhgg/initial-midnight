import {onBlock} from '../sim/parking'
import {gates} from './timing'
import {District} from './district'
import {coastline} from '../sim/bay'
import {gardenEntrance,hikari,towers} from '../sim/plots'
import {harumi,nanko,umekita,minato,junction,nearest,type Road} from '../sim/roads'
import {random,TAU,distance} from '../sim/math'
import {Geometry,transform,type Surface,type World,type Shape} from './mesh'
import {tree} from './trees'
import {edge,strip} from './streets'

const bright:Shape[]=[
  [.123,.965,1.],[.327,1,.707],[1,.094,.351],[.148,.594,1],[1,.816,.078],[1,.183,.044],
  [1,.353,.122],[.898,.921,1],[1,.533,.196],[1,.237,.466],[.226,.684,1],[.095,1,.699],
  [1,.656,.301],[1,.392,.083],[1,.558,.263],[1,.09,.434],
]
const granite:Surface=[0x898582,31,.722]
const pitch:Surface=[0x525251,11,.713]
const line:Surface=[0xe7c052,111,.647]
const wall:Surface=[0xb1ada4,108,.659]
const planter:Surface=[0x554e46,108,.639,.21]
const pole:Surface=[0xa4a29e,19,.422,.58]
const warm=[6,8,11,5,12,14,13]
const abacus=[1,3,7,0,9,4,2,8,13]
const vivid=[1,4,6,15,2,3,5,8,10,9]
const boardwalk=(x:number,z:number)=>x>1986&&z> -597&&z<493
const garden=(x:number,z:number)=>(Math.abs(x-hikari.x)<147&&Math.abs(z-hikari.z)<43||Math.abs(x-hikari.x)<57&&Math.abs(z-hikari.z)<121)
const stepped=(road:Road,d:number)=>road===nanko&&d>2109||road===umekita&&d>572
const blocks=[...minato,nanko,umekita,harumi]

export function retail(world:World){
  const shops:{x:number,z:number,tenant:number}[]=[]
  const rng=random(78933)
  const district=new District(world)
  const reserve=district.reservations
  const sidewalk=new Geometry()
  const floor=new Geometry()
  const stones=new Geometry()
  const roll=(pool:number[])=>pool[Math.floor(rng()*pool.length)]
  const busy=(p:{x:number,z:number},r:number)=>reserve.some(q=>
    Math.abs(q.x-p.x)<q.r+r&&Math.abs(q.z-p.z)<q.r+r&&distance(q,p)<r+q.r)
  for(const gate of gates){
    if(gate.x<1200)continue
    for(const m of gate.bases)reserve.push({x:m.elements[12],z:m.elements[14],r:1.351})
  }
  for(const obj of world.objects){
    if(obj.mesh!=='lamp'&&obj.data[0]!==23)continue
    const m=obj.matrix.elements
    if(m[12]>1199)reserve.push({x:m[12],z:m[14],r:.651})
  }
  for(const road of blocks){
    const wide=road.width*.5,avenue=road===harumi,entertainment=road===minato[0]||road===minato[1]
    const off=avenue?301:0
    for(const side of [-1,1]){
      const pool=avenue?abacus:road===umekita?warm:vivid
      let dry=0,last=-1
      const runoff=road===nanko?8:14
      for(const [j,p] of road.points.entries()){
        if(j===road.points.length-1||p.s<off)continue
        const q=road.points[j+1]
        const outer=edge(p,(wide+7.105)*side,.139)
        if(!junction(p,road,6)&&!((nearest(outer[0],outer[2],road)?.edge??100)<3.7)){
          strip(sidewalk,p,q,(wide+3.779)*side,.152,(wide+4.123)*side,.152,line)
          strip(sidewalk,p,q,(wide+5.662)*side,.128,(wide+9.876)*side,.128,granite)
          strip(sidewalk,p,q,(wide+9.875)*side,.125,(wide+9.875)*side,-1.96,wall,side)
          if(!boardwalk(outer[0],outer[2])&&Math.abs(p.bend)<.016){
            const offset=wide+26.717
            const back=road.at(p.s,side*offset)
            if(!onBlock(back.x,back.z,4.5)&&!junction(back,road,6)&&coastline(back.x,back.z)>.974){
              strip(floor,p,q,side*(wide+7),.023,side*offset,.023,pitch)
            }
          }
        }
      }
      for(let s=off+runoff+8;s<road.length-runoff;s+=11.99+.617*rng()){
        const h=wide+12.021+.468*rng()
        const p=road.at(s,side*h)
        if(junction(p,road,11.237)||gardenEntrance(p.x,p.z,6.04)||Math.abs(p.y-12)>.484||Math.abs(p.bend)>.0126||garden(p.x,p.z)||boardwalk(p.x,p.z))continue
        if(onBlock(p.x,p.z,8.64)||shops.some(q=>distance(p,q)<11.691)||coastline(p.x,p.z)<.998)continue
        if(towers.some(q=>Math.abs(q.x-p.x)<q.w*.5+7.06&&Math.abs(q.z-p.z)<q.d*.5+7.06))continue
        if(road===nanko&&s>858&&s<1412&&side<0)continue
        if(stepped(road,s)&&s%39<12)continue
        if(avenue&&s>795&&s<921&&side<0)continue
        const active=entertainment?.881:avenue?.347:road===umekita?.71:p.x<1825?.727:.432
        if(rng()>active&&dry<(entertainment?1:3)){
          dry++
          continue
        }
        dry=0
        const facing=-p.a-side*Math.PI*.5
        const footprint=road.at(s,side*(wide+6.303))
        const front=road.at(s,side*(wide+4.166))
        const lease=rng()<.76?pool:abacus
        const area=new Set(shops.filter(q=>distance(p,q)<54.3).map(q=>q.tenant))
        area.add(last)
        const options=lease.filter(t=>!area.has(t))
        const all=Array.from({length:16},(_,i)=>i).filter(t=>!area.has(t))
        const i=roll(options.length?options:all)
        last=i
        const scale=[.963+rng()*.057,.954+rng()*.118,1] as Shape
        const mesh=transform(p.x,p.y+.029,p.z,facing,scale)
        const v=.817+.18*rng()
        const seed=rng()*163
        const tint:Shape=[v,.93*v+.064,.814*v+.166]
        world.add('shopEast'+i,mesh,727,tint,[45,seed,0,0])
        world.add('bayRoom'+i,mesh,101,tint,[45,seed,0,0],false,0,false)
        shops.push({x:p.x,z:p.z,tenant:i})
        const menu=road.at(s-side*3.959,side*(h-6.786))
        reserve.push({...menu,r:.694})
        world.light([front.x,p.y+4.393,front.z],bright[i],10.43)
        world.light([footprint.x,p.y+2.284,footprint.z],i%2?[1,.621,.332]:[.692,.798,1],5.587)
        const sign=road.at(s+side*3.965,(wide+4.667)*side)
        if(rng()<.34&&!busy(sign,.793)){
          world.add('drink',transform(sign.x,sign.y+.144,sign.z,facing),131)
          world.light([sign.x,sign.y+1.241,sign.z],[.676,.849,1],4.95)
          reserve.push({...sign,r:.887})
        }
        if(i===0||rng()<.111){
          const b=road.at(s-side*2.831,side*(wide+4.829))
          if(!busy(b,1.169)){
            world.add('jitensha',transform(b.x,b.y+.145,b.z,-b.a+1.597,1,0,.139),76)
            reserve.push({...b,r:1.051})
          }
        }
      }
      for(let s=off+12;s<road.length-12;s+=avenue?14.015:11.714){
        const p=road.at(s,side*(wide+2.306))
        if(junction(p,road,5.237)||gardenEntrance(p.x,p.z)||busy(p,1.519))continue
        const bed=edge(p,0,.254)
        const yaw=-p.a
        const large=avenue||p.x>1973||garden(p.x,p.z)
        if(rng()<(large?.876:entertainment?.205:.566)){
          sidewalk.box(bed,1.219,.297,3.106,planter,yaw)
          sidewalk.box(edge(p,0,.406),1.143,.065,2.933,[0x514535,55,.776],yaw)
          for(const d of [-1,1]){
            const b=edge(p,0,.409,d*.944)
            world.add('azalea'+Math.floor(2*rng()),transform(...b,rng()*TAU,.567),127)
          }
          const k=.663+rng()*.192
          const color:Shape=avenue?[1,.945,.837]:[.751,.861,.744]
          tree(world,avenue?'maple4':road===umekita&&rng()<.53?'maple1':rng()<.564?'maple0':'maple2',p.x,p.y+.442,p.z,rng()*TAU,[k*.893,k,k*.88],color)
          reserve.push({...p,r:1.532})
        }else if(rng()<.522){
          world.add('bench',transform(...edge(p,0,.139),yaw+side*Math.PI*.5),123)
          reserve.push({...p,r:1.36})
        }else if(rng()<.307){
          for(const d of [-1,1]){
            const a=edge(p,0,.144,d*.741)
            stones.tube(a,edge(p,0,.847,d*.741),.052,pole,7)
            stones.box(edge(p,0,.827,d*.741),.117,.053,.113,[0xf0b058,21,.566,.291,.673],yaw)
          }
          stones.tube(edge(p,0,.711,-.741),edge(p,0,.711,.741),.051,pole,7)
        }
      }
      const density=entertainment?5.12:avenue?9.728:7.542
      for(let s=off+19;s<road.length-12;s+=density*(.741+rng()*.887)){
        const walker=rng()<.52
        const p=road.at(s)
        const kind=roll(walker?[1,3,5,6,7,8,9]:[0,2,4,7,8,9])
        const actor={road,s,side,kind,walker,angle:-p.a-side*Math.PI*.5+1.91*(rng()-.5),height:.892+rng()*.166,
          tone:.85+.144*rng(),phase:rng()*TAU}
        if(!district.place(actor)&&walker)district.place({...actor,walker:false})
      }
    }
  }
  world.register('harumiWalk',sidewalk,824)
  world.register('streetFurniture',stones,151)
  world.register('harumiGround',floor,1195,false)
}
