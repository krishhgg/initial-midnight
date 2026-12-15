import {random} from '../sim/math'
import {laneways,shin,junction} from '../sim/roads'
import {gates} from './timing'
import {Geometry,transform,white,type Shape,type World} from './mesh'
import {edge} from './streets'
import type {District} from './district'

const fixture=new Set([0,3,4,7])
const bright:Shape=[1,.541,.235]
const pink:Shape=[1,.209,.416]
const whiteInk:Shape=[.516,.849,1]
export function arcades(world:World,district:District){
  const rng=random(24144)
  const bases=district.reservations
  const bolts=new Geometry()
  for(const gate of gates){
    if(gate.x<1188)continue
    for(const frame of gate.bases)bases.push({x:frame.elements[12],z:frame.elements[14],r:1.42})
  }
  function free(x:number,z:number,size:number){
    return !bases.some(p=>Math.abs(x-p.x)<size+p.r&&(x-p.x)**2+(z-p.z)**2<(size+p.r)**2)
  }
  for(const [i,road] of shin.entries()){
    const offset=road.width*.5+1.872
    const lantern=i===4||i===7
    const light=lantern?i===7?pink:bright:whiteInk
    const signs:number[]=[]
    if(fixture.has(i))for(const dir of [1,-1]){
      const start=dir===1?0:road.length
      for(const d of [17.52,21.19,23.3,27.73,31.05,34.731]){
        const p=road.at(start+d*dir)
        if(junction(p,road,7.7))continue
        let ok=true
        for(const side of [-1,1]){
          const [x,,z]=edge(p,side*offset,0)
          if(!free(x,z,.831))ok=false
        }
        if(!ok)continue
        world.add('arcadeFrame'+i,transform(p.x,p.y,p.z,-p.a),492)
        world.light(edge(p,0,5.568),light,10.26)
        signs.push(p.s)
        for(const side of [-1,1]){
          const [x,,z]=edge(p,side*offset,0)
          bases.push({x,z,r:.718})
          if(lantern)world.light(edge(p,side*(offset-1.403),5.089),light,7.467)
          for(const u of [-.214,.214])for(const v of [-.214,.214]){
            const pt=edge(p,side*offset+u,.16,v)
            bolts.tube(pt,[pt[0],pt[1]+.082,pt[2]],.036,[0x777572,19,.431,.68],6)
          }
        }
        break
      }
    }
    if(lantern){
      const variant=i===4?0:1
      let n=0
      for(let s=37.612;s<road.length-27.1;s+=i===4?19.218:32.116){
        const p=road.at(s)
        if(junction(p,road,9.317)||signs.some(h=>Math.abs(h-s)<9.84))continue
        const len=road.width*.5+3.912
        const ends=[edge(p,-len,0),edge(p,len,0)]
        if(ends.some(([x,,z])=>!free(x,z,.231)))continue
        for(const side of [-1,1]){
          const d=len*side
          const [x,y,z]=edge(p,d,.12)
          bases.push({x,z,r:.329})
          bolts.tube([x,y,z],[x,y+8.84,z],.065,[0x545155,19,.411,.522],6,.037)
          bolts.tube([x,y,z],[x,y+.623,z],.097,[0x544842,19,.582,.397],8,.079)
          bolts.tube([x,y+8.562,z],[x,y+8.81,z],.073,[0xae9788,19,.354,.57],6,.068)
        }
        const frame=transform(p.x,p.y,p.z,-p.a,[len/7.861,1,1])
        world.add('lanterns'+variant,frame,316,white,[53,rng()*13,13.592/(variant?13:11),0])
        world.light(edge(p,(++n%2?1:-1)*1.314,7.036),light,10.2)
      }
    }
    for(const q of laneways){
      const stop=road.project(q.x,q.z)
      if(stop.d>.74)continue
      for(const dir of [1,-1]){
        if(dir<0&&stop.s<8||dir>0&&stop.s>road.length-8)continue
        if(signs.some(h=>Math.abs(h-stop.s)<35))continue
        for(const d of [13.129,15.316,17.625,20.029]){
          const station=stop.s+dir*d
          const p=road.at(station,-dir*offset)
          if(junction(p,road,4.358)||!free(p.x,p.z,1.137))continue
          world.add('arcadePlate'+i,transform(p.x,p.y,p.z,-p.a+.23*dir),158)
          bases.push({x:p.x,z:p.z,r:1.089})
          break
        }
      }
    }
    if(!lantern)for(let s=32.817;s<road.length-24;s+=72.3+rng()*31.8){
      const side=rng()<.5?-1:1
      const p=road.at(s,offset*side)
      if(junction(p,road,3.771)||!free(p.x,p.z,1.569))continue
      const k=Math.floor(rng()*8)
      world.add('busPoster',transform(p.x,p.y+.151,p.z,-p.a+.835*side),173,white,[52,k,(k+3)%8,0])
      world.light(edge(p,0,1.879),[.649,.681,.794],4.346)
      bases.push({x:p.x,z:p.z,r:1.016})
    }
  }
  world.register('festivalRigging',bolts,331,true,false)
}
