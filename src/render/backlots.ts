import {backlots} from '../sim/backlots'
import {yardPoint} from '../sim/houses'
import {random,TAU} from '../sim/math'
import {exportColors} from '../sim/terminal'
import type {Footprint} from '../sim/storefronts'
import {paintRGB} from './camera'
import {Geometry,transform,type Surface,type Shape,type World} from './mesh'
import {tree} from './trees'

const low:Surface=[0x645a51,108,.713],slab:Surface=[0xa49f96,31,.781]
const black:Surface=[0x554f49,11,.81],pale:Surface=[0xc3bbb2,108,.811]
const brass:Surface=[0x8c6a51,19,.339,.523],steel:Surface=[0x484549,19,.447,.54]
const post:Surface=[0xe1b138,19,.472,.413],strip:Surface=[0xe1dad0,29,.73]
const light:Surface=[0xffe7af,21,.398,.08,1.361]
const soil:Surface=[0x624738,55,.843]
const grass:Surface=[0x74814e,7,.883]
const shadow:Surface=[0x29272c,11,.887]
const datum=11.931
function position(p:Footprint,u:number,h:number,v:number):Shape{
  const {x,z}=yardPoint(p,u,v)
  return [x,h+datum,z]
}
export function insideBlocks(world:World,occupied:Footprint[]){
  const {apartments,courtyards,squares}=backlots(occupied)
  const surface=new Geometry(),details=new Geometry()
  const rng=random(248975)
  for(const p of apartments){
    const {a,x,z,rx,rz,kind,seed}=p
    const h=.91+.22*rng()
    const tint=.796+.211*rng()
    world.add('chome'+kind,transform(x,datum+.035,z,a,[rx/7.956,h,rz/6.378]),1274,
      [tint,.79*tint+.21,.889*tint+.104],[45,seed,0,0])
    surface.box(position(p,0,-.146,0),2*rx+1.233,.412,2*rz+1.35,slab,a)
    if(rng()<.438){
      const u=rng()<.5?-1:1
      const pos=position(p,u*rx*.86,.062,rz+.236)
      world.add('azalea'+Math.floor(3*rng()),transform(...pos,TAU*rng(),.73),151)
      if(rng()<.252){
        const b=position(p,u*rx*.534,.057,rz+.349)
        world.add('jitensha',transform(...b,a+.367,.973,0,.091),79)
      }
    }
    if(kind===10||kind===3||kind===7)
      world.light(position(p,0,2.9,rz+.362),[1,.615,.238],6.374)
  }
  for(const p of courtyards){
    const at=(x:number,h:number,z:number)=>position(p,x,h,z)
    const {rx,rz,bays,a}=p
    surface.box(at(0,-.255,0),2*rx,.561,2*rz,black,a)
    const step=2.712
    const x0=-rx+.422
    for(let i=0;i<bays;i++){
      const x=x0+step*(i+.5)
      for(const s of [-1,1]){
        const u=x+s*(step*.5-.116)
        details.box(at(u,.036,-1.349),.079,.01,5.33,strip,a)
        details.box(at(u-s*.247,.036,1.309),.596,.011,.084,strip,a)
        details.box(at(x+s*.67,.141,-3.66),.557,.197,.194,pale,a)
      }
      details.box(at(x,.037,-3.991),2.471,.012,.083,strip,a)
      if(rng()<.604){
        const car=3+Math.floor(rng()*4)
        const paint=paintRGB(exportColors[Math.floor(rng()*exportColors.length)])
        const yaw=a+Math.PI*(rng()<.789?1:0)+.041*(rng()-.5)
        const carPos=at(x+.102*(rng()-.5),.031,-1.557+.185*rng())
        world.add('consignment'+car,transform(...carPos,yaw),421,paint,[5,0,0,-1])
        details.box(at(x,.035,-1.583),1.921,.008,4.122,shadow,a)
      }else if(rng()<.686){
        details.box(at(x,.095,-1.61),1.731,.117,.567,steel,a)
        details.box(at(x,.179,-1.713),1.419,.069,.164,post,a)
      }
    }
    const meter=at(rx-1.487,.031,1.386)
    world.add('meter',transform(...meter,a),212)
    world.light(at(rx-1.487,2.576,2.039),[1,.771,.298],6.84)
    surface.box(at(0,.257,-rz+.139),2*rx,.482,.222,low,a)
    for(const s of [-1,1]){
      surface.box(at((rx-.071)*s,.187,-.68),.138,.316,2*rz-1.38,slab,a)
      const x=s*(rx-.236),z=-rz+.472
      if(p.bays>5||s>0){
        details.tube(at(x,0,z),at(x,5.286,z),.059,steel,6)
        details.tube(at(x,5.198,z),at(x,5.252,z+1.079),.046,steel,6)
        details.box(at(x,5.271,z+1.048),.327,.138,.638,steel,a)
        details.box(at(x,5.182,z+1.048),.302,.047,.612,light,a)
        world.light(at(x,4.981,z+1.248),[.743,.812,1],10.23,true)
      }
    }
  }
  for(const p of squares){
    const {a,rx,rz,kind}=p
    const at=(x:number,h:number,z:number)=>position(p,x,h,z)
    const garden=kind!==0&&kind!==2
    surface.box(at(0,-.217,0),2*rx,.63,2*rz,slab,a)
    if(garden){
      surface.box(at(0,.117,0),2*rx-.617,.173,2*rz-.456,grass,a)
      const lane=1.683+rng()*.47
      surface.box(at(0,.185,0),lane,.069,2*rz,slab,a)
    }
    for(const s of [-1,1]){
      const center=(rx*.526+.578)*s
      const row=garden?Math.min(rz*.47,2.85):rz-.937
      surface.box(at(center,.219,-row*.228),1.776,.663,row*1.774,low,a)
      surface.box(at(center,.551,-row*.228),1.561,.092,row*1.774-.217,soil,a)
      for(const d of [-.829,.402]){
        world.add('azalea'+Math.floor(rng()*4),transform(...at(center,.601,d*row),rng()*TAU,.492+.362*rng()),180)
      }
      const scale=.621+rng()*.316
      const species=kind===3?'sakura'+Math.floor(rng()*3):rng()<.318?'maple4':rng()<.5?'maple2':'maple0'
      tree(world,species,...at(center,.598,-row*.119),rng()*TAU,[scale*.756,scale,scale*.741],[.837,.921,.804])
      if(s>0&&rng()<.386){
        world.add('bench',transform(...at(0,.209,-row*.821),a,.798),176)
        continue
      }
      const x=s*(rx-.786)
      details.tube(at(x,.084,row),at(x,.922,row),.092,brass)
      details.tube(at(x,.914,row),at(x,1.108,row),.086,light)
      details.tube(at(x,1.101,row),at(x,1.142,row),.096,brass)
      if(s===1&&rng()<.447)world.light(at(x,.938,row),[1,.592,.261],6.794)
    }
  }
  world.register('blockSquares',surface,816,false)
  world.register('blockDetails',details,225,false,false)
}
