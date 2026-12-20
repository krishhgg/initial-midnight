import {gzipSync,gunzipSync} from 'node:zlib'
import {verticesFromLayers,indicesFromLayers} from '../src/render/unpack'

// Preserve the Blender archive for model editing. Only production builds
// transpose the attributes and encode the reversible predictors.
export function vertexLayers(input:Uint32Array,bytes:Uint8Array){
  const n=input.length/8
  for(let lane=0;lane<8;lane++){
    let prev=0,k=lane*n*4
    const xored=lane>=3&&lane<=5
    for(let i=lane;i<input.length;i+=8,k++){
      const x=input[i],diff=x-prev
      const v=xored?x^prev:diff<<1^diff>>31
      bytes[k]=v;bytes[k+n]=v>>>8;bytes[k+2*n]=v>>>16;bytes[k+3*n]=v>>>24
      prev=x
    }
  }
}
export function indexLayers(input:Uint32Array,bytes:Uint8Array){
  const n=input.length
  let next=0
  for(let i=0;i<n;i++){
    const x=input[i],diff=x-next,v=diff<<1^diff>>31
    bytes[i]=v;bytes[i+n]=v>>>8;bytes[i+2*n]=v>>>16;bytes[i+3*n]=v>>>24
    if(x>=next)next=x+1
  }
}

export function compressLibrary(source:Uint8Array){
  const raw=gunzipSync(source)
  if(raw.toString('ascii',0,4)!=='KSM2')throw Error('Expected a Blender KSM2 model library')
  raw.write('KSM3')
  const total=raw.readUInt32LE(4)
  let cursor=8,scratch=Buffer.alloc(0),roundTrip=Buffer.alloc(0)
  function transform(length:number,encode:typeof vertexLayers,decode:typeof verticesFromLayers){
    if(!length)return
    if(cursor+length>raw.length)throw Error('Incomplete mesh')
    const input=raw.subarray(cursor,cursor+length)
    if(scratch.length<length){
      scratch=Buffer.allocUnsafe(length)
      roundTrip=Buffer.allocUnsafe(length)
    }
    const words=new Uint32Array(input.buffer,input.byteOffset,length/4)
    const check=new Uint32Array(roundTrip.buffer,roundTrip.byteOffset,length/4)
    encode(words,scratch)
    decode(scratch,check)
    if(!input.equals(roundTrip.subarray(0,length)))throw Error('Mesh verification failed at byte '+cursor)
    input.set(scratch.subarray(0,length))
    cursor+=length
  }
  for(let j=0;j<total;j++){
    const keys=raw[cursor]===64
    const bytes=raw.readUInt32LE(cursor+32)
    const size=raw.readUInt32LE(cursor+36)
    cursor+=40
    if(keys){cursor+=bytes+size;continue}
    if(bytes%32||size%12)throw Error('Invalid mesh record '+j)
    transform(bytes,vertexLayers,verticesFromLayers)
    transform(size,indexLayers,indicesFromLayers)
  }
  if(cursor!==raw.length)throw Error('Incorrect mesh archive length')
  return gzipSync(raw,{level:9,memLevel:9})
}
