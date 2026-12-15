import type { Matrix4 } from 'three'
import type { CoveParcel } from '../sim/cove'
import {tsubaki} from '../sim/roads'
import {random,TAU} from '../sim/math'
import {transform,white,type Shape,type World} from './mesh'

const half=Math.PI*.5
export function waterFrame(p:CoveParcel,u:number,v:number,h=0):Shape{
  return [p.x+u*p.c+v*p.t,p.y+h,p.z-u*p.t+v*p.c]
}

// Along the quay +x follows increasing road station. +z points out to
// the lake. Forward distance at a doorstep always points towards the kerb.
export function pavement(s:number,d:number,h=0,a=0,size=1){
  const p=tsubaki.at(s,d)
  return transform(p.x,p.y+.082+h,p.z,half-p.a+a,size)
}
export function villageLife(world:World,parcels:CoveParcel[]){
  const rng=random(18796)
  const visitors:[number,number,number,number,number?][]=[
    [716.781,5.48,1.657,6,1],[768.407,-5.783,1.571,4,1],
    [787.063,8.77,.615,5],[829.616,-5.711,-1.544,8,1],
    [863.766,8.533,1.756,6],[874.352,-5.927,1.576,9,1],
    [931.552,5.555,-1.561,1,1],[959.814,-5.615,1.57,0,1],
    [1062.057,5.599,1.571,8,1],[1085.026,-5.833,-1.57,9,1],
    [1173.816,5.653,1.571,2,1],[1201.727,10.932,.059,3],
    [1259.761,-5.892,1.572,5,1],
  ]
  function person(m:Matrix4,id:number,walk=false,roof=false){
    const name='local'+id
    const item=world.add(name,m,118,white,[walk?11:12,TAU*rng(),id===7?1:0,roof?1:0])
    if(walk)item.sphere.radius+=2.481
  }
  for(const lot of parcels){
    const {a,side,front,depth,model,face,index,scale,stretch}=lot
    const lake=side>0
    const dir=lake?Math.PI:0
    const at=(u:number,d:number,t=0,h=0,size=1)=>transform(
      ...waterFrame(lot,scale*u,-side*(depth*.5+d*stretch),h-.004),a+dir+t,size)
    function pot(u:number,d:number,kind:number,size:number){
      world.add('tsubaFlora'+kind,at(u,d,TAU*rng(),-.003,size),124,white,[57,TAU*rng(),0,0])
    }
    function cycle(u:number,d:number,angle:number){
      world.add('bicycle',at(u,d,angle,0,.923+.127*rng()),91,[.783+rng()*.211,.81+rng()*.176,.788+rng()*.208])
    }
    if(face>=0){
      if(face===0){
        pot(-3.214,1.532,0,.813)
        pot(4.117,.813,2,.684)
        person(at(.616,-.519,.246,.184,.971),9,false,true)
        person(at(-.241,1.374,2.819,0,.93),6)
      }
      if(face===1){
        pot(-4.023,.556,3,.728)
        pot(3.778,.731,1,.951)
        pot(3.29,1.118,0,.721)
        person(at(-.816,-.653,-.513,.184,.963),1,false,true)
        person(at(-.448,1.421,-2.464,0,.989),3)
      }
      if(face===2||face===6){
        const v=face===2?-1:1
        pot(4.322*v,.83,1,.965)
        pot(3.271*v,1.361,0,.749)
        pot(-2.022*v,.781,3,.871)
        pot(-2.696*v,.979,2,.713)
        person(at(.433*v,.143,.465*v,.212,.975),face===2?5:4,false,true)
        person(at(1.087*v,1.832,-2.718*v,0,.958),face===2?8:6)
        if(face===2)cycle(-3.145,1.682,-.012)
      }
      if(face===3){
        pot(4.132,.683,2,.761)
        cycle(-.575,1.612,-.122)
        person(at(1.179,1.688,2.22,0,.991),2)
      }
      if(face===4){
        pot(4.141,.884,1,.964)
        person(at(-.356,.284,.821,.185,.926),8,false,true)
        person(at(1.283,1.995,2.731,0,.967),7)
      }
      if(face===5){
        pot(4.123,.617,0,.913)
        person(at(.772,-.16,.379,.184,.991),0,false,true)
        person(at(1.528,2.132,-2.83,0,.915),4)
        person(at(-2.046,2.449,-2.813,0,.958),5)
      }
      continue
    }
    if(!lake&&(model===4||model===1)&&index%4!==1){
      const u=model===1?-1.746:index%2?1.85:-1.78
      const m=transform(...waterFrame(lot,scale*u,depth*.5+.579*stretch,model===1?5.026:5.231),a,[scale,1,stretch])
      world.add('tsubaClothes'+index%3,m,135,white,[63,index*4.814,0,0])
    }
    // Keep the shade side of a house clear of its entrance, meter and
    // outdoor air conditioner. Bicycles fit lengthwise below the eaves.
    const sign=lake?([0,3,6].includes(model)?-1:1):[1,1,-1,-1,1,-1][model]
    const dr=lake?(model===2||model===0||model===6?1.013:.633):1.066
    const v=dr+.071*rng()
    const t=rng()
    if(t<.472&&(!lake||front>6.85)){
      const x=sign*(lake?1.673:2.381)
      const kind=Math.floor(4*rng())
      const w=lake?.638:.812
      pot(x,v,kind,w+rng()*.169)
      if(rng()<.822)pot(x+sign*.617/scale,v+.181,(kind+2)%4,w*.873)
      if(!lake&&rng()<.473)pot(x-sign*.573/scale,v+.071,(kind+3)%4,w*.81)
    }else if(t<.781&&(!lake||front>7.12)){
      cycle(sign*(lake?1.799:2.463),v+.109,(index%2?Math.PI:0)+.313*(rng()-.5))
    }
  }
  for(const [s,d,angle,id,walk] of visitors){
    person(pavement(s,d,0,angle,.912+.119*rng()),id,!!walk)
  }
  for(const [s,d,angle] of [[765.61,-5.935,-.62],[1008.346,-5.602,.661],[1160.04,-5.917,-.768]]){
    world.add('tsubaPost',pavement(s,d,-.009,angle),149)
  }
}
