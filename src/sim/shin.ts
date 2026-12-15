import type {Knot,Road} from './roads'

export const shoppingStreets=[
  {id:'nakamise',name:'Nakamise',kanji:'仲見世通り',w:8.1},
  {id:'suzuran',name:'Suzuran street',kanji:'すずらん通り',w:8.45},
  {id:'futo',name:'North Pier',kanji:'北埠頭通り',w:8.66},
  {id:'hoshino',name:'Hoshino avenue',kanji:'星野通り',w:9.64},
  {id:'sumire',name:'Sumire alley',kanji:'すみれ横丁',w:7.22},
  {id:'akane',name:'Akane street',kanji:'あかね通り',w:8.85},
  {id:'ginan',name:'Ginkgo street',kanji:'いちょう通り',w:9.18},
  {id:'shinmachi',name:'Shinmachi',kanji:'新町',w:9.08},
] as const

// Find the meeting point of an axis-aligned lane and an existing street.
// Corner control points on the boulevard deflect its long side by up to 3 m.
export function laneKnots(nanko:Road,harumi:Road,umekita:Road){
  function at(r:Road,x:number,z:number,axis:'x'|'z'):Knot{
    let s=r.project(x,z).s
    for(let i=0;i<4;i++){
      const p=r.at(s)
      s+=axis==='z'?(p.z-z)/Math.cos(p.a):(x-p.x)/Math.sin(p.a)
    }
    const p=r.at(s)
    return [p.x,p.z,p.y]
  }
  const along=(x:number,z:number)=>at(x===1490?umekita:nanko,x,z,'z')
  const cross=(z:number,across=true):Knot[]=>[along(1490,z),[1614,z],along(1724,z),
    ...across?[[1860,z],along(1984,z)] as Knot[]:[]]
  const network:Knot[][]=[
    [[1614,300],[1614,174],[1614,52],[1614,-74],[1614,-196],[1614,-315]],
    [at(nanko,1860,460,'x'),[1860,300],[1860,174],[1860,52]],
    [[1860,-196],[1860,-315],[1860,-438],at(nanko,1860,-624,'x')],
    cross(-315),cross(-74,false),cross(174),
    [[1724,-438],[1860,-438],[1984,-438]],
    [[1614,300],[1614,365],[1608,406],[1585,443],[1541,467],
     [1484,466],[1440,441],[1421,398],[1421,350],at(harumi,1421,300,'x')],
  ]
  return network
}
export function laneJunctions(lanes:Road[],main:Road[]){
  const connections:{x:number,z:number}[]=[]
  for(const r of lanes){
    for(const base of [...main,...lanes]){
      if(base===r)continue
      let best=1e4
      for(const p of r.points){
        const d=base.project(p.x,p.z).d
        if(d<2.01&&best>2.01){
          let x=p.x,z=p.z
          for(let k=0;k<4;k++){
            const q=base.project(x,z)
            ;({x,z}=r.project(q.x,q.z))
          }
          if(base.project(x,z).d<.033&&!connections.some(o=>Math.hypot(x-o.x,z-o.z)<.5)){
            connections.push({x,z})
          }
        }
        best=d
      }
    }
  }
  return connections
}
