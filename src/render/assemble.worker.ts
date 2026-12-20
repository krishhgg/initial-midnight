import {assemble,finish,transfer,type Request,type Response} from './survey'

const host=self as unknown as {
  onmessage:(e:MessageEvent<Request>)=>void
  postMessage:(value:Response,transfer?:Transferable[])=>void
}

host.onmessage=async ({data})=>{
  try{
    const {world,water}=await assemble(data,phase=>host.postMessage({phase}))
    host.postMessage({phase:'Tracing light and shadows'})
    const district=finish(world,water)
    host.postMessage({district},transfer(district))
  }catch(error){
    host.postMessage({failure:error instanceof Error?error.message:String(error)})
  }
}
