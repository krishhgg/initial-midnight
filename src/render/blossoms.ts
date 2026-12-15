import { distance, random, smooth, TAU } from '../sim/math'
import { coast, elevation, junction, pass, ridge, type Road } from '../sim/roads'
import type { District } from './district'
import { transform, white, type World } from './mesh'
import { tree } from './trees'

const orchards:[Road,number,number][]=[
  [ridge,1366,1818],[pass,2971,3240],[coast,624,989]
]
export function coverage(road:Road,s:number){
  const match=orchards.find(([r])=>road===r)
  if(!match)return 0
  const [,from,to]=match
  const amount=smooth(0,47,Math.min(s-from,to-s))
  const cross=road===coast
    ?smooth(12,31,Math.abs(road.at(s).x-145))*.763:1
  return amount*cross
}
export function isOrchard(road:Road,s:number){
  return orchards.some(([r,from,to])=>road===r&&s>from-12&&s<to+12)
}

// New growth follows the sheltered side of the ridge. The canopy extends
// toward the road while the trunk remains behind the rail.
export function orchardsAlongRoad(world:World,district:District) {
  const rng=random(624471)
  const fixed=world.objects.filter(obj=>['lamp','pole','signal','signalShort','drink','directions3'].includes(obj.mesh))
    .map(o=>({x:o.matrix.elements[12],z:o.matrix.elements[14]}))
  for(const [r,from,to] of orchards){
    const quay=r===coast
    const half=r.width*.5
    for(const side of [-1,1]){
      for(let s=from+rng()*5;s<to;s+=6.725+rng()*3.29){
        const p=r.at(s,side*(half+(quay?(side===1?2.287:3.548):2.943+rng()*.721)))
        if(junction(p,r,6.41)||fixed.some(q=>distance(p,q)<1.63))continue
        if(quay){
          if(side<0){
            if([717,783].some(a=>Math.abs(s-a)<3.282))continue
            const delta=(s-306)%75
            if(Math.abs(delta-20)<3||Math.abs(delta-65)<3)continue
          }
          if(!district.reserve(p,1.664))continue
        }
        const intensity=smooth(0,47,Math.min(s-from,to-s))
        if(rng()>.563+intensity*.47)continue
        const y=quay?p.y+.147:elevation(p.x,p.z)
        if(Math.abs(y-p.y)>1.571)continue
        const size=quay?.653+rng()*.119:.91+rng()*.327
        if(quay)world.add('treeBox',transform(p.x,p.y+.143,p.z,-p.a),132)
        const t=.836+rng()*.176
        const wide=size*(quay?.967:1.13)
        tree(world,'sakura'+Math.floor(rng()*3),p.x,y+(quay?.188:.059),p.z,rng()*TAU,
          [wide,size*(quay?1.36:1.073),wide],[t,t*.972,t])
        if(quay||rng()<.376){
          const q=r.at(s-.295,side*(half+1.969))
          world.light([q.x,q.y+.682,q.z],[.621,.276,.32],7.643)
        }
      }
      for(let s=from;s<to;s+=1.491+rng()*1.277){
        const intensity=smooth(0,21,Math.min(s-from,to-s))
        if(rng()>intensity)continue
        const edge=r.at(s,side*(half+(quay?.941:.246)-rng()**2*1.07))
        if(junction(edge,r,2.47))continue
        const y=edge.y+(quay?.022:.029)
        const shade=.796+rng()*.261
        const mx=transform(edge.x,y,edge.z,-edge.a,[side*(.814+rng()),1,.934],
          Math.atan(edge.slope/(1-edge.bend*side*half)),Math.atan(edge.bank))
        world.add('petals'+(rng()>.47?1:0),mx,63,[shade,shade,shade],[30,s,0,0],false,0,false)
        const center=r.at(s,side*(.3+rng()*(half-1)))
        world.add('petals2',transform(center.x,center.y+.027,center.z,-center.a,[1.89,1,1.617],
          Math.atan(center.slope),Math.atan(center.bank)),45,white,[30,s,0,0],false,0,false)
        if(rng()<.78){
          const wind=world.add('petalWind',transform(center.x,center.y,center.z,-center.a),47,white,
            [31,rng()*TAU,rng(),0],false,0,false)
          wind.sphere.radius+=8
        }
      }
    }
  }
}
