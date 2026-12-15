import {unkaiSpan} from '../sim/alpine'
import {elevation} from '../sim/roads'
import {Geometry,transform,white,type World,type Surface} from './mesh'

const {x,y,z,half}=unkaiSpan
const tower=168
const iron:Surface=[0x35383a,19,.399,.674]
const rope:Surface=[0xc8c3b7,19,.31,.726]
const red:Surface=[0xbd3b29,19,.417,.477]
const cement:Surface=[0x858788,20,.771]
const rivet:Surface=[0xbbb6a8,19,.314,.63]
const bulb:Surface=[0xffb04f,21,.336,.11,1.213]

// One catenary between saddles, with steeper backstays descending to
// the concrete anchor chambers on the two sides of the gorge.
export function cableHeight(s:number) {
  const a=Math.abs(s)
  if(a<=tower)return 13.61+59.16*(Math.cosh(a/241)-1)/(Math.cosh(tower/241)-1)
  const t=(a-tower)/(half-tower)
  return 72.77-66.49*t-18*t*(1-t)
}

export function suspension(world:World){
  const side=8.715
  const cable=new Geometry(27000)
  for(const s of [-1,1]){
    const pier=new Geometry()
    const u=x+s*tower
    world.add('unkaiTower',transform(u,y,z),1950)
    for(const d of [-1,1]){
      const v=z+d*side
      const lowest=elevation(u,v)-16
      const length=y-lowest-5
      pier.box([u,lowest+length*.5,v],4.956,length,5.131,cement)
      pier.box([u,lowest+7,v],8.316,18,9.11,cement)
      for(let n=1;n<length/8;n++){
        pier.box([u,y-6-n*8,v],5.058,.146,5.272,iron)
        pier.box([u,y-6.23-n*8,v],5.234,.286,5.39,cement)
      }
      if(d>0)for(let j=1;j<length/21;j++){
        pier.box([u,y-4-j*21,z],3.5,2.2,2*side,cement)
      }
      const anchor=x+half*s
      pier.box([anchor,y-.79,v],14.617,16.8,5.281,cement)
      pier.box([anchor,y+6.387,v],8.363,2.819,5.61,red)
      pier.box([anchor,y+7.991,v],10.217,.46,5.879,iron)
      for(const face of [-1,1]){
        const a=anchor+face*7.346
        pier.box([a,y+2.281,v],.324,4.678,4.79,red)
        for(let j=-1;j<=1;j++){
          pier.box([a+face*.182,y+3.469,v+j*1.412],.142,1.822,1.222,iron)
          for(let k=0;k<7;k++)pier.box([a+face*.212,y+2.732+k*.241,v+j*1.412],.13,.068,1.169,rivet)
        }
        pier.box([a+face*.331,y+4.546,v],.686,.196,5.271,iron)
        pier.box([a+face*.556,y+4.43,v],.216,.067,3.875,bulb)
        pier.box([a+face*.186,y+1.23,v],.184,1.675,2.061,iron)
        pier.box([a+face*.306,y+1.278,v],.126,1.617,1.975,rivet)
        pier.box([a+face*.382,y+1.278,v],.085,1.625,.047,iron)
        for(let j=0;j<5;j++)pier.box([a+face*.372,y+.49+j*.223,v+d*1.864],.078,.154,.667,j%2===0?red:rivet)
      }
      for(let j=0;j<6;j++)pier.box([anchor+(j-2.5)*2.41,y+2.658,v],.343,8.117,5.585,cement)
      for(const h of [4,19,34,49,64]){
        world.light([u,y+h+3,v-d*4.72],[1,.245,.091],12.96)
      }
    }
    world.register('foundry/'+s,pier,1260)
    const offset=z+s*side
    for(let i=-half;i<half;i+=2){
      cable.tube([x+i,y+cableHeight(i),offset],[x+i+2,y+cableHeight(i+2),offset],.227,rope,9)
      if(i%8===0){
        const h=cableHeight(i)
        const v=cableHeight(i+1)
        cable.tube([x+i-.18,y+h-.18*(v-h),offset],[x+i+.18,y+h+.18*(v-h),offset],.294,red,9)
        cable.tube([x+i,y+h+.189,offset],[x+i,y+h+.438,offset],.085,iron,6)
        cable.box([x+i,y+h+.45,offset],.214,.189,.182,bulb)
      }
    }
    for(let i=-half+4;i<half;i+=8){
      const h=cableHeight(i)
      cable.tube([x+i,y+1.516,offset],[x+i,y+h,offset],.068,rivet,6)
      cable.tube([x+i,y+h-.722,offset],[x+i,y+h,offset],.152,red,7)
      cable.tube([x+i,y+h-.654,offset],[x+i,y+h-.538,offset],.189,iron,7)
      cable.box([x+i,y+h,offset],.668,.533,.662,red)
      if((i-4)%16===0){
        world.light([x+i,y+1.633,z+s*5.748],[.448,.278,.119],5.733)
        cable.box([x+i,y+h+.443,offset],.194,.247,.233,bulb)
      }
    }
  }
  world.register('unkai/catenaries',cable,1806)
  const joints=new Geometry()
  for(let d=-half;d<half;d+=8){
    const frame=transform(x+d+4,y,z)
    world.add('unkaiDeck',frame,104,white,undefined,true,0,true)
    world.add('unkaiSpan',frame,1650,white,undefined,true,104,true)
    if(d%56===0){
      joints.box([x+d,y+.009,z],.216,.016,12.93,iron)
      for(const s of [-1,1])joints.box([x+d+.093*s,y+.019,z],.027,.008,12.97,rivet)
    }
  }
  world.register('unkai/joints',joints,690,false)
}
