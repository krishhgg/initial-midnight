import {Matrix4,Sphere,type Vector3} from 'three'
import type {Instance} from './mesh'
import type {Cluster} from './visibility'

// World generation uses ordinary Three objects to compose the scene.
// Keep a compact copy for driving. Most of the objects are many kilometres
// from the player, and a garbage collection must not walk every one.
const cellWidth=6
const body=0xffff
const casts=1<<16,reflection=1<<17,competition=1<<18,hasDeck=1<<19
const detailShift=20
const axes=[0,1,2,4,5,6,8,9,10]

function item():Instance{
  return {matrix:new Matrix4(),sphere:new Sphere(),mesh:'',tint:[0,0,0],data:[0,0,0,0],
    max:0,min:0,cast:false,reflect:false,event:false,deck:undefined,detail:undefined,batch:undefined}
}

function classify(o:Instance){
  const m=o.matrix.elements
  let matMode=3
  if(m[1]===0&&m[4]===0&&m[6]===0&&m[9]===0){
    if(m[0]===1&&m[2]===0&&m[5]===1&&m[8]===0&&m[10]===1)matMode=0
    else if(Math.fround(m[10])===Math.fround(m[0])&&Math.fround(m[8])===Math.fround(-m[2]))matMode=1
    else matMode=2
  }
  const t0=Math.fround(o.tint[0]),t1=Math.fround(o.tint[1]),t2=Math.fround(o.tint[2])
  const tintMode=t0===1&&t1===1&&t2===1?0:t0===t1&&t1===t2?1:2
  const minMode=o.min===0?0:Math.fround(o.min)===o.min?1:2
  const maxIsF32=Math.fround(o.max)===o.max?1:0
  const d2=o.data[2]
  const d2Mode=d2===0?0:d2===o.max?1:Math.fround(d2)===d2?2:3
  const hasD0=Math.fround(o.data[0])!==0?1:0
  const hasD1=Math.fround(o.data[1])!==0?1:0
  const hasD3=Math.fround(o.data[3])!==0?1:0
  const cxEq=o.sphere.center.x===m[12]?1:0
  const czEq=o.sphere.center.z===m[14]?1:0
  const f=matMode|(tintMode<<2)|(minMode<<4)|(maxIsF32<<6)|(d2Mode<<7)|(hasD0<<9)|(hasD1<<10)|(hasD3<<11)|(cxEq<<12)|(czEq<<13)
  const n64=7-cxEq-czEq+(minMode===2?1:0)+(maxIsF32?0:1)+(d2Mode===3?1:0)
  const n32=(matMode===0?0:matMode===1?3:matMode===2?5:9)+(tintMode===0?0:tintMode===1?1:3)+
    (minMode===1?1:0)+maxIsF32+(d2Mode===2?1:0)+hasD0+hasD1+hasD3
  return {f,n64,n32}
}

export function packScenery(clusters:Cluster[]){
  const names:string[]=[]
  const decks=new Map<number,Instance['deck']>()
  const n=clusters.length
  const cells=new Float64Array(n*cellWidth)
  const offset=new Uint32Array(n+1)
  const f64Offset=new Uint32Array(n+1)
  const f32Offset=new Uint32Array(n+1)
  const flags=new Uint8Array(n)
  let total=0
  for(let i=0;i<n;i++)total+=clusters[i].objects.length
  const key=new Uint32Array(total)
  const fmt=new Uint16Array(total)
  let total64=0,total32=0,j=0
  for(let i=0;i<n;i++){
    f64Offset[i]=total64
    f32Offset[i]=total32
    const objs=clusters[i].objects
    for(let k=0;k<objs.length;k++){
      const c=classify(objs[k])
      fmt[j++]=c.f
      total64+=c.n64
      total32+=c.n32
    }
  }
  f64Offset[n]=total64
  f32Offset[n]=total32
  const f64=new Float64Array(total64)
  const f32=new Float32Array(total32)
  const ids=new Map<string,number>()
  let p64=0,p32=0
  j=0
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
      const f=fmt[j++],m=o.matrix.elements
      const c=o.sphere.center
      if(!(f&4096))f64[p64++]=c.x
      f64[p64++]=c.y
      if(!(f&8192))f64[p64++]=c.z
      f64[p64++]=o.sphere.radius
      f64[p64++]=m[12];f64[p64++]=m[13];f64[p64++]=m[14]
      const minMode=(f>>4)&3,maxIsF32=(f>>6)&1,d2Mode=(f>>7)&3
      if(minMode===2)f64[p64++]=o.min
      if(!maxIsF32)f64[p64++]=o.max
      if(d2Mode===3)f64[p64++]=o.data[2]
      const matMode=f&3
      if(matMode===1){f32[p32++]=m[0];f32[p32++]=m[2];f32[p32++]=m[5]}
      else if(matMode===2){f32[p32++]=m[0];f32[p32++]=m[2];f32[p32++]=m[5];f32[p32++]=m[8];f32[p32++]=m[10]}
      else if(matMode===3){for(let k=0;k<9;k++)f32[p32++]=m[axes[k]]}
      const tintMode=(f>>2)&3
      if(tintMode===1){f32[p32++]=o.tint[0]}
      else if(tintMode===2){f32[p32++]=o.tint[0];f32[p32++]=o.tint[1];f32[p32++]=o.tint[2]}
      if(minMode===1)f32[p32++]=o.min
      if(maxIsF32)f32[p32++]=o.max
      if(d2Mode===2)f32[p32++]=o.data[2]
      if(f&512)f32[p32++]=o.data[0]
      if(f&1024)f32[p32++]=o.data[1]
      if(f&2048)f32[p32++]=o.data[3]
    }
  }
  offset[n]=j
  return {cells,offset,f64Offset,f32Offset,flags,key,fmt,f64,f32,names,decks}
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
    const d=this.data,h=i*cellWidth
    cell.bounds.center.fromArray(d.cells,h)
    cell.bounds.radius=d.cells[h+3]
    cell.range=d.cells[h+4]
    cell.shadow=(d.flags[i]&1)!==0
    cell.probe=(d.flags[i]&2)!==0
    const f64=d.f64,f32=d.f32
    let p64=d.f64Offset[i],p32=d.f32Offset[i]
    for(let j=d.offset[i],end=d.offset[i+1];j<end;j++){
      const o=this.free.pop()??item()
      const tag=d.key[j],f=d.fmt[j],id=tag&body
      o.mesh=d.names[id]
      o.batch=this.batches?.[id]
      o.cast=!!(tag&casts)
      o.reflect=!!(tag&reflection)
      o.event=!!(tag&competition)
      o.deck=tag&hasDeck?d.decks.get(j):undefined
      const level=tag>>detailShift
      o.detail=level===1?1:level===2?2:undefined
      const cx=f&4096?0:f64[p64++]
      const cy=f64[p64++]
      const cz=f&8192?0:f64[p64++]
      o.sphere.radius=f64[p64++]
      const m=o.matrix.elements
      const mx=f64[p64++],my=f64[p64++],mz=f64[p64++]
      m[12]=mx;m[13]=my;m[14]=mz
      o.sphere.center.set(f&4096?mx:cx,cy,f&8192?mz:cz)
      const minMode=(f>>4)&3,maxIsF32=(f>>6)&1,d2Mode=(f>>7)&3
      o.min=minMode===2?f64[p64++]:0
      o.max=maxIsF32?0:f64[p64++]
      let d2=d2Mode===3?f64[p64++]:0
      const matMode=f&3
      if(matMode===0){
        m[0]=1;m[1]=0;m[2]=0;m[4]=0;m[5]=1;m[6]=0;m[8]=0;m[9]=0;m[10]=1
      }else if(matMode===1){
        const a=f32[p32++],b=f32[p32++]
        m[0]=a;m[1]=0;m[2]=b;m[4]=0;m[5]=f32[p32++];m[6]=0;m[8]=-b;m[9]=0;m[10]=a
      }else if(matMode===2){
        m[0]=f32[p32++];m[1]=0;m[2]=f32[p32++];m[4]=0;m[5]=f32[p32++];m[6]=0;m[8]=f32[p32++];m[9]=0;m[10]=f32[p32++]
      }else{
        for(let k=0;k<9;k++)m[axes[k]]=f32[p32++]
      }
      const tintMode=(f>>2)&3
      if(tintMode===0){o.tint[0]=1;o.tint[1]=1;o.tint[2]=1}
      else if(tintMode===1){const t=f32[p32++];o.tint[0]=t;o.tint[1]=t;o.tint[2]=t}
      else{o.tint[0]=f32[p32++];o.tint[1]=f32[p32++];o.tint[2]=f32[p32++]}
      if(minMode===1)o.min=f32[p32++]
      if(maxIsF32)o.max=f32[p32++]
      if(d2Mode===1)d2=o.max
      else if(d2Mode===2)d2=f32[p32++]
      o.data[0]=f&512?f32[p32++]:0
      o.data[1]=f&1024?f32[p32++]:0
      o.data[2]=d2
      o.data[3]=f&2048?f32[p32++]:0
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
