import canopy from './bakes/trees.json'
import { Geometry, transform, type World, type Shape, type Instance } from './mesh'
import type { Vector3 } from 'three'

// The profile is a different shape from the branch mesh. Measure both
// from the root, including elevation on a steep bank. The endpoints must
// match the coverage transition in the scene and shadow shaders.
export function treeRange(o:Instance,eye:Vector3,shadow:boolean){
  const m=o.matrix.elements
  const x=eye.x-m[12],y=eye.y-m[13],z=eye.z-m[14]
  const d2=x*x+y*y+z*z
  const cutoff=shadow?34:o.data[2]
  return o.data[3]>0?d2<=(cutoff+2)**2:d2>=Math.max(0,cutoff-11)**2
}

export function crowns(world:World){
  for(const [index,[name,[width,center]]] of Object.entries(canopy).entries()){
    const o=new Geometry()
    const half=width/2,hi=center+half,lo=center-half
    const crop=name.startsWith('cedar')?.732:1
    for(let i=0;i<2;i++){
      const a=i*Math.PI/2,x=Math.cos(a)*half*crop,z=Math.sin(a)*half*crop
      o.quad([-x,hi,z],[x,hi,-z],[x,lo,-z],[-x,lo,z],[Math.sin(a)*.518,.854,Math.cos(a)*.518],[0xffffff,index<11?44+index:73+index,.83],.5+2*i-.5*crop,0,.5+2*i+.5*crop,1)
    }
    world.define('crown'+name,o)
  }
}

export function tree(world:World,species:string,x:number,y:number,z:number,a:number,size:Shape,tint:Shape=[1,1,1]){
  const frame=transform(x,y-.179,z,a,size)
  const cutoff=(species.startsWith('cedar')?68.43:63.74)*Math.min(size[0],1.198)
  world.add(species,frame,Math.max(36,cutoff+2),tint,[1,a,cutoff,1])
  world.add('crown'+species,frame,779,tint,[1,a,cutoff,-1])
}
