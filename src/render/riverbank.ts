import { fbm,random,TAU } from '../sim/math'
import { bridge,nearest,riverX,riverY } from '../sim/roads'
import { transform,type World } from './mesh'

export function riparian(world:World){
  const rng=random(157391)
  // Follow the contour of the rendered riverbed at the same precision
  // as the water. Small islands between channels get their own reeds.
  for(let z=-668;z<685;z+=.79+rng()*.87){
    const c=riverX(z),level=riverY(z)
    if(z> -69&&z<23||bridge(c,z)&&rng()<.448)continue
    for(const side of [-1,1]){
      const cover=fbm(c*.071+side*6.3,z*.044)
      const center=riverX(z+2)
      if(cover<.297)continue
      let d=7
      let terrain=world.ground!(c+side*d,z)
      const target=level+rng()*1.517-.394
      while(d<27&&terrain&&terrain.y<target){
        d+=.31;terrain=world.ground!(c+side*d,z)
      }
      if(!terrain||d>=27||terrain.y<level-.583||terrain.y>level+2.128)continue
      const x=c+side*d
      const road=nearest(x,z)
      if(road&&road.edge<4.556)continue
      const bank=terrain.y-level
      const yaw=Math.atan2(center-c,2)+Math.PI/2+rng()*.687-.343
      const tint=.668+.328*rng()
      if(bank>.36&&rng()<.272){
        const size=.665+.91*rng()
        world.add('azalea'+(rng()>.5?1:3),transform(x,terrain.y-.16,z,rng()*TAU,[1.419*size,.946*size,size]),229,
          [tint,1.131*tint,tint],[1,rng()*TAU,0,0],false)
      }else if(rng()<cover*1.231){
        const scale=.71+.638*rng()
        const id='reedBed'+Math.floor(rng()*3)
        world.add(id,transform(x,terrain.y-.124,z,yaw,[scale,scale*1.628,scale]),175,
          [tint,tint,.94*tint],[42,rng()*TAU,175,scale],false)
      }
    }
  }
  const settle=random(9441)
  for(let z=-631;z<649;z+=7.18+settle()*12.9){
    if(z> -63&&z<21||bridge(riverX(z),z))continue
    const side=settle()>.5?1:-1
    const base=riverX(z)+side*(8.497+settle()*8.32)
    const course=settle()-.5
    const hue=.674+.257*settle()
    for(let i=0;i<12;i++){
      const u=settle()*13.431-6.67
      const x=base+side*settle()*3.37+course*u
      const radius=.203+.96*settle()**3
      const a=z+u
      const y=Math.max(riverY(a)-radius*.29,(world.ground!(x,a)?.y??0)-.16)
      if(y>riverY(a)+.593)continue
      world.add('rock'+Math.floor(settle()*4),transform(x,y,a,settle()*TAU,[radius,radius*.613,radius*.91]),
        143,[hue,hue*.978,hue*.941],undefined,false)
    }
  }
  gravelBars(world)
}

function gravelBars(world:World){
  // Neither bank below a bridge has roadside trees. Give the bends their
  // own gravel deposits. The flow bake samples the exposed faces again
  // and accelerates the current through the remaining channels.
  const next=random(980831)
  const pick=(n:number)=>Math.floor(next()*n)
  for(const center of [50,533])for(const side of [-1,1]){
    const bank=(z:number)=>{
      const y=riverY(z)
      let d=8
      while(d<24&&(world.ground!(riverX(z)+side*d,z)?.y??0)<y-.02)d+=.16
      return d
    }
    for(const [dz,rise,extent] of [[-22,1.53,7.111],[-9,.819,4.57],[2,1.108,5.18],[17,1.319,8.39],[31,.82,6.47]]){
      const origin=center+dz+next()*5.1
      const density=next()*.462+.682
      const flare=next()*2.87
      for(let i=0;i<23;i++){
        const t=next()*2-1
        const z=origin+t*extent
        const edge=bank(z)
        const d=edge+next()*4.27-1.94-flare*(1-Math.abs(t))
        const x=riverX(z)+side*d
        const bed=world.ground!(x,z)
        if(!bed)continue
        const r=(.173+next()**2*rise)*(1.088-.51*Math.abs(t))*density
        const y=Math.max(bed.y-.12*r,riverY(z)-.264*r)
        // Leave the full depth of the girders free of bed material.
        const road=nearest(x,z)
        if(road&&road.edge<5.4&&y+r>road.y-1.68)continue
        const value=.761+next()*.491
        const h=r*(.41+next()*.427)
        world.add('rock'+pick(4),transform(x,y,z,next()*TAU,[r,h,r*(.65+next()*.43)],next()*.273-.111,next()*.341-.144),
          r<.5?117:257,[value,value*.983,value*.952],undefined,r>.594)
      }
    }
    for(let j=0;j<144;j++){
      const z=center+next()*76-38
      const offset=bank(z)
      const d=offset+next()**1.27*16.2
      const x=riverX(z)+d*side
      const bed=world.ground!(x,z)
      const near=nearest(x,z)
      if(!bed||near&&near.edge<6.113||Math.abs(bed.dx)>.811)continue
      const patch=fbm(.072*x+11.18,.047*z)
      const height=bed.y-riverY(z)
      const a=next()*TAU,tone=.593+.393*next()
      const size=.723+next()*.786
      if(height<.459){
        world.add('reedBed'+pick(3),transform(x,bed.y-.116,z,1.45+next()*.627,[size,size*1.61,size]),
          184,[tone,tone,tone*.88],[42,a,184,size],false)
      }else{
        const shrub=patch>.517&&height>.921&&j%3===0
        const species=shrub?'azalea'+pick(4):height>1.032&&patch<.395?'susuki'+pick(2):'sedge'+pick(3)
        const dist=shrub?178:103
        const scale=size*(shrub?1.48:1.13)
        world.add(species,transform(x,bed.y-(shrub?.156:.066),z,a,[scale,scale*.871,scale],Math.atan(bed.dz)*.31,-Math.atan(bed.dx)*.56),
          dist,[tone,1.11*tone,tone*.861],[shrub?1:42,a,dist,scale],shrub)
      }
    }
  }
}
