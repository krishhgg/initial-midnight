import { onLot } from '../sim/parcels'
import {nearDome,nearLift,stationGrounds} from '../sim/alpine'
import { nearest,riverX } from '../sim/roads'
import { railClearance } from '../sim/valley'
import { clamp,fbm,random,smooth,TAU,type XYZ } from '../sim/math'
import { transform, type Shape,type World } from './mesh'
import { crowns,tree } from './trees'

// The local Z axis of each rock cluster faces downhill. A stand of
// cedar is allowed between beds, with smaller scree around the toe.
export function scatterStone(world:World){
  const source=random(623523),sourceGrowth=random(99121)
  const cut=random(1511),poplar=random(91611)
  const cape=random(99521),capeGrowth=random(11390)
  crowns(world)
  return (x:number,y:number,z:number,n:XYZ)=>{
    if(n.y>.922||y<22||z>594||z< -2780||x< -2550||x>2677)return
    if(x>1390&&(z> -758||z< -2170||x>1510&&x<1960&&Math.abs(z+1744)<40))return
    const belowNanase=z< -303&&z> -381&&x> -105&&x<153
    const rng=belowNanase?cut:x>1390?cape:source
    const growthRng=belowNanase?poplar:x>1390?capeGrowth:sourceGrowth
    if(z< -1160&&(nearDome(x,z,9)||stationGrounds(x,z)||nearLift(x,z,6)))return
    const steep=smooth(.952,.503,n.y)
    const seam=fbm(x*.018,z*.014)
    const growth=smooth(.278,.647,seam)
    if(rng()>steep*(.619+.64*growth)+.087*growth)return
    if(z< -2160&&y>471){
      // Where snow lies against the slope only the high ribs break
      // through. Group the outcrops along the same bedding planes.
      const band=fbm((x+.17*y)*.011,z*.019)
      const bed=smooth(.324,.656,band)*smooth(.93,.627,n.y)
      if(rng()>bed+.044)return
    }
    const road=nearest(x,z)
    const edge=road?.edge??99
    if(belowNanase&&road?.road.kind==='nanase'&&road.s>=930&&road.s<=1067&&road.d<15.45)return
    if(edge<6.7||railClearance(x,z)<17||Math.abs(x-riverX(z))<19&&z> -650)return
    if(road&&road.road.urban&&edge<46)return
    const max=(edge-3.7)/1.82
    const overall=steep*(.5+growth*.34)+.16+smooth(-2165,-2530,z)*smooth(465,512,y)*.479
    const size=Math.min(max,2.674+overall*(3.64+rng()*4.59),(railClearance(x,z)-6)*.46)
    if(size<1.5||onLot(x,z,size*1.5))return
    const yaw=Math.atan2(n.x,n.z)+rng()*.293-.146
    const rise=size*(.478+steep*(.396+.46*rng()))
    const d=size*(.401+.257*rng())
    const high=steep>.561&&growth>.422
    const rock=high?[0,1,3,3,4,5][Math.floor(rng()*6)]:Math.floor(rng()*6)
    const r=.702+rng()*.353
    const tint:Shape=[r,r*(.949+seam*.11),r*(.878+seam*.19)]
    const m=transform(x,y-rise*(.374-.233*steep),z,yaw,[size,rise,d],-.127+.164*n.y,rng()*.155-.077)
    const range=54+size*4.4
    world.add('crag'+rock,m,range,tint,undefined,true,0,false)
    world.add('ledge'+rock,m,Math.min(744,274+size*49),tint,undefined,false,range,true)
    const lower=rng()<.38
    if(edge>14&&lower){
      const distance=d*.61
      const X=x+Math.sin(yaw)*distance,Z=z+Math.cos(yaw)*distance
      const offset=Math.min(.971*rise,distance*Math.sqrt(1-n.y*n.y)/n.y)
      const base=y-offset-.338
      const scale=clamp(size*.213,.878,2.151)
      const angle=Math.asin(n.y)-Math.PI/2
      world.add('scree'+Math.floor(rng()*3),transform(X,base,Z,yaw,scale,-angle),89,tint,undefined,true,0,false)
    }
    if(edge>14&&growthRng()<.97-growth*.64&&!(y>451&&z< -1320)){
      const height=.519+growthRng()*.632
      const tone=.606+growthRng()*.29
      const x0=x+Math.sin(yaw)*d*.408,z0=z+Math.cos(yaw)*d*.408
      const base=y-.47*rise
      const kind=growthRng()
      const species=kind>.71||z< -1320?'cedar3':kind>.18?'matsu'+Math.floor(growthRng()*2):'maple3'
      tree(world,species,x0,base,z0,growthRng()*TAU,[height*1.148,height*1.19,height*1.148],[tone,tone*1.056,tone*.99])
      if(n.y>.313)world.add('azalea'+Math.floor(growthRng()*4),transform(x0,y,z0,growthRng()*TAU,1.6),146,[tone,tone,tone*.95],[1,growthRng()*TAU,0,0],false,0,false)
    }
  }
}
