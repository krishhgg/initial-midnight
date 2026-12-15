import {festival} from './festival'
import { random,TAU } from '../sim/math'
import { type Shape, type World, type Surface, transform, Geometry, white } from './mesh'

const beam:Surface=[0x536365,19,.665,.367]
const fir:Surface=[0x925f40,18,.771]
const concrete:Surface=[0x787872,17,.811]
const cream:Surface=[0xd2c9ac,17,.513]
const brass:Surface=[0xf6c58b,19,.357,.441]
const lamp:Surface=[0xffdda8,21,.177,.045,1.83]
const red:Surface=[0xfc5321,21,.236,.053,1.149]
const cx=-90,cz=970.6,base=12.15
const point=(x:number,y:number,z:number):Shape=>[cx+x,base+y,cz+z]

export function boardwalk(world:World){
  festival(world)
  const pier=new Geometry()
  const rng=random(234355)
  const mount=transform(cx,base+43,cz)
  world.add('aoi_carrier',transform(cx,base,cz),1668)
  const wheel=world.add('aoi_wheel',mount,1668,white,[32,0,0,0])
  wheel.sphere.center.set(cx,base+43,cz)
  wheel.sphere.radius=37.16
  for(let j=0;j<28;j++){
    // The vertex shader spins the attachment point but leaves the cabin vertical.
    const cab=world.add('aoi_car',mount,1313,white,[33,TAU*j/28,35.9,0])
    cab.sphere.center.copy(wheel.sphere.center)
    cab.sphere.radius=39.56
  }
  world.add('aoi_arch',transform(cx,base,915.61,Math.PI),588)
  world.add('aoi_ticket',transform(cx+12.9,base,934.723,Math.PI),403)
  world.add('aoi_ticket',transform(cx-13.148,base,934.723,Math.PI),403)
  for(const s of [-1,1]){
    world.light(point(s*14.37,3.356,-39.307),[1,.503,.283],8.43)
    world.light(point(s*8.729,5.689,-.103),[.317,.683,1],13.79)
    world.light(point(s*5.936,5.64,-55.601),[1,.723,.474],12.547)
    world.light(point(0,19.977,11.105*s),[.172,.569,1],25.38)
    world.light(point(0,43,7.174*s),[1,.441,.251],23.375)
    for(let j=0;j<6;j++){
      const p=point(s*(8+j*7.471),.02,-26.212)
      const i=(j+(s>0?2:0))%4
      world.add('yatai'+i,transform(...p,Math.PI),233)
      world.light([p[0],p[1]+2.681,p[2]-2.216],[1,.476,.184],6.83)
      world.add('local'+[1,3,6,9][i],transform(p[0]+.2,p[1],p[2]-.471,Math.PI+.32),95,white,[12,TAU*rng(),0,0])
      for(let k=0;k<2;k++)if(rng()<.65){
        const id=Math.floor(rng()*10)
        world.add('local'+id,transform(p[0]+(k?1:-1),p[1],p[2]-2.97,rng()*.743-.39,.89+rng()*.13),
          93,white,[12,TAU*rng(),id===7?1:0,0])
      }
    }
    for(let k=0;k<27;k++){
      const p=point(s*(4.56+rng()*43.5),0,-21.86+rng()*47.66)
      if(Math.abs(p[2]-cz)<12&&Math.abs(p[0]-cx)<24)continue
      const id=Math.floor(rng()*10)
      world.add('local'+id,transform(...p,rng()*TAU,.92+rng()*.113),103,white,[12,TAU*rng(),id===7?1:0,0])
    }
  }
  function deck(x0:number,x1:number,z0:number,z1:number){
    const x=(x1+x0)/2,z=(z1+z0)/2
    pier.box(point(x,-.637,z),x1-x0,1.241,z1-z0,concrete)
    const n=Math.round((z1-z0)/.4)
    for(let j=0;j<n;j++){
      const span=(z1-z0)/n
      pier.box(point(x,-.039,z0+(j+.5)*span),x1-x0,.078,span-.008,j%3===0?fir:[0x916849,18,.789])
    }
    for(let u=x0+.623;u<x1;u+=7.672){
      pier.box(point(u,-1.241,z),.413,.585,z1-z0,beam)
      for(let v=z0+1.122;v<z1;v+=6.991){
        pier.tube(point(u,-10.72,v),point(u,-1.175,v),.552,concrete,8)
        pier.tube(point(u,-1.647,v),point(u,-1.225,v),.751,beam,8)
        if(v>z0+6)pier.tube(point(u,-6.923,v-6.991),point(u,-1.412,v),.186,beam,5)
      }
    }
  }
  function rails(x0:number,z0:number,x1:number,z1:number){
    const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/1.766)
    for(let i=0;i<=n;i++){
      const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n
      pier.tube(point(x,.019,z),point(x,1.263,z),.053,beam,6)
      if(i%6===0){
        pier.tube(point(x,1.266,z),point(x,1.529,z),.128,lamp,8)
        pier.tube(point(x,1.528,z),point(x,1.632,z),.183,beam,8,.059)
      }
    }
    for(const h of [.343,.613,.87,1.204])pier.tube(point(x0,h,z0),point(x1,h,z1),h>1?.053:.029,h>1?brass:beam,6)
  }
  deck(-9.98,9.98,-59.676,-40.64)
  deck(-54.58,54.58,-40.64,27.87)
  rails(-54.08,27.6,54.08,27.6)
  for(const s of [-1,1]){
    rails(9.716*s,-58.96,9.716*s,-40.373)
    rails(9.716*s,-40.373,54.08*s,-40.373)
    rails(54.08*s,-40.373,54.08*s,27.6)
    for(const x of [6,21,36,51]){
      pier.tube(point(x*s,0,-33),point(x*s,6.211,-33),.118,beam,9)
      pier.tube(point(x*s,0,-33),point(x*s,.723,-33),.331,concrete,8)
      if(x===51)continue
      const along=(f:number)=>point((x+15*f)*s,5.91-1.27*Math.sin(Math.PI*f),-33)
      for(let k=0;k<12;k++){
        pier.tube(along(k/12),along((k+1)/12),.024,beam,4)
        const [px,py,pz]=along((k+.5)/12)
        pier.tube([px,py-.449,pz],[px,py,pz],.094,beam,6)
        pier.tube([px,py-.379,pz],[px,py-.057,pz],.178,k%2===0?red:lamp,8)
      }
      const p=along(.5)
      world.light([p[0],p[1]-.196,p[2]],[1,.36,.17],8.784)
    }
  }
  for(let j=0;j<10;j++){
    const p=point((j-4.5)*1.834,0,-57.25)
    pier.tube(p,[p[0],base+.972,p[2]],.082,beam,8)
    pier.tube([p[0],base+.789,p[2]],[p[0],base+.872,p[2]],.088,cream,8)
  }
  for(let j=0;j<16;j++){
    const x=(j%2?1:-1)*(2.784+rng()*5.833)
    const z=-53.293+Math.floor(j/2)*2.117
    const id=Math.floor(rng()*10)
    const walker=(id===4||id===5||id===1)&&j%2===0
    const a=world.add('local'+id,transform(...point(x,0,z),walker?0:rng()*TAU,.906+rng()*.112),
      105,white,[walker?11:12,TAU*rng(),id===7?1:0,0])
    if(walker)a.sphere.radius+=2.44
  }
  world.register('parkPier',pier,1120,true,true)
}
