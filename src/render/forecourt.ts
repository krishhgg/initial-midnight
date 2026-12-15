import { fleet } from '../sim/traffic'
import { serviceIsles,station,islands } from '../sim/station'
import { Geometry,transform,type Surface,up,white,type World } from './mesh'
import { paintRGB } from './camera'

export function forecourt(world:World){
  const {left,right,front,back,x:cx,z:cz}=station
  const pavement=new Geometry(),furniture=new Geometry(),paint=new Geometry()
  const yellow:Surface=[0xffbc24,29,.684],chalk:Surface=[0xf2f1db,29,.713]
  const concrete:Surface=[0xbfb9ae,11,.806],rail:Surface=[0xb1ac9f,19,.435,.639]
  const floor=12.009
  pavement.quad([left-1,floor,front-.187],[right+1,floor,front-.187],[right+1,floor,back+2],[left-1,floor,back+2],up,[0x77756d,68,.837],left,front,right,back)
  function stripe(x:number,z:number,x1:number,z1:number,m=chalk,width=.111){
    const len=Math.hypot(x-x1,z-z1)
    const u=(z1-z)*width*.5/len,w=(x-x1)*width*.5/len
    const y=floor+.012
    paint.quad([x+u,y,z+w],[x1+u,y,z1+w],[x1-u,y,z1-w],[x-u,y,z-w],up,m)
  }
  function outline(x:number,z:number,w:number,l:number,m:Surface){
    for(const s of [-1,1]){
      stripe(x-w,z+s*l,x+w,z+s*l,m)
      stripe(x+s*w,z-l,x+s*w,z+l,m)
    }
  }
  function post(x:number,z:number){
    furniture.tube([x,floor,z],[x,13.152,z],.078,[0xfaad0e,19,.475,.15],10)
    for(const h of [12.72,12.93])furniture.tube([x,h,z],[x,h+.084,z],.079,[0x292928,19,.435],10)
  }
  world.add('sora_roof',transform(cx,floor,cz,Math.PI),519)
  world.add('sora_tower',transform(cx,floor,548.91),407)
  world.add('sora_pit',transform(cx,floor,592.847,Math.PI),421)
  for(const [a,b,c,d] of islands){
    const x=(a+c)/2,z=(b+d)/2
    world.add('sora_island',transform(x,floor,z),217)
    for(const s of [-1,1]){
      outline(x+s*3.21,z-3.143,2.91,1.612,yellow)
      outline(x+s*3.21,z+3.143,2.91,1.612,yellow)
      for(let j=0;j<4;j++)stripe(x+s*6.482,z-1.052+j*.531,x+s*5.79,z-.64+j*.531,yellow)
      world.light([x+4.03*s,16.84,z],[.795,.86,1],8.731)
    }
  }
  for(const x of [-20,-12,-4,4,12,20])for(const z of [-12,0,12]){
    world.light([cx+x,16.832,cz+z],[.847,.91,1],10.26)
  }
  for(const x of [-28,-14,0,14,28]){
    world.light([cx+x,16.275,590.91],[1,.815,.593],9.635)
  }
  world.light([cx,17.512,547.537],[1,.359,.174],9.83)
  for(const x of [left-.251,right+.251]){
    furniture.box([x,12.326,570],.481,.611,45.792,concrete)
    for(let i=0;i<17;i++){
      const z=547.272+i*2.817
      furniture.box([x,13.19,z],.081,1.506,.089,rail)
      for(let k=0;k<8;k++)furniture.box([x,12.71+.157*k,z+1.416],.058,.089,2.804,rail)
    }
    for(let i=0;i<5;i++){
      const z=552.146+i*8.732
      const sign=x>cx?-1:1
      world.add('nobori',transform(x+.361*sign,12.282,z,Math.PI/2*sign),135,white,[17,i*1.55,0,0])
    }
  }
  for(const s of [-1,1]){
    furniture.box([cx+38.467*s,13.07,592.443],7.37,2.16,.78,concrete)
    furniture.box([cx+38.467*s,14.128,592.443],7.37,.12,.872,rail)
    for(const x of [235.5,290.5]){
      const z=553.1
      stripe(x+s*2.139,z+.111,x+s*2.139,z+6.703,chalk)
    }
    const x=cx+s*27.46
    for(const z of [553.023,571.74]){
      stripe(x,z-2.5*s,x,z+2.5*s,chalk,.216)
      for(const u of [-1,1])stripe(x+u*1.295,z+.765*s,x,z-2.42*s,chalk,.284)
    }
    furniture.box([cx+19.17*s,12.237,589.978],.248,.438,.303,concrete)
    for(const z of [552.67,582.214])world.add('trenchDrain',transform(cx+s*29.49,12.012,z,Math.PI/2),85)
  }
  for(const [a,b,c,d] of serviceIsles.slice(-2)){
    pavement.box([(a+c)/2,12.064,(b+d)/2],c-a,.142,d-b,concrete)
    for(let x=a+.426;x<c-.226;x+=3.01){
      post(x,b+.261)
      stripe(x,b-3.621,x,b-.376,chalk)
    }
    for(let j=0;j<3;j++){
      const x=a+1.87+j*3.011
      const k=a<cx?[2,0,3][j]:[1,3,0][j]
      const tint=paintRGB(['#9caab2','#ddd9d4','#252e41','#852b24'][k])
      const pose=transform(x,12.146,b+3.526,0)
      const spec=fleet[k]
      world.add(spec.id,pose,221,tint,[5,0,0,-1])
      for(const s of [-1,1]){
        for(const q of [-1,1]){
          const wheel=transform(s*spec.track*.5,spec.radius,q*spec.wheelbase*.5,s<0?Math.PI:0,[1,spec.radius,spec.radius])
          world.add('fleet_wheel',wheel.premultiply(pose),109)
        }
      }
      pavement.box([x,12.142,b+3.521],spec.width*.92,.008,spec.length*.922,[0x2a2929,11,.923])
    }
    const x=c-2.198
    world.add('sora_rack',transform(x,12.149,b+3.17,Math.PI),141)
    world.add('drink',transform(x+.739,12.148,b+5.325,Math.PI),141)
    world.add('local2',transform(x-.743,12.145,b+1.422,0,.979),94,white,[12,x,0,0])
  }
  for(let j=0;j<6;j++){
    const x=cx+(-2.5+j)*5.23
    stripe(x,583.5,x,590.981)
  }
  stripe(246.52,591.143,283.059,591.143,yellow)
  world.register('Sora forecourt',pavement,539)
  world.register('Sora striping',paint,278,false)
  world.register('Sora railings',furniture,294)
}
