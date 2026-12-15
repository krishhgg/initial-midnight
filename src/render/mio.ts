import {pedestals} from '../sim/mio'
export {pedestals} from '../sim/mio'
import {helix,nearest} from '../sim/roads'
import type {Sample} from '../sim/roads'
import {edge,strip} from './streets'
import {Geometry,transform,type Shape,type Surface,type World} from './mesh'

const paper:Surface=[0xe7e7db,29,.677],amber:Surface=[0xfab135,29,.656]
const concrete:Surface=[0xbebbb2,108,.78,.019],soot:Surface=[0x827e77,108,.794]
const damp:Surface=[0x575955,11,.718],shadow:Surface=[0x262a2a,19,.622,.256]
const girder:Surface=[0x8ca59c,19,.486,.332],fascia:Surface=[0xb0c4bc,19,.511,.267]
const flange:Surface=[0x526d68,19,.491,.396],pipe:Surface=[0x999d95,19,.473,.507]
const top:Surface=[0xb2b9b7,19,.415,.589]
const centre:Surface=[0xffb137,21,.21,.069,.62]
const lamp:Shape=[1,.684,.412]

export function flyover(world:World){
  rampSigns(world)
  const trim=new Geometry()
  for(const [i,s] of pedestals.entries()){
    const p=helix.at(s)
    const ground=world.ground?.(p.x,p.z)?.y??11.81
    const h=p.y-ground-4.97
    const gray=.919+.065*Math.sin(i*173.174)
    const tint:Shape=[gray,gray,gray]
    world.add('mioCap',transform(p.x,p.y,p.z,-p.a,1,Math.atan(p.slope),Math.atan(p.bank)),1660,tint)
    world.add('mioPost',transform(p.x,ground-.34,p.z,-p.a,[1,h+.34,1]),1650,tint)
    if(h>3.65)world.add('mioFoot',transform(p.x,ground+.17,p.z,-p.a),616,tint)
    for(let y=3.466;y<h-.916;y+=3.622){
      trim.box([p.x,ground+y,p.z],4.209,.047,2.687,soot,-p.a)
      for(const d of [-1,1]){
        const [x,,z]=edge(p,d*2.183,0,-.826)
        trim.box([x,ground+y,z],.373,.113,.376,flange,-p.a)
      }
    }
    if(h>11&&s>575&&s<1730){
      const side=i%2?-1:1
      world.light(edge(p,side*5.899,-3.22),[.921,.712,.441],9.36,true)
    }
    if(i===0)continue
    const a=pedestals[i-1]
    const steps=Math.ceil((s-a)/5.12)
    for(let j=1;j<steps;j++){
      const q=helix.at(a+(s-a)*j/steps)
      world.add('mioSplice',transform(q.x,q.y,q.z,-q.a,1,q.slope,q.bank),261)
    }
  }
  world.register('mio/bands',trim,450,false)
  for(let i=0,s=24;s<helix.length-24;i++,s+=28.23){
    if(ramps.some(k=>Math.abs(k-s)<3.6)||boards.some(([k])=>Math.abs(k-s)<3.4))continue
    const p=helix.at(s),d=i%2?1:-1
    const mark=turns.find(([a,b])=>s>a&&s<b)
    if(mark&&mark[2]*d<0)continue
    const foot=edge(p,d*6.925,.064)
    world.add('mioLantern',transform(...foot,-p.a+(d>0?0:Math.PI)),687)
    world.light([foot[0]-d*2.644*Math.cos(p.a),foot[1]+8.431,foot[2]-d*2.644*Math.sin(p.a)],lamp,18.17,true)
  }
  // The two earthwork approaches meet the plate girders at a closed abutment.
  for(const s of [114,helix.length-115]){
    const p=helix.at(s)
    trimAbutment(world,p)
  }
}
function trimAbutment(world:World,p:Sample){
  const shell=new Geometry()
  const height=p.y-11.194
  shell.box([p.x,p.y-height*.5-2,p.z],13.622,height,1.17,soot,-p.a)
  world.register('mio/abutment/'+Math.round(p.s),shell,1274)
}

function parapet(o:Geometry,p:Sample,q:Sample,d:number,index:number){
  const mid=edge(p,d*6.71,0)
  if((nearest(mid[0],mid[2],helix,mid[1])?.edge??100)<1.759)return
  const surface=(x:number,y:number,u:number,v:number,mat:Surface)=>{
    const dx=u-x,dy=v-y
    const n:Shape=[-dy*d*Math.cos(p.a),dx,-dy*d*Math.sin(p.a)]
    o.quad(edge(p,x*d,y),edge(p,u*d,v),edge(q,u*d,v),edge(q,x*d,y),n,mat,x+y,p.s,u+v,q.s)
  }
  surface(5.912,.009,6.51,.013,damp)
  surface(6.318,.014,6.606,.013,shadow)
  surface(6.494,.015,6.531,.184,soot)
  surface(6.531,.184,6.714,.517,concrete)
  surface(6.714,.517,6.762,.971,concrete)
  surface(6.762,.971,7.037,.971,concrete)
  surface(7.037,.971,7.059,-.137,soot)
  surface(6.774,1.182,6.774,1.239,pipe)
  surface(6.774,1.239,6.881,1.239,top)
  surface(6.881,1.239,6.881,1.181,pipe)
  if(index%2===0){
    o.box(edge(p,d*6.838,1.088),.112,.323,.159,top,-p.a)
    const m=index%4===0?centre:paper
    o.box(edge(p,d*6.711,.831),.144,.164,.092,m,-p.a)
    o.box(edge(p,d*6.424,.021),.163,.017,.608,pipe,-p.a)
  }
  if(index%9===3)o.box(edge(p,d*5.946,.031),.127,.036,.202,paper,-p.a)
}

export function span(o:Geometry,p:Sample,q:Sample,index:number,cross:boolean){
  const shoulder=Math.min(p.s,helix.length-p.s)
  const landing=shoulder<115
  if(!cross){
    strip(o,p,q,-.194,.024,-.077,.024,amber)
    strip(o,p,q,.077,.024,.194,.024,amber)
    if(index%4===3)o.box(edge(p,0,.041),.114,.067,.144,centre,-p.a)
  }
  if(shoulder<1.3)return
  o.quad(edge(p,-7.218,-.538),edge(q,-7.218,-.538),edge(q,7.218,-.538),edge(p,7.218,-.538),[0,-1,0],soot)
  for(const d of [-1,1]){
    parapet(o,p,q,d,index)
    if(!cross){
      strip(o,p,q,d*5.362,.025,d*5.511,.025,paper)
      if(index%2===1&&Math.abs(p.bend)>.0078){
        strip(o,p,q,d*4.97,.025,d*5.196,.025,paper)
        strip(o,p,q,d*.621,.025,d*.856,.025,paper)
      }
    }
    strip(o,p,q,6.896*d,-.084,7.271*d,-.084,concrete)
    strip(o,p,q,7.271*d,-.084,7.252*d,-.568,concrete,d)
    strip(o,p,q,7.218*d,-.539,7.232*d,-.682,pipe,d)
    strip(o,p,q,6.437*d,-.598,6.437*d,-.792,pipe,d)
    strip(o,p,q,6.433*d,-.797,6.18*d,-.797,pipe)
    // The outer web leans inwards towards a broad welded bottom flange.
    strip(o,p,q,5.631*d,-.511,5.177*d,-2.014,fascia,d)
    strip(o,p,q,1.39*d,-.493,1.783*d,-1.993,girder,-d)
    strip(o,p,q,1.536*d,-2.039,5.387*d,-2.039,flange)
    strip(o,p,q,5.387*d,-2.042,5.387*d,-1.931,flange,d)
    strip(o,p,q,5.134*d,-1.932,5.39*d,-1.932,girder)
    if(landing){
      const [x,y,z]=edge(p,6.274*d,-.52),[a,b,c]=edge(q,6.274*d,-.52)
      o.quad([x,y,z],[a,b,c],[a,11.04,c],[x,11.04,z],[Math.cos(p.a)*d,0,Math.sin(p.a)*d],concrete,0,p.s,1,q.s)
    }
  }
  if(index%15===4&&shoulder>49){
    const b=helix.at(p.s+.116)
    strip(o,p,b,-6.341,.032,6.341,.032,shadow)
    for(const v of [p,b])strip(o,v,helix.at(v.s+.023),-6.321,.034,6.321,.034,pipe)
  }
}

const ramps=[312,879,1436,2182,2659]
const boards=[[33,1,0],[239,-1,0],[1031,1,0],[1313,-1,0],[1547,1,0],[1800,-1,0],[2593,1,1]]
const turns=[[69,188,1],[1097,1264,1],[1607,1782,-1]]
function rampSigns(world:World){
  const paint=new Geometry()
  for(const s of ramps){
    const p=helix.at(s)
    world.add(s>2500?'mioSign1':'mioSign0',transform(p.x,p.y,p.z,-p.a,1,p.slope,p.bank),648)
    for(const side of [-1,1])world.light(edge(p,-2.872*side,7.987,-2.678*side),[1,.916,.782],4.871)
  }
  for(const [s,dir,id] of boards){
    const q=helix.at(s,-dir*6.965)
    world.add('mioMatrix'+id,transform(q.x,q.y,q.z,-q.a+(dir<0?Math.PI:0)),519)
    world.light(edge(helix.at(s),-3.08*dir,6.233,-.682*dir),[1,.316,.072],6.871)
  }
  // A pair of opposing LED arrows faces the traffic at the outside of
  // each tightening arc. Stagger the two faces along the shoulder.
  for(const [start,end,side] of turns){
    for(const dir of [1,-1]){
      for(let s=start+(dir===1?0:4.97);s<end;s+=13.73){
        const p=helix.at(s,-side*6.902)
        if(boards.some(([k])=>Math.abs(s-k)<1.642))continue
        const phase=(s-start)*.026*dir
        world.add('mioCurve'+(side*dir>0?1:0),transform(p.x,p.y,p.z,-p.a+(dir===1?0:Math.PI)+.318*side*dir),227,undefined,[0,phase,0,0])
      }
      const entry=dir>0?start:end
      for(let j=0;j<12;j++){
        const s=entry-((12-j)*3.036+3.418)*dir
        const tip=s+(.297+.018*j)*dir
        const color:Surface=j<7?paper:amber
        const edge1=dir*-4.979,edge2=dir*(-4.491+1.627*j/12)
        strip(paint,helix.at(s),helix.at(tip),edge1,.032,edge2,.032,color)
        strip(paint,helix.at(s),helix.at(tip),-dir*.779,.032,dir*(-1.288-1.627*j/12),.032,color)
      }
      for(let j=0;j<9;j++){
        const s=entry-1.364*dir+j*3.21*dir
        strip(paint,helix.at(s),helix.at(s+dir*1.675),dir*-4.912,.02,dir*-.871,.02,[0xa0432a,29,.721])
      }
    }
  }
  world.register('mio/chevrons',paint,880,false)
}
