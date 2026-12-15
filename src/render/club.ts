import {cars} from '../sim/cars'
import {members,landscaping,parking,showCars} from '../sim/meet'
import {random,TAU} from '../sim/math'
import {fleet} from '../sim/traffic'
import {Geometry,transform,up,white,type World,type Surface, type Shape} from './mesh'
import {paintRGB} from './camera'
import {tree} from './trees'

const slab:Surface=[0xb0a99e,108,.803,.016]
const chalk:Surface=[0xe4e2d6,29,.694],orange:Surface=[0xcb8832,29,.664]
const zinc:Surface=[0xbac1bf,19,.37,.569]
const amber:Surface=[0xff972e,21,.34,.072,.276],ice:Surface=[0xaaefff,21,.27,.096,1.7]
const post:Surface=[0x3d474b,19,.317,.343]
const beige:Surface=[0xb5a996,31,.72,.042]
const green:Surface=[0x44776c,29,.746]
const paper:Surface=[0xe8dfd1,149,.744]
const dark:Surface=[0x242422,68,.826]
const floor=12.014,tread=12.031,level=12.162
const motors=['#a02422','#c9bfa8','#c8cbd2','#65787b','#26313e','#e4dddb','#393738','#f8f6ef','#37384e','#f3d94f']
function bays(world:World,o:Geometry){
  const rng=random(920138)
  for(const {x,z,occupied,kind,side} of parking){
    if(!occupied)continue
    const spec=fleet[kind]
    const a=side*Math.PI*.5+(rng()<.282?0:Math.PI)+(rng()-.5)*.045
    const pose=transform(x,floor+.004,z,a)
    world.add(spec.id,pose,386,paintRGB(motors[Math.floor(rng()*motors.length)]),[5,0,0,-1])
    for(const s of [-1,1])for(const d of [-1,1]){
      const wheel=transform(s*spec.track*.5,spec.radius-.007,d*spec.wheelbase*.5,s<0?Math.PI:0,[1,spec.radius,spec.radius])
      world.add('fleet_wheel',wheel.premultiply(pose),246,white,[40,0,0,0])
    }
    o.box([x,floor+.002,z],spec.width*1.015,.005,spec.length*.931,dark,a)
  }
  for(const [i,{x,z,a,car}] of showCars.entries()){
    const spec=cars[car]
    const pose=transform(x,level+.002,z,-a)
    const parked=a-10
    world.add(spec.id,pose,268,paintRGB(members[car].paint),[5,0,0,parked])
    for(const s of [-1,1])for(const d of [-1,1]){
      const yaw=(s<0?Math.PI:0)+(d<0?.215*Math.sin(.736*i+1.715):0)
      const wheel=transform(s*spec.track*.5,spec.radius-.017,d*spec.wheelbase*.5,yaw,1,0,s*.035)
      const hub=pose.clone().multiply(wheel)
      world.add(spec.id+'_brake',hub,38,white,[40,0,0,parked])
      world.add(spec.id+'_wheel',hub,188,white,[40,0,0,parked])
      const p=hub.elements
      o.box([p[12],level+.009,p[14]],.297,.007,.403,dark,-a-yaw)
    }
    o.box([x,level+.007,z],spec.width*.913,.007,spec.length*.946,dark,-a)
    for(const dx of [-2.55,2.55]){
      o.box([x+dx,level+.007,705.224],.068,.007,6.45,ice)
      o.box([x+dx,level+.005,708.27],.173,.01,.147,zinc)
    }
    o.box([x,level+.007,708.341],5.127,.007,.041,ice)
    world.light([x,level+4.55,707.56],[1.0,.857,.664],6.617,true)
    world.light([x,level+4.55,703.09],[.691,.937,1],6.136,true)
    world.light([x+2.46,level+.27,707.132],[.19,.57,.836],3.597)
  }
}

function occupants(world:World){
  const rng=random(218841)
  const guest=(k:number,x:number,z:number,a:number,walk=false,indoors=false)=>{
    const s=.964+rng()*.081
    const twin=world.add('local'+k,transform(x,level+.009,z,a,s),142,[1,.877+.114*rng(),.969],[walk?11:12,rng()*54,k===7?1:0,indoors?1:0])
    if(walk)twin.sphere.radius+=2.4
  }
  for(const [i,p] of showCars.entries()){
    guest([5,1,3,0,6,9,8][i],p.x-2.036,706.264+rng(),.61+rng()*.72,false,true)
    if(i%3!==1)guest([7,0,4,2,3,1,0][i],p.x-1.881,708.132,Math.PI*.914,false,true)
  }
  for(const [i,x] of [1392,1405,1417,1431,1445,1460,1477,1485,1496].entries()){
    guest([0,2,1,9,5,6,3,8,7][i],x,701.765,Math.PI*.5,true,x>1417&&x<1463)
  }
  for(const [id,x,z,a] of [
    [7,1393,706,1.73],[8,1409,707,-1.823],[4,1412,708,-1.662],[9,1469,707,-1.372],[1,1474,707,1.372],
    [5,1476,708,-1.811],[7,1484,704,1.356],[6,1491,707,2.572],[0,1490,705,.371],
    [4,1431,788,.671],[7,1433,789,3.783],[5,1434,788.6,-1.343],[1,1456,791,-2.171],[6,1455,788,-.828],
  ])guest(id,x,z,a)
  for(const x of [1395,1412,1423,1437,1450,1479,1487]){
    guest(Math.floor(rng()*10),x,691.067,.25+rng(),false,true)
  }
}

function businesses(world:World){
  for(const [id,x] of [['MioDiner',1402.65],['MioMarket',1477.35],['MioClub',1440]] as const){
    world.add('shop'+id,transform(x,level,695),916)
    const food=id==='MioDiner'
    for(let j=-2;j<=2;j++){
      const u=x+j*5.694
      world.light([u,level+3.086,693.173],food?[1,.506,.239]:[.797,.926,1],7.241)
      world.light([u,level+3.581,696.663],food?[1,.536,.224]:[.878,.972,1],8.33,true)
    }
  }
  world.add('shopMioLight',transform(1440,level,688.293),1475)
  world.light([1440,43.697,694.21],[.117,.776,.892],9.06)
  for(const [x,z,angle] of [[1389.36,698.204,0],[1388.01,698.204,0],[1413.966,698.204,0],[1493.382,701.3,-1.571],[1493.382,702.72,-1.571]]){
    world.add('drink',transform(x,level+.006,z,angle),178)
    world.light([x-.348,level+1.904,z+.679],[.438,.787,1],4.22)
  }
  for(const x of [1392.393,1411.256,1466.74,1486.933]){
    world.add('flowerpots',transform(x,level,698.219),137)
    world.add('jitensha',transform(x-.738,level,703.783,1.334),132)
  }
  world.add('bulletins',transform(1486.86,level,704.09,-.16),143)
}

export function motorClub(world:World){
  const o=new Geometry(),p=new Geometry(),shop=new Geometry()
  const rng=random(42341)
  const pave=(x:number,z:number,x1:number,z1:number,y:number,m:Surface)=>{
    o.quad([x,y,z],[x1,y,z],[x1,y,z1],[x,y,z1],up,m,x,z,x1,z1)
  }
  function stripe(x:number,z:number,x2:number,z2:number,width=.144,color:Surface=chalk,y=tread){
    const length=Math.hypot(x2-x,z2-z),dx=(z2-z)*.5*width/length,dz=(x-x2)*.5*width/length
    p.quad([x+dx,y,z+dz],[x2+dx,y,z2+dz],[x2-dx,y,z2-dz],[x-dx,y,z-dz],up,color)
  }
  function stencil(x:number,z:number,yaw:number,w:number,h:number,id:number){
    const x1=(id*128+4)/1024
    const at=(u:number,v:number):Shape=>[x+u*w*Math.cos(yaw)+v*h*Math.sin(yaw),tread+.002,z+v*h*Math.cos(yaw)-u*w*Math.sin(yaw)]
    p.quad(at(-.5,-.5),at(.5,-.5),at(.5,.5),at(-.5,.5),up,paper,x1,879/1024,x1+119/1024,1019/1024)
  }
  function stop(x:number,z:number){
    shop.tube([x,level,z],[x,level+.879,z],.078,post,7)
    for(const h of [.415,.613])shop.tube([x,level+h,z],[x,level+h+.083,z],.079,amber,7)
    shop.box([x,level+.892,z],.165,.041,.165,zinc)
  }
  function bollards(x:number,b:number,z:number,step=2.26){
    const n=Math.ceil((b-x)/step)
    for(let j=0;j<=n;j++)stop(x+(b-x)*j/n,z)
  }
  pave(1374.02,674,1510.4,798.748,floor,[0x565453,68,.829])
  pave(1383,676,1505,700.376,level,beige)
  for(const [i,[x,z,x1,z1]] of landscaping.entries()){
    const cx=(x+x1)*.5,cz=(z+z1)*.5
    const tile=i<4?[0x645845,11,.837] as Surface:i===5?[0x494a4c,31,.813] as Surface:beige
    o.box([cx,11.979,cz],x1-x,.334,z1-z,slab)
    pave(x+.183,z+.143,x1-.183,z1-.143,level,tile)
    for(const s of [-1,1]){
      const w=s<0?x+.091:x1-.091,h=s<0?z+.089:z1-.089
      o.box([w,12.094,cz],.181,.155,z1-z,slab)
      o.box([cx,12.097,h],x1-x-.339,.157,.177,slab)
    }
    if(i<4){
      const planting=i===3?1504:cx
      for(const h of [z+.491,z1-.49]){
        o.box([cx,level+.079,h],x1-x-.7,.162,.255,orange)
        o.box([cx,level+.187,h],x1-x-.7,.059,.13,post)
      }
      const clear=[-1,744.2,749.874,756.54][i]
      for(let h=z+1.321;h<z1-1;h+=.931){
        if(Math.abs(h-clear)<3.48&&i!==3)continue
        const scale=1.022+rng()*.486
        world.add('azalea'+(i%2),transform(planting,level-.061,h,rng()*TAU,[scale,scale*.843,scale]),133)
      }
      for(const h of [z+3.531,z1-4.033]){
        if(i===3&&h>750)continue
        tree(world,i%2?'maple0':'matsu0',planting,level,h,rng()*TAU,[.554,.764,.554])
      }
      for(let k=0;k<12;k++){
        const h=z+1.166+k*2.712
        if(h+.38>=z1)break
        for(const w of [x+.134,x1-.134])o.box([w,12.183,h],.22,.019,.336,orange)
      }
    }else if(i===5)bollards(1419,1461,709.123,6.001)
    else if(i!==10)bollards(x+.532,x1-.532,z+(z<740?z1-z-.472:.453),2.84)
  }
  for(const {x,z,side} of parking){
    const a=x-2.794*side,b=x+2.776*side
    for(const v of [-1,1]){
      stripe(a,z+v*1.467,b,z+v*1.467,.096)
      stripe(b-.168*side,z+v*1.462,b-.168*side,z+v*1.215,.092)
      o.box([x-side*2.307,12.082,z+.561*v],.17,.149,.618,slab)
    }
    stripe(a,z-1.456,a,z+1.456,.093)
  }
  for(const [x,z,a] of [[1401,783,0],[1479,783,0],[1440,724,0],[1496,719,Math.PI/2],[1496,778,Math.PI/2]]){
    stencil(x,z,a,3.037,4.721,0)
  }
  for(const x of [1401,1479]){
    stripe(x-5.07,794.776,x+5.07,794.776,.351)
    stencil(x-2.96,790.937,0,2.596,3.97,2)
    stencil(x+2.96,790.937,Math.PI,2.596,3.97,1)
  }
  for(const z of [719,778]){
    stripe(1506.22,z-6.04,1506.22,z+6.04,.314)
    stencil(1503.17,z+3.37,Math.PI/2,2.411,3.759,2)
    stencil(1503.17,z-3.37,-Math.PI/2,2.411,3.759,1)
  }
  stripe(1386,711.094,1503,711.094,.132,orange)
  stripe(1386,711.546,1503,711.546,.142,orange)
  stripe(1386,712.632,1500,712.632,1.129,green)
  for(let j=0;j<28;j++){
    const x=1386.21+4.061*j
    stripe(x,713.781,x+2.576,713.781,.147)
  }
  for(const [x,z] of [[1402,726.8],[1439.8,768.1],[1481,726.8]]){
    for(let i=-6;i<=6;i++)stripe(x+.814*i,z,x+.814*i,z+2.771,.417)
  }
  for(const x of [1401,1440,1479]){
    for(let j=0;j<6;j++)stripe(x,733.6+5.829*j,x,736.733+5.829*j,.147)
    for(const s of [-1,1]){
      const u=x+7.517*s
      stripe(u,732.641,u,765.637,.129)
      for(let j=0;j<8;j++)stripe(u+s*.051,732.511+3.989*j,u+s*.498,734.553+3.989*j,.081,orange)
    }
  }
  bays(world,o)
  occupants(world)
  businesses(world)
  world.register('mio/court',o,1196)
  world.register('mio/chalk',p,455,false)
  world.register('mio/rails',shop,273)
}
