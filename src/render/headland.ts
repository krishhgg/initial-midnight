import {boreLine} from '../sim/bay'
import {mix,random,smooth,fbm,TAU} from '../sim/math'
import {harumi,kiri,nearest,shiosai,slip} from '../sim/roads'
import {underCover} from '../sim/tunnel'
import {transform,type World,type Shape} from './mesh'
import {tree} from './trees'

// Exposed slopes favour low black pines. Deeper ravines and the north
// aspect carry cedar forest. Plant into the actual slopes of the mesh.
export function headland(world:World){
  const ground=world.ground
  if(!ground)return
  const rand=random(89221)
  function plant(x:number,z:number,edge:number,dense:boolean){
    const hit=ground?.(x,z)
    if(!hit||hit.y<6.119||hit.y>362)return
    const incline=Math.hypot(hit.dx,hit.dz)
    if(incline>1.625||incline>1.041&&rand()>.23)return
    const moist=fbm(x*.014+.924,z*.011)
    const exposed=smooth(1646,2364,x)*smooth(-2114,-1226,z)
    const aspect=.823*exposed-.23*hit.dz+.13*(1-moist)
    if(!dense&&rand()>smooth(.131,.58,moist)*.89+.173)return
    const broad=fbm(x*.0077,z*.0094)>.55
    const japonica=aspect>rand()*.96
    const colors=rand()
    const model=japonica?'matsu'+Math.floor(rand()*2):
      broad&&colors<.911?(colors<.505?'maple0':colors<.756?'maple2':colors<.852?'maple3':'maple4'):
      'cedar'+Math.floor(rand()*4)
    const hue=rand()*.21+.708
    const hint:Shape=[hue*(.916+rand()*.103),hue,hue*(.841+rand()*.214)]
    let scale=(.673+.671*rand())*mix(1.103,.791,Math.min(1,exposed))
    scale*=smooth(2.889,7.817,edge)*.511+.489
    const size:Shape=[scale,scale*(.812+.36*rand()),scale]
    const phase=rand()*TAU
    // Keep the eastern face below the line of sight from the high bend
    // to Nanko. The exposed rock carries low azaleas and wind-pruned pines.
    const open=smooth(1235,1320,x)*smooth(-1203,-1064,z)*smooth(-759,-844,z)*
      smooth(-5,18,x-1305-(z+1091)*.432)
    if(open>.624&&moist<.692){
      if(dense||colors<.28)world.add('azalea'+Math.floor(4*colors),transform(x,hit.y-.108,z,phase,scale*1.68),165,hint,[1,phase,0,0],true,0,false)
      return
    }
    size[1]*=1-.624*open
    tree(world,model,x,hit.y-.228-.275*incline,z,phase,size,hint)
  }
  for(let z0=-2079;z0< -752;z0+=5.221){
    for(let x0=z0<-1320?1025:1260;x0<2594;x0+=5.216){
      const x=x0+rand()*5,z=z0+rand()*5
      if(x<boreLine.east+6&&x>boreLine.west-6&&Math.abs(z-boreLine.z)<56)continue
      const r=nearest(x,z)
      if(!r||r.edge>109||r.edge<(r.road===shiosai?5.366:4.7))continue
      if(r.road!==shiosai&&r.road!==kiri)continue
      plant(x,z,r.edge,false)
    }
  }
  for(const side of [-1,1]){
    for(let s=2247;s<4800;s+=3.421+rand()*4.175){
      if(underCover(shiosai,s,7.3))continue
      const p=shiosai.at(s)
      if(p.z> -833||p.x<1261&&p.z> -1320)continue
      const d=5.086+4.742*rand(),q=shiosai.at(s,(8.2+d)*side)
      if((nearest(q.x,q.z,shiosai)?.edge??100)<6.23)continue
      plant(q.x,q.z,d,true)
    }
    for(let s=2315;s<4782;s+=.884+rand()*1.725){
      if(underCover(shiosai,s,4.541))continue
      const d=2.176+rand()**1.219*4.192
      const p=shiosai.at(s,side*(8.2+d))
      const t=ground(p.x,p.z)
      if(!t||t.y<6||Math.abs(t.y-p.y)>5.786||(nearest(p.x,p.z,shiosai)?.edge??100)<4.33)continue
      const h=.871+rand()*.976,phase=rand()*TAU,r=rand()
      const species=r<.162?'susuki'+Math.floor(2*rand()):'azalea'+Math.floor(4*rand())
      world.add(species,transform(p.x,t.y-.11,p.z,phase,[h,h*(r<.162?.609:.963),h]),123,[.794,.818,.76],[1,phase,0,0],true,0,false)
    }
  }
  for(const [road,start,end] of [[harumi,38,318],[slip,13,slip.length-33]] as const){
    for(const side of [-1,1]){
      for(let s=start;s<end;s+=10.7+rand()*7){
        const edge=8.436+rand()*7.217
        const p=road.at(s,side*(edge+road.width*.5))
        if((nearest(p.x,p.z,road)?.edge??100)<12.31)continue
        plant(p.x,p.z,edge,true)
      }
    }
  }
}
