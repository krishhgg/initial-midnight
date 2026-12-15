import type { Vehicle } from '../sim/dynamics'
import { sections,type RoadBook } from '../sim/records'
import { onsen } from '../sim/parcels'
import { transform,white } from './mesh'
import type { DrawList } from './draw'

export const gates=sections.flatMap((s,index)=>{
  const road=s.road
  const kind=s.kind==='speed'?0:s.kind==='pace'?1:2
  return (s.lo===s.hi?[s.lo]:[s.lo,s.hi]).map(d=>{
    const middle=road.at(d)
    const pavement=road.urban||onsen(road.id,d)
    const offset=road.width*.5+(pavement?2.226:road.kind==='unkai'?1.825:.546)
    const bases=[-1,1].map(dir=>{
      const p=road.at(d,dir*offset)
      return transform(p.x,p.y+(pavement?.145:road.kind==='unkai'?.18:0),p.z,-p.a)
    })
    return {s,index,kind,bases,x:middle.x,z:middle.z}
  })
})

export function roadside(list:DrawList,v:Vehicle,book:RoadBook){
  for(const {s,index,kind,bases,x,z} of gates){
    if((x-v.x)**2+(z-v.z)**2>259**2)continue
    const result=book.result?.section===s?book.result:undefined
    const active=book.active?.section===s
    const value=result?result.value:active?book.current:kind===0?Math.max(v.kmh,0):book.marks[index].value||s.targets[0]
    const flash=result?result.cancelled?-1:result.time:0
    for(const m of bases)list.add('timing'+kind,m,white,[41,kind,Math.round(value),flash],true,248)
  }
}
