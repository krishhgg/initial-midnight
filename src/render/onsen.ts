import { random, TAU } from '../sim/math'
import { location, parcels, type Parcel } from '../sim/parcels'
import { yunoki } from '../sim/roads'
import { tree } from './trees'
import { homestead } from './farms'
import { Geometry, transform, type Shape, type World, white, up } from './mesh'
import {edge} from './streets'

export const plumes:Shape[]=[]
function property(world:World,p:Parcel,index:number){
  const {x,z,y,a,seed,d}=p
  const geo=homestead(world,p)
  const hotel=p.use==='hotel',garden=p.use==='garden'
  const rng=random(3832+seed)
  function point(u:number,v:number,h:number):Shape{
    const spot=location(p,u,v)
    return [spot.x,y+h,spot.z]
  }
  const body=hotel?'ryokan'+seed%4:garden?'yuGarden'+seed%2:'sento'+seed%2
  const tint=.773+rng()*.231
  world.add(body,transform(x,y+.054,z,a),343,[tint*1.06,tint,tint*.931])
  // Short paved ramps join the level forecourt to the sloping sidewalk.
  const steps=6
  for(let j=0;j<=steps;j++){
    const u=j/steps*6.938-3.469
    const start=point(u,d-.399,.053)
    const hit=yunoki.project(start[0],start[2])
    const end=edge(hit,Math.sign(hit.offset)*8.639,.17)
    const i=geo.vertex(start,up,[0x968a78,31,.799],u,0)
    geo.vertex(end,up,[0x968a78,31,.799],u,2.632)
    if(j>0)geo.face(i-2,i,i+1,i-1)
  }
  if(garden){
    world.add('wheelMill',transform(...point(-4.126,1.541,2.418),a),170,white,[29,rng()*TAU,0,0])
    geo.box(point(-4.126,2.123,1.272),.213,2.471,.184,[0x593d28,18,.76],a)
    geo.tube(point(-4.126,2.184,2.369),point(-4.126,2.746,.091),.084,[0x493326,18,.8],7)
    plumes.push(point(-3.426,2.618,.482),point(3.15,4.322,.528))
    world.light(point(-.75,3.681,3.32),[1,.381,.132],9.426)
    world.light(point(3.21,3.21,1.4),[.397,.812,.741],5.83)
    for(const s of [-1,1]){
      const q=point(s*7.321,-3.118,0),t=.51+rng()*.48
      tree(world,seed%2?'maple1':'matsu1',q[0],q[1],q[2],rng()*TAU,[t,t*.91,t],[.839,.82,.729])
    }
  }else{
    const side=seed%2?-1:1
    world.light(point(0,8.629,3.952),[1,.55,.278],8.676)
    world.light(point(6*side,7.016,3.42),[1,.172,.071],6.301)
    if(hotel){
      for(const s of [-1,1]){
        world.add('toro',transform(...point(6.331*s,7.996,.046),a,.733),147)
        world.add('azalea'+seed%4,transform(...point(8.71*s,7.029,.028),a,.722),144)
      }
      if(seed%3===1)world.add('drink',transform(...point(4.296*side,6.553,.038),a),121)
    }else{
      plumes.push(point(0,-.475,10.713))
      for(const s of [-1,1]){
        world.add('azalea'+seed%4,transform(...point(11.71*s,8.017,.027),a,.911),146)
      }
    }
  }
  world.register('onsenPlot/'+index,geo,364)
}

export function resort(world:World){
  plumes.length=0
  for(const [i,p] of parcels.entries()){
    if(p.use==='garden'||p.use==='hotel'||p.use==='bath')property(world,p,i)
  }
  const rng=random(1927036)
  const lanterns=new Geometry()
  for(let i=0;i<41;i++){
    const d=716+i*19.72
    for(const s of [-1,1]){
      const p=yunoki.at(d,s*6.086)
      world.add('hangingLamp',transform(p.x,p.y+.163,p.z,-p.a-s*Math.PI/2),182)
      world.light(edge(p,-s*.93,3.132),[1,.286,.114],6.24)
      if(rng()<.537){
        const person=yunoki.at(d+4.38,s*(7.1+rng()*.96))
        const walker=rng()<.38
        const kind=[1,3,4,5,6,7,8,9][Math.floor(rng()*8)]
        const actor=world.add('local'+kind,transform(person.x,person.y+.137,person.z,walker?-person.a:-person.a-s*1.57,.91+.138*rng()),117,
          [1,.982,.823],[walker?11:12,rng()*TAU,kind===7?1:0,person.slope])
        if(walker)actor.sphere.radius+=2.49
      }
    }
    if(i%3!==0)continue
    const joint=yunoki.at(d-3.706)
    const cord=(k:number)=>edge(joint,k*6.374,5.619+1.077*k*k)
    for(const side of [-1,1]){
      const foot=edge(joint,6.374*side,.072)
      lanterns.tube(foot,cord(side),.096,[0x40261a,18,.603],8)
      lanterns.tube(cord(side),edge(joint,6.374*side,6.94),.111,[0xa15d26,18,.44,.228],9)
    }
    for(let j=0;j<11;j++){
      const u=2*j/11-1,v=u+2/11
      lanterns.tube(cord(u),cord(v),.021,[0x171819,0,.727,.361],6)
      const c=cord((u+v)*.5)
      world.add('bonbori',transform(c[0],c[1]-.512,c[2],-joint.a,1.123),193,j%3?white:[1,.643,.574])
    }
    world.light(edge(joint,0,4.641),[1,.39,.176],10.711)
  }
  world.register('lanternWire',lanterns,188)
}
