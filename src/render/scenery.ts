import {Matrix4,Sphere,type Vector3} from 'three'
import type {Instance} from './mesh'
import type {Cluster} from './visibility'

// World generation uses ordinary Three objects to compose the scene.
// Keep a compact copy for driving. Most of the objects are many kilometres
// from the player, and a garbage collection must not walk every one.
const cellWidth=6
const metricWidth=10
const shadeWidth=16
const body=0xffff
const casts=1<<16,reflection=1<<17,competition=1<<18,hasDeck=1<<19
const detailShift=20
const axes=[0,1,2,4,5,6,8,9,10]

function item():Instance{
  return {matrix:new Matrix4(),sphere:new Sphere(),mesh:'',tint:[0,0,0],data:[0,0,0,0],
    max:0,min:0,cast:false,reflect:false,event:false,deck:undefined,detail:undefined,batch:undefined}
}

export function packScenery(clusters:Cluster[]){
  const names:string[]=[]
  const decks=new Map<number,Instance['deck']>()
  const n=clusters.length
  const cells=new Float64Array(n*cellWidth)
  const offset=new Uint32Array(n+1)
  const flags=new Uint8Array(n)
  const total=clusters.reduce((sum,c)=>sum+c.objects.length,0)
  const key=new Uint32Array(total)
  const metric=new Float64Array(total*metricWidth)
  const shade=new Float32Array(total*shadeWidth)
  const ids=new Map<string,number>()
  let j=0
  for(let i=0;i<n;i++){
    const cell=clusters[i],h=i*cellWidth,s=cell.bounds
    s.center.toArray(cells,h)
    cells[h+3]=s.radius
    cells[h+4]=cell.range
    cells[h+5]=cell.range<2500?(cell.range+s.radius+21)**2:Infinity
    offset[i]=j
    flags[i]=Number(cell.shadow)+2*Number(cell.probe)
    for(const o of cell.objects){
      let id=ids.get(o.mesh)
      if(id===undefined){
        id=names.length
        if(id>body)throw Error('Too many distinct scenery models')
        ids.set(o.mesh,id)
        names.push(o.mesh)
      }
      key[j]=id|(o.cast?casts:0)|(o.reflect?reflection:0)|(o.event?competition:0)|
        (o.deck?hasDeck:0)|((o.detail??0)<<detailShift)
      if(o.deck)decks.set(j,o.deck)
      // CPU distances and tree thresholds retain double precision. The
      // remaining components are consumed directly by a float32 buffer.
      const v=j*metricWidth,q=j*shadeWidth,m=o.matrix.elements
      o.sphere.center.toArray(metric,v)
      metric[v+3]=o.sphere.radius
      metric[v+4]=o.min
      metric[v+5]=o.max
      metric[v+6]=m[12]
      metric[v+7]=m[13]
      metric[v+8]=m[14]
      metric[v+9]=o.data[2]
      for(let k=0;k<9;k++)shade[q+k]=m[axes[k]]
      for(let k=0;k<3;k++)shade[q+9+k]=o.tint[k]
      for(let k=0;k<4;k++)shade[q+12+k]=o.data[k]
      j++
    }
  }
  offset[n]=j
  return {cells,offset,flags,key,metric,shade,names,decks}
}
export type PackedScenery=ReturnType<typeof packScenery>

export class Scenery {
  private readonly data:PackedScenery
  private readonly loaded:(Cluster|undefined)[]
  private readonly unused:Cluster[]=[]
  private readonly free:Instance[]=[]
  private readonly residents:Uint32Array
  private readonly selected:Uint32Array
  private batches?:(unknown|undefined)[]
  private count=0
  readonly active:Cluster[]=[]
  candidates=0
  constructor(source:Cluster[]|PackedScenery){
    this.data=Array.isArray(source)?packScenery(source):source
    const n=this.data.flags.length
    this.loaded=new Array(n)
    this.residents=new Uint32Array(n)
    this.selected=new Uint32Array(n)
  }
  bind(table:Map<string,unknown>){
    this.batches=this.data.names.map(n=>table.get(n))
    for(const cell of this.loaded)if(cell){
      for(const o of cell.objects)o.batch=table.get(o.mesh)
    }
  }
  private read(i:number){
    const cell=this.unused.pop()??{bounds:new Sphere(),range:0,shadow:false,probe:false,objects:[] as Instance[]}
    const h=i*cellWidth
    cell.bounds.center.fromArray(this.data.cells,h)
    cell.bounds.radius=this.data.cells[h+3]
    cell.range=this.data.cells[h+4]
    cell.shadow=(this.data.flags[i]&1)!==0
    cell.probe=(this.data.flags[i]&2)!==0
    for(let j=this.data.offset[i];j<this.data.offset[i+1];j++){
      const o=this.free.pop()??item()
      const tag=this.data.key[j],v=j*metricWidth,q=j*shadeWidth,id=tag&body
      o.mesh=this.data.names[id]
      o.batch=this.batches?.[id]
      o.cast=!!(tag&casts)
      o.reflect=!!(tag&reflection)
      o.event=!!(tag&competition)
      o.deck=tag&hasDeck?this.data.decks.get(j):undefined
      const level=tag>>detailShift
      o.detail=level===1?1:level===2?2:undefined
      o.sphere.center.fromArray(this.data.metric,v)
      o.sphere.radius=this.data.metric[v+3]
      o.min=this.data.metric[v+4]
      o.max=this.data.metric[v+5]
      const m=o.matrix.elements
      m[12]=this.data.metric[v+6]
      m[13]=this.data.metric[v+7]
      m[14]=this.data.metric[v+8]
      for(let k=0;k<9;k++)m[axes[k]]=this.data.shade[q+k]
      for(let k=0;k<3;k++)o.tint[k]=this.data.shade[q+9+k]
      o.data[0]=this.data.shade[q+12]
      o.data[1]=this.data.shade[q+13]
      o.data[2]=this.data.metric[v+9]
      o.data[3]=this.data.shade[q+15]
      cell.objects.push(o)
    }
    return cell
  }
  move(center:Vector3){
    const cells=this.data.cells
    let n=0
    for(let i=0,h=0;i<this.loaded.length;i++,h+=cellWidth){
      const x=cells[h]-center.x,y=cells[h+1]-center.y,z=cells[h+2]-center.z
      if(x*x+y*y+z*z<=cells[h+5]){
        this.selected[n++]=i
        this.data.flags[i]|=4
      }
    }
    // Return old cells before borrowing new ones. Even a map jump to a
    // different district can reuse the previous district's storage.
    for(let k=0;k<this.count;k++){
      const i=this.residents[k]
      if(this.data.flags[i]&4)continue
      const cell=this.loaded[i]!
      for(const o of cell.objects)this.free.push(o)
      cell.objects.length=0
      this.unused.push(cell)
      this.loaded[i]=undefined
    }
    this.count=n
    this.active.length=0
    this.candidates=0
    for(let j=0;j<n;j++){
      const i=this.selected[j]
      this.data.flags[i]&=3
      this.residents[j]=i
      const cell=this.loaded[i]??=this.read(i)
      this.candidates+=cell.objects.length
      this.active.push(cell)
    }
  }
}
