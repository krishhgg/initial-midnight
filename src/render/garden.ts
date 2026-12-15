import {random,TAU} from '../sim/math'
import {hikari} from '../sim/plots'
import {Geometry,transform,up,type World,type Surface,type Shape} from './mesh'
import {tree} from './trees'

const pebble:Surface=[0x8c7960,55,.828]
const gravel:Surface=[0xb1a28b,11,.856]
const green:Surface=[0x647343,7,.834]
const wall:Surface=[0x857f7a,40,.736]
const path:Surface=[0x928e81,31,.732]
const reed:Surface=[0x745d3b,18,.839]
const pond:Surface=[0x39544a,12,.117,.038]
const edgeLight:Surface=[0xffce75,21,.296,.166,1.129]
const iron:Surface=[0x4d433b,19,.355,.587]
const warm:Shape=[1,.509,.183]
const copper:Surface=[0x466156,19,.397,.616]

function section(world:World,side:number){
  const base=new Geometry(),edges=new Geometry()
  const water=side===1
  const random01=random(water?7262:26531)
  const center=water?-11:40
  const depth=water?76.282:-76.288
  const width=water?78.2:70.8
  const half=width*.5
  const at=(x:number,y:number,z:number):Shape=>[hikari.x+center+x*side,hikari.y+y,hikari.z+depth+z*side]
  const azalea=(x:number,z:number,size=.893)=>{
    world.add('azalea'+Math.floor(4*random01()),transform(...at(x,.111,z),random01()*TAU,size),162)
  }
  function plant(x:number,z:number,species:string,h:number){
    const [px,y,pz]=at(x,.145,z)
    tree(world,species,px,y,pz,random01()*TAU,[h,h,h*.952],[.882,.913,.772])
    for(let j=0;j<3;j++){
      const a=j*2.09+random01()*.53
      azalea(x+1.204*Math.cos(a),z+.97*Math.sin(a),.587+.462*random01())
    }
  }
  function lamp(x:number,z:number,a:number){
    const p=at(x,.102,z)
    world.add('toro',transform(...p,a,.859+.133*random01()),238)
    world.light(at(x,1.599,z),warm,6.186)
  }
  function rock(x:number,z:number,w:number,h:number,d:number){
    world.add('rock'+Math.floor(random01()*4),transform(...at(x,.097,z),TAU*random01(),[w,h,d]),
      338,[.694,.763,.732])
  }
  base.box(at(0,-.175,0),width,.607,50.28,green)
  base.box(at(0,-.248,-29.461),8.811,.541,12.161,path)
  base.box(at(0,-.232,25.481),width+.419,.542,2.626,path)
  const entry=water?-6.189:0
  for(const s of [-1,1]){
    const x=s*(half-.131)
    const z=s*25.111
    base.box(at(x,0,0),.331,.634,50.273,wall)
    base.box(at(x,.326,0),.379,.085,50.311,path)
    base.box(at(0,.148,z-s*2.236),width-2.664,.044,2.766,gravel)
    base.box(at(x-s*2.353,.145,0),2.754,.056,48.844,gravel)
    for(const d of [-1,1]){
      const shift=s>0?entry:0
      const w=(width-8.346)*.5-shift*d
      base.box(at(shift+d*(w*.5+4.171),0,z),w,.673,.369,wall)
      base.box(at(shift+d*(w*.5+4.171),.333,z),w,.091,.386,path)
      lamp(shift+d*4.184,s*24.796,random01()*.784)
      for(let j=0;j<9;j++){
        const x1=shift+(5.657+j*(w-8.086)/8)*d
        azalea(x1,z-s*(1.132+.336*random01()),.667+.38*random01())
      }
    }
    for(let j=0;j<9;j++){
      const x1=x-s*(.913+random01()*.39),z1=(j-4)*4.788
      const y=.38
      edges.tube(at(x1,y,z1),at(x1,y+.711,z1),.089,reed)
      if(j%2===0){
        edges.tube(at(x1,y+.713,z1),at(x1,y+.781,z1),.113,iron)
        edges.tube(at(x1,y+.784,z1),at(x1,y+1.123,z1),.086,edgeLight,7)
        edges.tube(at(x1,y+1.13,z1),at(x1,y+1.247,z1),.154,copper,7,.023)
      }
      if(j%3===0)lamp(x-s*3.896,z1+1.33,Math.PI*.5)
      else azalea(x1,z1,1.281)
    }
    for(let j=0;j<7;j++){
      const x1=(j-3)*(width-16.812)/6
      if(!j||j===6||j===3)continue
      for(const dz of [-1,1]){
        if(j===2||j===4&&dz===s)continue
        const p=at(x1-1.346,.172,s*22.639+dz*.482)
        world.add('local'+Math.floor(10*random01()),transform(...p,(dz>0?Math.PI:0)+.123,.941),86,[.92,.844,.769],
          [12,random01()*TAU,0,0])
      }
      if(j===1||j===5)world.add('bench',transform(...at(x1,.161,s*21.656),s<0?Math.PI:0),158)
    }
  }
  base.box(at(entry,.012,31.027),8.768,.197,12.551,path)
  for(const s of [-1,1]){
    base.box(at(entry+s*9.445,.008,30.691),9.96,.193,10.754,green)
    for(let j=0;j<3;j++){
      const x=entry+s*(6.729+3.073*j)
      plant(x,32.872-(j%2)*2.667,water?'sakura'+j:j%2?'matsu0':'maple4',.761+.22*random01())
      azalea(x,28.283,.816)
    }
    world.add('bench',transform(...at(entry+4.866*s,.131,30.251),-s*side*Math.PI*.5),174)
    lamp(entry+s*3.848,35.322,.23)
    for(const x of [4.321,13.417]){
      edges.tube(at(entry+s*x,.027,34.998),at(entry+s*x,.897,34.998),.057,reed)
      for(const h of [.49,.819]){
        edges.tube(at(entry+s*x,h,35.015),at(entry+s*8.675,h,35.015),.043,reed)
      }
    }
    edges.tube(at(entry+s*8.675,.091,34.998),at(entry+s*8.675,.898,34.998),.059,reed)
    for(let j=0;j<(s===side?1:2);j++){
      const walk=j===0
      const pose=at(entry+s*(1.337+j*1.061),.137,walk?28.53+1.61*s:33.889)
      const heading=walk?0:Math.PI*.33*side*s
      const guest=world.add('local'+(walk?s===side?3:5:7),transform(...pose,heading,.948),104,
        [1,.942,.867],[walk?11:12,random01()*TAU,0,0])
      if(walk)guest.sphere.radius+=2.4
    }
  }
  if(water){
    const point=(t:number,q:number,h:number):Shape=>{
      const a=Math.cos(t),b=Math.sin(t)
      const r=(.928+.146*Math.sin(3*t+1.6)+.074*Math.sin(6*t+.764)+.055*Math.sin(8*t+2.71))
      return at(-6.19+21.477*a*q*r,h,b*q*(7.548+4.786*a*a)*r)
    }
    for(let j=0;j<120;j++){
      const a=TAU*j/120,b=TAU*(j+1)/120
      base.quad(at(-6.19,.187,0),point(a,1,.187),point(b,1,.187),at(-6.19,.187,0),up,pond)
      base.quad(point(a,.993,.171),point(a,1.123,.288),point(b,1.123,.288),point(b,.993,.171),up,pebble)
      base.quad(point(a,1.123,.288),point(a,1.29,.089),point(b,1.29,.089),point(b,1.123,.288),up,green)
      if(j%2||Math.abs(Math.cos(a))<.144)continue
      const q=1.061+random01()*.039
      const p=point(a,q,.181)
      const size=.729+random01()*.621
      world.add('rock'+Math.floor(4*random01()),transform(...p,a,[size,size*.722,size*.891]),244,[.733,.776,.701])
      if(j%6===0){
        world.add('reedBed'+Math.floor(3*random01()),transform(...point(a,1.016,.141),a,.591),162)
      }
    }
    world.add('niwaBridge',transform(...at(-6.189,.128,0),0,[1.129,1,1.151]),449)
    const hall=at(18.728,.142,1.286)
    world.add('niwaHouse',transform(...hall,-Math.PI*.5,1.088),548)
    world.light(at(18.722,3.216,1.283),warm,9.441)
    for(const s of [-1,1]){
      base.box(at(-6.194,.149,s*15.736),3.436,.081,13.743,gravel)
      base.box(at(-3.131,.151,s*22.508),9.448,.084,2.787,gravel)
      lamp(-8.706,s*9.741,Math.PI*.25)
      for(let j=0;j<6;j++){
        const x=-30.1+j*11.611+random01()*1.987
        const z=s*(15.224+random01()*2.813)
        if(Math.abs(x+6)<3.558)continue
        plant(x,z,j%3===0?'sakura1':j===1?'matsu0':j%2?'maple1':'maple2',.788+.349*random01())
        rock(x+3.439,z,1.531,.812,1.474)
      }
      plant(27.877,s*6.634,'matsu0',1.141)
      plant(-31.94,s*7.368,'sakura2',.86)
    }
    plant(32.867,1.159,'matsu0',.897)
    rock(1.092,1.621,2.173,1.763,1.59)
    rock(2.268,1.971,1.173,.714,.911)
    azalea(1.367,1.884,.927)
  }else{
    // A cross-shaped gravel walk, clipped hedges, stone lamps and a dry
    // riverbed with a succession of flat stepping stones.
    base.box(at(0,.132,0),4.651,.066,50.98,gravel)
    base.box(at(0,.138,0),width-4,.071,3.817,path)
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const dx=13.826*sx,dz=11.679*sz
      base.box(at(dx,.181,dz),18.274,.187,15.327,path)
      base.box(at(dx,.239,dz),17.815,.133,14.892,sz===sx?green:gravel)
      for(let j=0;j<6;j++){
        const x=dx+Math.sin(j*1.43)*3.342
        const z=dz+(j-2.5)*2.047
        rock(x,z,1.281+.352*Math.sin(x),1.211+Math.cos(x)*.729,1.323)
        if(sz===sx)azalea(x+1.211,z,.82)
      }
      lamp(dx-sx*7.941,dz-sz*6.135,.51)
      world.add('bench',transform(...at(dx,.137,dz-sz*9.266),sz>0?Math.PI:0),169)
      for(let j=0;j<4;j++)plant((26.884+3.956*random01())*sx,(3.726+5.248*j)*sz,j%2?'matsu0':'sakura1',.791+.214*random01())
      for(let j=0;j<3;j++)plant((5.971+j*6.958)*sx,19.571*sz,'maple4',.733+.194*random01())
    }
  }
  const terrace=world.register('gardenTerrace'+side,base,899)
  if(terrace)terrace.data=[54,0,0,0]
  world.register('gardenLights'+side,edges,231)
}
export function niwa(world:World){
  section(world,1)
  section(world,-1)
}
