import Builder from './assemble.worker?worker&inline'
import {Sphere,Vector3} from 'three'
import {World} from './mesh'
import {plumes} from './onsen'
import {elevationGrid} from './height-grid'
import type {Request,Response,District,Survey,LoadStage,WaterBytes} from './survey'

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

export async function region(source:Request['source'],water:Request['water']|Promise<Request['water']>,stage:LoadStage):Promise<Region>{
  if(import.meta.env.DEV&&new URLSearchParams(location.search).has('inspect')){
    const {assemble}=await import('./survey')
    return await assemble({source,water:await water},stage)
  }
  const worker=new Builder()
  try{
    const waterInput=await water
    const result=await new Promise<District>((resolve,reject)=>{
      worker.onerror=e=>reject(Error(e.message||'Could not start the map worker.'))
      worker.onmessageerror=()=>reject(Error('Could not receive the road network.'))
      worker.onmessage=({data}:MessageEvent<Response>)=>{
        if('failure' in data)reject(Error(data.failure))
        else if('phase' in data)stage(data.phase)
        else resolve(data.district)
      }
      worker.postMessage({source,water:waterInput},[source,waterInput instanceof Uint8Array?waterInput.buffer:waterInput])
    })
    return restore(result)
  }finally{
    worker.terminate()
  }
}
