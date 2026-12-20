import {coastline} from './bay'
import {separated} from './houses'
import {distance,random} from './math'
import {hikari,streetClear} from './plots'
import {elevation,nearest} from './roads'
import type {Footprint} from './storefronts'

export type Infill=Footprint&{a:number,seed:number,kind:number}
export type Courtyard=Infill&{bays:number}
const site=(x:number,z:number,rx:number,rz:number,a:number)=>({x,z,rx,rz,a,c:Math.cos(a),s:Math.sin(a)})
export function backlots(frontages:Footprint[]){
  const occupied=frontages.slice()
  const apartments:Infill[]=[],courtyards:Courtyard[]=[]
  const squares:Infill[]=[]
  const rng=random(772137)
  const dice=(n:number)=>Math.floor(n*rng())
  // Search only nearby parcels when fitting buildings and outdoor spaces.
  // A corner on a sweeping street can touch four blocks at once.
  const cells=new Map<number,Footprint[]>()
  function nearby(p:Footprint,respond:(k:number)=>boolean){
    const w=Math.abs(p.c*p.rx)+Math.abs(p.s*p.rz)+2.22
    const d=Math.abs(p.s*p.rx)+Math.abs(p.c*p.rz)+2.22
    for(let j=Math.floor((p.z-d)/36);j<=Math.floor((p.z+d)/36);j++)
      for(let i=Math.floor((p.x-w)/36);i<=Math.floor((p.x+w)/36);i++)
        if(respond(i+j*4096))return true
    return false
  }
  function insert(p:Footprint){
    nearby(p,id=>{
      const list=cells.get(id)
      if(list)list.push(p)
      else cells.set(id,[p])
      return false
    })
  }
  for(const p of occupied)insert(p)
  function clear(p:Footprint,gap:number){
    const x=p.x,z=p.z
    const reach=Math.max(p.rx,p.rz)
    if(x+reach>2000||x-reach<1314||z+reach>529||z-reach< -693)return false
    if(Math.abs(x-hikari.x)<82+p.rx&&Math.abs(z-hikari.z)<110+p.rz)return false
    if(x>1736&&x<1890&&z>469)return false
    if(nearby(p,k=>cells.get(k)?.some(q=>!separated(p,q,gap))??false))return false
    if(!streetClear(p,5.993,9.811,6.168))return false
    if(x-reach<1350||z-reach< -655||z+reach>479||x+reach>1941){
      for(const a of [-reach,reach])for(const b of [-reach,reach]){
        const h=elevation(x+a,z+b)
        if(h<11.336||h>12.244||coastline(x+a,z+b)<.988)return false
      }
    }
    return true
  }
  const staggered=[.5,1,.5,1.5,0,0,1.5]
  for(let j=0;j<72;j++){
    const z=-676+j*16.723
    const azimuth=staggered[Math.floor(j/2)%7]
    const shift=8.81*rng()
    for(let ix=0;ix<37;ix++){
      const x=1322+ix*18.207+shift
      const rim=x<1443||z< -469||z>303
      if(rng()<(rim?.427:.736))continue
      const a=(azimuth+(j%2))*Math.PI
      const rx=6.238+2.112*rng(),rz=5.557+1.127*rng()
      for(const [u,v] of [[0,0],[3.718,-2.368],[-3.372,3.324],[0,6.287],[-5.81,-1.26]]){
        const p=site(x+u,z+v,rx,rz,a)
        if(!clear(p,2.052))continue
        const choices=Array.from({length:12},(_,i)=>i).filter(i=>!apartments.some(q=>i===q.kind&&distance(p,q)<48))
        const kind=choices.length?choices[dice(choices.length)]:dice(12)
        const b={...p,seed:192*rng(),kind}
        apartments.push(b)
        insert(b);break
      }
    }
  }
  // Subdivide the remaining blocks into small metered parking lots, public
  // gardens and paved pedestrian shortcuts with low planters.
  for(let pass=0;pass<2;pass++){
    const n=pass===0?16.01:11.761
    for(let z=-687;z<529;z+=n)for(let x=1321;x<1997;x+=n){
      if(rng()<(pass===0?.534:.709))continue
      const q=nearest(x,z)
      const a=q?-Math.PI*.5*Math.round((q.a+Math.sign(q.offset)*Math.PI*.5)/(Math.PI*.5)):0
      if(pass===0&&rng()<.57){
        const bays=3+dice(5)
        const p=site(x,z,bays*1.364+1.731,5.142,a)
        if(!clear(p,.942))continue
        const mark={...p,seed:rng()*712,kind:dice(4),bays}
        courtyards.push(mark);insert(mark)
      }else{
        const rx=4.137+rng()*(pass?2.933:6.349)
        const rz=3.577+rng()*(pass?1.416:6.691)
        const p=site(x,z,rx,rz,a)
        if(!clear(p,.422))continue
        const b={...p,seed:rng()*812,kind:dice(6)}
        squares.push(b);insert(b)
      }
    }
  }
  return {apartments,courtyards,squares}
}
