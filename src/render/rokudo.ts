import {pathGate} from '../sim/nanase'
import {nanase,nearest} from '../sim/roads'
import {random,TAU} from '../sim/math'
import {tree} from './trees'
import {transform,white,type World,type Shape} from './mesh'

export function oldStair(world:World){
  const g=pathGate,rng=random(42761)
  const orientation=Math.atan2(g.c,g.b)
  const place=(u:number,h:number,d:number):Shape=>[g.x+u*g.b-d*g.c,g.y+h,g.z-u*g.c-d*g.b]
  const pose=(u:number,h:number,d:number,turn=0,scale=1)=>transform(...place(u,h,d),orientation+turn,scale)
  world.add('kodoSteps',pose(0,0,0),248)
  world.add('kodoHall',pose(0,5.773,20.103),435)
  const first=nanase.points.findIndex(p=>p.s>g.s)
  for(const side of [-1,1]){
    const flag=side<0?1:0
    world.add('kodoLamp',pose(side*6.832,.389,2.249),238)
    world.light(place(side*6.832,2.323,2.026),[.427,.178,.048],5.28)
    world.light(place(side*1.33,8.486,16.69),[.231,.087,.023],6.926)
    for(let i=0;i<3;i++){
      const x=side*(2.487+i*1.316)
      const size=(i===0?1.04:i===1?.877:.969)+rng()*.1
      world.add('jizo'+(side>0?3+i:2-i),pose(x,.775,2.246,-side*(.041+i*.082)+rng()*.04,size),168)
      world.light(place(x+side*.126,.727,1.284),[.093,.037,.009],2.429)
    }
    const pennants=[[7.288,.389,1.316,1.157],[3.026,2.028,7.955,1],[4.232,5.84,15.769,.977]]
    for(const [i,[u,h,d,scale]] of pennants.entries()){
      const angle=-side*(i===0?.427:.199)
      const u0=side*u-.416
      world.add('kodoFlag'+flag,pose(u0,h,d,angle,scale),211,white,[0,TAU*rng(),0,0])
    }
    for(let j=0;j<4;j++){
      const tread=4+j*8
      const d=4.184+.356*(tread+.5),h=.391+(tread+1)*.1695+.668
      world.add('kodoLamp',pose(side*1.817,h,d,0,.381),157)
      world.light(place(side*1.717,h+.757,d),[.166,.074,.019],2.951)
    }
    const start=nanase.points[first-(side<0?1:0)].s
    const tip=nanase.at(start,5.845)
    world.add('terminal',transform(tip.x,tip.y,tip.z,-tip.a+(side<0?0:Math.PI)),184)
    for(let i=0;i<7;i++){
      const d=1.79+i*3.326,x=side*((i===0?9.53:i>3?8.14:5.203)+rng()*1.631)
      if(d>6.39&&d<9.24&&Math.abs(x)<4.54)continue
      const [u,,v]=place(x,0,d)
      const y=world.ground?.(u,v)?.y
      if(y===undefined)continue
      const scale=.918+rng()*.382
      tree(world,i===1?'maple1':i===4?'maple2':'cedar'+(i%3),u,y,v,rng()*TAU,[scale,scale*1.139,scale],[.912,.964,.872])
    }
    for(let k=0;k<132;k++){
      const d=rng()*22.418
      const x=side*((d<4.8?8.396:d<15.2?2.399:6.772)+rng()**1.26*4.81)
      if(d>6.39&&d<9.24&&Math.abs(x)<4.54)continue
      const [u,,v]=place(x,0,d)
      const soil=world.ground?.(u,v)
      if(!soil||Math.abs(soil.dz)+Math.abs(soil.dx)>.981)continue
      const a=nearest(u,v)
      if(a&&a.edge<3.7)continue
      const tone=.646+rng()*.278
      const size=.619+rng()*.723
      const tint:Shape=[tone,.849*tone+.133,tone*.786]
      const low=k%4===0||x*side<3.53
      const name=low?'bracken'+k%2:k%5===1?'sasa1':'azalea'+(k%4)
      world.add(name,transform(u,soil.y-.118,v,TAU*rng(),size),low?84:141,tint,
        low?[42,TAU*rng(),84,size]:[1,TAU*rng(),0,0],!low,0,!low)
    }
  }
}
