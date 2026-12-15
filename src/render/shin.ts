import {insideBlocks} from './backlots'
import {arcades} from './arcade'
import {coastline} from '../sim/bay'
import {random,TAU} from '../sim/math'
import {commercialBase,tenants} from '../sim/storefronts'
import {yardPoint} from '../sim/houses'
import {shin,junction,elevation} from '../sim/roads'
import {District} from './district'
import {Geometry,transform,type World,type Shape,type Surface} from './mesh'
import {edge,strip} from './streets'
import {tree} from './trees'

const lamp:Shape[]=[
  [1,.138,.034],[1,.713,.098],[1,.541,.226],[1,.341,.226],[1,.771,.472],[1,.113,.037],[1,.271,.079],[1,.359,.517],
  [.082,.483,1],[1,.713,.035],[1,.046,.426],[.051,.97,.854],[1,.684,.284],[.413,.615,1],[.987,.253,.171],[.121,.811,.416],
  [1,.207,.074],[.263,.964,.632],[1,.465,.611],[1,.062,.262],[.177,.423,1],[.253,.842,1],[.984,.761,.174],[1,.546,.214]
]
const pavement:Surface=[0x898782,31,.779]
const pitch:Surface=[0x525254,11,.691]
const paths:Surface=[0xdbb04a,111,.587]
const curb:Surface=[0x79716b,108,.723]
const up:Shape=[0,1,0]

function pavedBlocks(world:World){
  const surface=new Geometry()
  // The reclaimed area is built up in courses below the cobbled footways.
  // Step down where the hill and retaining walls meet the old shoreline.
  for(let z=-704;z<542;z+=8){
    let start=-1
    for(let x=1304;x<=2016;x+=8){
      let flat=x<2000&&coastline(x+8,z+8)>.988&&coastline(x,z)>.988
      if(flat&&(x<1356||z< -686||z>491)){
        const center=elevation(x+4,z+4)
        flat=center>11.272&&center<12.344
      }
      if(flat&&start<0)start=x
      if(!flat&&start>=0){
        const y=11.921
        surface.quad([start,y,z],[x,y,z],[x,y,z+8],[start,y,z+8],up,pitch,start,z,x,z+8)
        start=-1
      }
    }
  }
  world.register('shinBase',surface,1877,false)
}
export function shinmachi(world:World){
  pavedBlocks(world)
  const rng=random(117218)
  const district=new District(world)
  const blocks=commercialBase()
  const pavementDetails=new Geometry()
  const surface=new Geometry()
  for(const o of world.objects){
    const m=o.matrix.elements
    const x=m[12],z=m[14]
    if(x<1194||x>2033||z< -733||z>585)continue
    if(o.mesh.startsWith('shopEast')){
      blocks.push({x,z,c:m[10],s:m[8],rx:Math.hypot(m[0],m[2])*5.799,rz:6.248})
    }
    if(['lamp','pole','drink','signal','signalShort','jitensha','bench'].includes(o.mesh)||o.mesh.startsWith('local'))
      district.reservations.push({x,z,r:o.mesh==='bench'?1.51:.845})
  }
  const sites=tenants(blocks)
  for(const p of sites){
    const {x,z,angle,seed,kind,road,side,station}=p
    const u=(p.rx-.148)/3.912,v=(p.rz-.078)/4.959
    const factor=.752+(seed%1)*.249
    const tint:Shape=[factor,.083+.917*factor,.115+.885*factor]
    const y=road.at(station).y
    const tr=transform(x,y+.004,z,angle,[u,p.height,v])
    world.add('shopShin'+kind,tr,824,tint,[45,seed,0,0])
    surface.box([x,y-.384,z],p.rx*2+.134,.85,p.rz*2+.931,pavement,angle)
    const main=road.kind!=='shin'
    const at=yardPoint(p,0,6.078*v)
    const sign=yardPoint(p,kind%2?-2.676*u:2.676*u,5.719*v)
    district.reservations.push({...sign,r:.738})
    world.light([at.x,y+4.217*p.height,at.z],lamp[kind],(main?9.549:8.715)+rng()*1.691)
    const warm=kind<8||kind===23
    if(warm||kind===11||kind===17){
      const q=yardPoint(p,-1.124,5.946*v)
      world.light([q.x,y+1.997,q.z],warm?[1,.404,.164]:[.549,.887,1],5.267)
    }
    const q=yardPoint(p,(kind%2?2.937:-2.937)*u,5.582*v)
    if((warm||rng()<.47)&&district.reserve(q,.929)){
      if(rng()<.741)world.add('flowerpots',transform(q.x,y+.132,q.z,angle,.789+.238*rng()),79)
      else if(!junction(road.at(station,side*(road.width*.5+3)),road,6)){
        world.add('jitensha',transform(q.x,y+.146,q.z,angle+1.387,.936,0,.148),91)
      }
    }
  }
  insideBlocks(world,blocks)
  arcades(world,district)
  for(const [k,r] of shin.entries()){
    const h=r.width*.5
    for(const side of [-1,1]){
      for(let i=0;i<r.points.length-1;i++){
        const p=r.points[i],q=r.points[i+1]
        if(junction(p,r,5.031))continue
        const x=(h+2.614)*side
        const back=(h+5.169)*side
        strip(surface,p,q,x,.151,x+side*.311,.151,paths)
        strip(surface,p,q,back,.126,back+side*4,.126,pavement)
        strip(surface,p,q,back+side*4,.123,back+side*4,-.41,curb,side)
      }
      const shops=sites.filter(p=>p.road===r&&side===p.side)
      const garden=k===1||k===2||k===5||k===6||k===7
      for(let s=14;s<r.length-14;s+=garden?10.916:13.385){
        const p=r.at(s,side*(h+2.052))
        if(junction(p,r,5.922))continue
        const door=shops.some(q=>Math.abs(q.station-s)<2.68)
        if(rng()<(garden?.678:.151)&&!door&&district.reserve(p,1.391)){
          pavementDetails.box(edge(p,0,.251),.933,.272,2.446,curb,-p.a)
          pavementDetails.box(edge(p,0,.392),.799,.085,2.32,[0x503a2c,55,.892],-p.a)
          const scale=.544+rng()*.132
          const species=k===6?'maple4':k===7?'sakura'+Math.floor(rng()*3):rng()<.563?'maple0':'maple2'
          tree(world,species,p.x,p.y+.383,p.z,TAU*rng(),[scale*.826,scale,scale*.821],[.866,.879,.772])
          world.add('azalea'+Math.floor(3*rng()),transform(...edge(p,0,.422,.665),rng()*TAU,.408),103)
        }else if(rng()<.447&&!door){
          const q=r.at(s,side*(h+3.848))
          if(!district.reserve(q,1.066))continue
          world.add('drink',transform(q.x,q.y+.139,q.z,-p.a-side*Math.PI*.5),136)
          world.light([q.x,q.y+1.072,q.z],[.548,.811,1],4.73)
        }else if(rng()<.341&&district.reserve(p,1.419)){
          world.add('footRail',transform(...edge(p,0,.143),-p.a),117)
        }
      }
      for(let s=14.2;s<r.length-10;s+=(k===0||k===4?4.246:7.38)*(.789+rng()*.77)){
        const p=r.at(s)
        const actor={road:r,s,side,kind:Math.floor(rng()*10),walker:rng()<.44,angle:-p.a-side*1.571+2.01*(rng()-.5),
          phase:TAU*rng(),tone:.794+.219*rng(),height:.867+.174*rng()}
        if(!district.place(actor)&&actor.walker)district.place({...actor,walker:false})
      }
    }
  }
  world.register('shinWalk',surface,961,false)
  world.register('shinBoxes',pavementDetails,296)
}
