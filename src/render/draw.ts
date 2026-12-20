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
  queue:Instance[],model:string,page:number,reduced?:Batch,far?:Batch,forest:boolean,staticMesh:boolean,matClass:0|4|6|7,glassClass:0|1|2,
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
const isStaticRole=(r:number)=>r===0||r===36||r===44||r===45||r===52||r===54||r===68||r===69

export class DrawList {
  pages:{vertex:GPUBuffer,indices:GPUBuffer}[]=[]
  instances:GPUBuffer
  data=new Float32Array(stride*100000)
  table=new Map<string,Batch>()
  bounds=new Map<string,Sphere>()
  dynamic:Instance[]=[]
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
      for(let p=19;p<mv.byteLength;p+=32){
        const k=mv[p]
        if(staticMesh&&isAnimatedKind(k))staticMesh=false
        if(!anyCutout&&isCutoutKind(k))anyCutout=true
        const isGlassVert=isGlassOnly||(bodyLike&&(k===glassMaterial||k===63||k===121||k===137))
        if(isGlassVert){
          if(!simpleGlassKinds.has(k)){
            allSimpleGlass=false
            if(k!==33)allEnvGlass=false
          }
        }else if(!isCutoutKind(k)){
          hasSolidVert=true
          if(allRoad&&!roadKinds.has(k))allRoad=false
          if(allUrban&&!urbanKinds.has(k))allUrban=false
          if(allTerrain&&!terrainKinds.has(k))allTerrain=false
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
      this.table.set(m.name,{vertexCount:m.vertices.byteLength/32,sections:sec,forest:forestBatch.test(m.name),staticMesh,matClass,glassClass,page,start,base:base/32,size,solid,glass,seats,seatsStart,seatsSolid,glassStart:start+size,queue:[],offset:0,count:0,model:m.name})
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
      if(name.startsWith('local'))mesh.middle=this.table.get(name+'_mid')
      const lite=mesh.reduced
      if(mesh.seats&&lite?.seats){
        const inside={...lite,start:lite.seatsStart!,size:lite.seats,solid:lite.seatsSolid!,glass:0}
        mesh.middle={...mesh,size:mesh.size-mesh.seats,solid:mesh.solid-mesh.seatsSolid!,...mesh.shell,queue:[],inside}
      }
    }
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
    this.dynamic.length=0;this.draws=0;this.tris=0;this.count=0
    if(point.distanceToSquared(this.previous)>15**2){
      this.cells.move(point)
      this.herbs.move(point,this.cells.active)
      this.previous.copy(point)
    }
  }
  add(mesh:string,matrix:Matrix4,tint:Shape=white,data:Flags=normal,cast=true,max=300){
    const role=data[0]
    const reflect=role===5||role===6||role===8||role===36||role===41||role===47||role===48||role===14||mesh==='fleet_wheel'||mesh.startsWith('ropeCabin')||role>=10&&role<=12
    this.dynamic.push({mesh,matrix,tint,data,cast,reflect,min:0,max,
      sphere:this.bounds.get(mesh)!.clone().applyMatrix4(matrix)})
  }
  prepare(camera:Camera,origin:Vector3,kind:ViewPass,range:number,waterPlane?:readonly [number,number,number]){
    proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(proj,WebGPUCoordinateSystem,camera.reversedDepth)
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
    // Long streets need a little more depth in the narrow rear mirror.
    const pavementRange=mirror?Math.max(range,560):range
    const hidden=!this.photo&&!shadow&&!water&&kind!=='ghost'&&this.occlusion.project(camera.position,Math.min(326,range-camera.position.distanceTo(origin)-10))
    const hill=!this.photo&&!shadow&&!water&&kind!=='ghost'&&!hidden&&this.relief.project(camera.position)
    const deck=!water&&!beam&&kind!=='ghost'&&this.deck.prepare(camera.position,origin,shadow)
    const cells=this.cells.active
    for(let i=-1;i<(kind==='ghost'?0:cells.length);i++){
      const cell=cells[i]
      if(cell){
        if(shadow&&!cell.shadow||probe&&!cell.probe)continue
        const {center,radius}=cell.bounds
        if(cell.range<2500&&origin.distanceToSquared(center)>((landscape&&cell.range>1100?cell.range:Math.min(range,cell.range))+radius)**2)continue
        if(waterPlane&&wNy*center.y+wNz*center.z+wOff+radius<-1)continue
        if(!frustum.intersectsSphere(cell.bounds))continue
        if(hidden&&radius<82&&this.occlusion.hidden(cell.bounds))continue
        if(deck&&radius<86&&this.deck.hidden(cell.bounds))continue
        if(hill&&radius<79&&this.relief.hidden(cell.bounds))continue
      }
      const pool=cell?cell.objects:this.dynamic
      for(const obj of pool){
        if(obj.event&&!this.race)continue
        if(!cell&&(kind==='ghost')!==(obj.data[0]===35))continue
        // The reduced shopfront has a closed, illuminated window in
        // place of the open display. Its interior cannot be seen.
        if(secondary&&obj.data[0]===69)continue
        if(secondary&&(obj.mesh==='shiroSpray'||obj.mesh==='nanaseSpray'||obj.data[0]===45&&obj.mesh.startsWith('bayRoom')))continue
        if(water&&(obj.mesh==='river'||obj.mesh==='nanaseStream'||obj.mesh==='lake_surface'||obj.mesh==='shiosaiInlet'))continue
        if(mirror&&!cell){
          const role=obj.data[0]
          if(!wing&&!water&&(role===2||role===3)||role>=20&&role<=26)continue
        }
        if(shadow&&!obj.cast)continue
        if(beam){
          const role=obj.data[0]
          if(!cell&&(role===2||role===3))continue
          if(cell&&obj.sphere.radius<.33)continue
        }
        if(opposite&&!cell){
          const role=obj.data[0]
          if((role===6||role===8)&&obj.data[2]===this.probeSlot||!obj.reflect&&role!==2&&role!==3)continue
        }else if(probe&&!obj.reflect)continue
        const tree=obj.data[0]===1&&Math.abs(obj.data[3])>.5
        if(secondary&&tree&&obj.data[3]>0)continue
        if(secondary&&!water&&(obj.mesh.startsWith('basin/')||obj.mesh.startsWith('treeline')))continue
        if(mirror&&cell&&obj.max<99&&obj.sphere.radius<1.9)continue
        const s=obj.sphere
        if(waterPlane&&wNy*s.center.y+wNz*s.center.z+wOff+s.radius<-1)continue
        const d=origin.distanceToSquared(s.center)
        if(probe&&!cell&&d>46*46)continue
        if(obj.detail&&(shadow||secondary)&&!this.photo&&d>(near?13:6)**2){
          if(obj.detail===1||d>(Math.min(range,obj.max)+s.radius)**2)continue
        }else if((obj.max<2500&&d>((landscape&&obj.max>1100?obj.max:Math.min(range,obj.max))+s.radius)**2) || d<obj.min*obj.min)continue
        if(!frustum.intersectsSphere(s))continue
        if(deck&&cell&&s.radius<119&&this.deck.hidden(s,obj.deck))continue
        if(tree&&!secondary&&!treeRange(obj,origin,near))continue
        if(secondary && d>70*70 && s.radius<2.13)continue
        if(hidden&&s.radius<82&&this.occlusion.hidden(s))continue
        if(hill&&cell&&s.radius<78&&this.relief.hidden(s))continue
        let group=this.table.get(obj.mesh)!
        if(!cell&&kind==='scene'&&group.hood&&obj.data[0]===2&&obj.data[3]>.5){
          group=group.hood
        }else if(cell&&group.forest&&group.reduced){
          // The reduced culms keep each stem, lean and spray. Use a
          // shorter range for shadow maps and low-resolution reflections.
          const focal=camera.projectionMatrix.elements[5]
          const viewDistance=shadow?d:camera.position.distanceToSquared(s.center)
          const nearRadius=(group.far?9.29:13.57)*focal+.54*s.radius
          const farRadius=20.51*focal+s.radius
          if(group.far&&(secondary||viewDistance>(near?18:farRadius)**2))group=group.far
          else if(secondary||viewDistance>(near?9.78:nearRadius)**2)group=group.reduced
        }else if(cell&&group.reduced&&obj.data[0]===69){
          const distance=camera.position.distanceToSquared(s.center)
          const focal=camera.projectionMatrix.elements[5]
          if(distance>(16.25*focal+s.radius)**2)group=group.reduced
        }else if(cell&&group.reduced){
          // The shell uses the same window grid and silhouette. Keep the
          // outside galleries and mullions on buildings near the camera.
          const smallPlant=obj.mesh.startsWith('tsubaFlora')
          const actor=obj.data[0]>=10&&obj.data[0]<=14||smallPlant
          const rock=obj.mesh.startsWith('rock')||obj.mesh.startsWith('basalt')
          const parked=obj.data[0]===5||obj.data[0]===40||obj.mesh==='fleet_wheel'
          const town=!!group.far||obj.mesh.startsWith('sugi')||obj.mesh.startsWith('inn')||obj.mesh.startsWith('shop')||obj.mesh.startsWith('office')||obj.mesh==='pole'
          const focal=camera.projectionMatrix.elements[5]
          const post=obj.mesh==='galvanizedPost'
          const fixture=post||obj.mesh==='catseye'||obj.mesh==='terminal'||obj.mesh.startsWith('chevron')||obj.mesh==='limit'||obj.mesh==='bend'||obj.mesh==='slow'
          const kiosk=obj.mesh==='drink'
          const threshold=fixture?8.64*focal+s.radius:kiosk?10.61*focal+s.radius:obj.data[0]===68?26.4*focal+s.radius:actor?(obj.data[0]<13?(obj.event&&!this.photo?8.67:13.2):23)*focal:town?48*focal+s.radius:
            rock?39+Math.min(86,s.radius*4.07):134+s.radius*1.71
          const small=parked?shadow||camera.position.distanceToSquared(s.center)>(10.6*focal+s.radius)**2:shadow?d>(actor?8.75:rock?8.31+s.radius*2.916:kiosk||fixture?8.29:96)**2:actor||town||fixture?
            camera.position.distanceToSquared(s.center)>threshold**2:d>threshold**2
          if(group.far&&(secondary&&d>57**2||camera.position.distanceToSquared(s.center)>((parked?35:post?27.7:kiosk?34.13:124)*focal+s.radius)**2))group=group.far
          else if(secondary||small)group=group.reduced
          else if(actor&&group.middle&&(shadow||!this.photo&&camera.position.distanceToSquared(s.center)>(5.24*focal)**2))group=group.middle
        }else if(!cell&&group.reduced){
          // Measure screen-space size against the active camera. Replays and
          // long photo lenses can be close to a car far from the player.
          const small=secondary||shadow||kind==='scene'&&
            camera.position.distanceToSquared(s.center)>Math.pow(49*camera.projectionMatrix.elements[5]*s.radius/4.71,2)
          const tyre=obj.data[0]===3||obj.data[0]===8
          if(group.far&&tyre&&(secondary||shadow||kind==='scene'&&!this.photo&&
            camera.position.distanceToSquared(s.center)>(24*camera.projectionMatrix.elements[5])**2))group=group.far
          else if(group.far&&(secondary&&d>57**2||d>96**2))group=group.far
          else if(small)group=group.reduced
          else if(group.middle&&!this.photo&&kind==='scene'&&
            camera.position.distanceToSquared(s.center)>(5.09*camera.projectionMatrix.elements[5]+s.radius)**2)group=group.middle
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
          const s=section.bounds
          if(origin.distanceToSquared(s.center)>(pavementRange+s.radius)**2||!frustum.intersectsSphere(s))continue
          if(waterPlane&&wNy*s.center.y+wNz*s.center.z+wOff+s.radius<-1)continue
          const secAbove=!!waterPlane&&wNy*s.center.y+wNz*s.center.z+wOff-s.radius>.5
          if(run&&section.start===run.start+run.size&&secAbove===runAbove)run.size+=section.size
          else{
            run={start:section.start,size:section.size}
            runAbove=secAbove
            list.push({first:this.count,n:queue.length,model:group,part:run,aboveWater:secAbove})
          }
        }
        if(!run){queue.length=0;continue}
      }else list.push({first:this.count,n:queue.length,model:group})
      for(const instance of queue){
        const i=this.count++*stride
        instance.matrix.toArray(this.data,i)
        const {tint,data,sphere}=instance
        if(aboveWater&&!(group.sections&&(shadow||secondary))){
          if(wNy*sphere.center.y+wNz*sphere.center.z+wOff-sphere.radius<=.5)aboveWater=false
        }
        if(data[0]!==0){
          if(!isStaticRole(data[0]))allStatic=false
          if(data[0]===1&&Math.abs(data[3])>.5)hasFade=true
        }
        if(data[0]===2||data[0]===6)this.sheets?.index(this.data,i,data[2],group)
        this.data[i+16]=tint[0];this.data[i+17]=tint[1];this.data[i+18]=tint[2];this.data[i+19]=data[0]===2||data[0]===6||data[0]===5?coating(tint):1
        this.data[i+20]=data[0];this.data[i+21]=data[1];this.data[i+22]=near&&data[0]===1&&data[3]!==0?34:data[2];this.data[i+23]=secondary&&data[0]===1?0:data[3]
      }
      for(let k=addedStart;k<list.length;k++){
        list[k].allStatic=allStatic;list[k].hasFade=hasFade
        if(list[k].aboveWater===undefined)list[k].aboveWater=aboveWater
      }
      queue.length=0
    }
    return list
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
      this.count+=draw.n
      if(this.count*stride>data.length)throw Error('Instance buffer exceeded')
      data.copyWithin(first*stride,from,from+length)
      for(let j=first*stride;j<this.count*stride;j+=stride){
        data[j+3]=data[j+7]=data[j+11]=0
        this.sheets?.index(data,j,data[j+22],model)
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
