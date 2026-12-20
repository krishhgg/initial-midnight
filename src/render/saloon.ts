import type { Car } from '../sim/cars'
import type { MeshData } from './mesh'

// A car's outer panels are still large enough to see reflected street lamps
// long after the driver, seats and switches have shrunk to a few pixels.
// Pair the original shell with the simplified interior for that interval.
export const insideBody=(kind:number)=>kind===37||kind===150||
  kind>=100&&kind<=102||kind>=214&&kind<=228

export const isPlantKind=(k:number)=>(k>=8&&k<=10)||k===23||(k>=44&&k<=54)||(k>=83&&k<=86)||k===141||(k>=174&&k<=176)
export const isCutoutKind=(k:number)=>isPlantKind(k)||k===13||k===14||k===78||k===90||k===96||k===112||k===140||k===147||k===149||k===153||k===213||k===216||k===244
export const isAnimatedKind=(k:number)=>k===13||k===36||(k>=59&&k<=62)||k===107||k===137||k===159||k===164||k===200||k===201

export function partitionOpaque(v:Uint8Array,src:Uint32Array,indices:Uint32Array,offset:number,length=src.length){
  let solid=0
  for(let j=0;j<length;j+=3){
    if(!isCutoutKind(v[src[j]*32+19])&&!isCutoutKind(v[src[j+1]*32+19])&&!isCutoutKind(v[src[j+2]*32+19]))solid+=3
  }
  if(solid===length||solid===0){
    if(length===src.length)indices.set(src,offset)
    else indices.set(src.subarray(0,length),offset)
    return solid
  }
  let s=offset,c=offset+solid
  for(let j=0;j<length;j+=3){
    const a=src[j],b=src[j+1],d=src[j+2]
    if(!isCutoutKind(v[a*32+19])&&!isCutoutKind(v[b*32+19])&&!isCutoutKind(v[d*32+19])){
      indices[s++]=a;indices[s++]=b;indices[s++]=d
    }else{
      indices[c++]=a;indices[c++]=b;indices[c++]=d
    }
  }
  return solid
}

export function divideBody(m:MeshData,indices:Uint32Array,offset:number,glassKind:number,cabin:boolean){
  const {vertices:v,indices:src}=m
  const face=(i:number)=>{
    const kind=v[src[i]*32+19]
    return kind===glassKind||kind===63||kind===121||kind===137?2:cabin&&insideBody(kind)?1:0
  }
  let glass=0,seats=0
  for(let j=0;j<src.length;j+=3){
    const set=face(j)
    if(set===2)glass+=3
    else if(set===1)seats+=3
  }
  // Keep the source order within each layer, including the glazing.
  const start=offset+src.length-glass
  const next=[offset,start-seats,start]
  for(let j=0;j<src.length;j+=3){
    const set=face(j)
    const i=next[set]
    indices[i]=src[j];indices[i+1]=src[j+1];indices[i+2]=src[j+2]
    next[set]+=3
  }
  return {glass,seats}
}

export function partitionBody(m:MeshData,indices:Uint32Array,offset:number,glassKind:number,cabin:boolean){
  const {vertices:v,indices:src}=m
  const face=(i:number)=>{
    const kind=v[src[i]*32+19]
    if(kind===glassKind||kind===63||kind===121||kind===137)return 4
    const cutout=isCutoutKind(kind)||isCutoutKind(v[src[i+1]*32+19])||isCutoutKind(v[src[i+2]*32+19])
    if(cabin&&insideBody(kind))return cutout?2:1
    return cutout?3:0
  }
  const counts=[0,0,0,0,0]
  for(let j=0;j<src.length;j+=3)counts[face(j)]+=3
  // Layout: [bodySolid][seatsSolid][seatsCutout][bodyCutout][glass]
  // Full solid is [bodySolid+seatsSolid], seats is [seatsSolid+seatsCutout].
  const next=[
    offset,
    offset+counts[0],
    offset+counts[0]+counts[1],
    offset+counts[0]+counts[1]+counts[2],
    offset+counts[0]+counts[1]+counts[2]+counts[3]
  ]
  for(let j=0;j<src.length;j+=3){
    const set=face(j)
    const i=next[set]
    indices[i]=src[j];indices[i+1]=src[j+1];indices[i+2]=src[j+2]
    next[set]+=3
  }
  return {
    glass:counts[4],
    seats:counts[1]+counts[2],
    seatsStart:offset+counts[0],
    seatsSolid:counts[1],
    solid:counts[0]+counts[1]
  }
}

const cowl:Record<string,number>={ae86:.288,fd:.315,r32:.303,evo:.255,nsx:.217,s15:.318,supra:.311}
export const hoodDepth=(car:Car)=>car.length*(.5-cowl[car.id])+.018

// In the two forward cameras the body shader cuts the shell at the
// cowl. Reject whole triangles before rasterisation. Keep triangles that
// straddle the cut for the shader, including the moving headlight covers.
export function hoodIndices(car:Car,body:MeshData,ordered:Uint32Array,solid:number){
  const coords=new Float32Array(body.vertices.buffer,body.vertices.byteOffset,body.vertices.byteLength/4)
  const end=-hoodDepth(car)+.001
  const keep=(i:number)=>{
    const a=ordered[i],b=ordered[i+1],c=ordered[i+2]
    return body.vertices[a*32+19]!==2&&
      (coords[8*a+2]<=end||coords[8*b+2]<=end||coords[8*c+2]<=end)
  }
  let total=0,size=0
  for(let i=0;i<ordered.length;i+=3)if(keep(i)){
    total+=3
    if(i<solid)size+=3
  }
  const output=new Uint32Array(total)
  for(let i=0,j=0;i<ordered.length;i+=3)if(keep(i)){
    output[j++]=ordered[i];output[j++]=ordered[i+1];output[j++]=ordered[i+2]
  }
  return {output,size,glass:total-size}
}

export function partitionHood(car:Car,body:MeshData,ordered:Uint32Array,solid:number){
  const coords=new Float32Array(body.vertices.buffer,body.vertices.byteOffset,body.vertices.byteLength/4)
  const v=body.vertices
  const end=-hoodDepth(car)+.001
  const keep=(i:number)=>{
    const a=ordered[i],b=ordered[i+1],c=ordered[i+2]
    return v[a*32+19]!==2&&
      (coords[8*a+2]<=end||coords[8*b+2]<=end||coords[8*c+2]<=end)
  }
  let opaqueSolid=0,opaqueCutout=0,glass=0
  for(let i=0;i<ordered.length;i+=3)if(keep(i)){
    if(i<solid){
      if(!isCutoutKind(v[ordered[i]*32+19])&&!isCutoutKind(v[ordered[i+1]*32+19])&&!isCutoutKind(v[ordered[i+2]*32+19]))opaqueSolid+=3
      else opaqueCutout+=3
    }else glass+=3
  }
  const output=new Uint32Array(opaqueSolid+opaqueCutout+glass)
  let s=0,c=opaqueSolid,g=opaqueSolid+opaqueCutout
  for(let i=0;i<ordered.length;i+=3)if(keep(i)){
    const a=ordered[i],b=ordered[i+1],d=ordered[i+2]
    if(i<solid){
      if(!isCutoutKind(v[a*32+19])&&!isCutoutKind(v[b*32+19])&&!isCutoutKind(v[d*32+19])){
        output[s++]=a;output[s++]=b;output[s++]=d
      }else{
        output[c++]=a;output[c++]=b;output[c++]=d
      }
    }else{
      output[g++]=a;output[g++]=b;output[g++]=d
    }
  }
  return {output,size:opaqueSolid+opaqueCutout,solid:opaqueSolid,glass}
}
