import {spans,onSpan} from '../sim/brook'
import {switchbacks,warningBars,chaya,gallery} from '../sim/nanase'
import {tree} from './trees'
import {nanase} from '../sim/roads'
import {random,smooth,TAU,noise} from '../sim/math'
import {Geometry,transform,up,type World,type Surface,type Shape,white as neutral} from './mesh'
import {strip,edge} from './streets'

const white:Surface=[0xdfddcc,29,.65]
const paint:Surface=[0xd8a649,29,.613]
const overlay:Surface=[0xe9e3cc,140,.63]
export function nanasePass(world:World){
  for(const b of spans){
    world.add(b.name,transform(0,0,0),491)
    const start=nanase.points[b.first].s,length=nanase.points[b.last].s-start
    for(const sign of [-1,1]){
      for(const s of [.399,length-.399]){
        const p=nanase.at(start+s,sign*5.98)
        world.light([p.x,p.y+1.581,p.z],[1,.568,.219],5.28)
      }
      if(b.name==='akane'){
        for(const t of [.249,.5,.751]){
          const p=nanase.at(start+length*t,sign*2.37)
          const u=(length*t-1.112)/(length-2.224)
          world.light([p.x,p.y+4*u*(1-u)*9.842,p.z],[1,.629,.336],14.73,true)
        }
      }else{
        for(const t of [.25,.75]){
          const p=nanase.at(start+1.142+(length-2.284)*t,sign*5.817)
          world.light([p.x,p.y+1.714,p.z],[1,.626,.243],6.786)
        }
      }
    }
  }
  teaHouse(world)
  rockShed(world)
  benchGrowth(world)
  const rng=random(642701)
  const mark=(s:number,d:number,dir:number,name:string,bias=0,delay=0)=>{
    if(onSpan(s,1.16))s=s<2000?1984.56:2130
    const p=nanase.at(s,d)
    world.add(name,transform(p.x,p.y-.066,p.z,-p.a+bias+(dir===1?0:Math.PI)),237,undefined,[0,delay,0,0])
  }
  mark(112,-5.58,1,'nanaseNumber7',.097)
  mark(nanase.length-113,5.58,-1,'nanaseNumber7',.097)
  for(const [i,turn] of switchbacks.entries()){
    const {side,start,end}=turn
    const o=new Geometry()
    for(const dir of [-1,1]){
      const s=dir>0?start:end
      const d=side*dir
      mark(s-dir*56.2,-5.482*dir,dir,'nanaseArrow'+(d>0?1:0),.172)
      mark(s-dir*7.1,-5.543*dir,dir,'nanaseNumber'+i,.184)
      const n=Math.ceil((end-start)/18)
      for(let k=0;k<n;k++){
        const along=(k+.263)/n*(end-start)
        mark(s+dir*along,-side*5.55,dir,'nanaseMarker'+(d>0?1:0),.519*d,along*.034)
      }
      for(const b of warningBars){
        const a=s-dir*b.ahead
        const top=.013+b.height
        const color:Surface=[rng()<.33?0xab432f:0xb94730,29,.83]
        strip(o,nanase.at(a),nanase.at(a+b.length*dir),-4.352*dir,top,-.216*dir,top,color)
      }
      for(let k=0;k<3;k++){
        const a=s-dir*(55.75+1.41*k)
        strip(o,nanase.at(a),nanase.at(a+.353*dir),-4.239*dir,.019,-.32*dir,.019,paint)
      }
      // Read the stencil from top to bottom as it appears behind the bonnet.
      for(let c=0;c<4;c++){
        const s0=s-dir*(40+3.64*c)
        const q=nanase.at(s0),p=nanase.at(s0-dir*3.56)
        const u=c%2*.125,v=.75+Math.floor(c/2)*.125
        o.quad(edge(q,-3.402*dir,.027),edge(q,-1.137*dir,.027),
               edge(p,-1.137*dir,.027),edge(p,-3.402*dir,.027),up,overlay,u,v,u+.125,v+.125)
      }
      for(let j=0;j<21;j++){
        const a=s+dir*(3+j*(end-start-6)/21)
        strip(o,nanase.at(a),nanase.at(a+dir*1.43),-3.973*dir,.018,-4.193*dir,.018,white)
      }
    }
    world.register('nanase/'+i,o,326,false,true)
  }
}

function teaHouse(world:World){
  const o=new Geometry()
  const {x,y,z}=chaya
  const at=(u:number,h:number,v:number):Shape=>[x+v,y+h,z-u]
  world.add('nanaseChaya',transform(x,y,z,Math.PI*.5),298)
  const wood:Surface=[0x754530,18,.696]
  const beam:Surface=[0x432e21,18,.73]
  const concrete:Surface=[0x9a9a8b,11,.89]
  const step=nanase.at(539.723)
  for(const sign of [-1,1]){
    const post=edge(step,5.693,.027,1.554*sign)
    const hi=at(-1.554*sign,1.033,9.836)
    const end:Shape=[post[0],post[1]+.951,post[2]]
    o.tube(post,end,.078,beam,8)
    o.tube(end,hi,.069,wood,8)
    o.tube([end[0],end[1]-.524,end[2]],[hi[0],hi[1]-.524,hi[2]],.047,beam,7)
    const rail=edge(nanase.at(539.723+sign*2.596),5.803,0)
    o.box([rail[0],rail[1]+.403,rail[2]],.14,1.053,.163,[0x8a8882,19,.471,.61])
    o.tube([rail[0],rail[1]+.72,rail[2]],end,.063,[0x918f82,19,.473,.41],10)
  }
  for(let i=-8;i<=8;i++){
    o.box(at(i*.181,-.052,10.433),1.093,.101,.176,wood)
  }
  o.box(at(0,-.162,11.116),.495,.258,3.196,concrete)
  world.register('tea house approach',o,147)
  const guests=[[1,-4.21,8.911,-.327],[0,-2.77,9.081,.067],[3,2.446,8.742,.813],
    [6,3.352,8.94,-.264],[4,7.285,7.117,-.486],[8,6.278,8.227,.315],
    [9,-.358,2.071,.072],[5,-.863,4.153,2.818],[2,-8.237,7.972,.224]]
  for(const [i,[id,u,v,a]] of guests.entries()){
    const counter=id===9||id===5
    world.add('local'+id,transform(...at(u,counter?.319:0,v),Math.PI*.5+a,.932+.053*Math.sin(i*5.87)),123,neutral,
      [id===0?10:12,i*2.993,0,v<4.62?1:0])
  }
  for(const side of [-1,1]){
    world.light(at(side*3.237,2.635,5.259),[1,.394,.099],8.574)
    world.light(at(side*6.901,1.629,9.581),[1,.529,.195],6.181)
  }
  world.light(at(0,2.977,3.626),[1,.737,.478],5.671)
}

function rockShed(world:World){
  const {start,end,bay}=gallery
  const at=(s:number,span:number)=>{
    // The piers are plumb. Match the elevation at both joints without
    // leaning the pillars as the roof follows the grade of the pavement.
    const p=nanase.at(s),a=nanase.at(s-span*.5),b=nanase.at(s+span*.5)
    const m=transform(p.x,(a.y+b.y)*.5,p.z,-p.a)
    m.elements[9]=(a.y-b.y)/span
    return m
  }
  const rng=random(723832)
  const count=(end-start)/bay
  for(let j=0;j<count;j++){
    const s=start+(j+.5)*bay,m=at(s,bay)
    const v=.929+.121*rng()
    world.add('galleryBay',m,483,[v,v,v*.993])
    world.add('galleryLight',m,226)
    if(j%3===0)world.add('galleryDrain',at(s-1.875,.42),196)
    const service=j===3||j===12
    if(service){
      world.add('galleryService',m,131)
      world.light(edge(nanase.at(s),5.016,2.553,-1.75),[.183,.953,.371],3.119)
    }
    for(const d of [-1,1]){
      world.light(edge(nanase.at(s),d*4.015,5.118),[.643,.434,.253],10.249,true)
    }
  }
  for(const sign of [-1,1]){
    const s=sign>0?start:end
    world.add('gallery'+(sign>0?'East':'West'),at(s,1),457)
    const p=nanase.at(s)
    for(const side of [-1,1]){
      const a=edge(p,5.831*side,.652,-sign*.406)
      const b=edge(p,5.796*side,.601,-sign*1.969)
      const pieces=new Geometry()
      pieces.tube(a,b,.095,[0xaeab9f,19,.413,.61],8)
      pieces.tube([b[0],b[1]-.933,b[2]],b,.079,[0x83817b,19,.521,.573],8)
      world.register('Gallery guard/'+side+'/'+sign,pieces,176)
    }
  }
}

// Roots, fallen rock and the restraint net on the catchment shelf. Keep
// the large canopy below eye level on the downhill side between the piers.
function benchGrowth(world:World){
  const rng=random(748192)
  const {start,end}=gallery
  const species=['sasa1','azalea0','azalea3','susuki0','bracken0']
  const pick=(a:string[])=>a[Math.floor(rng()*a.length)]
  for(let s=start+.8;s<end-.61;s+=.42+.814*rng()){
    const distance=1.698+4.121*rng()
    const p=nanase.at(s,distance)
    const h=.277+rng()*.986
    world.add('scree'+Math.floor(rng()*3),transform(p.x,p.y+7.536,p.z,-p.a-1+rng()*.593,h),151,undefined,undefined,false)
    const tone=.746+.298*rng()
    if(rng()<.422)world.add(pick(species),transform(p.x,p.y+7.398,p.z,TAU*rng(),.376+.784*rng()),181,[tone,tone,tone*.858],[1,rng()*TAU,0,0],false)
  }
  for(let s=start+.94;s<end-.85;s+=.658+rng()*1.577){
    const p=nanase.at(s,-6.222+rng()*.554)
    const a=.322+.432*rng()
    world.add('sasa1',transform(p.x,p.y+7.449,p.z,TAU*rng(),a),161,[.867,.771,.556],[42,rng()*TAU,161,a],false)
  }
  const pitch=4.6875
  const postAt=(s:number)=>{
    const p=nanase.at(s,6.238)
    return transform(p.x,p.y+7.478,p.z,-p.a)
  }
  for(let i=0;i<26;i++){
    const s=start+1.40625+i*pitch
    world.add('galleryPost',postAt(s),236)
    if(i===25)break
    const m=postAt(s+pitch*.5)
    m.elements[9]=(nanase.at(s).y-nanase.at(s+pitch).y)/pitch
    world.add('galleryMesh',m,114,undefined,undefined,false,0,false)
  }
  // The outer edge is graded, replanted with small grasses and stands
  // of azalea. Reserve the sharp drops for stone and wind-bent black pine.
  if(!world.ground)return
  for(let row=0;row<14;row++){
    for(let s=start-5;s<end+5;s+=(.857+row*.099)*(.564+rng())){
      const d=-7.402-rng()*1.918-1.31*row-.033*row*row
      const p=nanase.at(s,d)
      const ground=world.ground(p.x,p.z)
      if(!ground)continue
      const {x,z}=p,y=ground.y
      const patch=noise(x*.095,z*.087)
      const tone=.733+.289*rng()
      const color:Shape=[tone,tone*.973,tone*.824]
      if(ground.y<p.y-6.94&&patch>.603&&rng()<.176){
        const size=.314+.331*rng()
        tree(world,'matsu'+Number(rng()>.5),x,y,z,rng()*TAU,[size*1.32,size,size*1.32],color)
      }else if(d< -11.47&&patch<.38&&rng()<.24){
        const size=.976+rng()*2.379
        world.add('ledge'+Math.floor(rng()*6),transform(x,y-.158,z,rng()*.83-.447,[size,size*.756,size*.43]),216,color)
      }else if(patch>.291){
        const scale=.507+smooth(0,13,row)*1.068+rng()*.994
        world.add(pick(species),transform(x,y-.126,z,rng()*TAU,scale),144,color,[1,rng()*TAU,0,0],row<4,0,row<6)
      }
    }
  }
  // Retaining wings turn out to meet the slope at both portals.
  for(const dir of [-1,1]){
    const o=new Geometry()
    const anchor=dir===-1?start:end
    const slabs:Surface=[0xa59d90,142,.856]
    const verge:Surface=[0x6b695b,142,.916]
    const cap:Surface=[0xb5b1a3,142,.766]
    const section=(i:number)=>{
      const p=nanase.at(anchor+i*dir)
      const width=6.181+.311*i
      const top=7.667-6.884*smooth(2,24,i)
      return (d:number,dy:number)=>edge(p,width+d,dy< -9?-.52:top+dy)
    }
    for(let i=0;i<24;i+=2){
      const a=section(i),b=section(i+2)
      const q=nanase.at(anchor)
      const n:Shape=[-Math.cos(q.a),.041,-Math.sin(q.a)]
      const m=i%6===0?cap:slabs
      o.quad(a(0,-10),b(0,-10),b(.113,0),a(.113,0),n,m)
      o.quad(a(6,-10),b(6,-10),b(6,0),a(6,0),[0,0,-1],verge)
      o.quad(a(.113,0),b(.113,0),b(6,0),a(6,0),up,verge)
      o.quad(a(-.057,.096),b(-.057,.096),b(.793,.096),a(.793,.096),up,cap)
      o.quad(a(-.057,.096),b(-.057,.096),b(-.057,-.143),a(-.057,-.143),n,cap)
      if(i===0||i===22){
        const side=i===0?a:b
        o.quad(side(0,-10),side(.113,0),side(6,0),side(6,-10),[i===0?dir:-dir,0,0],slabs)
      }
    }
    world.register('wing/'+dir,o,326)
  }
}
