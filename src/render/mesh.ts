import {readArchive} from './unpack'
import type {Relief} from './occlusion'
import { BufferGeometry, Euler, Matrix4, Quaternion, Sphere, Vector3 } from 'three'
import type { XYZ } from '../sim/math'

export type MeshData = { name:string, vertices:Uint8Array, indices:Uint32Array, bounds:Sphere, sweep?:Uint8Array, windshield?:Float32Array, shell?:Uint32Array }
// A large block transferred from a worker may otherwise stay resident
// through much of the first run. Shrink it after its last GPU upload.
export function releaseStorage(view?:ArrayBufferView){
  if(!view?.byteLength)return
  const bytes=view.buffer as ArrayBuffer&{transfer?:(length:number)=>ArrayBuffer}
  bytes.transfer?.(0)
}
// Keep each mesh intact. Uploading independent pages avoids a single giant
// staging allocation at launch and respects adapters with small buffer limits.
export function geometryPages(meshes:Iterable<MeshData>,capacity=96*1024**2){
  const pages:{items:MeshData[],vertSize:number,indexSize:number}[]=[]
  for(const mesh of meshes){
    const v=mesh.vertices.byteLength,i=mesh.indices.byteLength+(mesh.shell?.byteLength??0)
    if(Math.max(v,i)>capacity)throw Error(mesh.name+' exceeds graphics buffer capacity')
    let page=pages.at(-1)
    if(!page||page.vertSize+v>capacity||page.indexSize+i>capacity){
      page={items:[],vertSize:0,indexSize:0}
      pages.push(page)
    }
    page.items.push(mesh)
    page.vertSize+=v
    page.indexSize+=i
  }
  return pages
}
export type Shape = [number,number,number]
export type Surface = [number,number?,number?,number?,number?,number?] // sRGB, type, roughness, metal, light, AO
export const up:Shape=[0,1,0]
export const xyz=(v:XYZ):Shape=>[v.x,v.y,v.z]
const VERTEX_BYTES=32
export function meshData(name:string,vertices:Uint8Array,indices:Uint32Array):MeshData{
  const f=new Float32Array(vertices.buffer,vertices.byteOffset,vertices.byteLength/4)
  if(!f.length)return {name,vertices,indices,bounds:new Sphere(new Vector3(), -1)}
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity
  for(let i=0;i<f.length;i+=8){
    const x=f[i],y=f[i+1],z=f[i+2]
    if(x<minX)minX=x;if(x>maxX)maxX=x
    if(y<minY)minY=y;if(y>maxY)maxY=y
    if(z<minZ)minZ=z;if(z>maxZ)maxZ=z
  }
  const dx=maxX-minX,dy=maxY-minY,dz=maxZ-minZ
  const bounds=new Sphere(new Vector3((minX+maxX)*.5,(minY+maxY)*.5,(minZ+maxZ)*.5),Math.sqrt(dx*dx+dy*dy+dz*dz)*.5)
  return {name,vertices,indices,bounds}
}

declare global {interface Window { KASANE_MESH?:string, KASANE_MESH_LEN?:number }}
const b122Illegal=[0,10,13,34,60,92]
function decodeMesh(source:string){
  const bytes=Uint8Array as typeof Uint8Array&{fromBase64?:(s:string)=>Uint8Array<ArrayBuffer>}
  if(bytes.fromBase64)return bytes.fromBase64(source)
  // Older browsers can decode in aligned blocks without allocating a
  // temporary array of millions of boxed characters.
  const output=new Uint8Array(source.length/4*3-(source.endsWith('==')?2:source.endsWith('=')?1:0))
  const block=65536
  for(let start=0;start<source.length;start+=block){
    const piece=atob(source.slice(start,start+block))
    for(let i=0;i<piece.length;i++)output[start*3/4+i]=piece.charCodeAt(i)
  }
  return output
}
declare const __KASANE_PARTS__:string[]
declare const __KASANE_BYTES__:number
export function compressedLibrary(progress?:(p:number)=>void){
  if(window.KASANE_MESH){
    const encoded=window.KASANE_MESH,totalBytes=window.KASANE_MESH_LEN
    delete window.KASANE_MESH
    delete window.KASANE_MESH_LEN
    if(totalBytes!==undefined){
      let i=0,o=0,cur=0,bits=0
      return new ReadableStream<Uint8Array<ArrayBuffer>>({
        pull(controller){
          if(i>=encoded.length||o>=totalBytes){controller.close();return}
          const end=Math.min(i+1024*1024,encoded.length)
          const buf=new Uint8Array(Math.min(totalBytes-o,(end-i)*2+2))
          let w=0
          for(;i<end;i++){
            const cp=encoded.charCodeAt(i)
            if(cp<0x80){
              cur=(cur<<7)|cp;bits+=7
              if(bits>=8&&o<totalBytes){bits-=8;buf[w++]=(cur>>>bits)&255;o++}
            }else if(cp<0x380){
              const v=cp-0x80
              cur=(cur<<7)|b122Illegal[v>>7];bits+=7
              if(bits>=8&&o<totalBytes){bits-=8;buf[w++]=(cur>>>bits)&255;o++}
              cur=(cur<<7)|(v&0x7f);bits+=7
              if(bits>=8&&o<totalBytes){bits-=8;buf[w++]=(cur>>>bits)&255;o++}
            }else{
              cur=(cur<<7)|b122Illegal[cp-0x380];bits+=7
              if(bits>=8&&o<totalBytes){bits-=8;buf[w++]=(cur>>>bits)&255;o++}
            }
          }
          controller.enqueue(w===buf.length?buf:buf.subarray(0,w))
          progress?.(o/totalBytes)
        }
      })
    }
    let i=0
    return new ReadableStream<Uint8Array<ArrayBuffer>>({
      pull(controller){
        if(i===encoded.length){controller.close();return}
        const j=Math.min(i+1024*1024,encoded.length)
        controller.enqueue(decodeMesh(encoded.slice(i,j)))
        i=j
        progress?.(i/encoded.length)
      }
    })
  }
  const paths=typeof __KASANE_PARTS__==='undefined'?['./kasane.mesh']:__KASANE_PARTS__
  const abort=new AbortController()
  let loaded=0,total=typeof __KASANE_BYTES__==='undefined'?0:__KASANE_BYTES__
  let next=0
  let current:ReadableStreamDefaultReader<Uint8Array<ArrayBuffer>>|undefined
  const pending:Promise<Response|null>[]=[]
  // Prefetch at most two slices ahead. Pass through each slice in order
  // as the decoder consumes it, even on hosts without HTTP range support.
  function queue(){
    if(next<paths.length)pending.push(fetch(paths[next++],{signal:abort.signal}).catch(()=>null))
  }
  return new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(){queue();queue();queue()},
    async pull(controller){
      if(!current){
        if(!pending.length){controller.close();return}
        const response=await pending.shift()
        if(!response?.ok||!response.body){
          abort.abort()
          throw Error('Could not load the model library. Check the site files and reload.')
        }
        if(!total)total=Number(response.headers.get('content-length'))
        current=response.body.getReader()
      }
      const part=await current.read()
      if(!part.done){
        loaded+=part.value.byteLength
        if(total)progress?.(Math.min(1,loaded/total))
        controller.enqueue(part.value)
        return
      }
      current.releaseLock()
      current=undefined
      queue()
    },
    cancel(){abort.abort()}
  })
}
export function library(progress?:(p:number)=>void){return loadLibrary(compressedLibrary(progress))}

export async function loadLibrary(source:ReadableStream<Uint8Array<ArrayBuffer>>){
  const names=new Map<string,MeshData>()
  await readArchive(source,({name,vertices,indices})=>{
    const bytes=vertices.length,size=indices.byteLength
    if(name.startsWith('@')){
      const target=names.get(name.slice(1))
      if(!target||size!==0||bytes<24||bytes%8!==0)throw Error('Invalid blade sweep '+name)
      target.windshield=new Float32Array(vertices.buffer,vertices.byteOffset,2)
      target.sweep=vertices.subarray(8)
    }else if(name.startsWith('#')){
      const target=names.get(name.slice(1))
      if(!target||!size||size%12||bytes)throw Error('Invalid panel index '+name)
      target.shell=indices
    }else{
      if(names.has(name))throw Error('Duplicate Blender model '+name)
      names.set(name,meshData(name,vertices,indices))
    }
  })
  return names
}

// One lookup per vertex is enough to evaluate any point on the fitted
// sweep. Offsets are local in the archive to allow single-car rebuilds.
export function bladeData(meshes:Map<string,MeshData>){
  const size=Array.from(meshes.values()).reduce((n,m)=>n+(m.sweep?.length??0),0)
  const buffer=new Uint8Array(Math.max(size,8))
  let offset=0
  for(const model of meshes.values()){
    if(!model.sweep)continue
    buffer.set(model.sweep,offset)
    const v=new Float32Array(model.vertices.buffer,model.vertices.byteOffset,model.vertices.length/4)
    for(let i=6;i<v.length;i+=8){
      if(v[i]<0||v[i+1]<2||8*(v[i]+v[i+1])>model.sweep.length)throw Error('Wiper fit '+model.name)
      v[i]+=offset/8
    }
    offset+=model.sweep.length
  }
  return buffer
}

export class Geometry {
  buffer:ArrayBuffer
  floats:Float32Array
  bytes:Uint8Array
  signed:Int16Array
  ids:Uint32Array
  n=0
  count=0
  constructor(size=2048){
    this.buffer=new ArrayBuffer(size*VERTEX_BYTES)
    this.floats=new Float32Array(this.buffer)
    this.bytes=new Uint8Array(this.buffer)
    this.signed=new Int16Array(this.buffer)
    this.ids=new Uint32Array(size*4)
  }
  vertex(p:Shape,n:Shape,m:Surface,u=0,v=0){
    return this.vertexXYZ(p[0],p[1],p[2],n[0],n[1],n[2],m,u,v)
  }
  vertexXYZ(px:number,py:number,pz:number,nx0:number,ny0:number,nz0:number,m:Surface,u=0,v=0){
    const i=this.n++
    if(i*VERTEX_BYTES>=this.buffer.byteLength){
      this.buffer=new ArrayBuffer(this.buffer.byteLength*2)
      new Uint8Array(this.buffer).set(this.bytes)
      this.bytes=new Uint8Array(this.buffer);this.floats=new Float32Array(this.buffer);this.signed=new Int16Array(this.buffer)
    }
    const f=i*8,b=i*VERTEX_BYTES
    this.floats[f]=px;this.floats[f+1]=py;this.floats[f+2]=pz
    const unit=32767/(Math.abs(nx0)+Math.abs(ny0)+Math.abs(nz0)||1)
    const nx=nx0*unit,ny=ny0*unit
    this.signed[f*2+6]=Math.round(nz0>=0?nx:(32767-Math.abs(ny))*(nx<0?-1:1))
    this.signed[f*2+7]=Math.round(nz0>=0?ny:(32767-Math.abs(nx))*(ny<0?-1:1))
    const col=m[0]
    this.bytes[b+16]=col>>16;this.bytes[b+17]=col>>8;this.bytes[b+18]=col;this.bytes[b+19]=m[1]??0
    this.bytes[b+20]=(m[2]??.72)*255;this.bytes[b+21]=(m[3]??0)*255;this.bytes[b+22]=(m[5]??1)*255
    this.bytes[b+23]=(m[4]??0)*50;this.floats[f+6]=u;this.floats[f+7]=v
    return i
  }
  tri(a:number,b:number,c:number){
    if(this.count+3>this.ids.length){const t=new Uint32Array(this.ids.length*2);t.set(this.ids);this.ids=t}
    this.ids[this.count++]=a;this.ids[this.count++]=b;this.ids[this.count++]=c
  }
  face(a:number,b:number,c:number,d:number){this.tri(a,b,c);this.tri(a,c,d)}
  quad(a:Shape,b:Shape,c:Shape,d:Shape,n:Shape,m:Surface,x=0,y=0,x2=1,y2=1){
    this.face(this.vertex(a,n,m,x,y),this.vertex(b,n,m,x2,y),this.vertex(c,n,m,x2,y2),this.vertex(d,n,m,x,y2))
  }
  label(a:Shape,b:Shape,c:Shape,d:Shape,n:Shape,tile:number,emit=0){
    const x=tile%8/8,y=Math.floor(tile/8)/16
    this.quad(a,b,c,d,n,[0xffffff,14,.58,.12,emit],x+.0007,y+.0007,x+.1243,y+.0618)
  }
  box(center:Shape,width:number,height:number,depth:number,m:Surface,yaw=0){
    const [x,y,z]=center,s=Math.sin(yaw),c=Math.cos(yaw)
    const p=(i:number,j:number,k:number):Shape=>[x+(i*width*c+k*depth*s)*.5,y+j*height*.5,z+(k*depth*c-i*width*s)*.5]
    for(const d of [-1,1]){
      this.quad(p(-1,1,d),p(1,1,d),p(1,-1,d),p(-1,-1,d),[s*d,0,c*d],m)
      this.quad(p(d,1,-1),p(d,1,1),p(d,-1,1),p(d,-1,-1),[c*d,0,-s*d],m)
      this.quad(p(-1,d,-1),p(1,d,-1),p(1,d,1),p(-1,d,1),[0,d,0],m)
    }
  }
  tube(a:Shape,b:Shape,r:number,m:Surface,sides=6,top=r){
    const dir=new Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    const x=dir.clone().cross(Math.abs(dir.y)>.99?new Vector3(0,0,1):new Vector3(0,1,0)).normalize(),y=dir.clone().cross(x)
    const base=this.n
    for(let i=0;i<sides;i++){
      const t=i*2*Math.PI/sides
      const n=x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y,Math.sin(t))
      this.vertex([a[0]+r*n.x,a[1]+r*n.y,a[2]+r*n.z],xyz(n),m)
      this.vertex([b[0]+top*n.x,b[1]+top*n.y,b[2]+top*n.z],xyz(n),m)
      const k=base+i*2,l=base+(i+1)%sides*2
      this.face(k,l,l+1,k+1)
    }
  }
  append(shape:BufferGeometry,m:Surface,matrix:Matrix4){
    shape.applyMatrix4(matrix)
    const {position,normal,uv}=shape.attributes,base=this.n
    for(let i=0;i<position.count;i++){
      this.vertex([position.getX(i),position.getY(i),position.getZ(i)],[normal.getX(i),normal.getY(i),normal.getZ(i)],m,uv?.getX(i),uv?.getY(i))
    }
    if(shape.index){
      const ids=shape.index.array
      for(let i=0;i<ids.length;i+=3)this.tri(base+ids[i],base+ids[i+1],base+ids[i+2])
    }else for(let i=0;i<position.count;i+=3)this.tri(base+i,base+i+1,base+i+2)
    shape.dispose()
  }
  mesh(name:string){
    return meshData(name,this.bytes.slice(0,this.n*VERTEX_BYTES),this.ids.slice(0,this.count))
  }
}
export const white:Shape=[1,1,1]
export type Flags=[number,number,number,number]
export const normal:Flags=[0,0,0,0]
export interface Instance{
  deck?:import('./park-sight').DeckBounds
  detail?:1|2
  event?:boolean
  batch?:unknown
  mesh:string, matrix:Matrix4, tint:Shape, data:Flags, sphere:Sphere,
  min:number, max:number, cast:boolean, reflect:boolean
}
const pos=new Vector3(),rotation=new Quaternion(),euler=new Euler(),size=new Vector3()
export function transform(x:number,y:number,z:number,yaw=0,scale:number|Shape=1,pitch=0,roll=0){
  pos.set(x,y,z)
  rotation.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'))
  if(typeof scale==='number')size.setScalar(scale)
  else size.set(...scale)
  return new Matrix4().compose(pos,rotation,size)
}
export class World {
  objects:Instance[]=[]
  heights?:Float32Array
  relief?:Relief
  ground?:(x:number,z:number)=>{y:number,dx:number,dz:number}|undefined
  // Compact roots for the crowns batched with the surrounding hillside.
  distantTrees:number[]=[]
  lights: {pos:Shape,color:Shape,range:number,down?:boolean}[]=[]
  constructor(public meshes:Map<string,MeshData>,public horizon=new Float32Array(1536*1536).fill(-80)){}
  add(mesh:string,matrix:Matrix4,max=450,tint:Shape=white,data:Flags=normal,cast=true,min=0,reflect=true){
    const model=this.meshes.get(mesh)
    if(!model)throw Error('Missing scenery model '+mesh)
    if(mesh==='drink'){
      const m=matrix.elements,x=m[12],z=m[14]
      data=[0,((Math.round((x+z)*.798)%3)+3)%3,0,0]
      this.light([x+.82*m[8],m[13]+1.42,z+.82*m[10]],[.092,.142,.186],2.68)
    }
    const obj:Instance={mesh,matrix,tint,data,max,min,cast,reflect,sphere:model.bounds.clone().applyMatrix4(matrix)}
    this.objects.push(obj)
    return obj
  }
  define(name:string,geo:Geometry){
    if(this.meshes.has(name))throw Error('Duplicate model name '+name)
    this.meshes.set(name,geo.mesh(name))
  }
  register(name:string,geo:Geometry,max=10000,cast=true,reflect=true){
    if(!geo.n)return
    this.define(name,geo)
    return this.add(name,new Matrix4(),max,white,normal,cast,0,reflect)
  }
  light(p:Shape,color:Shape=[1,.56,.206],range=13,down=false){this.lights.push({pos:p,color,range,down})}
}
