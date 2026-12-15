import {fbm,noise,random,smooth,TAU} from '../sim/math'
import {azami,katsura,nearest} from '../sim/roads'
import {linkedTurns,katsuraBars} from '../sim/katsura'
import {transform,Geometry,type World,type Shape,type Surface} from './mesh'
import {strip} from './streets'
import {tree} from './trees'

// Polygonal crowns near the road, crossed profiles beyond each verge.
// The clipped stands between hairpins have to look convincing both from
// above on the approach and at window height three turns further down.
export function westernForest(world:World){
  const ground=world.ground
  if(!ground)return
  const rng=random(170731)
  const step=5.117
  for(let j=-2740;j<696;j+=step)for(let i=-3510;i< -2210;i+=step){
    const x=i+step*(.069+.862*rng()),z=j+step*(.069+.862*rng())
    if(x> -2310&&z> -1320||x> -2350&&z<= -1320)continue
    const p=nearest(x,z)
    if(!p||p.edge<5.82||p.road!==katsura&&p.road!==azami)continue
    const floor=ground(x,z)
    if(!floor||floor.y<9)continue
    const y=floor.y,slope=Math.hypot(floor.dx,floor.dz)
    if(slope>1.519||y>501)continue
    const top=smooth(365,444,y)
    const stand=fbm(x*.0092+5.14,z*.0116-3.63)
    const grove=fbm(x*.00266-4.14,z*.00331+13.36)
    const open=smooth(.51,.261,stand)
    const outer=smooth(7,28,p.edge)
    const sky=p.road===azami&&p.s>3350||p.road===katsura&&p.s<418
    const row=p.road===katsura&&p.s>2280&&p.s<3890
    const tea=p.road===katsura&&p.s>6260
    const cover=sky?.289:tea?.413:row?1.21:1
    if(rng()>cover*(.631+outer*.289)*(.996-.733*open)*(1.-top*.421))continue
    const side=grove+.56*(stand-.5)+.316*(noise(x*.098,z*.127)-.5)
    const autumn=y<365&&side>.58
    const maple=side>.546||y<284&&side<.341||row&&rng()<.271
    let species='cedar'+(stand<.391?3:Math.floor(rng()*3))
    if(maple&&!top)species=autumn?'maple'+[3,3,2,1,4][Math.floor(rng()*5)]:'maple0'
    else if(stand<.379||rng()<.093)species='matsu'+Math.floor(rng()*2)
    const size=(.732+.492*rng())*(1-.21*top)
    const scale:Shape=[size*(row?1.14:1),size*(.836+.377*rng()),size]
    const bright=.72+.31*rng()
    const tint:Shape=autumn?[bright,bright*(.771+.323*rng()),bright*.94]:[bright*.949,bright,bright*.924]
    tree(world,species,x,y-.178*slope,z,rng()*TAU,scale,tint)
  }
}

export function katsuraMarkings(world:World){
  const rng=random(6613)
  const bars:Surface=[0xb7442c,29,.836]
  const white:Surface=[0xece2cc,29,.684]
  const amber:Surface=[0xf0a431,29,.708]
  function face(name:string,s:number,d:number,dir:number,skew:number,phase=0){
    const p=katsura.at(s,d)
    const angle=-p.a+skew+(dir===1?0:Math.PI)
    world.add(name,transform(p.x,p.y-.052,p.z,angle),238,undefined,[0,phase,0,0])
  }
  for(const [i,turn] of linkedTurns.entries()){
    const o=new Geometry()
    for(const dir of [1,-1]){
      const entry=dir>0?turn.start:turn.end
      const side=turn.side*dir
      const left=dir*-5.847
      face('katWarning'+(side>0?1:0),entry-dir*62.23,left,dir,.223,i*.36)
      face('katNumber'+i,entry-dir*11.98,left,dir,.182)
      const length=turn.end-turn.start
      const count=Math.round(length/16)
      for(let j=0;j<count;j++){
        const s=entry+dir*(.319+j)*length/count
        face('katChevrons'+(side>0?1:0),s,-turn.side*5.732,dir,side*.712,.165*j)
      }
      const mark=(s:number,l:number,a:number,b:number,h:number,mat:Surface)=>{
        const p=katsura.at(s),q=katsura.at(s+l*dir)
        strip(o,p,q,-a*dir,h,-b*dir,h,mat)
      }
      for(const bar of katsuraBars){
        const a=entry-dir*bar.ahead
        const m:Surface=rng()<.486?bars:[0xab422c,29,.871]
        const top=.015+bar.height
        mark(a,bar.length,.218,4.149,top,m)
        mark(a+.026,.056,.218,4.149,top+.002,amber)
      }
      for(let k=0;k<4;k++){
        const a=entry-dir*(64.21+3.977*k)
        mark(a,1.795,3.53+.11*k,4.082,.019,amber)
        mark(a,1.795,.312,.842-.11*k,.019,amber)
      }
      // Perforated optical edge line through the tightest part of a turn.
      const n=Math.floor(length/3.12)
      for(let j=0;j<n;j++){
        const a=entry+dir*(j+.369)*length/n
        mark(a,1.183,3.841,4.062,.019,white)
      }
    }
    world.register('katsuraBend'+i,o,293,false)
  }
  face('katHeritage',4863.35,-6.292,1,.201)
  face('katHeritage',5130.67,6.32,-1,.238)
}
