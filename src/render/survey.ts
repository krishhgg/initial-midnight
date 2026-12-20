import {loadLibrary,World,type MeshData,type Shape} from './mesh'
import {StreetOcclusion} from './occlusion'
import {Flock,type BirdData} from './birds'
import {makeField} from './skylight'
import {skyline} from './cityglass'
import {plumes} from './onsen'
import {terrain} from './terrain'
import {streets} from './streets'
import {place} from './place'
import {moor,sheet} from './soundings'
import {Neighborhood} from './visibility'
import {packScenery,type PackedScenery} from './scenery'

export type WaterBytes=Uint8Array<ArrayBuffer>
export type Request={
  source:ReadableStream<Uint8Array<ArrayBuffer>>
  water:WaterBytes|ReadableStream<Uint8Array<ArrayBuffer>>
}
export interface Survey {
  placement:PackedScenery
  blocks:StreetOcclusion['blocks']
  birds:BirdData
  field:Uint16Array<ArrayBuffer>
  glass:Float32Array<ArrayBuffer>
}
export interface District {
  survey:Survey
  meshes:World['meshes']
  lights:World['lights']
  relief:{stride:number,x0:number,z0:number,step:number}
  heights:NonNullable<World['heights']>
  horizon:World['horizon']
  vents:Shape[]
  water:WaterBytes
}
export type Response={phase:string}|{failure:string}|{district:District}
export type LoadStage=(name:string)=>void

async function resolveWater(water:Request['water']):Promise<WaterBytes>{
  if(water instanceof Uint8Array)return water
  const bytes=await new Response(water.pipeThrough(new DecompressionStream('gzip'))).bytes()
  if(bytes.length!==sheet*sheet*4)throw Error('The shoreline data is damaged.')
  return bytes
}

export function assembleFrom(library:Map<string,MeshData>,water:WaterBytes,stage:LoadStage,heights?:Float32Array){
  const world=new World(library)
  stage('Building the mountain roads')
  terrain(world,heights)
  streets(world)
  stage('Opening the town')
  place(world)
  moor(world,water)
  return {world,water}
}

export async function assemble(request:Request,stage:LoadStage){
  const [library,water]=await Promise.all([loadLibrary(request.source),resolveWater(request.water)])
  return assembleFrom(library,water,stage)
}

export function finish(world:World,water:WaterBytes):District{
  const {meshes,lights,horizon,objects}=world
  const field=makeField(world)
  // Glazing assigns a reflection address to each facade before packing.
  const glass=skyline(world)
  const birds=new Flock(world,water).snapshot()
  const blocks=new StreetOcclusion(world).blocks
  const placement=packScenery(new Neighborhood(objects).clusters)
  const survey={placement,blocks,birds,field,glass}
  const {stride,x0,z0,step}=world.relief!
  return {meshes,lights,horizon,survey,water,relief:{stride,x0,z0,step},heights:world.heights!,vents:plumes}
}

export function transfer(site:District){
  // Some wiper data shares a buffer with the windscreen. Transfer that
  // buffer once, preserving the original byte offsets in both views.
  const buffers=new Set<ArrayBuffer>()
  function add(view?:ArrayBufferView){
    if(view?.buffer instanceof ArrayBuffer)buffers.add(view.buffer)
  }
  for(const m of site.meshes.values()){
    add(m.vertices);add(m.indices);add(m.sweep);add(m.windshield);add(m.shell)
  }
  for(const v of Object.values(site.survey.placement))if(ArrayBuffer.isView(v))add(v)
  add(site.heights);add(site.horizon)
  add(site.survey.field);add(site.survey.glass);add(site.water)
  return Array.from(buffers)
}
