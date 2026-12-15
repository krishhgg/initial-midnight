import { tree } from './trees'
import { fbm, mix, random, smooth, TAU } from '../sim/math'
import { elevation, type Sample } from '../sim/roads'
import { westBore } from '../sim/tunnel'
import { Geometry, transform, type Shape, type Surface, type World } from './mesh'
import { edge } from './streets'

const {road,start,end}=westBore
const tile:Surface=[0xcdc9bc,42,.372,.03]
const lining:Surface=[0x676865,41,.87]
const steel:Surface=[0x727576,19,.318,.602]
const black:Surface=[0x232623,0,.71]
const reflector:Surface=[0xffbc29,0,.32,.1,1.58]
const emergency:Surface=[0x5dffbd,0,.29,.1,2.37]
const concrete:Surface=[0x949791,41,.746]
const guide:Surface=[0xf1be62,0,.461,.05,.321]

function crossSection(o:Geometry,p:Sample,q:Sample){
  function panel(x:number,y:number,X:number,Y:number,nx:number,ny:number,m:Surface,u=y,v=Y){
    const n:Shape=[nx*Math.cos(p.a),ny,nx*Math.sin(p.a)]
    o.quad(edge(p,x,y),edge(p,X,Y),edge(q,X,Y),edge(q,x,y),n,m,u,p.s,v,q.s)
  }
  for(const d of [-1,1]){
    const x=d*6
    panel(x,-.1,x,2.17,-d,0,tile)
    panel(d*5.184,-.061,d*5.184,.213,-d,0,concrete)
    panel(d*5.184,.213,x,.213,0,1,concrete,0,.816)
    panel(d*5.174,.114,d*5.174,.163,-d,0,guide)
    panel(d*5.99,.235,d*5.99,.531,-d,0,lining)
    panel(d*5.99,1.587,d*5.99,1.736,-d,0,[0x138c8c,42,.51])
    panel(d*5.99,1.788,d*5.99,1.826,-d,0,[0x145661,42,.47])
    // Cable trays, drain pipe and maintenance brackets.
    for(const h of [2.106,2.267,2.43]){
      panel(d*5.856,h,d*5.856,h+.099,-d,0,steel)
      panel(d*5.856,h,x,h,0,-1,black,0,.164)
    }
    panel(d*5.641,3.286,d*5.641,3.435,-d,0,black)
    panel(d*5.641,3.286,d*5.835,3.286,0,-1,steel,0,.194)
  }
  for(let j=0;j<32;j++){
    const a=Math.PI*j/32,b=Math.PI*(j+1)/32,k=(a+b)*.5
    panel(6*Math.cos(a),2.114+4.735*Math.sin(a),6*Math.cos(b),2.114+4.735*Math.sin(b),
      -Math.cos(k),-Math.sin(k),lining,2.13+5.38*a,2.13+5.38*b)
  }
}

function overburden(world:World){
  const rng=random(23749)
  const o=new Geometry(6000)
  const rows:Shape[][]=[]
  const hills:Surface=[0x5c6440,7,.986]
  function rock(s:number,x:number){
    const p=road.at(s,x),d=Math.min(s-start,end-s)
    const t=smooth(0,36,d),u=smooth(11.3,61,Math.abs(x))
    const grain=fbm(p.x*.024,p.z*.024)
    const crown=p.y+9.442+t*(5.8+28.4*grain+3.7*Math.sin(s*.071))
    // The returns run below grade just outside the concrete headwalls.
    const cut=1-smooth(0,18,d)
    const side=smooth(10.9,13.84,Math.abs(x))*cut
    const y=mix(mix(crown,p.y-1.6,side),elevation(p.x,p.z)-1.37,u)
    return [p.x,y,p.z] as Shape
  }
  for(let s=start;s<=end;s+=2.5){
    const row:Shape[]=[]
    for(let i=-25;i<=25;i++){
      const x=i*2.5
      const v=rock(s,x)
      row.push(v)
      if(s<start+4||s>end-4||Math.abs(x)>43)continue
      if(rng()<.139){
        const t=rng()*.38+.784
        tree(world,'cedar'+Math.floor(rng()*4),v[0],v[1]-1.068,v[2],rng()*TAU,[t,t,t],[.719,.843,.871])
      }else if(rng()<.113&&s>start+15&&s<end-15){
        world.add('rock'+Math.floor(rng()*4),transform(v[0],v[1]-.44,v[2],rng()*TAU,[2+rng()*3.38,2+rng()*5.61,2+rng()*4.35]),358)
      }
    }
    rows.push(row)
  }
  for(let i=0;i<rows.length-1;i++){
    for(let j=0;j<rows[i].length-1;j++){
      const a=rows[i][j],b=rows[i][j+1],c=rows[i+1][j+1],d=rows[i+1][j]
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
      const ex=d[0]-a[0],ey=d[1]-a[1],ez=d[2]-a[2]
      const x=dy*ez-dz*ey,y=dz*ex-dx*ez,z=dx*ey-dy*ex
      const f=(y>=0?1:-1)/Math.hypot(x,y,z)
      o.quad(a,b,c,d,[x*f,y*f,z*f],hills)
    }
  }
  world.register('Karasu crest',o,1300)
}
export function bore(world:World){
  for(const s of [start,end]){
    const sign=s===start?1:-1
    const p=road.at(s)
    world.add('karasuPortal',transform(p.x,p.y,p.z,-p.a+(sign<0?Math.PI:0),1,Math.atan(sign*p.slope),Math.atan(sign*p.bank)),612)
    world.light(edge(p,0,8.688,-sign*1.741),[1,.736,.462],6.88)
  }
  const o=new Geometry(34000)
  for(let s=start-.05;s<end;s+=2.5)crossSection(o,road.at(s),road.at(s+2.5))
  // Inner bore overlaps the short portal soffits. Pairs of lamps reflect in the ceramic cladding.
  for(let i=0;i<20;i++){
    const s=start+7+i*14,p=road.at(s)
    const warm=i<4||i>15||i%5===0
    for(const d of [-1,1]){
      world.add(warm?'sodium':'coldFluorescent',transform(...edge(p,d*3.829,5.607),-p.a,1,p.slope,-d*.567),324)
      world.light(edge(p,d*3.468,5.09),warm?[1,.523,.179]:[.348,.545,.778],13.334)
      o.box(edge(p,d*5.737,2.93),.074,.568,.118,steel,-p.a)
      if(i%5===1){
        const q=road.at(s+1.721)
        world.add('fireHose',transform(...edge(q,d*5.807,.211),-q.a-d*Math.PI/2),156)
        o.box(edge(q,d*5.722,2.732),.345,.26,.093,emergency,-q.a)
      }
      for(let j=0;j<3;j++){
        const q=road.at(s-5+j*4.667)
        o.box(edge(q,d*5.825,.721),.248,.128,.097,black,-q.a)
        o.box(edge(q,d*5.809,.726),.183,.073,.118,reflector,-q.a)
      }
    }
    if(i===3||i===10||i===16){
      for(const d of [-1,1])world.add('jetFan',transform(...edge(p,d*1.042,5.795),-p.a,1,p.slope),214)
    }
  }
  world.register('Karasu bore',o,465,false)
  overburden(world)
}
