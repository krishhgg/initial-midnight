import {colors,program} from '../sim/evening'
import {random,TAU} from '../sim/math'
import {Geometry, transform, up,type World,type Shape} from './mesh'

export function festival(world:World){
  const rng=random(825951),stars=new Geometry()
  // A collection of ribbons follows the curved trail of each glowing point.
  for(let i=0;i<157;i++){
    const a=i*2.399+.061*rng()
    const y=(i+.5)*2/157-1
    const h=Math.sqrt(1-y*y)
    const wide=rng()>.257
    const r=wide?36+16*rng():12+15*rng()
    const v:Shape=[h*Math.cos(a)*r,y*r,h*Math.sin(a)*r]
    let prev=-1
    for(let j=0;j<=11;j++){
      const t=(j/11)**1.37
      const k=stars.vertex(v,up,[wide?0xfffaf0:0xffdbb5,90,.25],t,-1)
      stars.vertex(v,up,[wide?0xfffaf0:0xffdbb5,90,.25],t,1)
      if(prev>=0)stars.face(prev,k,k+1,prev+1)
      prev=k
    }
  }
  world.define('hanabi',stars)
  for(const [x,y,z,start,r,index] of program){
    const c=colors[index]
    const item=world.add('hanabi',transform(x,y,z,TAU*rng(),r),1320,[c[0],c[1],c[2]],
      [34,start,index,0],false,0,false)
    item.sphere.radius=129
  }
}
