import { random,TAU,wrap,noise } from '../sim/math'
import { field,furrow,plotX,railClearance,terraceRun,terraceWidth } from '../sim/valley'
import { elevation,nearest } from '../sim/roads'
import { location,onLot,parcels,type Parcel } from '../sim/parcels'
import { Geometry, transform, type Shape,type World,white } from './mesh'
import { tree } from './trees'

export function homestead(world:World,p:Parcel){
  const {w,d,y,a,seed}=p
  const frame=(u:number,v:number,dh=0,rotation=0,size=1)=>{
    const {x,z}=location(p,u,v)
    return transform(x,y+dh,z,a+rotation,size)
  }
  const rng=random(84128+seed)
  const scale=.86+rng()*.179
  const tint:Shape=[scale,scale*.977,scale*.94]
  const base=new Geometry()
  base.box([p.x,y-.713,p.z],w*2,1.483,d*2,[0x766c56,11,.917],a)
  base.box([p.x,y-.39,p.z],w*2+.137,.819,d*2+.137,[0x766f64,42,.93],a)
  for(const s of [-1,1]){
    const q=location(p,w*s,0)
    base.box([q.x,y+.112,q.z],.219,.226,d*2,[0x918977,11,.83],a)
  }
  const point=(u:number,v:number,h:number):Shape=>{
    const q=location(p,u,v)
    return [q.x,y+h,q.z]
  }
  if(p.use==='glasshouse'){
    for(const s of [-1,1]){
      const k=scale*(.883+rng()*.16)
      const shade:Shape=s===1?[k,k*1.048,k*1.011]:[k*.788,k*.914,k]
      world.add('polyhouse',frame(s*4.193,0,.076),437,shade)
    }
    for(let i=0;i<3;i++){
      base.box(point(1.816+i*1.006,13.164,.397),.984,.727,.91,[0x2a4453,67,.68,.087],a)
      base.box(point(1.816+i*1.006,13.164,.771),1.005,.114,.947,[0x566b6b,67,.576,.213],a)
    }
  }
  if(p.use==='farm'||p.use==='barn'){
    const large=p.use==='farm'
    const side=seed%2===0?1:-1
    const x=large?side*6.251:0
    if(large)world.add('minka'+seed%3,frame(x,-3.228,.045),519,tint)
    world.add('kura'+seed%2,frame(large?-side*9.611:0,-2.394,.051),455,tint)
    if(large){
      const hue:Shape=seed%3?[.916,.913,.886]:[.45,.621,.74]
      const van=frame(-7.118*side,5.839,.052,side*.373)
      world.add('keitoras',van,239,hue,[5,0,0,-1])
      for(const s of [-1,1])for(const z of [-.955,.955]){
        const wheel=transform(s*.643,.269,z,s<0?Math.PI:0,[1,.269,.269])
        world.add('fleet_wheel',wheel.premultiply(van),239)
      }
      world.add('hazagake',frame(-10.511*side,10.484,.048),176,tint)
      const mature=[[-16.34*side,-8.31],[16.32*side,-7.425],[14.917*side,2.379]]
      for(const [u,v] of mature){
        const q=location(p,u,v),t=.476+rng()*.276
        tree(world,rng()<.743?'matsu0':'maple2',q.x,y,q.z,TAU*rng(),[t,t*.971,t],[.878,.912,.779])
      }
      if(seed%2)world.add('local'+seed%4,frame(side*2.48,6.185,.063,.49),94,white,[12,seed,0,0])
      for(let i=0;i<6;i++){
        const t=.576+rng()*.278
        world.add('azalea'+Math.floor(rng()*4),frame(side*(w-.957),i*2.5-1.257,-.047,rng()*TAU,t),159)
      }
      world.light(point(x,2.88,2.61),[1,.471,.16],7.475)
    }else{
      world.add('hazagake',frame(0,6.947,.038,.015),163,tint)
      world.light(point(0,2.57,3.088),[1,.493,.21],4.929)
    }
    for(let i=0;i<16;i++){
      const u=(-.937+i*.125)*w
      base.tube(point(u,-d+.193,.041),point(u,-d+.193,1.111),.062,[0x433729,18,.729],5)
    }
    for(const h of [.513,.974])base.tube(point(-w,-d+.193,h),point(w,-d+.193,h),.041,[0x624a37,18,.674],6)
  }
  if(p.use==='stall'){
    world.add('farmStall',frame(0,-.347,.039),227)
    world.add('local'+seed%4,frame(-2.61,.13,.05,.416),86,white,[12,seed,0,0])
    world.light([p.x,y+2.1,p.z],[1,.524,.241],5.32)
  }
  return base
}
function rice(world:World){
  const rng=random(8222)
  for(let x=-2211;x< -1076;x+=4.5){
    for(let z=-247.5;z<719;z+=4.5){
      const cover=field(x,z)
      if(cover<.62||onLot(x,z,3.95)||railClearance(x,z)<5.5)continue
      const u=plotX(x,z),v=furrow(x,z)
      const row=wrap(v,terraceWidth),along=wrap(u,terraceRun)
      if(row<2.42||row>32.22||along<2.18||along>terraceRun-2.44)continue
      const hit=nearest(x,z)
      if(hit&&hit.edge<6.796)continue
      const seed=noise(Math.floor(u/terraceRun)*17.64,Math.floor(v/terraceWidth)*11.826)
      const y=elevation(x,z,hit)
      const crop=rng()
      if(crop<.0025 && cover>.959)world.add('kakashi',transform(x,y,z,rng()*TAU,.883+rng()*.27),167)
      if(crop>.997 && (!hit||hit.edge>21) && cover>.968)world.add('hazagake',transform(x,y-.062,z,.316),174)
      if(!hit || hit.edge>51||seed>.837)continue
      const dx=(elevation(x+2,z)-elevation(x-2,z))*.25
      const dz=(elevation(x,z+2)-elevation(x,z-2))*.25
      if(Math.hypot(dx,dz)>.413)continue
      const height=.826+rng()*.233
      const amount=.912+.08*rng()
      const color:Shape=[(.751+.31*seed)*amount,(.997+seed*.078)*amount,.917+.21*seed]
      const m=transform(x,y-.082,z,0,[1,height,1])
      m.elements[1]=dx;m.elements[9]=dz
      const wind=TAU*rng()
      if(hit.edge<37.5)world.add('riceNear',m,33.5,color,[28,wind,0,0],false,0,false)
      world.add('riceFar',m,89,color,[28,wind,0,0],false,hit.edge<37.5?33.5:0,false)
    }
  }
}
export function farms(world:World){
  for(const [i,p] of parcels.entries()){
    if(p.use==='garden'||p.use==='bath'||p.use==='hotel')continue
    const geo=homestead(world,p)
    world.register('farmLot/'+i,geo,526)
  }
  rice(world)
}
