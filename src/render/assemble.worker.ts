import {Sphere,Vector3} from 'three'
import type {MeshData} from './mesh'
import {elevationStripe,stitchElevations} from './terrain'
import {assemble,assembleFrom,finish,transfer,type Request,type Response} from './survey'
import type {UnpackPayload} from './unpack.worker'

export type WorkerMessage =
  | Request
  | {kind:'stripe',lane:number,lanes:number,port:MessagePort}
  | {kind:'build',lanes:number,libraryPort:MessagePort,stripePorts:MessagePort[]}

type StripePayload = {lane:number,data:Float32Array<ArrayBuffer>} | {failure:string}

const host=self as unknown as {
  onmessage:(e:MessageEvent<WorkerMessage>)=>void
  postMessage:(value:Response|{done:true},transfer?:Transferable[])=>void
}

function receive<T>(port:MessagePort){
  return new Promise<T>((resolve,reject)=>{
    port.onmessage=({data})=>{port.close();resolve(data as T)}
    port.onmessageerror=()=>{port.close();reject(Error('Worker transfer failed.'))}
  })
}

host.onmessage=async ({data})=>{
  try{
    if('kind' in data&&data.kind==='stripe'){
      try{
        const band=elevationStripe(data.lane,data.lanes) as Float32Array<ArrayBuffer>
        data.port.postMessage({lane:data.lane,data:band} satisfies StripePayload,[band.buffer])
        host.postMessage({done:true})
      }catch(error){
        const failure=error instanceof Error?error.message:String(error)
        data.port.postMessage({failure} satisfies StripePayload)
        host.postMessage({failure})
      }
      return
    }
    if('kind' in data&&data.kind==='build'){
      const libPromise=receive<UnpackPayload>(data.libraryPort)
      const stripePromises=data.stripePorts.map(p=>receive<StripePayload>(p))
      const stripes=new Array<Float32Array>(data.lanes)
      stripes[0]=elevationStripe(0,data.lanes)
      const [libData,otherStripes]=await Promise.all([libPromise,Promise.all(stripePromises)])
      if('failure' in libData)throw Error(libData.failure)
      for(const s of otherStripes){
        if('failure' in s)throw Error(s.failure)
        stripes[s.lane]=s.data
      }
      const heights=data.lanes>1?stitchElevations(stripes,data.lanes):stripes[0]
      const library=new Map<string,MeshData>()
      for(const e of libData.entries){
        const b=e.bounds
        library.set(e.name,{
          name:e.name,vertices:e.vertices,indices:e.indices,
          bounds:new Sphere(new Vector3(b[0],b[1],b[2]),b[3]),
          sweep:e.sweep,windshield:e.windshield,shell:e.shell
        })
      }
      const {world,water}=assembleFrom(library,libData.water,phase=>host.postMessage({phase}),heights)
      host.postMessage({phase:'Tracing light and shadows'})
      const district=finish(world,water)
      host.postMessage({district},transfer(district))
      return
    }
    const {world,water}=await assemble(data,phase=>host.postMessage({phase}))
    host.postMessage({phase:'Tracing light and shadows'})
    const district=finish(world,water)
    host.postMessage({district},transfer(district))
  }catch(error){
    host.postMessage({failure:error instanceof Error?error.message:String(error)})
  }
}
