import type {SheetCache} from './sheets'
import {DeckSight} from './park-sight'
import {isAnimatedKind,isCutoutKind,partitionBody,partitionHood,partitionOpaque} from './saloon'
import {StreetOcclusion,TerrainOcclusion} from './occlusion'
import {sections,type Section} from './sections'
import {coating} from './coatings'
import { Neighborhood } from './visibility'
import { Scenery } from './scenery'
import type {Survey} from './survey'
import fleet from '../sim/fleet.json'
import { cars } from '../sim/cars'
import { Understory } from './understory'
import { treeRange } from './trees'
import { Frustum, Matrix4, Vector3, WebGPUCoordinateSystem, type Camera, type Sphere } from 'three'
import { geometryPages,releaseStorage,type Instance, type World, type Shape, white, normal, type Flags } from './mesh'

export interface Batch {
  shell?:{start:number,size:number,solid:number}
  vertexCount?:number
  sections?:Section[]
  seats?:number,seatsStart?:number,seatsSolid?:number,middle?:Batch,inside?:Batch,hood?:Batch
  start:number, size:number, solid:number, base:number, count:number, glass:number, glassStart:number, offset:number,
  queue:Instance[],model:string,page:number,reduced?:Batch,far?:Batch,forest:boolean,staticMesh:boolean,matClass:0|4|6|7,glassClass:0|1|2,prepFlags:number,
}
export interface Draw { first:number,n:number,model:Batch,part?:{start:number,size:number},allStatic?:boolean,hasFade?:boolean,aboveWater?:boolean }
export type ViewPass='scene'|'probe'|'opposite'|'near'|'far'|'beam'|'mirror'|'wing'|'ghost'|'water'
// Hill tiles include the distant tree crowns rooted in that piece of ground.
export const forestBatch=/^(?:(?:cedar|matsu|maple|sakura|azalea|take|susuki|grass|sedge|tuft|bracken|sasa|windflower|treeline|aoiGrove)\d+(?:_lite|_far)?$|crown|hill\/)/
const woodlandAnimal=/^(sika|fawn|stag)(_lite)?$/
const stride=24
const frustum=new Frustum()
const proj=new Matrix4()
const vehicleModels=new Set([...fleet,...cars].flatMap(c=>[c.id,c.id+'_lite']))
const raceBodies=new Set(cars.flatMap(c=>[c.id,c.id+'_lite']))
const roadKinds=new Set([6,11,29,31,32,68,111,197,205,206])
const urbanKinds=new Set([0,11,16,17,18,19,20,21,34,41,42,64,65,66,79,97,108,110,144,145,146])
const terrainKinds=new Set([7,17,18,19,20,26,27,30,91,125,126,127])
const simpleGlassKinds=new Set([22,36,82,106,119,121])
const kindBits=new Uint8Array(256)
for(let k=0;k<256;k++){
  let b=0
  if(isAnimatedKind(k))b|=1
  if(isCutoutKind(k))b|=2
  else{
    b|=32
    if(!roadKinds.has(k))b|=4
    if(!urbanKinds.has(k))b|=8
    if(!terrainKinds.has(k))b|=16
  }
  if(!simpleGlassKinds.has(k)){
    b|=64
    if(k!==33)b|=128
  }
  kindBits[k]=b
}
const isStaticRole=(r:number)=>r===0||r===36||r===44||r===45||r===52||r===54||r===68||r===69
const F_SPRAY=1,F_BAYROOM=2,F_WATER=4,F_BASIN_TREE=8,F_SMALL_PLANT=16,F_ROCK=32,F_FLEET_WHEEL=64,F_TOWN=128,F_POST=256,F_FIXTURE=512,F_KIOSK=1024,F_ROPE_CABIN=2048
function meshPrepFlags(name:string){
  let f=0
  if(name==='shiroSpray'||name==='nanaseSpray')f|=F_SPRAY
  if(name.startsWith('bayRoom'))f|=F_BAYROOM
  if(name==='river'||name==='nanaseStream'||name==='lake_surface'||name==='shiosaiInlet')f|=F_WATER
  if(name.startsWith('basin/')||name.startsWith('treeline'))f|=F_BASIN_TREE
  if(name.startsWith('tsubaFlora'))f|=F_SMALL_PLANT
  if(name.startsWith('rock')||name.startsWith('basalt'))f|=F_ROCK
  if(name==='fleet_wheel')f|=F_FLEET_WHEEL
  if(name.startsWith('sugi')||name.startsWith('inn')||name.startsWith('shop')||name.startsWith('office')||name==='pole')f|=F_TOWN
  if(name==='galvanizedPost')f|=F_POST|F_FIXTURE
  else if(name==='catseye'||name==='terminal'||name.startsWith('chevron')||name==='limit'||name==='bend'||name==='slow')f|=F_FIXTURE
  if(name==='drink')f|=F_KIOSK
  if(name.startsWith('ropeCabin'))f|=F_ROPE_CABIN
  return f
}

export class DrawList {
  pages:{vertex:GPUBuffer,indices:GPUBuffer}[]=[]
  instances:GPUBuffer
  data=new Float32Array(stride*32768)
  table=new Map<string,Batch>()
  bounds=new Map<string,Sphere>()
  dynamic:Instance[]=[]
  private dynPool:Instance[]=[]
  private dynCount=0
  sheets?:SheetCache
  probeSlot=0
  deck=new DeckSight()
  occlusion:StreetOcclusion
  relief:TerrainOcclusion
  photo=false
  race=false
  cells:Neighborhood|Scenery
  herbs:Understory
  previous=new Vector3(Infinity,0,0)
  count=0
  draws=0
  tris=0
  constructor(public device:GPUDevice,public world:World,survey?:Survey){
    this.occlusion=new StreetOcclusion(world,survey?.blocks)
    this.relief=new TerrainOcclusion(world.relief)
    const inspect=import.meta.env.DEV&&new URLSearchParams(location.search).has('inspect')
    this.cells=inspect?new Neighborhood(world.objects):new Scenery(survey?.placement??new Neighborhood(world.objects).clusters)
    this.instances=device.createBuffer({label:'Visible objects',size:this.data.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST})
    const hoods:{body:Batch,vertex:GPUBuffer,indices:GPUBuffer}[]=[]
    for(const [page,{items,vertSize,indexSize}] of geometryPages(world.meshes.values()).entries()){
    const vertex=device.createBuffer({label:'Geometry '+page,size:vertSize,usage:GPUBufferUsage.VERTEX|
      (items.some(m=>raceBodies.has(m.name))?GPUBufferUsage.STORAGE:0),mappedAtCreation:true})
    const index=device.createBuffer({label:'Elements '+page,size:indexSize,usage:GPUBufferUsage.INDEX,mappedAtCreation:true})
    this.pages.push({vertex,indices:index})
    const vertices=new Uint8Array(vertex.getMappedRange())
    const indices=new Uint32Array(index.getMappedRange())
    let base=0,start=0
    for(const m of items){
      const glazing=m.name.startsWith('drink')||m.name.startsWith('shop')||m.name.startsWith('ropeCabin')||m.name.startsWith('umiTour')
      this.bounds.set(m.name,m.bounds)
      vertices.set(m.vertices,base)
      let glass=0,seats=0,seatsStart=start,seatsSolid=0,solid=0
      let staticMesh=true,anyCutout=false
      const isGlassOnly=m.name==='puff'||m.name==='waterFan'||m.name==='shiroSpray'||m.name==='nanaseSpray'
      const bodyLike=!isGlassOnly&&(vehicleModels.has(m.name)||m.name.startsWith('consignment')||woodlandAnimal.test(m.name)||m.name.endsWith('_dash')||glazing||m.name.startsWith('local'))
      const glassMaterial=bodyLike?(m.name.endsWith('_dash')?119:glazing?33:m.name.startsWith('local')||woodlandAnimal.test(m.name)?82:2):-1
      let allRoad=true,allUrban=true,allTerrain=true,hasSolidVert=false
      let allSimpleGlass=true,allEnvGlass=true
      const mv=m.vertices
      const len=mv.byteLength
      if(!bodyLike){
        let seen=0
        for(let p=19;p<len;p+=32)seen|=kindBits[mv[p]]
        staticMesh=(seen&1)===0
        anyCutout=(seen&2)!==0
        if(isGlassOnly){
          allSimpleGlass=(seen&64)===0
          allEnvGlass=(seen&128)===0
        }else{
          hasSolidVert=(seen&32)!==0
          allRoad=(seen&4)===0
          allUrban=(seen&8)===0
          allTerrain=(seen&16)===0
        }
      }else{
        for(let p=19;p<len;p+=32){
          const k=mv[p],b=kindBits[k]
          if(b&1)staticMesh=false
          if(b&2)anyCutout=true
          if(k===glassMaterial||k===63||k===121||k===137){
            if(b&64)allSimpleGlass=false
            if(b&128)allEnvGlass=false
          }else if(b&32){
            hasSolidVert=true
            if(b&4)allRoad=false
            if(b&8)allUrban=false
            if(b&16)allTerrain=false
          }
        }
      }
      const matClass:0|4|6|7=!hasSolidVert?0:allRoad?6:allUrban?7:allTerrain?4:0
      const glassClass:0|1|2=allSimpleGlass?0:allEnvGlass?1:2
      const sec=sections(m,indices,start)
      if(sec){
        solid=isGlassOnly||anyCutout?0:m.indices.length
      }else if(bodyLike){
        const layers=partitionBody(m,indices,start,glassMaterial,raceBodies.has(m.name))
        glass=layers.glass;seats=layers.seats;seatsStart=layers.seatsStart;seatsSolid=layers.seatsSolid;solid=layers.solid
      }else if(isGlassOnly){
        indices.set(m.indices,start)
        glass=m.indices.length;solid=0
      }else if(!anyCutout){
        indices.set(m.indices,start)
        solid=m.indices.length
      }else{
        solid=partitionOpaque(mv,m.indices,indices,start)
      }
      if(isGlassOnly)glass=m.indices.length
      const size=m.indices.length-glass
      this.table.set(m.name,{vertexCount:m.vertices.byteLength/32,sections:sec,forest:forestBatch.test(m.name),staticMesh,matClass,glassClass,prepFlags:meshPrepFlags(m.name),page,start,base:base/32,size,solid,glass,seats,seatsStart,seatsSolid,glassStart:start+size,queue:[],offset:0,count:0,model:m.name})
      if(raceBodies.has(m.name)&&!m.name.endsWith('_lite')){
        const spec=cars.find(v=>v.id===m.name)!
        const cut=partitionHood(spec,m,indices.subarray(start,start+m.indices.length),size)
        const buffer=device.createBuffer({label:spec.id+' hood',size:cut.output.byteLength,usage:GPUBufferUsage.INDEX,mappedAtCreation:true})
        new Uint32Array(buffer.getMappedRange()).set(cut.output)
        buffer.unmap()
        const full=this.table.get(m.name)!
        const body:Batch={...full,queue:[],start:0,size:cut.size,solid:cut.solid,glass:cut.glass,glassStart:cut.size,seats:0}
        full.hood=body
        hoods.push({body,vertex,indices:buffer})
      }
      base+=m.vertices.byteLength;start+=m.indices.length
      if(m.shell){
        const shellSolid=anyCutout?partitionOpaque(mv,m.shell,indices,start):m.shell.length
        if(!anyCutout)indices.set(m.shell,start)
        this.table.get(m.name)!.shell={start,size:m.shell.length,solid:shellSolid}
        start+=m.shell.length
      }
    }
    vertex.unmap();index.unmap()
    }
    for(const {body,vertex,indices} of hoods)body.page=this.pages.push({vertex,indices})-1
    for(const [name,mesh] of this.table){
      mesh.reduced=this.table.get(name+'_lite')
      mesh.far=this.table.get(name+'_far')
      if(mesh.far)mesh.prepFlags|=F_TOWN
      if(name.startsWith('local'))mesh.middle=this.table.get(name+'_mid')
      const lite=mesh.reduced
      if(mesh.seats&&lite?.seats){
        const inside={...lite,start:lite.seatsStart!,size:lite.seats,solid:lite.seatsSolid!,glass:0}
        mesh.middle={...mesh,size:mesh.size-mesh.seats,solid:mesh.solid-mesh.seatsSolid!,...mesh.shell,queue:[],inside}
      }
    }
    if(this.cells instanceof Scenery)this.cells.bind(this.table)
    else for(const c of this.cells.active)for(const o of c.objects)o.batch=this.table.get(o.mesh)
    // Once uploads finish the runtime only uses bounds, draw offsets and
    // instances. Keep CPU vertex data available in the geometry inspector.
    if(!inspect){
      for(const m of world.meshes.values()){
        releaseStorage(m.vertices)
        releaseStorage(m.indices)
        releaseStorage(m.shell)
        releaseStorage(m.sweep)
      }
      releaseStorage(world.horizon)
      releaseStorage(survey?.field)
      releaseStorage(survey?.glass)
      world.meshes.clear()
      world.objects.length=0
      world.distantTrees.length=0
      world.horizon=new Float32Array()
    }
    this.herbs=new Understory(world.ground,this.bounds)
  }
  begin(point:Vector3){
    this.dynamic.length=0;this.dynCount=0;this.draws=0;this.tris=0;this.count=0
    if(point.distanceToSquared(this.previous)>15**2){
      this.cells.move(point)
      this.herbs.move(point,this.cells.active)
      if(!(this.cells instanceof Scenery)){
        for(const c of this.cells.active)for(const o of c.objects)if(!o.batch)o.batch=this.table.get(o.mesh)
      }
      this.previous.copy(point)
    }
  }
  add(mesh:string,matrix:Matrix4,tint:Shape=white,data:Flags=normal,cast=true,max=300){
    const role=data[0]
    const batch=this.table.get(mesh)
    const pf=batch?batch.prepFlags:0
    const reflect=role===5||role===6||role===8||role===36||role===41||role===47||role===48||role===14||((pf&(F_FLEET_WHEEL|F_ROPE_CABIN))!==0)||(role>=10&&role<=12)
    const bounds=this.bounds.get(mesh)!
    let slot=this.dynPool[this.dynCount]
    if(!slot){
      slot={mesh,matrix,tint,data,cast,reflect,min:0,max,sphere:bounds.clone(),batch}
      this.dynPool.push(slot)
    }else{
      slot.mesh=mesh;slot.matrix=matrix;slot.tint=tint;slot.data=data;slot.cast=cast;slot.reflect=reflect;slot.min=0;slot.max=max;slot.batch=batch
      slot.sphere.copy(bounds)
    }
    slot.sphere.applyMatrix4(matrix)
    this.dynCount++
    this.dynamic.push(slot)
  }
  prepare(camera:Camera,origin:Vector3,kind:ViewPass,range:number,waterPlane?:readonly [number,number,number]){
    proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(proj,WebGPUCoordinateSystem,camera.reversedDepth)
    const fp=frustum.planes
    const p0=fp[0].normal,p0x=p0.x,p0y=p0.y,p0z=p0.z,p0w=fp[0].constant
    const p1=fp[1].normal,p1x=p1.x,p1y=p1.y,p1z=p1.z,p1w=fp[1].constant
    const p2=fp[2].normal,p2x=p2.x,p2y=p2.y,p2z=p2.z,p2w=fp[2].constant
    const p3=fp[3].normal,p3x=p3.x,p3y=p3.y,p3z=p3.z,p3w=fp[3].constant
    const p4=fp[4].normal,p4x=p4.x,p4y=p4.y,p4z=p4.z,p4w=fp[4].constant
    const p5=fp[5].normal,p5x=p5.x,p5y=p5.y,p5z=p5.z,p5w=fp[5].constant
    const ox=origin.x,oy=origin.y,oz=origin.z
    const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z
    const focal=camera.projectionMatrix.elements[5]
    const groups:Batch[]=[]
    const beam=kind==='beam'
    const shadow=kind==='near'||kind==='far'||beam
    const opposite=kind==='opposite'
    const probe=kind==='probe'||opposite
    const wing=kind==='wing'
    const water=kind==='water'
    const wNy=waterPlane?waterPlane[0]:0,wNz=waterPlane?waterPlane[1]:0,wOff=waterPlane?waterPlane[2]:0
    const mirror=kind==='mirror'||wing||water
    const landscape=kind==='scene'&&range>500
    const secondary=probe||mirror||kind==='far'||beam
    const near=kind==='near'
    const scenePass=kind==='scene'
    const ghostPass=kind==='ghost'
    // Long streets need a little more depth in the narrow rear mirror.
    const pavementRange=mirror?Math.max(range,560):range
    const hidden=!this.photo&&!shadow&&!water&&!ghostPass&&this.occlusion.project(camera.position,Math.min(326,range-camera.position.distanceTo(origin)-10))
    const hill=!this.photo&&!shadow&&!water&&!ghostPass&&!hidden&&this.relief.project(camera.position)
    const deck=!water&&!beam&&!ghostPass&&this.deck.prepare(camera.position,origin,shadow)
    const cells=this.cells.active
    const cellLimit=ghostPass?0:cells.length
    for(let i=-1;i<cellLimit;i++){
      const cell=cells[i]
      if(cell){
        if(shadow&&!cell.shadow||probe&&!cell.probe)continue
        const b=cell.bounds,bc=b.center,radius=b.radius
        const bx=bc.x,by=bc.y,bz=bc.z
        if(cell.range<2500){
          const dx=ox-bx,dy=oy-by,dz=oz-bz
          const lim=(landscape&&cell.range>1100?cell.range:Math.min(range,cell.range))+radius
          if(dx*dx+dy*dy+dz*dz>lim*lim)continue
        }
        if(waterPlane&&wNy*by+wNz*bz+wOff+radius<-1)continue
        const negR=-radius
        if(p0x*bx+p0y*by+p0z*bz+p0w<negR||p1x*bx+p1y*by+p1z*bz+p1w<negR||p2x*bx+p2y*by+p2z*bz+p2w<negR||
           p3x*bx+p3y*by+p3z*bz+p3w<negR||p4x*bx+p4y*by+p4z*bz+p4w<negR||p5x*bx+p5y*by+p5z*bz+p5w<negR)continue
        if(hidden&&radius<82&&this.occlusion.hidden(b))continue
        if(deck&&radius<86&&this.deck.hidden(b))continue
        if(hill&&radius<79&&this.relief.hidden(b))continue
      }
      const pool=cell?cell.objects:this.dynamic
      for(let oi=0;oi<pool.length;oi++){
        const obj=pool[oi]
        if(obj.event&&!this.race)continue
        const role=obj.data[0]
        if(!cell&&ghostPass!==(role===35))continue
        // The reduced shopfront has a closed, illuminated window in
        // place of the open display. Its interior cannot be seen.
        if(secondary&&role===69)continue
        if(mirror&&!cell){
          if(!wing&&!water&&(role===2||role===3)||role>=20&&role<=26)continue
        }
        if(shadow&&!obj.cast)continue
        const s=obj.sphere,sc=s.center,sr=s.radius
        const sx=sc.x,sy=sc.y,sz=sc.z
        if(beam){
          if(!cell&&(role===2||role===3))continue
          if(cell&&sr<.33)continue
        }
        if(opposite&&!cell){
          if((role===6||role===8)&&obj.data[2]===this.probeSlot||!obj.reflect&&role!==2&&role!==3)continue
        }else if(probe&&!obj.reflect)continue
        const tree=role===1&&Math.abs(obj.data[3])>.5
        if(secondary&&tree&&obj.data[3]>0)continue
        if(mirror&&cell&&obj.max<99&&sr<1.9)continue
        if(waterPlane&&wNy*sy+wNz*sz+wOff+sr<-1)continue
        const dx=ox-sx,dy=oy-sy,dz=oz-sz
        const d=dx*dx+dy*dy+dz*dz
        if(probe&&!cell&&d>46*46)continue
        if(obj.detail&&(shadow||secondary)&&!this.photo&&d>(near?13:6)**2){
          const lim=Math.min(range,obj.max)+sr
          if(obj.detail===1||d>lim*lim)continue
        }else{
          if(obj.max<2500){
            const lim=(landscape&&obj.max>1100?obj.max:Math.min(range,obj.max))+sr
            if(d>lim*lim)continue
          }
          if(d<obj.min*obj.min)continue
        }
        const negR=-sr
        if(p0x*sx+p0y*sy+p0z*sz+p0w<negR||p1x*sx+p1y*sy+p1z*sz+p1w<negR||p2x*sx+p2y*sy+p2z*sz+p2w<negR||
           p3x*sx+p3y*sy+p3z*sz+p3w<negR||p4x*sx+p4y*sy+p4z*sz+p4w<negR||p5x*sx+p5y*sy+p5z*sz+p5w<negR)continue
        if(deck&&cell&&sr<119&&this.deck.hidden(s,obj.deck))continue
        if(tree&&!secondary&&!treeRange(obj,origin,near))continue
        if(secondary&&d>70*70&&sr<2.13)continue
        if(hidden&&sr<82&&this.occlusion.hidden(s))continue
        if(hill&&cell&&sr<78&&this.relief.hidden(s))continue
        let group=(obj.batch as Batch|undefined)??this.table.get(obj.mesh)!
        const pf=group.prepFlags
        if(secondary&&((pf&F_SPRAY)||(role===45&&(pf&F_BAYROOM))))continue
        if(water&&(pf&F_WATER))continue
        if(secondary&&!water&&(pf&F_BASIN_TREE))continue
        if(!cell&&scenePass&&group.hood&&role===2&&obj.data[3]>.5){
          group=group.hood
        }else if(cell&&group.forest&&group.reduced){
          // The reduced culms keep each stem, lean and spray. Use a
          // shorter range for shadow maps and low-resolution reflections.
          let viewDistance=d
          if(!shadow){const ex=cx-sx,ey=cy-sy,ez=cz-sz;viewDistance=ex*ex+ey*ey+ez*ez}
          const nearRadius=(group.far?9.29:13.57)*focal+.54*sr
          const farRadius=20.51*focal+sr
          if(group.far&&(secondary||viewDistance>(near?18:farRadius)**2))group=group.far
          else if(secondary||viewDistance>(near?9.78:nearRadius)**2)group=group.reduced
        }else if(cell&&group.reduced&&role===69){
          const ex=cx-sx,ey=cy-sy,ez=cz-sz
          const lim=16.25*focal+sr
          if(ex*ex+ey*ey+ez*ez>lim*lim)group=group.reduced
        }else if(cell&&group.reduced){
          // The shell uses the same window grid and silhouette. Keep the
          // outside galleries and mullions on buildings near the camera.
          const ex=cx-sx,ey=cy-sy,ez=cz-sz
          const camD2=ex*ex+ey*ey+ez*ez
          const actor=(role>=10&&role<=14)||(pf&F_SMALL_PLANT)!==0
          const rock=(pf&F_ROCK)!==0
          const parked=role===5||role===40||(pf&F_FLEET_WHEEL)!==0
          const town=(pf&F_TOWN)!==0
          const post=(pf&F_POST)!==0
          const fixture=(pf&F_FIXTURE)!==0
          const kiosk=(pf&F_KIOSK)!==0
          const threshold=fixture?8.64*focal+sr:kiosk?10.61*focal+sr:role===68?26.4*focal+sr:actor?(role<13?(obj.event&&!this.photo?8.67:13.2):23)*focal:town?48*focal+sr:
            rock?39+Math.min(86,sr*4.07):134+sr*1.71
          const small=parked?shadow||camD2>(10.6*focal+sr)**2:shadow?d>(actor?8.75:rock?8.31+sr*2.916:kiosk||fixture?8.29:96)**2:actor||town||fixture?
            camD2>threshold*threshold:d>threshold*threshold
          if(group.far&&(secondary&&d>57*57||camD2>((parked?35:post?27.7:kiosk?34.13:124)*focal+sr)**2))group=group.far
          else if(secondary||small)group=group.reduced
          else if(actor&&group.middle&&(shadow||!this.photo&&camD2>(5.24*focal)**2))group=group.middle
        }else if(!cell&&group.reduced){
          // Measure screen-space size against the active camera. Replays and
          // long photo lenses can be close to a car far from the player.
          const ex=cx-sx,ey=cy-sy,ez=cz-sz
          const camD2=ex*ex+ey*ey+ez*ez
          const small=secondary||shadow||scenePass&&
            camD2>Math.pow(49*focal*sr/4.71,2)
          const tyre=role===3||role===8
          if(group.far&&tyre&&(secondary||shadow||scenePass&&!this.photo&&
            camD2>(24*focal)**2))group=group.far
          else if(group.far&&(secondary&&d>57*57||d>96*96))group=group.far
          else if(small)group=group.reduced
          else if(group.middle&&!this.photo&&scenePass&&
            camD2>(5.09*focal+sr)**2)group=group.middle
        }
        if(group.queue.length===0)groups.push(group)
        group.queue.push(obj)
      }
    }
    const list:Draw[]=[]
    for(const group of groups){
      const {queue}=group
      if(this.count+queue.length>this.data.length/stride)throw Error('Instance buffer exceeded')
      let allStatic=group.staticMesh,hasFade=false,aboveWater=!!waterPlane
      const addedStart=list.length
      if(group.sections&&(shadow||secondary)){
        let run:Draw['part']
        let runAbove=!!waterPlane
        for(const section of group.sections){
          const s=section.bounds,sc=s.center,sr=s.radius
          const dx=ox-sc.x,dy=oy-sc.y,dz=oz-sc.z,lim=pavementRange+sr
          if(dx*dx+dy*dy+dz*dz>lim*lim)continue
          const negR=-sr
          if(p0x*sc.x+p0y*sc.y+p0z*sc.z+p0w<negR||p1x*sc.x+p1y*sc.y+p1z*sc.z+p1w<negR||p2x*sc.x+p2y*sc.y+p2z*sc.z+p2w<negR||
             p3x*sc.x+p3y*sc.y+p3z*sc.z+p3w<negR||p4x*sc.x+p4y*sc.y+p4z*sc.z+p4w<negR||p5x*sc.x+p5y*sc.y+p5z*sc.z+p5w<negR)continue
          if(waterPlane&&wNy*sc.y+wNz*sc.z+wOff+sr<-1)continue
          const secAbove=!!waterPlane&&wNy*sc.y+wNz*sc.z+wOff-sr>.5
          if(run&&section.start===run.start+run.size&&secAbove===runAbove)run.size+=section.size
          else{
            run={start:section.start,size:section.size}
            runAbove=secAbove
            list.push({first:this.count,n:queue.length,model:group,part:run,aboveWater:secAbove})
          }
        }
        if(!run){queue.length=0;continue}
      }else list.push({first:this.count,n:queue.length,model:group})
      this.ensureCapacity(this.count+queue.length)
      const out=this.data
      const checkAbove=aboveWater&&!(group.sections&&(shadow||secondary))
      for(let qi=0;qi<queue.length;qi++){
        const instance=queue[qi]
        const i=this.count++*stride
        const e=instance.matrix.elements
        out[i]=e[0];out[i+1]=e[1];out[i+2]=e[2];out[i+3]=e[3]
        out[i+4]=e[4];out[i+5]=e[5];out[i+6]=e[6];out[i+7]=e[7]
        out[i+8]=e[8];out[i+9]=e[9];out[i+10]=e[10];out[i+11]=e[11]
        out[i+12]=e[12];out[i+13]=e[13];out[i+14]=e[14];out[i+15]=e[15]
        const {tint,data,sphere}=instance
        if(checkAbove&&aboveWater){
          if(wNy*sphere.center.y+wNz*sphere.center.z+wOff-sphere.radius<=.5)aboveWater=false
        }
        const r0=data[0]
        if(r0!==0){
          if(!isStaticRole(r0))allStatic=false
          if(r0===1&&Math.abs(data[3])>.5)hasFade=true
        }
        if(r0===2||r0===6)this.sheets?.index(out,i,data[2],group)
        out[i+16]=tint[0];out[i+17]=tint[1];out[i+18]=tint[2];out[i+19]=r0===2||r0===6||r0===5?coating(tint):1
        out[i+20]=r0;out[i+21]=data[1];out[i+22]=near&&r0===1&&data[3]!==0?34:data[2];out[i+23]=secondary&&r0===1?0:data[3]
      }
      for(let k=addedStart;k<list.length;k++){
        list[k].allStatic=allStatic;list[k].hasFade=hasFade
        if(list[k].aboveWater===undefined)list[k].aboveWater=aboveWater
      }
      queue.length=0
    }
    return list
  }
  private ensureCapacity(needed:number){
    const floats=needed*stride
    if(floats<=this.data.length)return
    let size=this.data.length
    while(size<floats)size*=2
    const next=new Float32Array(size)
    next.set(this.data.subarray(0,this.count*stride))
    this.data=next
    this.instances.destroy()
    this.instances=this.device.createBuffer({label:'Visible objects',size:this.data.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST})
  }
  upload(){this.device.queue.writeBuffer(this.instances,0,this.data,0,this.count*stride)}
  reflection(draw:Draw):Draw{
    const model=draw.model.far??draw.model.reduced
    if(!model)return draw
    const {data}=this
    const from=draw.first*stride,length=draw.n*stride
    for(let i=from;i<from+length;i+=stride){
      if(!data[i+3])continue
      // Screen reflections use the smaller topology. Its vertices have
      // different addresses even though it shares the car's transform.
      const first=this.count
      this.ensureCapacity(first+draw.n)
      const buf=this.data
      this.count+=draw.n
      buf.copyWithin(first*stride,from,from+length)
      for(let j=first*stride;j<this.count*stride;j+=stride){
        buf[j+3]=buf[j+7]=buf[j+11]=0
        this.sheets?.index(buf,j,buf[j+22],model)
      }
      return {...draw,first,model}
    }
    return {...draw,model}
  }
  draw(pass:GPURenderPassEncoder,list:Draw[],glass=false,mode?:'solid'|'cutout'){
    pass.setVertexBuffer(1,this.instances)
    let bound=-1
    for(const {first,n,model,part} of list){
      let size:number,start:number
      if(glass){
        size=model.glass;start=model.glassStart
      }else if(mode==='solid'){
        if(part){size=model.solid===model.size?part.size:0;start=part.start}
        else{size=model.solid;start=model.start}
      }else if(mode==='cutout'){
        if(part){size=model.solid===model.size?0:part.size;start=part.start}
        else{size=model.size-model.solid;start=model.start+model.solid}
      }else{
        const target=part??model
        size=target.size;start=target.start
      }
      if(size){
        if(model.page!==bound){
          bound=model.page
          const page=this.pages[bound]
          pass.setVertexBuffer(0,page.vertex)
          pass.setIndexBuffer(page.indices,'uint32')
        }
        this.draws++;this.tris+=size*n/3
        pass.drawIndexed(size,n,start,model.base,first)
      }
      const inside=model.inside
      if(inside&&!glass){
        const iSize=mode==='solid'?inside.solid:mode==='cutout'?inside.size-inside.solid:inside.size
        if(!iSize)continue
        const iStart=mode==='cutout'?inside.start+inside.solid:inside.start
        if(inside.page!==bound){
          bound=inside.page
          const page=this.pages[bound]
          pass.setVertexBuffer(0,page.vertex)
          pass.setIndexBuffer(page.indices,'uint32')
        }
        this.draws++;this.tris+=iSize*n/3
        pass.drawIndexed(iSize,n,iStart,inside.base,first)
      }
    }
  }
}
