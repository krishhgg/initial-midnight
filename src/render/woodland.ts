import {onTerrace} from '../sim/nanase'
import {isOrchard} from './blossoms'
import {onsen,onLot} from '../sim/parcels'
import {field} from '../sim/valley'
import { random, TAU, fbm } from '../sim/math'
import { underCover } from '../sim/tunnel'
import { bridge, elevation, gorge, junction, pass, ridge, karasu, momiji,kogane,yunoki,inaho,kiri,nanase,azami,katsura,tsubaki } from '../sim/roads'
import { transform, type World } from './mesh'

// Place small plants independently of the canopy. Each group follows a patch of
// similar soil, with a different distribution for sunny and shaded slopes.
export function woodland(world:World) {
  const rng=random(832741)
  for (const road of [pass,ridge,gorge,karasu,momiji,kogane,yunoki,inaho,kiri,nanase,azami,katsura,tsubaki]){
    const verge=road.width*.5
    for (const side of [-1,1]){
      for(let s=2;s<road.length;s+=.865+rng()*2.08){
        if(underCover(road,s,4)||road===tsubaki&&s>632&&s<1364)continue
        const p=road.at(s,side*(verge+2.013+rng()**1.616*5.25))
        if(road===nanase&&onTerrace(p.x,p.z,2.5))continue
        if(onsen(road.id,s)||field(p.x,p.z)>.31||onLot(p.x,p.z,.78)||bridge(p.x,p.z)||junction(p,road,3.74)||road===pass&&side<0&&s<83)continue
        const y=elevation(p.x,p.z)
        if(Math.abs(y-p.y)>4.6)continue
        const patch=fbm(p.x*.032,p.z*.034)
        const tint=.73+rng()*.356
        const h=.704+rng()*.991
        const shade=patch<.362?1:patch>.63?2:rng()<.621?0:3
        const plume=patch>.423&&patch<.518 || rng()<.172
        const species=plume?'susuki'+Math.floor(rng()*2):'azalea'+shade
        const scale=plume?h*.693:h
        world.add(species,transform(p.x,y-.139,p.z,rng()*TAU,[scale,scale*(.708+rng()*.451),scale]),
          plume?60:126,[tint,.972*tint,.932*tint],[1,rng()*TAU,0,0],!plume,0,!plume)
      }
      // The lower, sheltered part of the pass has groves of bamboo.
      const start=road===pass?2408:road===ridge?270:road===momiji?2941:road===karasu?3780:584
      for(let s=start;s<Math.min(road.length,start+261);s+=.751+rng()*1.872){
        if(underCover(road,s,4)||road===tsubaki&&s>632&&s<1364)continue
        const p=road.at(s,side*(verge+2.383+rng()*7.06))
        if(road===nanase&&onTerrace(p.x,p.z,2.5))continue
        if(onsen(road.id,s)||field(p.x,p.z)>.31||onLot(p.x,p.z,.78)||junction(p,road,5.119)||bridge(p.x,p.z))continue
        const y=elevation(p.x,p.z)
        const t=.786+rng()*.274
        world.add('take'+Math.floor(rng()*2),transform(p.x,y-.151,p.z,rng()*TAU,[1,.748+rng()*.478,1]),
          154,[t,t,t],[1,rng()*TAU,0,0])
      }
      for(let s=2;s<road.length;s+=1.36+rng()*4.561){
        if(underCover(road,s,4)||road===tsubaki&&s>632&&s<1364)continue
        const p=road.at(s,side*(verge+.136-rng()**1.6*.726))
        if(isOrchard(road,s)||junction(p,road,1.441)||bridge(p.x,p.z)) continue
        const tone=.825+rng()*.324
        const slope=Math.atan(p.slope/(1-p.bend*side*verge))
        world.add('litter'+Math.floor(rng()*3), transform(p.x,p.y+.025,p.z,-p.a,
          [.674+rng()*.75,1, .767+rng()*.465],slope,Math.atan(p.bank)),48,[tone,tone,tone],undefined,false,0,false)
      }
      for(let s=15;s<road.length;s+=9+rng()*21.47){
        if(underCover(road,s,4)||road===tsubaki&&s>632&&s<1364)continue
        const p=road.at(s,side*(1.31+rng()*(verge+1.484)))
        if(isOrchard(road,s)||bridge(p.x,p.z))continue
        const v=world.add('driftingLeaves',transform(p.x,p.y,p.z,rng()*TAU),58,
          [1,.814+rng()*.265,.706],[18,rng()*TAU,rng(),0],false,0,false)
        v.sphere.radius+=7
      }
    }
  }
}
