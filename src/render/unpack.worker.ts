import {base122Stream,base64Stream,readArchive,urlStream} from './unpack'
import type {LibrarySource} from './mesh'

export type WaterSource =
  | {kind:'url',url:string}
  | {kind:'bytes',data:ArrayBuffer}

export type UnpackedMesh = {
  name:string
  vertices:Uint8Array<ArrayBuffer>
  indices:Uint32Array<ArrayBuffer>
  bounds:[number,number,number,number]
  sweep?:Uint8Array<ArrayBuffer>
  windshield?:Float32Array<ArrayBuffer>
  shell?:Uint32Array<ArrayBuffer>
}

export type UnpackRequest = {
  source:LibrarySource
  water:WaterSource
  port:MessagePort
}

export type UnpackPayload =
  | {entries:UnpackedMesh[],water:Uint8Array<ArrayBuffer>}
  | {failure:string}

const WATER_BYTES=2048*2048*4

const host=self as unknown as {
  onmessage:(e:MessageEvent<UnpackRequest>)=>void
  postMessage:(value:{progress:number}|{done:true}|{failure:string})=>void
}

function sphereOf(vertices:Uint8Array):[number,number,number,number]{
  const f=new Float32Array(vertices.buffer,vertices.byteOffset,vertices.byteLength>>>2)
  if(!f.length)return [0,0,0,-1]
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity
  for(let i=0;i<f.length;i+=8){
    const x=f[i],y=f[i+1],z=f[i+2]
    if(x<minX)minX=x;if(x>maxX)maxX=x
    if(y<minY)minY=y;if(y>maxY)maxY=y
    if(z<minZ)minZ=z;if(z>maxZ)maxZ=z
  }
  const dx=maxX-minX,dy=maxY-minY,dz=maxZ-minZ
  return [(minX+maxX)*.5,(minY+maxY)*.5,(minZ+maxZ)*.5,Math.sqrt(dx*dx+dy*dy+dz*dz)*.5]
}

async function resolveWater(water:WaterSource):Promise<Uint8Array<ArrayBuffer>>{
  let stream:ReadableStream<Uint8Array<ArrayBuffer>>
  if(water.kind==='url'){
    const r=await fetch(water.url)
    if(!r.ok||!r.body)throw Error('Could not load the shoreline data.')
    stream=r.body as ReadableStream<Uint8Array<ArrayBuffer>>
  }else{
    stream=new Blob([water.data]).stream() as ReadableStream<Uint8Array<ArrayBuffer>>
  }
  const bytes=await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).bytes()
  if(bytes.length!==WATER_BYTES)throw Error('The shoreline data is damaged.')
  return bytes
}

host.onmessage=async ({data:{source,water,port}})=>{
  try{
    let lastPct=-1
    const onProgress=(p:number)=>{
      const pct=Math.floor(p*100)
      if(pct!==lastPct){lastPct=pct;host.postMessage({progress:p})}
    }
    const stream=source.kind==='b122'
      ? base122Stream(source.encoded,source.totalBytes,onProgress)
      : source.kind==='b64'
        ? base64Stream(source.encoded,onProgress)
        : urlStream(source.urls,source.total,onProgress)

    const map=new Map<string,UnpackedMesh>()
    const entries:UnpackedMesh[]=[]
    const [,waterBytes]=await Promise.all([
      readArchive(stream,({name,vertices,indices})=>{
        const bytes=vertices.length,size=indices.byteLength
        if(name.startsWith('@')){
          const target=map.get(name.slice(1))
          if(!target||size!==0||bytes<24||bytes%8!==0)throw Error('Invalid blade sweep '+name)
          target.windshield=new Float32Array(vertices.buffer,vertices.byteOffset,2)
          target.sweep=vertices.subarray(8)
        }else if(name.startsWith('#')){
          const target=map.get(name.slice(1))
          if(!target||!size||size%12||bytes)throw Error('Invalid panel index '+name)
          target.shell=indices
        }else{
          if(map.has(name))throw Error('Duplicate Blender model '+name)
          const item:UnpackedMesh={name,vertices,indices,bounds:sphereOf(vertices)}
          map.set(name,item)
          entries.push(item)
        }
      }),
      resolveWater(water)
    ])

    const buffers=new Set<ArrayBuffer>()
    const add=(v?:ArrayBufferView)=>{if(v?.buffer instanceof ArrayBuffer)buffers.add(v.buffer)}
    for(const m of entries){add(m.vertices);add(m.indices);add(m.sweep);add(m.windshield);add(m.shell)}
    add(waterBytes)
    port.postMessage({entries,water:waterBytes} satisfies UnpackPayload,Array.from(buffers))
    host.postMessage({done:true})
  }catch(error){
    const failure=error instanceof Error?error.message:String(error)
    port.postMessage({failure} satisfies UnpackPayload)
    host.postMessage({failure})
  }
}
