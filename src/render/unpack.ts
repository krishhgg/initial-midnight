// Each vertex in a release file is split into eight words and each word
// into four byte planes. Reconstruct the exact WebGPU layout, including
// the low bits of floating point coordinates and signed zeros.
export function verticesFromLayers(source:Uint8Array,output:Uint32Array){
  const count=output.length>>>3
  const c1=count,c2=count*2,c3=count*3,c4=count*4,end=output.length
  for(let lane=0;lane<8;lane++){
    let prev=0,k=lane*c4
    if(lane>=3&&lane<=5){
      for(let i=lane;i<end;i+=8,k++){
        prev^=source[k]|(source[k+c1]<<8)|(source[k+c2]<<16)|(source[k+c3]<<24)
        output[i]=prev
      }
    }else{
      for(let i=lane;i<end;i+=8,k++){
        const v=source[k]|(source[k+c1]<<8)|(source[k+c2]<<16)|(source[k+c3]<<24)
        prev=(prev+((v>>>1)^-(v&1)))|0
        output[i]=prev
      }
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

const b122Illegal=[0,10,13,34,60,92]
function decodeBase64(source:string){
  const bytes=Uint8Array as typeof Uint8Array&{fromBase64?:(s:string)=>Uint8Array<ArrayBuffer>}
  if(bytes.fromBase64)return bytes.fromBase64(source)
  const output=new Uint8Array(source.length/4*3-(source.endsWith('==')?2:source.endsWith('=')?1:0))
  const block=65536
  for(let start=0;start<source.length;start+=block){
    const piece=atob(source.slice(start,start+block))
    for(let i=0;i<piece.length;i++)output[start*3/4+i]=piece.charCodeAt(i)
  }
  return output
}

export function base122Stream(encoded:string,totalBytes:number,progress?:(p:number)=>void){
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

export function base64Stream(encoded:string,progress?:(p:number)=>void){
  let i=0
  return new ReadableStream<Uint8Array<ArrayBuffer>>({
    pull(controller){
      if(i===encoded.length){controller.close();return}
      const j=Math.min(i+1024*1024,encoded.length)
      controller.enqueue(decodeBase64(encoded.slice(i,j)))
      i=j
      progress?.(i/encoded.length)
    }
  })
}

export function urlStream(paths:string[],total=0,progress?:(p:number)=>void){
  const abort=new AbortController()
  let loaded=0,next=0
  let current:ReadableStreamDefaultReader<Uint8Array<ArrayBuffer>>|undefined
  const pending:Promise<Response|null>[]=[]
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
