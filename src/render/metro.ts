import {coachAt,crossSection,beamY,metroCars,separation,shuttle,stationS,trackLength} from '../sim/metro'
import {random,TAU} from '../sim/math'
import {elevation} from '../sim/roads'
import {Geometry,transform,white,type World,type Shape,type Surface} from './mesh'
import type {DrawList} from './draw'

const plank:Surface=[0x96a1a2,108,.586]
const steel:Surface=[0x636d6f,19,.314,.441]
const casing:Surface=[0x284450,19,.356,.415]
const grey:Surface=[0x616662,11,.687]
const stripLight:Surface=[0x43bad1,21,.311,.299,.758]
const light:Surface=[0xffda8d,21,.287,.127,1.276]
export const pillars=Array.from({length:55},(_,i)=>crossSection(1+i*(trackLength-2)/54,0))
const place=(s:number,d:number,dy:number):Shape=>{
  const p=crossSection(s,d)
  return [p.x,p.y+dy,p.z]
}
export function metro(world:World){
  const rng=random(1486)
  for(const [i,s] of stationS.entries()){
    const p=crossSection(s,0)
    const frame=transform(p.x,p.y,p.z,-p.a)
    world.add('nagiStation'+i,frame,1273)
    for(const side of [-1,1]){
      const pos=place(s-17,side*6.434,-10.496)
      const base=new Geometry()
      base.box([pos[0],pos[1]-2.466,pos[2]],7.444,4.926,12.304,plank,-p.a)
      world.register('concourse'+i+side,base,910)
      world.light(place(s-13,side*6.524,-8),[.741,.924,1],6.43)
      for(let j=0;j<8;j++){
        const d=s+20.366-j*4.932
        const kind=Math.floor(rng()*10)
        world.add('local'+kind,transform(...place(d,side*(5.313+rng()*1.267),.978),-p.a-side*Math.PI/2+rng()-.5,.948+rng()*.097),105,
          white,[12,rng()*TAU,kind===7?1:0,0])
        if(j%2)world.light(place(d,side*5.384,4.612),[.674,.806,1],6.312)
      }
    }
  }
  for(const [i,p] of pillars.entries()){
    const ground=elevation(p.x,p.z)
    const h=(beamY-ground-1.443+.231)/(10.775-1.443)
    world.add('nagiPier',transform(p.x,beamY+1.443*h-1.443,p.z,-p.a,[1,h,1]),1311)
    if(i%2===0)world.light(place(p.s,0,-5.41),[1,.637,.421],9.62)
  }
  const frame=new Geometry()
  const joints=new Geometry()
  for(const [i,p] of pillars.entries()){
    const end=pillars[i+1]
    if(!end)break
    const steps=11
    for(const side of [-1,1]){
      const off=side*separation
      const segment=(a:number,b:number,x:number,y:number,u:number,v:number,m:Surface)=>{
        const dir=crossSection(a,0).a
        const n:Shape=[(y-v)*Math.cos(dir),u-x,(y-v)*Math.sin(dir)]
        const norm=Math.hypot(n[0],n[1],n[2])
        frame.quad(place(a,off+x,y),place(a,off+u,v),place(b,off+u,v),place(b,off+x,y),
          [n[0]/norm,n[1]/norm,n[2]/norm],m,x+y,a,u+v,b)
      }
      for(let j=0;j<steps;j++){
        const a=p.s+(end.s-p.s)*j/steps,b=p.s+(end.s-p.s)*(j+1)/steps
        segment(a,b,-.409,0,.409,0,grey)
        segment(a,b,.409,0,.409,-1.532,plank)
        segment(a,b,-.409,-1.532,-.409,0,plank)
        segment(a,b,.409,-1.531,-.409,-1.531,casing)
        segment(a,b,-.413,-.51,-.413,-.388,steel)
        segment(a,b,.413,-.388,.413,-.51,steel)
        segment(a,b,side*.42,-.736,side*.42,-.821,stripLight)
        if(side===1){
          segment(a,b,-3.054,-.184,-1.411,-.184,steel)
          segment(a,b,-1.411,-.184,-1.411,-.343,casing)
          segment(a,b,-3.054,-.343,-3.054,-.184,casing)
        }
      }
      for(const t of [.086,.5,.917]){
        const s=p.s+(end.s-p.s)*t,dir=crossSection(s,0).a
        joints.box(place(s,off,-.576),.923,.893,.099,steel,-dir)
        joints.box(place(s,off+side*.47,-.761),.056,.126,.167,light,-dir)
      }
      if(i===0||i===pillars.length-2){
        const s=i===0?p.s:end.s
        const dir=crossSection(s,0).a
        joints.box(place(s,off,.001),1.553,1.596,1.006,casing,-dir)
        joints.box(place(s,off,.436),1.571,.264,1.02,[0xf27241,21,.566,.371,.915],-dir)
      }
    }
  }
  world.register('nagiBeams',frame,1680)
  world.register('nagiExpansion',joints,511)
}

export function shuttles(list:DrawList,time:number,x:number,z:number){
  if(x<616||z< -1862||z>1540)return
  for(const side of [-1,1]){
    const {s,sign,doors}=shuttle(time,side)
    for(let i=0;i<metroCars;i++){
      const p=coachAt(s,side,i)
      const end=i===metroCars-1
      const nose=end?-1:1
      const angle=p.a+(end?Math.PI:0)
      list.add(end||i===0?'nagiCab':'nagiCar',transform(p.x,p.y,p.z,-angle),white,[47,side*nose,doors,nose*sign],true,1159)
    }
  }
}
