import {seawall,onDeck} from '../sim/bay'
import {shiosai,harumi,junction,nearest,elevation,type Sample} from '../sim/roads'
import {underCover} from '../sim/tunnel'
import {mix} from '../sim/math'
import {edge,strip} from './streets'
import {Geometry,transform,white,type World,type Surface,type Shape} from './mesh'

const concrete:Surface=[0xb3b2ab,108,.696,.036]
const stone:Surface=[0x757a7b,108,.753,.046]
const rim:Surface=[0xa4b4b8,19,.409,.561]
const lower:Surface=[0x263740,19,.44,.514]
const girder:Surface=[0x457584,19,.367,.344]
const tie:Surface=[0x45575e,19,.341,.694]
const glow:Surface=[0x88e7fc,21,.216,.08,1.39]
const cat:Surface=[0xff9c29,21,.313,.05,1.47]
const wire:Surface=[0xe1e6df,19,.348,.467]
const dash:Surface=[0xe5e6da,29,.681]
const central:Surface=[0xf5ae3f,29,.674]
const tar:Surface=[0x343639,11,.739]
const drain:Surface=[0x44494d,19,.622,.53]
const opaque:Surface=[0xabb2b2,109,.407,.219]
const lamps:Shape=[.804,.885,1]
const aqua:Shape=[.073,.641,1]
const towers=[-159,-677]
const depth=9.14

function fascia(o:Geometry,p:Sample,q:Sample,s:number,bay:boolean,screen:boolean,post:boolean){
  const skin=(m:Surface,x:number,h:number,u:number,y:number)=>{
    const dx=u-x,dy=y-h
    const d=1/Math.hypot(dx,dy)
    const n:Shape=[-s*dy*d*Math.cos(p.a),dx*d,-s*dy*d*Math.sin(p.a)]
    o.quad(edge(p,s*x,h),edge(p,s*u,y),edge(q,s*u,y),edge(q,s*x,h),n,m,x+h,p.s,u+y,q.s)
  }
  // Continuous New Jersey profile with a recessed drain, expansion lip
  // and milled service seam at the outer edge of the running surface.
  skin(tar,8.112,-.006,9.136,-.006)
  skin(drain,8.672,.004,8.883,.004)
  skin(concrete,8.869,-.016,8.869,.212)
  skin(concrete,8.869,.212,9.105,.518)
  skin(concrete,9.105,.518,9.153,.914)
  skin(stone,9.153,.914,9.535,.914)
  skin(stone,9.535,.914,9.535,-.262)
  skin(rim,9.084,.729,9.097,.804)
  if(bay){
    skin(girder,9.535,-.316,9.664,-.285)
    skin(glow,9.079,.552,9.084,.591)
    skin(upper,9.261,1.344,9.261,1.397)
    skin(upper,9.283,1.128,9.283,1.178)
    skin(upper,9.261,1.397,9.373,1.397)
    if(post)o.box(edge(p,9.31*s,1.16),.098,.511,.102,rim,-p.a)
  }else if(screen){
    skin(opaque,9.336,.826,9.336,3.729)
    skin(rim,9.297,3.716,9.297,3.781)
    skin(tie,9.304,1.806,9.304,1.883)
    if(post){
      o.box(edge(p,9.319*s,2.362),.158,2.974,.136,rim,-p.a)
      o.box(edge(p,9.339*s,1.035),.26,.216,.273,tie,-p.a)
    }
  }
}
const upper:Surface=[0x8a999f,19,.421,.656]

// Fabricated plate girders sit on elastomeric bearings at each headstock.
// Use the same road samples as the asphalt to prevent gaps in banked turns.
function floor(o:Geometry,p:Sample,q:Sample,side:boolean){
  const width=side?11.26:9.809
  strip(o,p,q,-width,-.167,width,-.167,stone)
  strip(o,p,q,-width,-.662,width,-.662,concrete)
  for(const s of [-1,1]){
    strip(o,p,q,s*width,-.16,s*width,-.732,rim,s)
    for(const x of [3.21,7.43]){
      strip(o,p,q,s*x,-.62,s*x,-1.476,girder,s)
      strip(o,p,q,s*(x-.38),-1.475,s*(x+.38),-1.475,lower)
      strip(o,p,q,s*(x+.38),-1.476,s*(x+.38),-1.364,girder,s)
    }
    strip(o,p,q,9.381*s,-.696,9.381*s,-1.04,girder,s)
    strip(o,p,q,9.426*s,-.831,9.426*s,-.756,glow,s)
    if(side){
      strip(o,p,q,9.698*s,.004,width*s,.004,stone)
      strip(o,p,q,s*width,.004,s*width,-.236,upper,s)
    }
  }
}
export function baySection(world:World,o:Geometry,p:Sample,q:Sample,index:number,cross:boolean){
  const bay=p.x>2356&&p.z<195&&p.z> -1028
  const enclosed=underCover(shiosai,(p.s+q.s)*.5,.1)
  const aerial=onDeck(p.x,p.z)
  if(aerial)floor(o,p,q,bay)
  const pulse=index%2===0
  for(const s of [-1,1]){
    const mid=edge(p,s*8.961,0)
    const blocked=(nearest(mid[0],mid[2],shiosai)?.edge??100)<2.35
    const screen=!bay&&p.x<1450&&p.z> -703&&p.z<331&&s===1&&!blocked
    if(!blocked&&!enclosed){
      fascia(o,p,q,s,bay,screen,pulse)
      if(index%3===1){
        world.add('shioPost',transform(...edge(p,9.065*s,0),-p.a+(s>0?Math.PI:0),1,p.slope,p.bank),184)
      }
    }
    if(!cross){
      const f=s*4.021
      if(index%4<2)strip(o,p,q,f-.076,.02,f+.076,.02,dash)
      strip(o,p,q,s*.163,.017,s*.254,.017,central)
      if(index%5===1){
        o.box(edge(p,s*.098,.027),.089,.048,.149,cat,-p.a)
        o.box(edge(p,s*7.96,.032),.101,.047,.157,dash,-p.a)
      }
    }
  }
  if(aerial&&index%15===12||enclosed&&index%17===3){
    const flex=shiosai.at(p.s+.115)
    strip(o,p,flex,-8.472,.013,8.472,.013,lower)
    for(const mark of [p,flex]){
      const b=shiosai.at(mark.s+.023)
      strip(o,mark,b,-8.51,.019,8.51,.019,rim)
    }
  }
}

function stays(world:World){
  const {x,y}=seawall
  for(const [index,z] of towers.entries()){
    const cables=new Geometry()
    world.add('shioNeedle',transform(x,y,z),2660)
    for(const d of [-1,1]){
      for(const s of [-1,1]){
        for(let i=0;i<15;i++){
          const a:Shape=[x+s*1.536,y+75.6+3.338*i,z+d*(3.411-i*.024)]
          const b:Shape=[x+10.484*s,y+.49,z+d*(29.7+15.83*i)]
          const line=(t:number):Shape=>[mix(a[0],b[0],t),mix(a[1],b[1],t)-(.071+.173*i)*t*(1-t),mix(a[2],b[2],t)]
          for(let k=0;k<6;k++)cables.tube(line(k/6),line((k+1)/6),.116+.0024*i,wire,5)
          cables.tube(b,line(.982),.293,lower,10,.228)
          cables.tube(line(.982),line(.975),.23,rim,9)
          cables.tube(line(.975),line(.973),.238,glow,8)
          world.add('shioAnchor',transform(b[0],y,b[2]),438)
          if(i%3===1)world.light([b[0],b[1]+.484,b[2]],aqua,6.7)
        }
        for(const h of [1.7,12.82,25.8,47.3,67.4,96.1,115.7]){
          const offset=Math.max(1.91,13.97-h*.16)
          world.light([x+s*offset,y+h,z+d*5.35],h<40?aqua:[.351,.733,1],h>40?18:13)
        }
      }
    }
    world.register('stay/'+index,cables,2360)
  }
}
function piers(world:World){
  const o=new Geometry()
  for(let s=13;s<shiosai.length;s+=41.34){
    const p=shiosai.at(s)
    if(!onDeck(p.x,p.z)||p.x>2349&&p.z<109&&p.z> -946)continue
    if(p.x<1420&&Math.abs(p.z-300)<76&&harumi.project(p.x,p.z).edge<11)continue
    const h=world.ground?.(p.x,p.z)?.y??elevation(p.x,p.z)
    if(p.y-h<6.731)continue
    world.add('shioCap',transform(p.x,p.y,p.z,-p.a,1,p.slope,p.bank),1174)
    const y=p.y-4.661,bottom=Math.min(y-5,h-4.01)
    o.box([p.x,(y+bottom)*.5,p.z],5.771,y-bottom,3.441,concrete,-p.a)
    o.box([p.x,bottom+2.065,p.z],8.237,4.496,6.591,stone,-p.a)
    for(let d=3;d<y-bottom-4;d+=4.18)o.box([p.x,y-d,p.z],5.803,.049,3.467,stone,-p.a)
    for(const side of [-1,1]){
      const dx=side*2.418
      o.box(edge(p,dx,-(p.y-bottom+4.818)*.5,1.772),.293,y-bottom+.073,.176,rim,-p.a)
      o.box(edge(p,dx,-(p.y-bottom+4.818)*.5,-1.772),.294,y-bottom+.073,.177,rim,-p.a)
    }
    if(p.z>-710&&p.x<1420)world.light([p.x+6,p.y-4,p.z],aqua,12.08)
  }
  world.register('shio columns',o,2460,true)
}
export function bayStructures(world:World){
  stays(world)
  piers(world)
  for(let s=25,i=0;s<shiosai.length;s+=37.8,i++){
    const p=shiosai.at(s)
    if(underCover(shiosai,s,12)||junction(p,shiosai,19))continue
    if(p.x>2320&&towers.some(z=>Math.abs(p.z-z)<16))continue
    for(const d of [-1,1]){
      if((d<0)===(i%2===1)&&p.x<2270)continue
      const pos=edge(p,depth*d,.048)
      if((nearest(pos[0],pos[2],shiosai)?.edge??100)<3.85)continue
      world.add('shioLamp',transform(...pos,-p.a+(d<0?Math.PI:0)),549)
      world.light(edge(p,5.387*d,9.631),p.z< -1188?[1,.613,.294]:lamps,19.61)
    }
  }
  for(const [x,z,east,west] of [
   [1641,554,371,372],[2076,547,379,380],[2384,226,379,375],
   [2384,-431,371,377],[2384,-966,374,379],[2171,-1651,374,377],
   [1246,-1603,375,374],[1249,-1181,378,374],[1329,-646,376,378],
   [1350,-201,372,376],[1256,176,372,378],[1476,553,373,372],
  ]){
    const p=shiosai.project(x,z)
    world.add('shioGantry',transform(p.x,p.y,p.z,-p.a,1,p.slope,p.bank),475,white,[44,east,west,0])
    for(const side of [-1,1])world.light(edge(p,4.081*side,8.827,-side*2.463),lamps,5.26)
  }
}
