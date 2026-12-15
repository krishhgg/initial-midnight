import type {Matrix4} from 'three'
import {parking,rise} from '../sim/parking'
import {transform,white,type World} from './mesh'

const {west,edge,right}=parking
export const grid=Array.from({length:16},(_,i)=>west+(i-3)*9)
export const xPosts=[edge-.619,...grid.slice(1,-1),right+.619]

// A rail on the ramp is a shear of the level rail. The ends must still
// meet the vertical posts even when the slope changes between two posts.
export function shear(x1:number,x2:number,h:number,pz:number,side=1){
  const matrix=transform((x1+x2)*.5,h+(rise(x1)+rise(x2))*.5,pz,side>0?0:Math.PI,[(x2-x1)/9,1,1])
  matrix.elements[1]=side*(rise(x2)-rise(x1))/9
  return matrix
}
export function lod(w:World,name:string,m:Matrix4,split=46,far=473,cast=true){
  // DrawList expands the outer cutoff by the radius. Use a common
  // centre and a single switch distance so the two shells never overlap.
  const high=w.add(name,m,split,white,undefined,cast)
  const low=w.add(name+'Lite',m,far,white,undefined,cast,split)
  high.detail=1;low.detail=2
  low.sphere.union(high.sphere)
  high.sphere.copy(low.sphere)
  high.max=split-high.sphere.radius
}
