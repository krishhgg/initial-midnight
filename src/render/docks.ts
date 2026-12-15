import { random,TAU } from '../sim/math'
import { yard, limitLines } from '../sim/yard'
import { docks } from '../sim/roads'
import { Geometry, transform, white, up, type Surface,type Shape,type World } from './mesh'

const wall:Surface=[0x898787,17,.88]
const chalk:Surface=[0xe8e3cf,29,.792]
const ochre:Surface=[0xd49b37,29,.67]
const metal:Surface=[0x6c6e72,19,.43,.646]
const rubber:Surface=[0x302e2d,11,.849]
const flood:Surface=[0xf2faff,21,.284,.071,4.765]
const edge:Surface=[0xb5ac97,11,.841]
const hazard:Surface=[0xe58713,19,.53,.26]

export function freight(world:World){
  const pavement=new Geometry(),paint=new Geometry(),pier=new Geometry()
  const {left,right,gateLeft,gateRight,mouth,center}=yard
  const floor=12.012
  const skin=floor+.012
  const rng=random(772151)
  function hardstand(x:number,z:number,r:number,b:number){
    pavement.quad([x,floor,z],[r,floor,z],[r,floor,b],[x,floor,b],up,[0x625f5b,68,.871],x,z,r,b)
  }
  hardstand(835.1,mouth,1156.9,929.33)
  hardstand(gateLeft-3.71,724.31,gateRight+3.71,mouth)
  hardstand(817.35,667.2,1104,711.91)
  pavement.quad([1104,floor,667.2],[1152.1,floor,667.2],
    [1152.1,floor,703.35],[1104,floor,711.91],up,[0x66615c,68,.872],1104,667.2,1152.1,711.91)
  for(const s of [-1,1]){
    const x=center+s*18.496
    pier.box([x,11.787,736.62],1.71,.683,16.91,edge)
    for(const k of [731.93,735.24,741.87,744.612]){
      pier.tube([x,12.046,k],[x,13.117,k],.097,hazard,9)
      for(const dy of [.629,.898])pier.tube([x,12+dy,k],[x,12.112+dy,k],.098,rubber,9)
    }
    world.light([x,17.031,737],[.826,.858,1],14.91)
    world.light([center+5.776*s,17.476,738],[.78,.853,1],10.517)
  }
  world.add('yardSign',transform(center,12.092,737.262),475)
  for(let j=0;j<limitLines.length;j++){
    const [x,z,x2,z2]=limitLines[j]
    if(z===mouth||z2===mouth)continue
    const length=Math.hypot(x2-x,z2-z)
    const n=Math.ceil(length/4)
    const a=Math.atan2(z-z2,x2-x)
    for(let i=0;i<n;i++){
      const f=(i+.5)/n
      const px=x+(x2-x)*f+.358*Math.sin(a),pz=z+(z2-z)*f+.358*Math.cos(a)
      world.add('jersey',transform(px,12,pz,a,[length/(4*n),1,1]),315)
    }
  }
  function stripe(x:number,z:number,x2:number,z2:number,w:number,color=chalk){
    const d=Math.hypot(x2-x,z2-z)
    const u=(z2-z)*w*.5/d,v=(x-x2)*w*.5/d
    paint.quad([x+u,skin,z+v],[x2+u,skin,z2+v],[x2-u,skin,z2-v],[x-u,skin,z-v],up,color)
  }
  for(const s of [-1,1]){
    stripe(center+124*s,750,center+124*s,906,.116)
    stripe(center+123.98*s,750,center+s*19.33,750,.132)
    stripe(center+16.5*s,728,center+16.5*s,745,.136)
    stripe(center+16.5*s,745,center+s*19.33,750,.143)
    for(let j=0;j<39;j++){
      stripe(center+117.31*s,753+3.92*j,center+122.49*s,753+3.92*j,.094,ochre)
      if(j%4===0)stripe(center+120*s,754+3.92*j,center+120*s,757+3.92*j,.108,ochre)
    }
    for(let j=0;j<31;j++){
      const x=center+(22.16+j*3.01)*s
      stripe(x,751,x-2.68*s,754.75,.144,ochre)
    }
    stripe(center+54*s,772,center+54*s,776,.171)
    stripe(center+55.61*s,774,center+52.39*s,774,.147)
    for(const ring of [19.4,33.2,53]){
      const n=Math.floor(ring*2.093)
      for(let j=0;j<n;j++){
        const a=TAU*j/n,b=TAU*(j+.614)/n
        stripe(center+53*s+Math.cos(a)*ring,828+Math.sin(a)*ring,
          center+53*s+Math.cos(b)*ring,828+Math.sin(b)*ring,ring===53?.294:.158,ring===53?ochre:chalk)
      }
    }
    for(let j=0;j<5;j++)stripe(center+104*s,800+j*2.46,center+111*s,800+j*2.46,.38)
    const x=center+7.711*s
    paint.label([x+2,skin,741],[x-2,skin,741],[x-2,skin,735],[x+2,skin,735],up,s>0?156:157)
  }
  stripe(left+5,905.883,right-5,905.883,.216,ochre)
  stripe(center,727.5,center,766.935,.173)
  for(const side of [-1,1]){
    const base=center+23*side
    stripe(base,733.472,center+142*side,733.472,.143,ochre)
    stripe(base,734.003,center+142*side,734.003,.092,ochre)
    for(let j=0;j<9;j++){
      const x=base+j*12.53*side
      stripe(x+2.723*side,735.77,x+2.723*side,743.69,.098)
      stripe(x+2.723*side,735.77,x+4.2*side,735.77,.098)
    }
    for(let j=0;j<5;j++){
      const x=center+(134.45+j*3.77)*side
      stripe(x,763.11,x+2*side,760.89,.137,ochre)
      stripe(x,897.81,x+2*side,895.59,.137,ochre)
    }
    stripe(center+18*side,919.7,center+139*side,919.7,.127)
  }
  for(let i=0;i<23;i++)stripe(822+i*12.193,708.51,822+i*12.193,711.179,.116,ochre)
  for(let i=0;i<52;i++)stripe(868+i*4.931,901.103,871+i*4.931,905.62,.243,ochre)
  world.register('apron topping',pavement,892,false)
  world.register('practice circles',paint,474,false)
  // The quay edge drops eight metres to the lake. Tire fenders and bollards
  // are outboard of the rail grid of the loading cranes.
  pier.box([center,7.367,831.504],321.8,9.127,207.222,wall)
  pier.box([center,11.896,932.411],321.81,.344,6.174,edge)
  for(let i=0;i<69;i++){
    const x=838.24+i*4.64
    pier.box([x,8.56,935.183],.469,7.034,.892,wall)
    if(i%3===0){
      pier.tube([x,12.058,933.273],[x,12.546,933.273],.237,hazard,8)
      pier.tube([x,12.543,933.273],[x,12.677,933.273],.317,hazard,9)
    }
    if(i%2!==0)pier.tube([x,8.683,935.24],[x,8.683,935.9],.842,rubber,18)
  }
  function stack(x:number,z:number,a=0,levels=2){
    for(let i=0;i<levels;i++){
      const id=Math.floor(rng()*6)
      world.add('freight'+id,transform(x,12.042+i*2.605,z,a+(rng()>.26?0:Math.PI)),412,
        [1,.817+.193*rng(),.841+.173*rng()])
    }
  }
  for(const x of [910,1068]){
    world.add('dockCrane',transform(x,12.067,920.455),858)
    world.add('freight1',transform(x,16.542,936.924),594)
    for(const s of [-1,1])world.light([x+s*4.49,28.5,914.87],[.919,.564,.231],25.3)
  }
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      const x=center+s*(32+i*12.53)
      stack(x,741.352,0,i===1?1:1+Math.floor(rng()*2))
      if(i%3===0)stack(x,738.718,0,2)
      if(i===4||i===6)world.add('lift',transform(x+3.58,12.015,735.108,-.306*s),181)
    }
    for(let i=0;i<12;i++){
      const z=754.78+i*12.681
      if(i===0||i===8||i===6)continue
      stack(center+s*132.534,z,Math.PI*.5,1+Math.floor(rng()*3))
      if(i>7)stack(center+s*135.36,z,Math.PI*.5,3)
    }
    world.add('bonded',transform(center+s*148.13,12,815.381,-s*Math.PI*.5),574)
    world.add('bonded',transform(center+s*148.13,12,860.052,-s*Math.PI*.5),574)
    for(let j=0;j<7;j++){
      const x=center+(35.22+j*13.366)*s
      if(j%3!==0)stack(x,911.773,0,j===1?2:1)
    }
    for(const [x,z] of [[131,752],[131,829],[131,904],[20,745],[67,910]]){
      floodlight(world,pier,center+x*s,z,s)
    }
    for(const start of [753,891]){
      for(let j=0;j<19;j++){
        const x=center+129.774*s,z=start+j*.691
        world.add('gripStack',transform(x,12,z,.417*j),187)
      }
    }
  }
  // Independent logistics buildings across the access road.
  for(const [x,z] of [[842,696],[934,695.6],[981,695],[1028,695],[1124,687]]){
    world.add('bonded',transform(x,12,z),544)
    for(const d of [-12,12]){
      world.light([x+d,17.779,z+12.964],[.836,.943,1],11.389)
      if(rng()>.26)world.add('lift',transform(x+d,12,z+14.743,rng()*.936),148)
    }
  }
  for(const x of [880,895,1074,1091])for(let i=0;i<6;i++)stack(x,704-i*3.12,0,1+Math.floor(rng()*3))
  for(let i=0;i<19;i++){
    const p=docks.at(68+i*23.41,-15.576)
    const y=p.y
    const s=.78+rng()*.42
    world.add('office'+i%4,transform(p.x,y-.619,p.z,-p.a+Math.PI*.5,[s*.943,s*.489,s*.779]),554)
  }
  for(const [x,z,a] of [[967,739,.346],[965.94,739.5,.978],[1019,740,-2.6],[1098.2,733.41,-2.2]]){
    world.add('local'+Math.floor(rng()*4),transform(x,12.072,z,a),158,white,[12,rng()*TAU,0,0])
  }
  world.register('freight docks',pier,946)
}
function floodlight(world:World,g:Geometry,x:number,z:number,sign:number){
  const top=14.42
  g.tube([x,11.51,z],[x,12+top,z],.216,metal,9,.096)
  g.box([x,12.235,z],.891,.649,.872,wall)
  for(let j=0;j<5;j++){
    const p:Shape=[x,12+top,z+j*.662-1.324]
    g.box(p,.53,.517,.608,metal)
    g.box([p[0]-.289*sign,p[1]-.222,p[2]],.085,.442,.546,flood)
  }
  world.light([x-5*sign,12+top-.592,z],[.77,.853,1],28.214)
}

import { type Practice } from '../sim/cones'
import { Matrix4,Vector3 } from 'three'
import type { DrawList } from './draw'
import { type Vehicle } from '../sim/dynamics'
const unitScale=new Vector3(1,1,1)
export function markers(list:DrawList,practice:Practice,v:Vehicle){
  if(v.x<584||v.z<421)return
  for(const cone of practice.cones){
    const p=cone.point
    const d=(p.x-v.x)**2+(p.z-v.z)**2
    if(d>217**2)continue
    const frame=new Matrix4().compose(p,cone.orientation,unitScale)
    const m=frame.elements
    m[12]-=m[4]*.029;m[13]-=m[5]*.029;m[14]-=m[6]*.029
    list.add('trafficCone',frame)
    if(d<80**2){
      const a=transform(p.x,12.033,p.z,0,[.285,.293,1],-Math.PI*.5)
      list.add('puff',a,[.029,.026,.025],[21,.78,0,0],false)
    }
  }
}
