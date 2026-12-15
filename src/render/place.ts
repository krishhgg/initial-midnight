import {inVillage} from '../sim/cove'
import {coveVillage} from './tsubaki'
import {nearTeaGate} from '../sim/sayo'
import {ochaya} from './ochaya'
import {teaEstate} from './sayo'
import {railway} from './megane'
import {westernForest} from './azami'
import {oldStair} from './rokudo'
import {headwater} from './stream'
import {forestry} from './forestry'
import {cutSlope} from './strata'
import {vergeStation} from '../sim/houses'
import { clearVerge } from './verges'
import { galleries } from './lookouts'
import { onTerrace,openSky } from '../sim/nanase'
import { hillsides } from './sika'
import {waterfront} from './nanko'
import {minatoTunnel} from './minato'
import { nearLift,overUnkai,stationGrounds } from '../sim/alpine'
import {highlands} from './highlands'
import {treadWater} from './effects'
import { forecourt } from "./forecourt"
import { resort } from './onsen'
import {wharf} from './wharf'
import {motorClub} from './club'
import {inStation} from '../sim/station'
import { farms } from './farms'
import {onsen,onLot} from '../sim/parcels'
import {field,railClearance} from '../sim/valley'
import { viaduct } from './viaduct'
import { freight } from './docks'
import { shrine,pagoda } from './shrine'
import { crowns,tree } from './trees'
import { workshop } from './workshop'
import { woodland } from './woodland'
import {orchardsAlongRoad} from './blossoms'
import { shopfronts } from './shotengai'
import { District } from './district'
import { marina } from './marina'

import { fbm, hypot, random, smooth, TAU } from '../sim/math'
import { type Sample, elevation, gorge, junction, nearest, pass, ridge, riverX, roads, coast, waterLine } from '../sim/roads'
import { edge } from './streets'
import { Geometry, transform, type World, white, type Shape, up } from './mesh'

function postcards(world:World){
  treadWater(world)
  if(!world.meshes.has('crowncedar0'))crowns(world)
  const wire=new Geometry()
  for(let j=0;j<10;j++){
    const a=j*.1,b=a+.1
    wire.tube([0,-Math.sin(a*Math.PI)*.974,a],[0,-Math.sin(b*Math.PI)*.974,b],.016,[0x1d1b19,.0,.71,.39],4)
  }
  world.define('power',wire)
  const bloom=new Geometry()
  bloom.quad([-1,1,0],[1,1,0],[1,-1,0],[-1,-1,0],up,[0xffffff,22,1])
  world.define('puff',bloom)
}
import { underCover } from '../sim/tunnel'
import { bore } from './bore'
function power(world:World){
  const posts=world.objects.filter(o=>o.mesh==='lamp'&&o.matrix.elements[12]>1050).map(o=>({x:o.matrix.elements[12],z:o.matrix.elements[14]}))
  for(const road of roads){
    if(road.kind==='meet'||road.kind==='helix'||road.kind==='court'||road.kind==='quay'||road.bayStreet||road.kind==='express'||road.kind==='apron'||road.kind==='unkai'||road.kind==='tsukimi'||road.kind==='hakuro')continue
    const side=road===pass||road.kind==='momiji'?1:-1
    const spacing=road.residential?22.911:road.urban?32:47
    let prev:Sample|null=null
    for(let d=road.urban?7:23;d<road.length;d+=spacing){
      const s=road.residential?vergeStation(road,d,side,posts):road.kind==='katsura'&&nearTeaGate(d,side,3.9)?d+8.2:d
      if(s<0)continue
      const street=road.kind==='tsubaki'&&inVillage(s,13)
      const p=road.at(s,(road.width*.5+(street?.943:road.urban?2.042:1.742))*side)
      if(road.kind==='katsura'&&s>4961&&s<5044){prev=null;continue}
      if(road.kind==='nanase'&&(s>1362&&s<1526||s>1814&&s<1862||s>1913&&s<2154)){prev=null;continue}
      if(onsen(road.id,d,12)||railClearance(p.x,p.z)<14||underCover(road,d,8)||inStation(p.x,p.z,1.3)||road===gorge && Math.abs(riverX(p.z)-p.x)<50){prev=null;continue}
      if(junction(p,road,4))continue
      world.add('pole',transform(p.x,p.y,p.z,-p.a),419)
      if(prev){
        for(const [off,h] of [[-.94,10.896],[-.412,10.896],[.41,10.896],[.94,10.896],[.795,7.39],[.861,6.56],[-.631,6.54]]){
          const [x,y,z]=edge(prev,off,h),[x2,y2,z2]=edge(p,off,h)
          const len=hypot(x2-x,z2-z)
          world.add('power',transform(x,y,z,Math.atan2(x2-x,z2-z),[1,1,Math.hypot(len,y2-y)],-Math.atan2(y2-y,len)),285,white,undefined,false)
        }
      }
      prev=p
    }
  }
}
function settlements(world:World){
  const rng=random(8122)
  const district=new District(world)
  shopfronts(world,district,rng)
  orchardsAlongRoad(world,district)
  district.furnish()
  shrine(world)
  const pad=new Geometry()
  for(const [i,s] of [65.125,67.63,70.748,76.47].entries()){
    const p=pass.at(s,i===1?6.711:-6.824)
    const y=world.ground?.(p.x,p.z)?.y??p.y-.151
    world.add('local'+i,transform(p.x,y,p.z,-p.a+(i%2?-1:1)*.76,.94+rng()*.11),159,white,[i===0?10:12,rng()*TAU,0,0])
  }
  for(const [road,s,d,name] of [[gorge,317,-15,'inn3'],[ridge,427,18,'inn2'],[ridge,1897,21,'jinja'],[pass,2838,-16,'inn1'],[pass,1747,-19,'jinja']] as const){
    const p=road.at(s,d)
    pad.box([p.x,p.y-3.57,p.z],15,7,15,[0x716e64,30,.8],-p.a)
    world.add(name,transform(p.x,p.y-.12,p.z,-p.a-Math.sign(d)*1.571),565)
  }
  world.register('foundations',pad,3200,false)
}
function forest(world:World){
  const rng=random(7315)
  const sight=(x:number,z:number)=>z>-1028 && Math.abs(x+(z+1060)*.052)<Math.min(113,3.7+(z+1058)*.14)
  const biome=random(149631)
  function plant(x:number,y:number,z:number,seed:number,scale:number){
    if(x>1180&&z> -760)return
    if(z< -1160&&(nearLift(x,z,12)||stationGrounds(x,z)))return
    if(x< -1160&&z< -255&&z> -878){
      const road=nearest(x,z)
      if(road&&onsen(road.road.id,road.s,14)&&road.edge<9.079)return
    }
    if(x< -985&&(field(x,z)>.218||railClearance(x,z)<14||onLot(x,z,2.7)))return
    if(sight(x,z)&&z<-795 && y>181)return
    const a=rng()*TAU,t=.739+rng()*.21
    const forest=seed<0
    const east=smooth(578,772,x)*smooth(575,368,z)
    const west=smooth(-664,-844,x)*smooth(336,46,z)
    const stand=fbm(x*.017+26.5,z*.012)
    const patch=biome()
    const nearPass=z< -907 && Math.abs(x)<113
    const pine=!nearPass&&(z>416||stand>.661||patch<.091)&&patch<.341
    const red=!nearPass&&patch<east*.612
    const dark=patch>1-west*.621
    let species=forest?'cedar'+Math.floor(rng()*3):'maple'+seed
    if(dark)species=stand<.57?'cedar3':'matsu0'
    else if(red)species=stand<.397?'maple4':stand<.49?'maple2':stand<.598?'maple3':'maple1'
    else if(pine)species='matsu'+Math.floor(biome()*2)
    const tint:Shape=[t*(.964+biome()*.145),t*(.986+biome()*.07),t*.951]
    const size:Shape=[scale,scale*(.844+.308*rng()),scale]
    if(Math.abs(x)>800||z< -1050){
      const slope=Math.hypot(elevation(x+2.4,z)-y,elevation(x,z+2.4)-y)/2.4
      if(slope>1.125)return
    }
    if((x>329&&x<724&&z< -78&&z> -339)||(x< -168&&x> -447&&z>53&&z<227)){
      const q=nearest(x,z)
      if(q&&(q.road===ridge&&q.s>1364&&q.s<1814||q.road===pass&&q.s>2963&&q.s<3262)){
        if(q.edge<4.139)return
        if(q.edge<18.4&&t>.824)species='sakura'+Math.floor(a*.471)
      }
    }
    if(!openSky(x,z,y))tree(world,species,x,y,z,a,size,tint)
  }
  for(let z0=-1320;z0<951;z0+=7.26){
    for(let x0=-1264;x0<1264;x0+=7.26){
      const x=x0+7.25*rng(),z=z0+7.25*rng()
      if(z>486&&x>-614&&x<735 || x>825&&z>613&&x<1210 || Math.abs(x-riverX(z))<18 || Math.abs(x)<34 && z<-1008&&z>-1107)continue
      const road=nearest(x,z)
      if(road&&road.road.kind!=='nanase'&&underCover(road.road,road.s,6)&&road.edge<25)continue
      if(road && road.edge<(road.road.urban?17:4.4))continue
      if(!road && rng()<.51)continue
      const y=elevation(x,z,road),p=fbm(x*.009,z*.009)
      if(y<waterLine+2.37 || (p<.314 && !road) || p<.181)continue
      const isCedar=p>.493||rng()<.396
      const k=isCedar?-1:(p<.292?2:rng()<.47?0:rng()<.51?1:3)
      plant(x,y,z,k,.64+rng()*.718)
    }
  }
  for(const r of roads){
    if(r.kind==='shin'||r.kind==='meet'||r.kind==='express'||r.kind==='helix'||r.kind==='court'||r.kind==='quay'||r.bayStreet)continue
    for(const s of [-1,1]){
      for(let d=3;d<r.length;d+=3.31+rng()*5.825){
        const p=r.at(d,s*(r.width/2+3.2+rng()*5.1))
        if(overUnkai(p.x,p.z,10)||p.y>392)continue
        if(r.urban && (r!==coast||s>0||d>268&&d<1461))continue
        if(underCover(r,d,5)||junction(p,r,4.2)||Math.abs(p.x-riverX(p.z))<21)continue
        if(r===pass&&d<87&&s<0)continue
        const alt=elevation(p.x,p.z)
        if(onsen(r.id,d)||field(p.x,p.z)>.25||onLot(p.x,p.z,1.26))continue
        if(rng()<.75)plant(p.x,alt,p.z,rng()<.52?-1:Math.floor(rng()*4),.711+rng()*.577)
        if(rng()<.145 && Math.abs(p.x)+Math.abs(p.z+1064)>80 && (nearest(p.x,p.z)?.edge??.0)>5.79){
          if(!onTerrace(p.x,p.z,1.32))world.add('rock'+Math.floor(rng()*4),transform(p.x,alt-.1,p.z,rng()*TAU,[1.78+rng()*2,1.9+rng()*3.28,2+rng()*2]),243)
        }
      }
      if(r.urban)continue
      for(let d=1;d<r.length;d+=.598+rng()*.762){
        const p=r.at(d,s*(r.width/2+1.574+rng()*3.1))
        if(overUnkai(p.x,p.z,8)||p.y>378)continue
        if(onsen(r.id,d)||underCover(r,d,5)||junction(p,r,2.6)||Math.abs(p.x-riverX(p.z))<19)continue
        const size=.65+rng()*.97
        const tint=.72+rng()*.37
        const plant=rng(),yaw=rng()*TAU,phase=rng()*TAU
        if(plant<.815||r===pass&&s<0&&d<90||field(p.x,p.z)>.31||onLot(p.x,p.z,.8))continue
        if(onTerrace(p.x,p.z,.613))continue
        const root=world.ground?.(p.x,p.z)?.y??elevation(p.x,p.z)
        world.add(plant>.92?'bracken0':'sasa1',transform(p.x,root-.019,p.z,yaw,[size,size*.89,size]),82,[tint,tint,.879*tint],[42,phase,82,size],false,0,false)
      }
    }
  }
  for(let z0=-1320;z0<947;z0+=7.45)for(let x0=-2310;x0< -1266;x0+=7.45){
    const x=x0+7.4*rng(),z=z0+7.4*rng()
    if(field(x,z)>.207||railClearance(x,z)<14)continue
    const contact=nearest(x,z)
    if(contact&&contact.edge<4.9||!contact&&rng()<.539)continue
    const y=elevation(x,z,contact),p=fbm(x*.009,z*.009)
    if(y<waterLine+2.5||p<.258)continue
    plant(x,y,z,p>.446||rng()<.546?-1:rng()<.373?2:1,.688+rng()*.74)
  }
  for(const [d,x,seed,size] of [[40,9,3,1.18],[75,-10,1,1.24],[111,-11,2,1.176],[88,10,0,1.05],[53,10,2,.965]]){
    const p=pass.at(d,x)
    plant(p.x,p.y-.08,p.z,seed,size)
  }

}
export function place(world:World){postcards(world);power(world);settlements(world);forest(world);woodland(world);cutSlope(world);if(world.ground)headwater(world);forestry(world);oldStair(world);pagoda(world);marina(world);bore(world);minatoTunnel(world);freight(world);viaduct(world);farms(world);resort(world);forecourt(world);workshop(world);highlands(world);waterfront(world);motorClub(world);wharf(world);westernForest(world);railway(world);teaEstate(world);ochaya(world);coveVillage(world);clearVerge(world);galleries(world);hillsides(world)}
