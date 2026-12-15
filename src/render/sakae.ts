import {businesses,curbAccess,garageSide,roller,housing,withinPlot,yardPoint,type Plot} from '../sim/houses'
import {random,TAU} from '../sim/math'
import {sakae,kozue,junction,nearest,type Road} from '../sim/roads'
import {edge,strip} from './streets'
import {Geometry,transform,up,type World,type Surface,type Shape} from './mesh'
import {tree} from './trees'
import {District} from './district'

const ash:Surface=[0x928e86,108,.864]
const cap:Surface=[0xb7b5ad,11,.774]
const batten:Surface=[0x686463,19,.471,.437]
const slate:Surface=[0x837f78,42,.761]
const sandstone:Surface=[0x938877,41,.815]
const rail:Surface=[0xf1ece0,19,.398,.447]
const cladding:Surface=[0x9e9584,145,.737]
const iron:Surface=[0x464540,19,.552,.367]
const root=(p:Plot,x:number,y:number,z:number):Shape=>{
  const q=yardPoint(p,x,z)
  return [q.x,p.y+y,q.z]
}

function reserveGardens(world:World){
  // Remove both the solid tree and the canopy used in the mirrors wherever
  // a pre-existing stand crosses the footprint of a house.
  let n=0
  const table=new Map<number,Plot[]>()
  for(const p of housing){
    const k=Math.floor(p.x/23)*8192+Math.floor(p.z/23)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const cell=k+i*8192+j
      if(!table.has(cell))table.set(cell,[])
      table.get(cell)!.push(p)
    }
  }
  for(const obj of world.objects){
    const m=obj.matrix.elements
    const x=m[12],z=m[14]
    if(x>1068&&x<1500&&z> -778&&z<433&&(obj.data[0]===1||obj.data[0]===42||obj.mesh.startsWith('rock'))){
      const cell=table.get(Math.floor(x/23)*8192+Math.floor(z/23))
      if(cell?.some(p=>withinPlot(p,x,z,2.15)))continue
    }
    world.objects[n++]=obj
  }
  world.objects.length=n
}
function apron(o:Geometry,p:Plot,shop:boolean){
  // Follow the kerb's grade at both corners. House floors stay level even
  // where the road loses twenty centimetres across a single garage door.
  const w=shop?p.rx-.226:p.rx*.411
  const u=shop?0:garageSide(p)*(p.rx-w-.436)
  const start=p.rz-.051
  const end=p.rz+1.746
  const point=(s:number,v:number):Shape=>{
    const q=root(p,u+s*w,0,v)
    q[1]=v===start?p.y+.03:p.street!.project(q[0],q[2]).y+.161
    return q
  }
  for(const s of [-1,1]){
    const a=point(s,start),b=point(s,end)
    const h=point(0,start),j=point(0,end)
    const angle=(a[1]-b[1])/(end-start)
    o.quad(a,b,j,h,[p.s*angle,1,p.c*angle],[0x918c86,11,.712])
    o.quad(a,b,[b[0],b[1]-.633,b[2]],[a[0],a[1]-.633,a[2]],[s*p.c,0,-s*p.s],ash)
  }
}
function wall(o:Geometry,p:Plot,rng:()=>number){
  const fence=rng()
  const stone=fence>.711?sandstone:fence>.331?slate:ash
  const h=.632+.246*rng()
  const a=p.a
  const side=garageSide(p)
  const d=p.rz-.146
  const metal=rng()<.639
  const post=(u:number,v:number,h:number)=>{
    o.box(root(p,u,h/2,v),.237,h,.237,stone,a)
    o.box(root(p,u,h+.047,v),.291,.082,.291,cap,a)
  }
  const border=(lo:number,hi:number)=>{
    const width=hi-lo,mid=(hi+lo)*.5
    o.box(root(p,mid,h*.5,d),width,h,.194,stone,a)
    o.box(root(p,mid,h+.042,d),width+.037,.074,.241,cap,a)
    if(metal){
      const count=Math.ceil(width/1.91)
      for(let i=0;i<=count;i++)o.box(root(p,lo+width*i/count,h+.295,d),.052,.424,.055,batten,a)
      for(const y of [h+.213,h+.474])o.box(root(p,mid,y,d),width,.043,.044,iron,a)
    }else if(fence<.36)o.box(root(p,mid,h+.359,d),width,.563,.098,cladding,a)
    post(lo,d,h+.482)
    post(hi,d,h+.482)
  }
  const r=p.rx-.174
  if(!roller(p))border(side<0?-r:-.224,side<0?.224:r)
  else apron(o,p,false)
  if(rng()<.696)border(side<0?r-1.863:-r,side<0?r:-r+1.863)
  for(const sign of [-1,1]){
    const x=r*sign
    const depth=2*p.rz-1
    o.box(root(p,x,h*.53,-.469),.148,h*1.06,depth,stone,a)
    o.box(root(p,x,h*1.06+.024,-.469),.219,.064,depth,cap,a)
  }
  // The entry between the boundary walls steps down to the public walk.
  const letter=-side*.553
  const tall=.827+.267*rng()
  o.box(root(p,letter,tall*.5,d-.028),.459,tall,.292,ash,a)
  o.box(root(p,letter,tall-.154,d+.111),.413,.258,.195,rng()<.263?[0xb33b2a,19,.483,.26]:iron,a)
  o.box(root(p,letter,tall-.106,d+.213),.274,.032,.017,batten,a)
  o.box(root(p,letter,tall+.024,d-.016),.512,.066,.364,cap,a)
  if(!p.street)return
  for(let j=0;j<2;j++){
    const u=-side*2.013
    const q=yardPoint(p,u,p.rz+.491)
    const walk=p.street.project(q.x,q.z).y+.141
    const rise=p.y-walk
    if(rise<.127)continue
    const level=(j+1)*rise/3
    o.box(root(p,u,-rise+level*.5,p.rz+.314-j*.158),1.964,level,.574-j*.172,cap,p.a)
  }
}

export function suburbs(world:World){
  reserveGardens(world)
  const rng=random(63761)
  const blocks=new Map<number,[Geometry,Geometry]>()
  const district=new District(world)
  const reserved=district.reservations
  for(const obj of world.objects){
    const e=obj.matrix.elements
    if(e[12]<1060||e[12]>1620||e[14]< -650||e[14]>320)continue
    if(obj.mesh==='lamp'||obj.mesh==='pole'||obj.data[0]===23)reserved.push({x:e[12],z:e[14],r:.453})
  }
  for(const p of housing){
    const {a,seed,x,y,z,kind,rx,rz}=p
    const key=Math.floor(x/85)*8192+Math.floor(z/85)
    if(!blocks.has(key))blocks.set(key,[new Geometry(),new Geometry()])
    const [foundation,fence]=blocks.get(key)!
    const tone=.816+.406*rng()
    const color:Shape=[tone*(.89+.187*rng()),tone*(.933+.107*rng()),tone*(.829+.292*rng())]
    const frame=transform(x,y-.007,z,a,[rx/5.209,p.yScale,rz/5.638])
    const merchant=businesses.get(p)
    world.add(merchant===undefined?'sakae'+kind:'shopHill'+merchant,frame,1534,color,[45,seed,0,0])
    foundation.box([x,(p.bottom+y)*.5,z],2*rx,y-p.bottom,2*rz,p.bottom<y-2.13?sandstone:ash,a)
    foundation.box([x,y-.039,z],2*rx+.032,.117,2*rz+.032,cap,a)
    if(!p.street)continue
    if(merchant!==undefined){
      const cool=[1,5,6].includes(merchant)
      world.light(root(p,0,2.426,1.361),cool?[.674,.845,1]:[1,.582,.292],4.917)
      world.light(root(p,-1,2.923,rz-.289),cool?[.562,.848,1]:[1,.643,.314],6.473,true)
      world.light(root(p,3.853,4.742,rz-.071),merchant===4?[.331,.662,1]:[1,.317,.17],4.72)
      const y=p.street.at(p.station).y+.142
      const drop=p.y-y
      if(merchant===1)apron(fence,p,true)
      else for(let j=1;j<=2;j++)
          fence.box(root(p,0,-drop+(drop+.01)*j/6,rz+.23),rx*1.796,j*(drop+.01)/3,.899-.231*j,cap,p.a)
      continue
    }
    wall(fence,p,rng)
    const sign=garageSide(p)
    if(rng()<.791)world.light(root(p,-sign*2.165,2.471,rz-.664),[1,.686,.413],5.102,true)
    if(seed%1<.443&&!roller(p)){
      const u=-sign*(rx-1.115)
      world.add('flowerpots',transform(...root(p,u,.018,rz-.747),a,.83+.261*(seed%1)),64)
    }
    if(rng()<.624&&!roller(p)){
      const pos=root(p,sign*(rx-.876),0,rz-.762)
      const h=.424+rng()*.287
      tree(world,rng()<.5?'maple2':'matsu0',pos[0],pos[1],pos[2],rng()*TAU,[h*.689,h,h*.684],[.846,.912,.763])
    }
    if(rng()<.655&&!roller(p))world.add('azalea'+Math.floor(rng()*2),transform(...root(p,sign*(rx-.986),.04,rz-.753),a,.547),149)
    if(rng()<.164)world.add('jitensha',transform(...root(p,-sign*(rx-.772),.043,rz-1.684),a+.163,.869,.078),108)
  }
  for(const [key,[pads,edge]] of blocks){
    world.register('sakaeSlabs/'+key,pads,1157,true)
    world.register('gardenWalls/'+key,edge,238,true)
  }
  const walks=new Geometry()
  for(const road of [sakae,kozue]){
    for(const side of [-1,1]){
      const curb=side*(road.width*.5+1.908)
      let next=0
      for(let i=0;i<road.points.length-1;i++){
        const p=road.points[i],q=road.points[i+1]
        const toe=edge(p,curb,.172)
        if(junction(p,road,7)||(nearest(toe[0],toe[2],road)?.edge??100)<4)continue
        const vista=road===sakae&&side>0&&(p.s>67&&p.s<140||p.s>251&&p.s<355||p.s>475&&p.s<525||p.s>956&&p.s<1017)
        if(vista){
          const d=side*(road.width*.5+3.357)
          walks.tube(edge(p,d,.066),edge(p,d,1.116),.048,rail,7)
          for(const h of [.44,.82,1.081])walks.tube(edge(p,d,h),edge(q,d,h),.032,rail,7)
        }
        if(p.s>=next&&side>0){
          next=p.s+17.5+rng()*8
          const blocked=housing.some(h=>h.street===road&&h.side===side&&Math.abs(h.station-p.s)<5.76&&(businesses.has(h)||roller(h)))
          if(!vista&&!blocked&&rng()<.713){
            const pos=edge(p,curb+.923,.187)
            if(!district.reserve({x:pos[0],z:pos[2]},1.273))continue
            const h=.426+rng()*.249
            walks.box(pos,.967,.339,1.936,ash,-p.a)
            tree(world,rng()<.516?'maple4':'maple2',pos[0],pos[1]+.171,pos[2],TAU*rng(),[h*.84,h,h*.84],[.817,.842,.742])
          }
        }
        strip(walks,p,q,side*(road.width*.5+.822),.027,side*(road.width*.5+1.197),.027,[0x6a6760,11,.817])
      }
    }
  }
  for(const road of [sakae,kozue])paintStreet(road,world,district)
  for(const p of housing)if(p.street){
    const q=yardPoint(p,0,p.rz-.537)
    for(const u of [-4.5,-3,-1.5,0,1.5,3,4.5])reserved.push({...yardPoint(p,u,p.rz-.539),r:.715})
    if(roller(p)||businesses.has(p)){
      reserved.push({...q,r:1.821})
    }
  }
  for(const road of [sakae,kozue]){
    for(let s=31;s<road.length-28;s+=7.51+rng()*14.5){
      const side=rng()<.5?1:-1
      const p=road.at(s,side*(road.width*.5+2.649))
      if(Math.abs(p.bend)>.028||junction(p,road,5.2))continue
      const actor={road,s,side,kind:[1,2,3,5,6,7,8,9][Math.floor(8*rng())],
        angle:-p.a-side*Math.PI*.5+(rng()-.5)*2.43,height:.862+rng()*.182,
        tone:.85+.149*rng(),phase:TAU*rng(),walker:rng()<.66}
      if(!district.place(actor)&&actor.walker)district.place({...actor,walker:false})
    }
  }
  world.register('sakaeWalks',walks,418)
}

function paintStreet(road:Road,world:World,district:District){
  const o=new Geometry()
  const cream:Surface=[0xe3e1d1,29,.676]
  const arrow:Surface=[0xe9e5d8,147,.703]
  const speed:Surface=[0xf8b331,147,.591]
  const red:Surface=[0x963d2e,29,.814]
  const green:Surface=[0x637f6a,29,.721]
  const half=road.width*.5
  const hill=road===sakae
  const rng=random(hill?75393:15979)
  function kerb(mesh:string,s:number,dir:number,offset:number,r:number,angle=0){
    for(const delta of [0,1.19,-1.19,2.431,-2.431,3.84,-4.3,5.4]){
      const k=s+delta
      if(curbAccess(road,k,-dir,r*.57))continue
      const p=road.at(k,-dir*(half+offset))
      if(junction(p,road,r+4.2)||!district.reserve(p,r+.233))continue
      const yaw=-p.a+(dir<0?Math.PI:0)+angle
      world.add(mesh,transform(p.x,p.y+.139,p.z,yaw),mesh==='footRail'?119:236)
      break
    }
  }
  function stencil(s:number,dir:number,index:number,w:number,d:number,count=1){
    const m=index===0?speed:arrow
    for(let j=0;j<count;j++){
      const a=road.at(s+dir*((.5+j-count*.5)*(d+.31)+d/2))
      const b=road.at(s+dir*((.5+j-count*.5)*(d+.31)-d/2))
      const left=-dir*(half*.5+w/2),right=-dir*(half*.5-w/2)
      const u=(204*index+4+196*j/count)/1024,v=(204*index+4+196*(j+1)/count)/1024
      o.quad(edge(a,left,.046),edge(a,right,.046),edge(b,right,.046),edge(b,left,.046),
        up,m,u,952/1024,v,1021/1024)
    }
  }
  function diamond(s:number,dir:number){
    const p=road.at(s)
    const at=(x:number,t:number)=>edge(p,dir*(x-half*.5),.043,t*dir)
    for(const i of [-1,1])for(const j of [-1,1]){
      o.quad(at(0,2.031*j),at(.738*i,0),at(.575*i,0),at(0,1.572*j),up,cream)
    }
  }
  for(const [i,s] of (hill?[194,537,942,1278,1502]:[114,339,598,809]).entries()){
    for(let j=-half+.297;j<half-.536;j+=.847){
      strip(o,road.at(s-1.746),road.at(s+1.746),j,.039,j+.442,.039,cream)
    }
    for(const dir of [-1,1]){
      const a=s-dir*3.61
      strip(o,road.at(a),road.at(a+.474),(-half+.316)*dir,.038,-.116*dir,.038,cream)
      for(const delta of [22.2,37.6])diamond(s-dir*delta,dir)
      kerb('footRail',s+dir*5.726,dir,1.737,1.118,Math.PI*.5)
      if(i%2===0){
        const v=s-69.1*dir
        stencil(v,dir,0,1.87,4.82)
        kerb(hill?'sakaeLimit':'kozueLimit',v+12*dir,dir,1.931,.547,.157)
      }
      if(i%2===1)kerb('bulletins',s+34.267*dir,dir,3.035,1.064,Math.PI*.5*dir)
      for(let j=0;j<5;j++){
        const k=s+dir*(4.9+j*2.57)
        const delta=2.612*dir
        strip(o,road.at(k),road.at(k+delta),(-half+.327)*dir,.036,(-half+.556)*dir,.036,green)
      }
    }
  }
  for(const dir of [-1,1]){
    const end=dir>0?road.length:0
    strip(o,road.at(end-11*dir),road.at(end-11.494*dir),(-half+.147)*dir,.041,-.025*dir,.041,cream)
    stencil(end-17*dir,dir,2,1.368,1.72,3)
    for(let k=0;k<9;k++){
      const a=end-dir*(26.3+k*2.42)
      strip(o,road.at(a),road.at(a+dir*.363),(-half+.33)*dir,.04,-.182*dir,.04,red)
    }
    for(const s of (hill?[332,687,855,1106]:[174,278,514,729])){
      for(const t of [-1,1])if(road.at(s).bend*t>0&&dir===t)kerb('mirror',s,dir,1.846,.631,.694)
      if(!hill&&s===174)continue
      const a=s-dir*41
      stencil(a,dir,1,1.381,1.832,2)
      for(let j=0;j<6;j++){
        const k=a+dir*(6.144+j*3.41),inset=.2+j*.201
        const p=road.at(k),q=road.at(k+.363*dir)
        for(const u of [.123,half-1.53])strip(o,p,q,(-u-.07)*dir,.039,(-u-inset)*dir,.039,cream)
      }
    }
    for(let s=46+12*rng();s<road.length-46;s+=81+rng()*63){
      kerb('footRail',s,dir,1.766,1.091,Math.PI*.5)
    }
  }
  world.register('streetPaint/'+road.id,o,516,false,false)
}
