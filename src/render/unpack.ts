// Each vertex in a release file is split into eight words and each word
// into four byte planes. Reconstruct the exact WebGPU layout, including
// the low bits of floating point coordinates and signed zeros.
export function verticesFromLayers(source:Uint8Array,output:Uint32Array){
  const count=output.length/8
  for(let lane=0;lane<8;lane++){
    let prev=0,k=lane*4*count
    const xored=lane>=3&&lane<=5
    for(let i=lane;i<output.length;i+=8,k++){
      const v=source[k]|(source[k+count]<<8)|(source[k+2*count]<<16)|(source[k+3*count]<<24)
      const step=(v>>>1)^-(v&1)
      prev=xored?prev^v:(prev+step)|0
      output[i]=prev
    }
  }
}

export function indicesFromLayers(source:Uint8Array,output:Uint32Array){
  // Blender's exporter numbers vertices in the order the faces first
  // reference them. The next unused index is a strong predictor.
  const n=output.length
  let next=0
  for(let i=0;i<n;i++){
    const v=source[i]|(source[i+n]<<8)|(source[i+2*n]<<16)|(source[i+3*n]<<24)
    const index=(next+((v>>>1)^-(v&1)))>>>0
    output[i]=index
    if(index>=next)next=index+1
  }
}

// Decompress into each model's final arrays. A single scratch block serves
// the entire stream, so the loader never builds a second 450 MB archive.
export interface Block {
  name:string
  vertices:Uint8Array<ArrayBuffer>
  indices:Uint32Array<ArrayBuffer>
}

export async function readArchive(source:ReadableStream<Uint8Array<ArrayBuffer>>,accept:(entry:Block)=>void){
  const input=source.pipeThrough(new DecompressionStream('gzip')).getReader()
  const decoder=new TextDecoder()
  let buffer:Uint8Array=new Uint8Array(0)
  let pos=0
  const header=new Uint8Array(40)
  const view=new DataView(header.buffer)
  let scratch=new Uint8Array(0)
  async function fill(data:Uint8Array,length=data.length){
    let p=0
    while(p<length){
      if(pos===buffer.length){
        const part=await input.read()
        if(part.done)throw Error('The model library ended early.')
        buffer=part.value
        pos=0
      }
      const size=Math.min(length-p,buffer.length-pos)
      data.set(buffer.subarray(pos,pos+size),p)
      p+=size
      pos+=size
    }
  }
  try{
    await fill(header,8)
    const id=view.getUint32(0),n=view.getUint32(4,true)
    const layered=id===0x4b534d33
    if((!layered&&id!==0x4b534d32)||n<1||n>65535)throw Error('The model library is damaged.')
    for(let i=0;i<n;i++){
      await fill(header)
      const name=decoder.decode(header.subarray(0,32)).split('\0')[0]
      const bytes=view.getUint32(32,true),size=view.getUint32(36,true)
      const blade=name.startsWith('@')
      if(!name||bytes%(blade?8:32)||size%12||Math.max(bytes,size)>96*1024*1024)throw Error('Invalid model record '+i)
      const vertices=new Uint8Array(bytes),indices=new Uint32Array(size>>>2)
      if(layered&&!blade){
        if(scratch.length<Math.max(bytes,size))scratch=new Uint8Array(Math.max(bytes,size))
        await fill(scratch,bytes)
        verticesFromLayers(scratch,new Uint32Array(vertices.buffer))
        await fill(scratch,size)
        indicesFromLayers(scratch,indices)
      }else{
        await fill(vertices)
        await fill(new Uint8Array(indices.buffer))
      }
      accept({name,vertices,indices})
    }
    if(pos!==buffer.length||!(await input.read()).done)throw Error('Extra data in model library.')
  }catch(error){
    await input.cancel().catch(()=>{})
    throw error
  }finally{
    input.releaseLock()
  }
}
