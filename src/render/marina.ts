import {boardwalk} from './boardwalk'
import { coast, waterLine } from '../sim/roads'
import { random, TAU } from '../sim/math'
import { edge } from './streets'
import { Geometry, transform, white, type Surface, type World } from './mesh'

const retaining:Surface=[0x817e73,17,.73]
const seaWall:Surface=[0x515555,17,.82]
const coping:Surface=[0xcfc2ab,11,.66]
const rail:Surface=[0x28373b,19,.42,.56]
const iron:Surface=[0x676d6f,19,.48,.66]
const bulb:Surface=[0xffe4b0,21,.24,.17,1.22]
const bollard:Surface=[0xddddcc,19,.36,.41]
const beam:Surface=[0x48372e,18,.88]

export function marina(world:World){
  const rng=random(1844)
  for(let start=306;start<1666;start+=75){
    const g=new Geometry()
    const d=-coast.width*.5-5.482
    for(let j=0;j<30;j++){
      const s=start+j*2.5,p=coast.at(s),q=coast.at(s+2.5)
      const out:[number,number,number]=[-Math.cos(p.a),0,-Math.sin(p.a)]
      g.quad(edge(p,d,-.071),edge(q,d,-.071),edge(q,d,-5.824),edge(p,d,-5.824),out,retaining)
      g.quad(edge(p,d,-5.824),edge(q,d,-5.824),edge(q,d,-10.8),edge(p,d,-10.8),out,seaWall)
      g.quad(edge(p,d+.262,.146),edge(q,d+.262,.146),edge(q,d-.232,.146),edge(p,d-.232,.146),[0,1,0],coping)
      g.quad(edge(p,d-.23,.146),edge(q,d-.23,.146),edge(q,d-.23,-.273),edge(p,d-.23,-.273),out,retaining)
      if(Math.abs(s-1120)<10.4)continue
      const lantern=j%7===0
      g.box(edge(p,d,.683),.106,1.096,.116,rail,-p.a)
      g.box(edge(p,d,.219),.23,.17,.23,iron,-p.a)
      for(const y of [.394,.539,.709,1.07]){
        g.tube(edge(p,d,y),edge(q,d,y),y>1?.042:.021,rail,6)
      }
      if(lantern){
        g.box(edge(p,d,1.194),.19,.242,.19,bulb,-p.a)
        g.box(edge(p,d,1.343),.254,.052,.254,rail,-p.a)
        world.light(edge(p,d,1.24),[1,.511,.282],4.84)
      }
      if(j%3===0){
        g.box(edge(p,d-.08,-3.94),.353,7.896,.397,seaWall,-p.a)
      }
      if(j===8||j===26){
        world.add('bench',transform(...edge(p,d+.932,.146),-p.a-Math.PI*.5),211)
        if(rng()<.58)world.add('local'+Math.floor(4*rng()),transform(...edge(p,d+1.22,.144,2.08),-p.a+1.23),118,white,[12,rng()*TAU,0,0])
      }
      if(j%2===1){
        g.tube(edge(p,-7.74,.138),edge(p,-7.74,.946),.058,rail,6)
        g.tube(edge(p,-7.74,.82),edge(p,-7.74,.881),.061,bollard,6)
        g.tube(edge(p,-7.74,.946),edge(p,-7.74,.991),.065,iron,6)
      }
    }
    world.register('quay'+start,g,506)
  }
  const pier=new Geometry()
  for(const s of [466,717,783,1350,1530]){
    const p=coast.at(s)
    const row=coast.at(s,-11.44)
    const yaw=-row.a-Math.PI*.5
    for(let j=0;j<27;j++){
      const y=-.1-j*.254,off=-.2-j*.438
      pier.box(edge(row,off,y),.498,.275,2.6,retaining,-p.a)
      for(const side of [-1,1]){
        if(j%3===0)pier.tube(edge(row,off,y,side*1.21),edge(row,off,y+.918,side*1.21),.042,rail,6)
        pier.tube(edge(row,off,y+.907,side*1.21),edge(row,off-.438,y+.653,side*1.21),.043,rail,6)
      }
    }
    for(let j=0;j<3;j++){
      const q=coast.at(s,-29.41-12.33*j)
      world.add('pier',transform(q.x,waterLine+.307,q.z,yaw),526)
      if(j===2){
        const v=coast.at(s,-60.7)
        world.add('pier',transform(v.x,waterLine+.303,v.z,yaw+Math.PI/2),527)
      }
    }
    for(const sign of [-1,1]){
      const [x,,z]=edge(p,-38-rng()*9,0,sign*5.47)
      world.add(rng()<.527?'launch':'sailboat',transform(x,waterLine,z,yaw+(sign>0?Math.PI:0)),840,white,[16,TAU*rng(),0,0])
      const [a,,b]=edge(p,-62,0,sign*5.48)
      pier.tube([a,waterLine-3,b],[a,waterLine+4.135,b],.158,beam,9)
      pier.box([a,waterLine+4.26,b],.296,.465,.296,bulb)
      pier.box([a,waterLine+4.555,b],.441,.125,.441,iron)
      world.light([a,waterLine+4.211,b],[1,.49,.287],7.76)
    }
  }
  world.register('landings',pier,1043)
  boardwalk(world)
  for(let i=0;i<54;i++){
    const p=coast.at(473+i*18.33,-80-rng()*11)
    if(Math.abs(p.x+90)<59&&p.z<1005)continue
    world.add('buoy',transform(p.x,waterLine,p.z,0,.78+rng()*.45),570,white,[16,TAU*rng(),0,0])
  }
  for(let i=0;i<33;i++){
    const x=-744+i*46+rng()*24,z=1006+rng()*459
    world.add(rng()>.79?'launch':'sailboat',transform(x,waterLine,z,rng()*TAU,.77+rng()*.941),1178,white,[16,rng()*TAU,0,0])
  }
  for(const [x,z] of [[87,977],[-535,953],[623,986]]){
    for(let j=0;j<21;j++){
      const r=rng()*20,t=TAU*rng(),size=4+rng()*6.4
      world.add('rock'+j%4,transform(x+r*Math.cos(t),waterLine-2.52-r*.142,z+r*Math.sin(t),t,[size,size*.89,size]),1162)
    }
    world.add('lighthouse',transform(x,waterLine+5.096,z,rng(),1.121),1577)
  }
}
