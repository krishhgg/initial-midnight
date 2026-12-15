import { Sphere, type Vector3 } from 'three'
import type { Instance } from './mesh'

export interface Cluster{
  objects:Instance[]
  bounds:Sphere
  range:number
  shadow:boolean
  probe:boolean
}

// Separate short-lived detail from the trees visible for hundreds of metres.
// Otherwise one far tree would keep every blade of grass in its cell active.
export class Neighborhood {
  readonly clusters:Cluster[]=[]
  readonly active:Cluster[]=[]
  candidates=0
  constructor(objects:Instance[]){
    const cells=new Map<number,Cluster>()
    for(const obj of objects){
      const {center:p,radius}=obj.sphere
      const layer=radius>88?5:obj.max<=97?0:obj.max<=211?1:obj.max<=387?2:obj.max<=560?3:4
      const width=[18,27,36,46,55,213][layer]
      const key=(Math.floor(p.x/width)*8192+Math.floor(p.z/width))*8+layer
      let cell=cells.get(key)
      if(!cell){
        cell={objects:[],bounds:new Sphere(),range:0,shadow:false,probe:false}
        this.clusters.push(cell)
        cells.set(key,cell)
      }
      cell.objects.push(obj)
      cell.bounds.union(obj.sphere)
      cell.range=Math.max(cell.range,obj.max)
      cell.shadow ||= obj.cast
      cell.probe ||= obj.reflect
    }
  }
  move(center:Vector3){
    this.active.length=0
    this.candidates=0
    for(const cell of this.clusters){
      const s=cell.bounds
      const distance=cell.range+s.radius+21
      if(cell.range<2500 && center.distanceToSquared(s.center)>distance*distance)continue
      this.active.push(cell)
      this.candidates+=cell.objects.length
    }
  }
}
