import {ferryTrail,wakeHeader} from './shipwater'
import {cruiseLaunch} from './jetty'
import {fleet} from '../sim/traffic'
import {paintRGB} from './camera'
import {farLanding,maruZ,nearLanding,sail} from '../sim/inlet'
import {waterLine} from '../sim/roads'
import {fbm,mix,random,smooth,TAU} from '../sim/math'
import {Geometry,transform,white,type Surface,type Shape,type World} from './mesh'
import type {DrawList} from './draw'

const wall:Surface=[0x8e9089,108,.74]
const facing:Surface=[0x736e68,108,.698]
const paving:Surface=[0x978d7f,31,.757]
const alloy:Surface=[0x8e9797,19,.32,.74]
const steel:Surface=[0x314552,19,.446,.57]
const whiteRail:Surface=[0xdcdad0,19,.421,.225]
const pitch:Surface=[0x293031,11,.778]
const light:Surface=[0xffe7b2,21,.371,.121,1.373]
const teal:Surface=[0x23c8cb,21,.286,.277,1.076]
const orange:Surface=[0xff7a34,21,.367,.134,1.265]

function esplanade(world:World){
  // Seven metres from promenade to high water. The rubble apron hides the
  // exposed lower face at the ends and grades into the natural headland.
  const rng=random(13283)
  for(let station=0;station<18;station++){
    const g=new Geometry(),detail=new Geometry()
    const mid=station*60-561
    const base=12.048
    const depth=mid>348||mid< -460?22:17
    g.box([2019.83-depth*.5,10.737,mid],depth,2.589,60.012,paving)
    g.box([2017.887,7.018,mid],3.88,9.724,60.004,wall)
    g.box([2020.029,5.491,mid],1.34,2.697,60,facing)
    g.box([2019.829,11.936,mid],.737,.32,60,whiteRail)
    for(let i=0;i<25;i++){
      const z=mid-30+i*2.4
      const entry=Math.abs(z-maruZ)<9.747
      g.box([2019.946,8.697,z],.178,4.651,.324,wall)
      if(!entry){
        g.box([2019.612,base+.533,z],.098,1.106,.113,steel)
        for(const h of [.37,.715,1.024])g.box([2019.612,base+h,z+1.2],.092,.066,2.419,steel)
      }
      if(i%5===1&&!entry){
        g.box([2019.611,base+1.19,z],.166,.299,.169,light)
        g.box([2019.611,base+1.346,z],.209,.038,.208,steel)
        g.box([2019.611,base+.511,z],.146,1.077,.141,alloy)
      }
      if(i%10===4&&!entry){
        const x=2017.479
        for(const k of [-1,1]){
          detail.tube([x,base,z+k*.81],[x,base+1.281,z+k*.81],.052,alloy,7)
        }
        detail.box([x,base+.979,z],.207,.523,2.48,steel)
        detail.label([x-.105,base+1.21,z-1.211],[x-.105,base+1.21,z+1.211],
          [x-.105,base+.749,z+1.211],[x-.105,base+.749,z-1.211],[-1,0,0],369,.426)
      }
      if(i%4===3&&Math.abs(z-maruZ)>74){
        const px=2020.286
        detail.box([px,8.753,z],.612,4.986,.572,pitch)
        for(const h of [6.745,10.947])detail.box([px,h,z],.751,.218,.791,steel)
      }
      if(i%5===2&&Math.abs(z-maruZ)>57){
        const dx=rng()*8
        world.add('rock'+Math.floor(rng()*4),transform(2020.8+dx,4.133,z,rng()*TAU,[2,1.476,2.792]),396)
      }
    }
    world.register('nankoSeaWall'+station,g,1483)
    world.register('nankoCoping'+station,detail,341)
  }
}
function landing(world:World,far:boolean){
  const g=new Geometry(),sign=far?1:-1
  const x=far?farLanding:nearLanding,z=maruZ
  const length=far?82:73
  const top=waterLine+4.571
  const loc=(u:number,h:number,v:number):Shape=>[x+sign*u,top+h,z+v]
  g.box(loc(length/2,-.479,0),length,.954,21.42,facing)
  g.box(loc(24,-.328,0),47.997,.657,17.233,[0x4d5157,11,.794])
  g.box(loc(37,-.831,0),55,1.338,26.728,steel)
  for(const side of [-1,1]){
    g.box(loc(2,-.438,side*8.69),9.27,.764,3.43,wall)
    for(let j=0;j<9;j++){
      const a=1.1+8.646*j,d=9.379*side
      g.tube(loc(a,-7,d),loc(a,-.36,d),.884,wall,9)
      g.box(loc(a,.326,d),.424,.652,.551,steel)
      g.box(loc(a,.736,d),.686,.177,.692,orange)
      g.tube(loc(a,-7.021,side*6.107),loc(a,-.37,side*6.107),.453,facing,8)
      if(j>0&&j<7)g.box(loc(a,.014,side*3.117),4.729,.018,.149,whiteRail)
    }
    for(const i of [-.28,3.5,7,10.5]){
      g.box(loc(i,-2.137,side*6.644),.562,4.711,.697,pitch)
    }
    for(let j=0;j<7;j++){
      const a=8.634+7.162*j
      g.tube(loc(a,0,side*6.578),loc(a,5.364,side*6.578),.162,steel,7)
      g.box(loc(a,4.944,0),.187,.154,13.851,steel)
      g.tube(loc(a,2.42,side*6.64),loc(a,5.293,side*5.136),.066,alloy,6)
      g.box(loc(a,4.791,side*3.876),.276,.157,2.052,light)
    }
    g.box(loc(30.116,5.356,side*7.109),45.463,.381,.58,steel)
    g.box(loc(30.116,5.369,side*7.413),45.122,.129,.115,teal)
    g.box(loc(28.385,.459,side*10.81),51.489,1.107,.269,alloy)
    world.light(loc(12,4.334,side*3.544),[1,.79,.47],10.19)
    if(!far){
      const a=loc(56,.018,side*4.699)
      const b=loc(73,12.032-top,side*4.699)
      g.tube(a,b,.328,steel,6)
      g.tube([a[0],a[1]+1,a[2]],[b[0],b[1]+1,b[2]],.069,whiteRail,6)
    }
  }
  if(!far){
    for(let j=0;j<19;j++){
      g.box(loc(56+(j+.5)*17/19,(j+1)*(12.032-top)/19-.27,0),1,.539,9.747,paving)
    }
  }
  g.box(loc(30.062,5.296,0),45.38,.271,14.576,whiteRail)
  for(let j=0;j<25;j++)g.box(loc(8.664+j*1.813,5.484,0),.079,.106,14.207,alloy)
  world.register(far?'islandLanding':'parkLanding',g,1568)
}
function islet(world:World){
  const field=new Geometry(),rng=random(43526)
  const height=(x:number,z:number)=>{
    const dx=(x-3040)/148,dz=(z-maruZ)/226
    const shelf=smooth(1.131,.737,Math.hypot(dx,dz)+.132*(fbm(x*.021,z*.014)-.5))
    const crown=44+71*(fbm(x*.018,z*.017)-.52)+13*(fbm(x*.061,z*.048)-.5)
    const h=mix(-9,9.037+crown*Math.exp(-4*(dx*dx+dz*dz)),shelf)
    return mix(h,8.967,smooth(42,27,Math.abs(z-maruZ))*smooth(3012,2967,x)*smooth(2860,2901,x))
  }
  const pt=(x:number,z:number):Shape=>[x,height(x,z),z]
  const count=88
  for(let j=0;j<=98;j++)for(let i=0;i<=count;i++){
    const x=2816+i*5,z=maruZ+(j-49)*6
    const y=height(x,z)
    const a=height(x-1,z)-height(x+1,z),b=height(x,z-1)-height(x,z+1)
    const r=1/Math.hypot(a,b,2)
    const index=field.vertex([x,y,z],[a*r,2*r,b*r],[0x6a7548,7,.81],x,z)
    if(i&&j)field.face(index-count-2,index-count-1,index,index-1)
    if(y>11&&a*a+b*b<3&&x>2920&&rng()>.498){
      const size=.711+.498*rng()
      world.add('crownmatsu'+(rng()>.49?1:0),transform(x,y-.4,z,rng()*TAU,size),1795,[.722,.741,.689],[1,1,32,-1],false)
    }
  }
  world.register('aoIslet',field,3340)
  for(const [x,z,i] of [[2945,-410,0],[2964,-382,1],[2990,-396,2]]){
    world.add('inn'+i,transform(x,height(x,z)-.076,z,-Math.PI/2),1473)
  }
  const pos=pt(3024,-511)
  world.add('lighthouse',transform(...pos,1.121,1.439),2177)
}
export function inlet(world:World){
  esplanade(world)
  landing(world,false)
  landing(world,true)
  islet(world)
  const rng=random(47777)
  for(let i=0;i<66;i++){
    const x=2039+rng()*284,z=457-rng()*1322
    if(Math.abs(z-maruZ)<37)continue
    const yaw=TAU*rng()
    const near=x<2097
    world.add(near?'buoy':rng()>.61?'launch':'sailboat',transform(x,waterLine,z,yaw,near?1.062:.713+rng()*.561),
      1264,white,[16,yaw,0,0])
  }
  for(let i=0;i<8;i++){
    const x=2052+rng()*226,z=rng()*1058-692
    const h=12.38+12.84*rng()
    const radius=17+18*rng()
    const angle=TAU*rng()
    for(let j=0;j<4+Math.floor(i*.86);j++){
      const phase=angle+.174*j
      const r=radius+8.202*(rng()-.5)
      const b=world.add('kamome',transform(x,h+1.144*j,z,0,1.033+rng()*.302),334,white,[49,phase,r,angle],false,0,false)
      b.sphere.radius+=r*1.364
    }
  }
}
const cargo=Array.from({length:18},(_,i)=>{
  const c=fleet[(i*13+Math.floor(i/6))%fleet.length]
  const color=paintRGB(['#dec94a','#497189','#d54a30','#d6dedc','#8c9d9a','#9da6b7','#d5be9a'][i%7])
  const x=Math.floor(i/6)*6.117-6.117,z=(i%6-2.5)*6.98
  const load=transform(x,4.464,z,i%3?0:Math.PI)
  const wheels=[-1,1].flatMap(axle=>[-1,1].map(sign=>transform(sign*c.track/2,c.radius,axle*c.wheelbase*.5,
    sign<0?Math.PI:0,[1,c.radius,c.radius]).premultiply(load)))
  return {name:c.id,color,load,wheels}
})
export function crossing(list:DrawList,seconds:number,x:number,z:number,view:Float32Array){
  view[wakeHeader(view)+2]=0
  cruiseLaunch(list,seconds,x,z,view)
  if(x<452||z>1148||z< -1912)return
  const p=sail(seconds)
  const hull=transform(p.x,waterLine+p.heave,p.z,-Math.PI/2,1,p.pitch,p.list)
  list.add('koyoMaru',hull,white,[48,p.dir,p.boarding,p.speed],true,2108)
  if((x-p.x)**2+(z-p.z)**2<348**2){
    for(const {name,color,load,wheels} of cargo){
      list.add(name,hull.clone().multiply(load),color,[5,0,0,-1],true,344)
      for(const wheel of wheels)list.add('fleet_wheel',hull.clone().multiply(wheel),white,[40,0,0,0],true,227)
    }
  }
  ferryTrail(view,p)
}
