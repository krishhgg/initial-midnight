import {covePlan,skiffMoorings,inVillage,withinCove,villageLimits} from '../sim/cove'
import {tsubaki,waterLine} from '../sim/roads'
import {mix,random,TAU} from '../sim/math'
import {Geometry,transform,white,type Shape,type Surface,type World} from './mesh'
import {edge,strip} from './streets'
import {villageLife,waterFrame} from './quayside'
import {overlook,rampStation} from '../sim/lookout'
import {tideway} from './tideway'
import {camellia} from './camellia'
import {landing} from './jetty'
import {lookoutDeck} from './lookout'

const lots=covePlan(tsubaki)
const {wharf}=villageLimits
const paving:Surface=[0xa39f95,197,.879]
const walk:Surface=[0x9c9990,108,.879]
const floor:Surface=[0x938c80,197,.818]
const cement:Surface=[0xbab5ad,11,.891]
const drain:Surface=[0x424445,166,.458,.581]
const gap:Surface=[0x464540,11,.829]
const metal:Surface=[0x61635d,166,.466,.54]
const railing:Surface=[0x494944,166,.488,.54]
const moss:Surface=[0x87877d,195,.884]
const dock:Surface=[0x787771,195,.81]

const trees=/^(?:crown|matsu|maple|sakura|cedar|crag|ledge|rock|scree|grass|bracken|azalea|sasa|susuki|take|reedBed)/
function clearShore(world:World){
  let kept=0
  for(const obj of world.objects){
    const m=obj.matrix.elements,x=m[12],z=m[14]
    if(withinCove(x,z)&&trees.test(obj.mesh)){
      const p=tsubaki.project(x,z,175,543)
      if(inVillage(p.s,6.7)&&p.offset> -28.3&&p.offset<41.3)continue
    }
    world.objects[kept++]=obj
  }
  world.objects.length=kept
}

// The street runs between the upper storeys of the row above the slips
// and the main houses on the uphill side. Leave the gaps at the ends
// of a row open so there are regular views out over the water.
function exposed(s:number){
  return !lots.some(p=>p.side===1&&Math.abs(p.s-s)<p.width*.5+.127)
}
function cobbles(world:World){
  const route=tsubaki
  const canal=route.width*.5+.104
  const kerb=canal+.306
  const outer=kerb+.367
  const begin=route.points.findIndex(p=>inVillage(p.s))
  const end=route.points.findIndex(p=>p.s>villageLimits.end)
  for(let start=begin;start<end;start+=24){
    const o=new Geometry(),detail=new Geometry()
    for(let i=start;i<Math.min(end,start+24);i++){
      const p=route.points[i],q=route.points[i+1]
      for(const s of [-1,1]){
        if(s>0&&rampStation(i))continue
        const lo=canal*s,mid=kerb*s,hi=outer*s
        strip(o,p,q,lo,-.015,lo,.018,gap,-s)
        strip(o,p,q,lo,.018,mid,.018,drain)
        strip(o,p,q,mid,.016,mid,.086,cement,-s)
        strip(o,p,q,mid,.086,hi,.086,cement)
        strip(o,p,q,hi,.086,(outer+.037)*s,.081,gap)
        strip(o,p,q,(outer+.037)*s,.081,7.881*s,.082,paving)
        const limit=s>0?wharf:20.813
        strip(o,p,q,7.881*s,.082,limit*s,.072,floor)
        if(s<0){
          strip(o,p,q,-limit,.069,-limit,-1.14,walk,-1)
          for(const h of [.07,1.455])strip(o,p,q,-limit+.084,h,-limit-.193,h,cement)
          strip(o,p,q,-limit+.083,.064,-limit+.083,1.458,moss,1)
        }
        const distance=q.s-p.s
        const n=Math.max(1,Math.round(distance/.843))
        for(let j=0;j<n;j++){
          const d=mix(p.s,q.s,j/n)
          const a=route.at(d),b=route.at(d+.016)
          strip(detail,a,b,mid,.089,hi,.089,gap)
          const grate=(j===0&&(i+Number(s>0))%3===1)
          if(!grate){
            const a=route.at(d+.014),b=route.at(d+distance/n-.013)
            strip(detail,a,b,lo+s*.024,.031,mid-s*.021,.031,walk)
          }else{
            const a=route.at(d+.022),b=route.at(d+distance/n-.013)
            strip(detail,a,b,lo,.028,mid,.028,[0x242525,11,.81])
            for(let k=0;k<19;k++){
              const u=mix(a.s,b.s,k/19)
              strip(detail,route.at(u),route.at(u+.0174),lo,.04,mid,.04,metal)
            }
            for(let k=0;k<4;k++){
              const g=lo+s*(.011+.09*k)
              strip(detail,a,b,g,.042,g+.014*s,.042,metal)
            }
          }
        }
      }
      // A continuous retaining wall behind all the slips keeps the
      // waterline unbroken where the village bends around the cove.
      if(i>=overlook.first&&i<overlook.last)continue
      strip(o,p,q,wharf,.072,wharf,-1.527,walk,1)
      strip(o,p,q,wharf,-1.527,wharf,-5.023,dock,1)
      strip(o,p,q,wharf-.29,.113,wharf+.05,.113,cement)
      strip(o,p,q,wharf+.05,.113,wharf+.05,-.142,cement,1)
      const distance=q.s-p.s
      const n=Math.max(1,Math.ceil(distance/2.19))
      for(let j=0;j<n;j++){
        const a=mix(p.s,q.s,j/n),b=a+distance/n
        if(Math.abs((a+b)*.5-villageLimits.pier)<4.17||!exposed((a+b)*.5))continue
        const u=route.at(a),v=route.at(b)
        for(const q of [u,v])o.tube(edge(q,wharf-.119,.098),edge(q,wharf-.119,1.23),.052,railing,8)
        for(const h of [.345,.61,.877,1.206])o.tube(edge(u,wharf-.119,h),edge(v,wharf-.119,h),h>1?.049:.023,metal)
      }
      if(i===begin||i===end-1){
        const corner=i===begin?p:q
        for(const s of [-1,1]){
          const lid=s>0?wharf:20.813
          const norm:Shape=[i===begin?-1:1,0,0]
          o.quad(edge(corner,s*canal,0),edge(corner,s*lid,.081),edge(corner,s*lid,-3.316),edge(corner,s*canal,-.416),norm,walk)
          world.add('terminal',transform(...edge(corner,s*(route.width*.5+.954),0),-corner.a+(i===begin?0:Math.PI)),198)
        }
      }
    }
    world.register('funayaBase'+start,o,794)
    world.register('funayaGrate'+start,detail,94,false)
  }
}
function boats(world:World){
  const rng=random(19353)
  const open=[.862,.975,.918]
  function tie(x:number,z:number,a:number,style:number,size:number,exposure:number){
    const f=.864+.131*rng()
    return world.add('umiBoat'+style,transform(x,waterLine,z,a,size),636,[f,f,f*(.943+.113*rng())],
      [61,TAU*rng(),exposure,0])
  }
  for(const p of lots){
    if(p.side===-1||rng()<.186)continue
    const u=(p.model===1?-1.274:p.model===4?1.288:0)*p.scale
    const style=rng()<.5?2:Math.floor(rng()*4)
    const [x,,z]=waterFrame(p,u+(rng()-.5)*.321,p.depth*.5-1.603+rng()*1.487)
    const reverse=rng()<.206
    tie(x,z,p.a+(reverse?Math.PI:0)+.187*(rng()-.5),style,.874+.079*rng(),.349+.219*rng())
  }
  // Leave the approach to the ferry jetty and the centre of each slip clear.
  for(const [s,d,angle,kind,size] of skiffMoorings){
    const q=tsubaki.at(s,d)
    const a=Math.PI/2-q.a+angle
    const skiff=tie(q.x,q.z,a,kind,size,open[Math.floor(rng()*3)])
    const phase=rng()*TAU
    world.add('umiFloat',transform(q.x+3.439*Math.sin(a)*size,waterLine,q.z+3.439*Math.cos(a)*size,0,.586),424,
      white,[61,phase,.98,0])
    const line=world.add('umiMoor',skiff.matrix,111,white,[62,skiff.data[1],skiff.data[2],phase])
    line.sphere.copy(skiff.sphere)
    line.sphere.radius+=1.7
  }
  for(const [s,n,h] of [[784,5,7.916],[1008,7,13.556],[1201,4,8.347]]){
    const p=tsubaki.at(s,51)
    const start=rng()*TAU
    for(let i=0;i<n;i++){
      const r=14+12*rng()
      const b=world.add('kamome',transform(p.x,h+i*.874,p.z,0,.93+.34*rng()),356,white,
        [49,start+i*.175,r,start+.014*i],false)
      b.sphere.radius+=r*1.46
    }
  }
}

export function coveVillage(world:World){
  clearShore(world)
  cobbles(world)
  boats(world)
  lookoutDeck(world)
  landing(world)
  camellia(world)
  tideway(world)
  villageLife(world,lots)
  for(const p of lots){
    const m=transform(p.x,p.y,p.z,p.a,[p.scale,1,p.stretch])
    if(p.side===-1){
      const shop=p.face>=0
      const name='hamaya'+(shop?'Shop'+p.face:p.model)
      const f=.883+.115*((p.index*11+7)%23)/22
      world.add(name,m,919,[f,f*.981,.953*f],[0,p.index+51.314,0,0])
      const u=[-.764,-2.645,1.731,2.624,-1.757,.148][p.model]
      const v=p.depth*.5
      if(shop){
        world.add('tsubaStore'+p.face,m,327,white,[60,p.index*5.43,2.354,0])
        for(const x of [-3.834,0,3.834])world.light(waterFrame(p,x*p.scale,v+.966,2.082),[1,.629,.289],5.836)
      }else if(p.index%4!==0)world.light(waterFrame(p,u*p.scale,v+.844,2.034),[1,.53,.245],4.779)
      continue
    }
    const f=.791+.219*((p.index*13+17)%21)/20
    world.add('funaya'+p.model,m,976,[f,f*(.943+.066*(p.index%3)),.971*f],[0,p.index+202.674,0,0])
    if(p.model%3!==1)world.light(waterFrame(p,0,p.depth*.5-.969,-.644),[.887,.73,.51],6.258,true)
    const x=p.model===4?.227:p.model===6?-.117:0
    world.light(waterFrame(p,x,-p.depth*.5-.743,1.907),[1,.574,.226],p.model===6||p.model===4?5.692:3.674)
  }
}
