import {mix,random} from '../sim/math'
import {nanase} from '../sim/roads'
import {loadBeds,millContact,millHeight,timber,timberPoint} from '../sim/timber'
import {Geometry,transform,up,white,type Flags,type Shape,type Surface,type World} from './mesh'

const {west,east,front,north,c,t,gate,edge,y}=timber
const yaw=-.067
const deck:Surface=[0x696662,68,.784]
const concrete:Surface=[0xa6a499,108,.831,.037]
const iron:Surface=[0x454a45,166,.486,.512],zinc:Surface=[0x9faaa2,166,.448,.619]
const stripe:Surface=[0xe9e4d7,29,.706],ochre:Surface=[0xedb543,29,.671]
const edgePaint:Surface=[0xe29f2c,166,.501,.127],tar:Surface=[0x242427,166,.524,.174]
const light:Surface=[0xffedd3,169,.25,.22,1.871],reflector:Surface=[0xff7a0a,169,.22,.177,.766]
const lamp:Shape=[1,.751,.442],daylight:Shape=[.782,.902,1]
function p(u:number,v:number,h=0):Shape{
  const site=timberPoint(u,v)
  return [site.x,y+h,site.z]
}
function ramp(u:number,v:number,h=0){
  return p(u,v,millHeight(u,v,nanase)-y+h)
}
function paint(o:Geometry,a:number,b:number,d:number,e:number,m:Surface,h=.015){
  o.quad(p(a,b,h),p(d,b,h),p(d,e,h),p(a,e,h),up,m,a,b,d,e)
}

function hardstanding(world:World){
  const floor=new Geometry(),curbs=new Geometry(),detail=new Geometry()
  // Divide the concrete for the rolling shadow map. UVs in metres also
  // locate the tire scuffs on the two distinct curves around the log bins.
  for(let u=west;u<east;u+=8)for(let v=front;v<north;v+=7)
    paint(floor,u,v,Math.min(east,u+8),Math.min(north,v+7),deck,.003)
  const rows=19,cols=26
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=mix(-gate,gate,i/cols)
    const v=mix(4.937,front,j/rows)
    const q=timberPoint(u,v)
    const {bank,slope}=millContact(q.x,q.z,nanase)!
    const k=floor.vertex(ramp(u,v,.003),[-slope*c+bank*t,1,-slope*t-bank*c],deck,u,v)
    if(i&&j)floor.face(k-cols-2,k-cols-1,k,k-1)
  }
  const mid=(east+west)*.5
  // The flat pad is cut into the bank. Cover the fill on the valley side.
  for(const u of [west-.22,east+.22])curbs.box(p(u,(north+front)*.5,-2.831),.458,6.011,north-front+.73,concrete,yaw)
  curbs.box(p(mid,north+.219,-2.777),east-west+.85,6.27,.456,concrete,yaw)
  for(const [a,b] of [[west-.37,-gate],[gate,east+.37]]){
    const u=.5*(a+b)
    curbs.box(p(u,front-.278,-3.712),b-a,7.833,.567,concrete,yaw)
    for(const h of [.596,.989])curbs.box(p(u,front-.242,h),b-a,.089,.079,zinc,yaw)
    const n=Math.ceil((b-a)/2.3)
    for(let i=0;i<=n;i++){
      const x=mix(a+.072,b-.072,i/n)
      curbs.box(p(x,front-.235,.671),.103,1.008,.121,iron,yaw)
      if(i%2===0)detail.box(p(x,front-.313,.964),.064,.17,.044,reflector,yaw)
    }
  }
  for(const side of [-1,1]){
    const u=side*(gate+.219)
    for(let j=0;j<20;j++){
      const a=mix(edge,front,j/20),b=mix(edge,front,(j+1)/20)
      const color=j%4<2?edgePaint:tar
      curbs.box(ramp(u,(a+b)*.5,-1.266),.459,2.886,b-a+.004,concrete,yaw)
      curbs.box(ramp(u,(a+b)*.5,.198),.474,.201,b-a,color,yaw)
    }
    for(const v of [edge+.22,9.784,12.811]){
      curbs.box(ramp(u,v,.718),.146,1.127,.123,iron,yaw)
      curbs.box(ramp(u,v,1.173),.16,.211,.145,edgePaint,yaw)
      curbs.box(ramp(u,v,1.201),.167,.099,.156,light,yaw)
    }
    for(const h of [.631,.949])curbs.tube(ramp(u,edge+.22,h),ramp(u,12.811,h),.048,zinc)
    const x=(gate-1.064)*side
    for(let j=0;j<9;j++){
      const a=mix(5.652,front,j/9),b=mix(5.652,front,(j+1)/9)
      detail.quad(ramp(x,a,.018),ramp(x+.116,a,.018),ramp(x+.116,b,.018),ramp(x,b,.018),up,stripe)
    }
  }
  for(const [i,[a,b,d,e]] of loadBeds.entries()){
    if(i>=8||i===2)continue
    const u=.5*(a+d),v=.5*(b+e),high=i===7?.053:.173
    curbs.box(p(u,v,high*.5),d-a,high,e-b,concrete,yaw)
    if(i<2||i===6)paint(curbs,a,b,d,e,[0x928d81,173,.842],high+.003)
    for(const sign of [-1,1]){
      const z=sign>0?e:b
      const x=sign>0?d:a
      if(z>front+.61&&z<north-.61)paint(detail,a-.08,z+sign*.384,d+.08,z+sign*.524,ochre)
      paint(detail,x+sign*.391,b,x+sign*.511,e,ochre)
      if(i<6)for(const side of [-1,1]){
        for(let j=0;j<3;j++){
          const l=sign*(j+.5)*.252
          const m=side===1?a:d
          const tint=j%2===0?edgePaint:tar
          detail.box(p(m+side*.268,z-sign*Math.abs(l),.103),.562,.211,.239,tint,yaw)
          detail.box(p(m+side*(Math.abs(l)+.563),z-sign*.109,.103),.239,.21,.224,tint,yaw)
        }
      }
    }
  }
  // Broken white limits, point bars and one-way chevrons around the mill.
  for(const [lo,hi] of [[west,-gate],[gate,45.34]])paint(detail,lo,front+1.27,hi,front+1.396,stripe)
  for(const u of [west+1.215,61.34])paint(detail,u,15.736,u+.133,62.65,stripe)
  for(const v of [21.91,55.89]){
    for(let u=40.118;u<=46;u+=.687)paint(detail,u,v-5.279,u+.372,v+5.279,stripe)
  }
  for(let j=0;j<17;j++){
    const u=59.444,v=20.17+j*2.36
    detail.quad(p(u,v,.018),p(u+.331,v,.018),p(u+1.81,v+1.306,.018),p(u+1.471,v+1.306,.018),up,ochre)
  }
  for(let u=-8.937;u<8.763;u+=1.177)paint(detail,u,14.447,u+.672,14.779,stripe)
  world.register('timber/paving',floor,856,false)
  world.register('timber/curbs',curbs,816)
  world.register('timber/markings',detail,224,false)
}

function rim(world:World){
  const outer=new Geometry(),steel=new Geometry()
  // Precast posts retain the bank on the uphill sides. Leave openings
  // between the tubes by the open loading dock and the road.
  const run=(a:number,b:number,A:number,B:number,closed:boolean)=>{
    const length=Math.hypot(A-a,B-b)
    const horizontal=a!==A
    const bays=Math.ceil(length/3.411)
    const point=(k:number,h:number)=>p(mix(a,A,k/bays),mix(b,B,k/bays),h)
    const angle=yaw+(horizontal?0:Math.PI/2)
    for(let i=0;i<=bays;i++){
      outer.box(point(i,closed?1.112:.861),.188,closed?2.272:1.557,.212,closed?concrete:iron,angle)
      outer.box(point(i,closed?2.274:1.658),.211,.087,.231,zinc,angle)
      if(i===bays)continue
      if(closed){
        for(let j=0;j<5;j++)outer.box(point(i+.5,.363+j*.402),length/bays-.148,.393,.141,concrete,angle)
        steel.tube(point(i,.613),point(i,2.798),.043,zinc,5)
        for(const h of [2.301,2.541,2.763])steel.tube(point(i,h),point(i+1,h),.017,iron,4)
      }else{
        outer.box(point(i+.5,.769),length/bays,.14,.092,zinc,angle)
        outer.box(point(i+.5,1.41),length/bays,.141,.087,zinc,angle)
      }
      if(i%2===1)outer.box(point(i,.858),.171,.258,.239,reflector,angle)
    }
  }
  run(west-.158,front,west-.158,north,true)
  run(west-.158,north+.116,32,north+.116,true)
  run(32,north+.116,east,north+.116,false)
  run(east+.11,north,east+.11,front,false)
  for(const [u,v,side] of [[-47.782,14.875,1],[-47.782,64.873,-1],[-6.411,65.326,-1],[32.542,65.331,-1],[21.716,13.533,1]]){
    // Keep the luminaires behind the collision face.
    const x=u===-47.782?west-.17:u
    const z=v>60?north+.168:front-.194
    outer.tube(p(x,z,-.074),p(x,z,7.971),.13,zinc,8,.084)
    outer.box(p(x,z,.564),.387,1.136,.38,concrete,yaw)
    outer.tube(p(x,z,7.912),p(x,z+side*1.513,8.156),.081,iron)
    outer.tube(p(x,z,7.126),p(x,z+side*.915,7.988),.042,zinc)
    outer.box(p(x,z+side*1.516,8.143),.59,.201,.872,iron,yaw)
    outer.box(p(x,z+side*1.516,8.013),.531,.091,.741,light,yaw)
    world.light(p(x,z+side*1.524,7.734),u<0?lamp:daylight,16.836,true)
  }
  world.register('timber/walls',outer,592)
  world.register('timber/cables',steel,131,false,false)
}

export function forestry(world:World){
  const rng=random(77462)
  hardstanding(world)
  rim(world)
  function set(name:string,u:number,v:number,h=.005,angle=0,max=397,data?:Flags){
    return world.add('sugi'+name,transform(...p(u,v,h),yaw+angle),max,white,data)
  }
  set('Shed',46.648,39,.004,0,1091)
  set('Line',46.648,39,.004,0,521)
  set('Gate',-12.88,15.554,.055)
  world.light(p(-10.511,15.719,2.721),lamp,6.391,true)
  world.light(p(-12.812,17.188,2.598),daylight,5.78,true)
  for(const z of [-18.34,-7,5.311,17.931]){
    const v=39-z
    world.light(p(55.053+(z<0?1.65:-1.415),v,6.721),lamp,12.12,true)
    world.light(p(66.114,v,5.752),daylight,9.343,true)
  }
  set('Crane',26.902,39,.179)
  for(const u of [18.205,35.599])for(const v of [34.38,43.62])world.light(p(u,v,6.471),lamp,8.659,true)
  const lift=set('Load',26.902,39,.179,0,421,[55,.188,0,0])
  lift.sphere.radius+=4.692
  set('Logs0',22.874,39,.176)
  set('Logs1',31.081,39,.176)
  set('Truck',-24.814,36.469,.179,-.024)
  for(const u of [-29.121,-21.885]){
    set('Boards0',u,39.652,.177)
    set('Boards1',u+.018,41.927,.177)
  }
  set('Boards1',-29.167,41.89,2.285)
  for(const u of [-11.42,-4.778,2.127])for(const v of [62.527,64.506]){
    for(let i=0;i<(rng()>.503?2:1);i++)
      set('Boards'+Number(rng()>.5),u+rng()*.056,v,.177+i*2.105,-.007+.014*rng(),257)
  }
  set('Lift',10.741,63.351,.176,.12)
  world.add('localMill1',transform(...p(12.788,62.424,.176),yaw-.878),118,white,[12,3.042,0,2])
  world.add('localMill0',transform(...p(-18.537,37.771,.176),yaw+1.548),118,white,[10,1.817,0,2])
}
