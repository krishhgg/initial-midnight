import Builder from './assemble.worker?worker&inline'
import Unpacker from './unpack.worker?worker&inline'
import {Sphere,Vector3} from 'three'
import {compressedLibrary,World,type LibrarySource} from './mesh'
import {plumes} from './onsen'
import {elevationGrid} from './height-grid'
import type {Response,District,Survey,LoadStage,WaterBytes} from './survey'
import type {UnpackRequest,WaterSource} from './unpack.worker'
import type {WorkerMessage} from './assemble.worker'

export interface Region {
  world:World
  water:WaterBytes
  survey?:Survey
}
function restore(site:District):Region{
  const {meshes,lights,horizon,relief,heights,vents,water,survey}=site
  // Structured cloning preserves typed arrays but drops class prototypes.
  for(const m of meshes.values()){
    const {x,y,z}=m.bounds.center
    m.bounds=new Sphere(new Vector3(x,y,z),m.bounds.radius)
  }
  const world=new World(meshes,horizon)
  world.relief={...relief,raw:heights}
  world.ground=elevationGrid(heights).sample
  world.lights=lights
  plumes.splice(0,plumes.length,...vents)
  return {world,water,survey}
}

export async function region(source:LibrarySource,chartUrl:string,stage:LoadStage,progress?:(p:number)=>void):Promise<Region>{
  if(import.meta.env.DEV&&new URLSearchParams(location.search).has('inspect')){
    const {assemble}=await import('./survey')
    const r=await fetch(chartUrl)
    if(!r.ok||!r.body)throw Error('Could not load the shoreline data.')
    return await assemble({source:compressedLibrary(progress,source),water:r.body as ReadableStream<Uint8Array<ArrayBuffer>>},stage)
  }
  const cores=typeof navigator!=='undefined'&&navigator.hardwareConcurrency?navigator.hardwareConcurrency:4
  const lanes=Math.min(4,Math.max(1,Math.floor(cores/2)))
  const unpacker=new Unpacker()
  const worker=new Builder()
  const helpers:Worker[]=[]
  try{
    const libChannel=new MessageChannel()
    const stripePorts:MessagePort[]=[]
    for(let lane=1;lane<lanes;lane++){
      const ch=new MessageChannel()
      const h=new Builder()
      helpers.push(h)
      stripePorts.push(ch.port2)
      h.onmessage=({data}:{data:{done?:true,failure?:string}})=>{if(data.done||data.failure)h.terminate()}
      h.postMessage({kind:'stripe',lane,lanes,port:ch.port1} satisfies WorkerMessage,[ch.port1])
    }
    let fail!: (error:Error)=>void
    const result=new Promise<District>((resolve,reject)=>{
      fail=reject
      worker.onerror=e=>reject(Error(e.message||'Could not start the map worker.'))
      worker.onmessageerror=()=>reject(Error('Could not receive the road network.'))
      worker.onmessage=({data}:MessageEvent<Response>)=>{
        if('failure' in data)reject(Error(data.failure))
        else if('phase' in data)stage(data.phase)
        else resolve(data.district)
      }
      worker.postMessage(
        {kind:'build',lanes,libraryPort:libChannel.port2,stripePorts} satisfies WorkerMessage,
        [libChannel.port2,...stripePorts]
      )
    })
    for(const h of helpers)h.onerror=e=>fail(Error(e.message||'Could not compute terrain heights.'))
    unpacker.onerror=e=>fail(Error(e.message||'Could not unpack the model library.'))
    unpacker.onmessage=({data}:{data:{progress?:number,done?:true,failure?:string}})=>{
      if(data.progress!==undefined)progress?.(data.progress)
      else if(data.done||data.failure)unpacker.terminate()
    }
    let water:WaterSource
    const transferables:Transferable[]=[libChannel.port1]
    if(chartUrl.startsWith('blob:')||chartUrl.startsWith('data:')){
      const r=await fetch(chartUrl)
      if(!r.ok)throw Error('Could not load the shoreline data.')
      const buf=await r.arrayBuffer()
      water={kind:'bytes',data:buf}
      transferables.push(buf)
    }else{
      water={kind:'url',url:new URL(chartUrl,location.href).href}
    }
    unpacker.postMessage({source,water,port:libChannel.port1} satisfies UnpackRequest,transferables)
    return restore(await result)
  }finally{
    unpacker.terminate()
    worker.terminate()
    for(const h of helpers)h.terminate()
  }
}
