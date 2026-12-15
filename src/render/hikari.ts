import {niwa} from './garden'
import {hikari} from '../sim/plots'
import {random,TAU} from '../sim/math'
import {Geometry,transform,up,type Surface,type Shape,type World,white} from './mesh'
import {tree} from './trees'

const granite:Surface=[0x807b73,31,.629]
const charcoal:Surface=[0x544d48,108,.482]
const milk:Surface=[0xffda91,21,.261,.158,1.261]
const rim:Surface=[0xf3e5d6,108,.457,.14]
const copper:Surface=[0x8c5f37,19,.335,.625]
const bronze:Surface=[0x2f3032,19,.367,.532]
function display(world:World){
  const jets=new Geometry(8000)
  const rng=random(229)
  for(let n=0;n<2576;n++){
    const seed:Shape=[rng(),(n%32+.081*rng())/32,rng()]
    jets.quad(seed,seed,seed,seed,up,[0xb2dff2,112,.188])
  }
  world.define('hikariSpray',jets)
  const bowl=new Geometry()
  const point=(r:number,y:number,a:number):Shape=>[r*Math.cos(a),y,r*Math.sin(a)]
  const surface:Surface=[0x347786,12,.225,.068]
  for(let j=0;j<64;j++){
    const a=j*TAU/64,b=(j+1)*TAU/64
    const ring=(lo:number,y:number,hi:number,h:number,m:Surface,n:Shape=up)=>{
      bowl.quad(point(lo,y,a),point(lo,y,b),point(hi,h,b),point(hi,h,a),n,m)
    }
    const out=point(1,0,(a+b)*.5)
    ring(0,.389,5.92,.389,surface)
    ring(5.874,.347,5.874,.53,copper,[-out[0],0,-out[2]])
    ring(5.869,.53,6.342,.53,rim)
    ring(6.339,.53,6.339,.391,charcoal,out)
    ring(6.331,.391,6.331,.338,milk,out)
    ring(6.303,.339,6.303,-.145,charcoal,out)
    if(j%2===0){
      bowl.tube(point(5.214,.267,a),point(5.214,.481,a),.094,bronze,7,.054)
      bowl.tube(point(5.197,.397,a),point(5.197,.444,a),.113,milk,7)
    }
  }
  world.define('hikariPool',bowl)
}
export function hikariPark(world:World){
  display(world)
  niwa(world)
  const {x,y,z}=hikari
  const a=transform(x,y,z)
  world.add('hikariSteel',a,3700)
  world.add('hikariHall',a,1610)
  const plaza=new Geometry()
  const rng=random(51243)
  const pos=(dx:number,dz:number,h=0):Shape=>[x+dx,y+h,z+dz]
  plaza.box(pos(11,0,-.608),228,1.215,81.876,granite)
  plaza.box(pos(0,0,-.609),81,1.214,96,granite)
  for(const [s,d] of [[-1,104],[1,127]]){
    const cx=s*(d-23)
    world.add('hikariPool',transform(...pos(cx,0)),340)
    const droplets=world.add('hikariSpray',transform(...pos(cx,0,.397)),261,white,[46,s*1.865,0,0],false)
    droplets.sphere.radius=9
    for(const sign of [-1,1]){
      const blue=sign<0
      world.light(pos(cx,sign*3,.793),blue?[.148,.514,1]:[1,.107,.288],10.174)
      const width=d-32
      for(const f of [1,1.4,1.51,2.639]){
        plaza.box(pos(s*(32+width/2),sign*7.877*f,.007),width,.021,.439,sign>0?rim:charcoal)
      }
      for(let n=0;n<8;n++){
        const dx=s*(42+(d-49)/7*n),dz=sign*23.573
        const k=.726+.334*rng()
        plaza.box(pos(dx,dz,.061),5.582,.216,3.484,charcoal)
        plaza.box(pos(dx,dz,.185),5.231,.065,3.202,[0x50453a,55,.621])
        for(let j=-2;j<=2;j+=4)world.add('azalea'+Math.floor(4*rng()),transform(...pos(dx+j,dz,.224),rng()*TAU,.91),201)
        tree(world,n%4===0?'maple1':'sakura'+Math.floor(rng()*3),x+dx,y+.263,z+dz,rng()*TAU,[k,k,k])
        if(n%2===0){
          world.add('bench',transform(...pos(dx,sign*20.481),sign>0?Math.PI:0),178)
          world.light(pos(dx,sign*22.251,.78),[1,.474,.195],8.901)
        }
        const u=sign*15.065
        plaza.tube(pos(dx,u),pos(dx,u,.841),.161,bronze,8,.137)
        plaza.tube(pos(dx,u,.837),pos(dx,u,1.06),.133,milk,8)
        plaza.tube(pos(dx,u,1.046),pos(dx,u,1.108),.161,copper,8,.117)
        if(rng()<.579){
          const id=Math.floor(10*rng())
          world.add('local'+id,transform(...pos(dx,sign*(10.01+rng()*2)),rng()*TAU,.912+rng()*.128),112,
            white,[12,rng()*TAU,id===7?1:0,0])
        }
      }
    }
  }
  world.register('towerApproach',plaza,841)
}
