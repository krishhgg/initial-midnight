import type { Car } from '../sim/cars'
import type { MeshData } from './mesh'

// A car's outer panels are still large enough to see reflected street lamps
// long after the driver, seats and switches have shrunk to a few pixels.
// Pair the original shell with the simplified interior for that interval.
export const insideBody=(kind:number)=>kind===37||kind===150||
  kind>=100&&kind<=102||kind>=214&&kind<=228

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
