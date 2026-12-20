import {facadeBuffer} from './cityglass'
import type {Region} from './region'
import type {Survey} from './survey'
import {WaterCoverage,WaterView,margin,spectrum} from './water-view'
import {depthOnly,sheet} from './soundings'
import {Flock} from './birds'
import {Mirrors,mirrorHeight,mirrorWidth} from './mirrors'
import {Headlamps} from './headlights'
import { Plume } from './plume'
import {evening} from '../sim/evening'
import type { RoadBook } from '../sim/records'
import { roadside } from './timing'
import { snowCover } from '../sim/alpine'
import { gondolas } from './ropeway'
import { squall } from '../sim/weather'
import {DrivingCamera,relativeProjection} from './projection'
import { Matrix4, OrthographicCamera, type PerspectiveCamera, Vector3, WebGPUCoordinateSystem, type Camera } from 'three'
import { type Vehicle } from '../sim/dynamics'
import type { Weather } from '../sim/weather'
import { clamp,smooth } from '../sim/math'
import {lightStorage,movingLights} from './illumination'
import { bladeData,releaseStorage,transform,white,type World } from './mesh'
import {atmosphere} from './atmosphere'
import {TrackMap} from './tracks'
import type { Effects } from './effects'
import { steeringRotation } from './articulation'
import { GlassField,windowPlane } from './glass-field'
import { Cabin,uploadInstruments } from './cabin'
import { DrawList,type Draw } from './draw'
import { localTraffic,course } from './traffic'
import { crossing as ferry } from './inlet'
import { shuttles } from './metro'
import { express } from './viaduct'
import { markers } from './docks'
import type { Practice } from '../sim/cones'
import type { Motorist } from '../sim/traffic'
import type { CourseState } from '../sim/replay'
import type { Ghost } from '../sim/ghost'
import { addCar, paintRGB } from './camera'
import {SheetCache} from './sheets'
import {pilotOffset} from './wheels'
import { circleOfConfusion, type Lens } from './lens'
import { textureBank } from './textures'
import {gallery} from '../sim/nanase'
import { enclosure, tunnelSamples } from '../sim/tunnel'
import { type Programs, programs, depthFormat, auxFormat, hdrFormat, shadowFormat,viewSize } from './pipelines'

type Group={buffer:GPUBuffer,bind:GPUBindGroup}
const attachments=(...views:GPUTextureView[]):GPURenderPassColorAttachment[]=>views.map(view=>({view,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}))
const depth=(view:GPUTextureView,depthClearValue=0):GPURenderPassDepthStencilAttachment=>({view,depthLoadOp:'clear',depthStoreOp:'store',depthClearValue})
const projection=(camera:Camera,out=new Matrix4())=>out.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
const jitterX=[0,-.25,.25,-.375,.125,-.125,.375,-.4375]
const jitterY=[-1,1,-2.333,-.333,1.667,-1.667,.333,2.333]
const tmpMatA=new Matrix4(),tmpMatB=new Matrix4(),tmpMatC=new Matrix4(),tmpMatD=new Matrix4(),tmpMatE=new Matrix4(),tmpJitter=new Matrix4(),tmpSun=new Vector3()
import { Reflection,cubeSize,captureMask } from './reflection'
const N=2048,F=1536
const vehicleBody=(role:number)=>role===2||role===3||role===5||role===6||role===8||role===40
const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null
const focus=new Vector3(),look=new Vector3(),partner=new Vector3()
export type Frame={
  book?:RoadBook
  ghost?:Pick<Ghost,'opacity'|'car'>
  lens?:Lens
  shot?:boolean
  camera:PerspectiveCamera,player:Vehicle,opponents:Vehicle[],paint:string,weather:Weather,time:number,dt:number,trafficTime:number,practice:Practice,
  lamps:number,drivers:Motorist[],race?:CourseState,rivalPaint?:string,still?:boolean,garage?:boolean,photo?:boolean,cockpit?:boolean,hood?:boolean,quality:number,scale:number,effects?:Effects
}
export async function graphics(canvas:HTMLCanvasElement,prepare:()=>Promise<Region>,onError:(s:string)=>void){
  const gpu=navigator.gpu
  const context=canvas.getContext('webgpu')
  if(!gpu||!context)throw Error('WebGPU is unavailable. Use a current desktop browser with hardware acceleration enabled on HTTPS or localhost.')
  const map=prepare()
  const adapter=await gpu.requestAdapter({powerPreference:'high-performance'})
  if(!adapter){map.catch(()=>{});throw Error('WebGPU is unavailable. Use a current desktop browser with hardware acceleration enabled on HTTPS or localhost.')}
  const device=await adapter.requestDevice()
  device.lost.then(e=>{if(e.reason!=='destroyed')onError('The graphics device stopped. Reload the game to reconnect. '+e.message)})
  device.addEventListener('uncapturederror',e=>{console.error(e.error.message);onError(e.error.message)})
  const format=gpu.getPreferredCanvasFormat()
  context.configure({device,format,alphaMode:'opaque'})
  const [pipes,{world,water,survey},assets]=await Promise.all([programs(device,format),map,textureBank(device,map)])
  return new Renderer(device,context,canvas,world,water,pipes,assets,survey)
}

export class Renderer {
  list:DrawList
  flock:Flock
  main:Group
  otherViews:Group[]=[]
  sky:GPUTextureView
  skyGroup:GPUBindGroup
  radiance:ReturnType<typeof atmosphere>
  landGroup:GPUBindGroup
  airGroup:GPUBindGroup
  air:GPUTexture
  sunMask:GPUTextureView
  environment:Reflection
  companion:Reflection
  companionDepth:GPUTextureView
  companionVisible=false
  lastOpponent=new Vector3(Infinity,0,0)
  cubeDepth:GPUTextureView
  cabin=new Cabin()
  glass:GlassField
  finishGroup!:GPUBindGroup
  windshields=new Map<string,Float32Array>()
  windows=new Map<string,number[]>()
  mirrors=new Mirrors()
  mirror:GPUTextureView
  mirrorDepth:GPUTextureView
  compare:GPUSampler
  linear:GPUSampler
  near:GPUTextureView
  nearTexture:GPUTexture
  canopyTexture:GPUTexture
  canopyView:GPUTextureView
  canopyCenter=new Vector3(Infinity,0,0)
  canopySun=new Vector3()
  canopyValid=false
  canopyAt=-Infinity
  canopyRain=0
  far:GPUTextureView
  farSun:GPUTextureView
  projectorMap:GPUTextureView
  lamps=new Headlamps()
  frame=0
  x=0
  y=0
  farCamera=new OrthographicCamera()
  nearCamera=new OrthographicCamera()
  probeCamera=new DrivingCamera(90,1,.43,12740)
  lastEye=new Vector3(Infinity,0,0)
  lastLighting=new Vector3()
  width=0
  height=0
  worldBind:GPUBindGroup
  probeBind:GPUBindGroup
  targets:GPUTexture[]=[]
  post!:GPUBindGroup
  // One view per mip keeps render attachments disjoint from the sampled input.
  diffusion:{target:GPUTextureView,source:GPUBindGroup}[]=[]
  postSpread!:GPUBindGroup
  postFinal!:GPUBindGroup
  history:GPUTextureView[]=[]
  temporalGroups:GPUBindGroup[]=[]
  composed!:GPUTextureView
  valid=false
  previousVP=new Matrix4()
  previousBody=new Matrix4()
  previousDrivers=new WeakMap<Vehicle,Matrix4>()
  reflectiveRival?:Vehicle
  metering!:GPUBindGroup
  plume:Plume
  iris:GPUBuffer
  light!:GPUTextureView
  normals!:GPUTextureView
  depth!:GPUTextureView
  effects!:GPUTextureView
  waves:GPUBindGroup
  waterView:WaterView
  coverage:WaterCoverage
  bed:GPUTextureView
  reflectionLight!:GPUTextureView
  reflectionDepth!:GPUTextureView
  waterBind!:GPUBindGroup
  wetLight!:GPUTextureView
  wetDepth!:GPUTextureView
  glow!:GPUTextureView
  mist!:GPUTextureView
  bloom!:GPUTextureView
  tracks:TrackMap
  uniforms=new Float32Array(viewSize/4)
  constructor(public device:GPUDevice,public context:GPUCanvasContext,public canvas:HTMLCanvasElement,
    public world:World,water:Uint8Array<ArrayBuffer>,public pipes:Programs,assets:Awaited<ReturnType<typeof textureBank>>,survey?:Survey){
    this.glass=new GlassField(device,pipes.film)
    this.tracks=new TrackMap(device,pipes.tracks,assets.tracks)
    this.compare=assets.compare
    this.linear=assets.linear
    // The production draw list releases the CPU mesh archive after upload.
    // Copy the glass dimensions so they don't keep the archive alive.
    for(const mesh of world.meshes.values())if(mesh.windshield)this.windshields.set(mesh.name,mesh.windshield.slice())
    for(const mesh of world.meshes.values())if(mesh.name.endsWith('_dash'))this.windows.set(mesh.name,windowPlane(mesh))
    const shifts=bladeData(world.meshes)
    const keys=device.createBuffer({label:'Blade sweeps',size:shifts.byteLength,usage:GPUBufferUsage.STORAGE,mappedAtCreation:true})
    new Uint8Array(keys.getMappedRange()).set(shifts)
    keys.unmap()
    const facades=facadeBuffer(device,world,survey?.glass)
    this.flock=new Flock(world,water,survey?.birds)
    this.list=new DrawList(device,world,survey)
    const sheets=this.list.sheets=new SheetCache(this.list,pipes.sheets)
    this.coverage=new WaterCoverage(device)
    const bottom=device.createTexture({label:'Water depth and river flow',size:[sheet,sheet],format:'rgba8unorm',usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING})
    device.queue.writeTexture({texture:bottom},water,{bytesPerRow:sheet*4},[sheet,sheet])
    this.waterView=new WaterView(depthOnly(water),assets.shoreline,world.ground)
    if(survey)releaseStorage(water)
    this.bed=bottom.createView()
    const storage=lightStorage(device,world)
    this.air=device.createTexture({label:'Scattered light and transmission',size:[192,112,64],format:hdrFormat,dimension:'3d',
      usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC})
    const volume=this.air.createView()
    this.landGroup=this.bind(pipes.hills,[assets.hills])
    const view=()=>{
      const buffer=device.createBuffer({size:viewSize,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
      const bind=this.bind(pipes.global,[{buffer},assets.sampler,assets.linear,assets.noise,assets.artwork,assets.trees,assets.volume,assets.canopy,volume,...storage,assets.surfaces,{buffer:keys},facades,{buffer:sheets.output}])
      return {buffer,bind}
    }
    this.main=view()
    const waveList=spectrum()
    const waveBuffer=device.createBuffer({label:'Water wave modes',size:waveList.byteLength,usage:GPUBufferUsage.UNIFORM,mappedAtCreation:true})
    new Float32Array(waveBuffer.getMappedRange()).set(waveList)
    waveBuffer.unmap()
    this.waves=device.createBindGroup({layout:pipes.swell.getBindGroupLayout(0),entries:[
      {binding:0,resource:{buffer:this.main.buffer}},
      {binding:12,resource:{buffer:waveBuffer}},{binding:15,resource:assets.waves}
    ]})
    this.iris=device.createBuffer({label:'Exposure',size:48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
    this.otherViews=Array.from({length:16},view)
    this.sunMask=this.texture(384,384,'rg8unorm').createView()
    const sky=device.createTexture({label:'Cloud field and daylight dome',size:[2048,512],format:hdrFormat,mipLevelCount:4,
      usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING})
    this.sky=sky.createView()
    this.radiance=atmosphere(device,pipes,sky.createView({baseMipLevel:3,mipLevelCount:1}),this.main.buffer,assets.linear)
    this.skyGroup=device.createBindGroup({layout:pipes.cloud.getBindGroupLayout(0),entries:[
      {binding:0,resource:{buffer:this.main.buffer}},
      {binding:1,resource:assets.sampler},
      {binding:3,resource:assets.noise},
      {binding:6,resource:assets.volume},
      {binding:15,resource:sky.createView({mipLevelCount:1})}
    ]})
    this.nearTexture=device.createTexture({label:'Contact shadows',size:[N,N],format:shadowFormat,
      usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
    this.near=this.nearTexture.createView()
    this.canopyTexture=device.createTexture({label:'Canopy depth',size:[N,N],format:shadowFormat,
      usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})
    this.canopyView=this.canopyTexture.createView()
    const atlas=this.texture(F,F,shadowFormat,2)
    this.far=atlas.createView({dimension:'2d-array'})
    this.farSun=atlas.createView({dimension:'2d',arrayLayerCount:1})
    this.projectorMap=atlas.createView({dimension:'2d',baseArrayLayer:1,arrayLayerCount:1})
    this.airGroup=device.createBindGroup({layout:pipes.fog.getBindGroupLayout(0),entries:[
      {binding:0,resource:{buffer:this.main.buffer}},
      {binding:1,resource:assets.sampler},
      {binding:2,resource:assets.linear},
      {binding:6,resource:assets.volume},
      {binding:8,resource:this.sunMask},
      {binding:9,resource:storage[0]},
      {binding:10,resource:storage[1]},
      {binding:11,resource:this.near},
      {binding:12,resource:this.far},
      {binding:13,resource:assets.compare},
      {binding:14,resource:volume}
    ]})
    this.plume=new Plume(device,pipes,this.main.buffer,assets.linear,assets.volume,assets.sampler,this.near,this.sunMask,this.far,assets.compare)
    this.environment=new Reflection(device,assets.linear)
    this.companion=new Reflection(device,assets.linear,128,this.environment)
    this.companionDepth=this.texture(128,128,depthFormat).createView()
    this.cubeDepth=this.texture(cubeSize,cubeSize,depthFormat).createView()
    const empty=this.texture(1,1,hdrFormat,6).createView({dimension:'cube'})
    this.mirror=this.texture(mirrorWidth,mirrorHeight,hdrFormat).createView()
    this.mirrorDepth=this.texture(mirrorWidth,mirrorHeight,depthFormat).createView()
    const blank=this.texture(1,1,hdrFormat).createView()
    this.worldBind=this.bind(pipes.world,[this.near,this.far,assets.compare,this.sky,this.environment.map,this.environment.brdf,this.mirror,assets.paving,this.sunMask,this.companion.map])
    this.probeBind=this.bind(pipes.world,[this.near,this.far,assets.compare,this.sky,empty,this.environment.brdf,blank,assets.paving,this.sunMask,empty])
    this.probeCamera.projectionMatrix.elements[0]*=-1
  }
  texture(width:number,height:number,format:GPUTextureFormat,layers=1){
    return this.device.createTexture({size:[width,height,layers],format,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT})
  }
  bind(layout:GPUBindGroupLayout,resources:GPUBindingResource[]){
    return this.device.createBindGroup({layout,entries:resources.map((resource,binding)=>({binding,resource}))})
  }
  resize(scale:number,output=0){
    const {canvas}=this
    const w=canvas.clientWidth || innerWidth,h=canvas.clientHeight || innerHeight
    const ratio=output?Math.min(output/w,Math.sqrt(9_437_184/(w*h))):Math.min(1.5,window.devicePixelRatio,2304/w)*scale
    const x=Math.max(320,Math.round(w*ratio/4)*4)
    const y=Math.max(180,Math.round(h*ratio/4)*4)
    if(x===this.width&&y===this.height)return
    canvas.width=this.width=x;canvas.height=this.height=y
    for(const img of this.targets)img.destroy()
    this.targets=[]
    const image=(format:GPUTextureFormat,factor=1,label='')=>{
      const t=this.texture(x/factor,y/factor,format)
      if(label)t.label=label
      this.targets.push(t)
      return t.createView()
    }
    this.light=image(hdrFormat)
    this.normals=image(auxFormat)
    this.depth=image(depthFormat)
    const aerosol=this.device.createTexture({label:'Volume integral',size:[x/2,y/2],format:hdrFormat,
      usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING})
    this.targets.push(aerosol)
    const haze=aerosol.createView()
    this.plume.resize(this.depth,haze)
    this.wetLight=image(hdrFormat,2)
    this.wetDepth=image(depthFormat,2)
    this.reflectionLight=image(hdrFormat,2,'Water reflection')
    this.reflectionDepth=image(depthFormat,2)
    // This pass uses the two texture slots otherwise occupied by the
    // wing mirrors and the pavement mask. The device limit stays at 16.
    this.waterBind=this.bind(this.pipes.world,[this.near,this.far,this.compare,this.sky,this.environment.map,this.environment.brdf,this.reflectionLight,this.bed,this.sunMask,this.companion.map])
    this.effects=image(hdrFormat,2)
    const glow=this.device.createTexture({label:'Lens scatter',size:[x/4,y/4],mipLevelCount:5,
      format:hdrFormat,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT})
    this.targets.push(glow)
    const levels=Array.from({length:5},(_,i)=>glow.createView({baseMipLevel:i,mipLevelCount:1}))
    this.glow=levels[0]
    this.mist=image('rg16float',4)
    this.bloom=image(hdrFormat,4)
    this.composed=image(hdrFormat)
    this.history=[image(hdrFormat),image(hdrFormat)]
    this.metering=this.device.createBindGroup({layout:this.pipes.metering.getBindGroupLayout(0),entries:[
      {binding:0,resource:{buffer:this.main.buffer}},
      {binding:2,resource:this.linear},
      {binding:12,resource:this.light},{binding:13,resource:this.normals},
      {binding:14,resource:{buffer:this.iris}},{binding:15,resource:this.depth}
    ]})
    this.temporalGroups=this.history.map(h=>this.bind(this.pipes.fx,[this.composed,this.normals,this.depth,h,this.bloom,this.near,this.far,this.compare,this.sunMask,{buffer:this.iris},haze]))
    this.valid=false
    const table=[this.light,this.normals,this.depth]
    this.post=this.bind(this.pipes.fx,[...table,this.wetLight,this.sky,this.near,this.far,this.compare,this.sunMask,{buffer:this.iris},haze])
    const scatter=(input:GPUTextureView)=>this.bind(this.pipes.fx,[...table,this.effects,input,this.near,this.far,this.compare,this.sunMask,{buffer:this.iris},haze])
    this.diffusion=levels.slice(1).map((target,i)=>({target,source:scatter(levels[i])}))
    this.postSpread=scatter(glow.createView())
    this.postFinal=this.bind(this.pipes.fx,[...table,this.effects,this.bloom,this.near,this.far,this.compare,this.mist,{buffer:this.iris},haze])
    const resources=[...table,this.effects,this.bloom,this.mist,{buffer:this.iris},haze,this.glass.texture]
    this.finishGroup=this.device.createBindGroup({layout:this.pipes.develop,
      entries:resources.map((resource,i)=>({binding:i<5?i:i+3,resource}))})
  }
  fitShadow(camera:OrthographicCamera,light:Vector3,radius:number,point:Vector3,texels:number){
    camera.coordinateSystem=WebGPUCoordinateSystem
    camera.left=-radius;camera.right=radius;camera.top=radius;camera.bottom=-radius;camera.near=.1;camera.far=radius*5
    camera.position.copy(point).addScaledVector(light,radius*2.31)
    camera.lookAt(point)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    const vp=projection(camera,tmpMatA)
    const px=vp.elements[12]*texels*.5,py=vp.elements[13]*texels*.5
    camera.projectionMatrix.elements[12]+=(Math.round(px)-px)*2/texels
    camera.projectionMatrix.elements[13]+=(Math.round(py)-py)*2/texels
  }
  cameraUpload(view:Group,camera:Camera,p=camera.projectionMatrix){
    const vp=relativeProjection(camera,p)
    vp.toArray(this.uniforms,0)
    vp.invert().toArray(this.uniforms,16)
    camera.position.toArray(this.uniforms,64)
    this.device.queue.writeBuffer(view.buffer,0,this.uniforms)
  }
  configure(frame:Frame,motorists:Vehicle[]){
    const {player:v,weather:w,time,dt,quality:q,camera}=frame
    const u=this.uniforms
    projection(this.nearCamera,tmpMatA).toArray(u,32)
    projection(this.farCamera,tmpMatA).toArray(u,48)
    const storm=squall(time,w.rain)
    const lens=frame.lens
    const focalPlane=Math.max(.719,camera.position.distanceTo(focus))
    const blur=frame.shot?circleOfConfusion(camera,focalPlane,1.81):0
    u[476]=lens?.count??0;u[477]=blur;u[478]=focalPlane;u[479]=this.companionVisible?1:0
    u[472]=w.mist;u[473]=reduced?.matches?0:storm.flash;u[474]=storm.bearing;u[475]=v.gear<0?1:0
    const fair=evening(time,v,w.night)
    if(reduced?.matches||frame.garage){u[468]=0;u[469]=0;u[470]=0;u[471]=0}
    else{u[468]=fair.color[0]*fair.light;u[469]=fair.color[1]*fair.light;u[470]=fair.color[2]*fair.light;u[471]=smooth(.39,.896,w.night)}
    u[67]=time
    w.sun.toArray(u,68);u[71]=w.strength
    w.sunlight.toArray(u,72);u[75]=w.exposure*(lens?.exposure??1)
    u[76]=w.wet;u[77]=w.rain;u[78]=w.haze;u[79]=w.dusk
    u[80]=v.x;u[81]=v.y;u[82]=v.z;u[83]=v.a;u[84]=v.speed;u[85]=v.braking;u[86]=v.yaw;u[87]=0
    u[88]=this.width;u[89]=this.height;u[90]=1/this.width;u[91]=1/this.height
    u[92]=q;u[93]=1/N;u[94]=1/F;u[95]=dt
    w.horizon.toArray(u,96);w.zenith.toArray(u,100);w.ambient.toArray(u,104)
    u[107]=frame.race?-1:frame.trafficTime%36
    u[108]=w.night;u[109]=frame.still?0:1;u[110]=camera.near;u[111]=camera.far
    let count=0
    const maxMotors=Math.min(motorists.length,q===0?2:frame.opponents.length>1?5:4)
    for(let mi=0;mi<maxMotors;mi++){
      const driver=motorists[mi]
      const k=112+count*8
      const dx=Math.sin(driver.a),dz=-Math.cos(driver.a)
      const z=driver.spec.length*.483
      u[k]=driver.x+dx*(z+1.286);u[k+1]=driver.y+.68;u[k+2]=driver.z+dz*(z+1.286);u[k+3]=1/81
      u[k+4]=20.8;u[k+5]=18.3;u[k+6]=12.81;u[k+7]=0
      u[k+8]=driver.x-dx*(z+.442);u[k+9]=driver.y+.57;u[k+10]=driver.z-dz*(z+.442);u[k+11]=1/15
      u[k+12]=3.7+driver.braking*12;u[k+13]=.138;u[k+14]=.055;u[k+15]=0
      count+=2
    }
    u[87]=count
    movingLights(u)
    // Reproject the static scene and the moving vehicle independently. Compose the
    // matrices in double precision so hairpins far from the origin stay stable.
    const base=projection(camera,tmpMatA)
    const inv=tmpMatB.copy(base).invert()
    const body=tmpMatC.makeRotationY(-v.a).setPosition(v.x,v.y,v.z)
    const carInverse=tmpMatD.copy(body).invert()
    tmpMatE.copy(this.previousVP).multiply(inv).toArray(u,368)
    tmpMatE.copy(this.previousVP).multiply(this.previousBody).multiply(carInverse).multiply(inv).toArray(u,384)
    const grid=[v,...frame.opponents]
    u[465]=grid.length
    u[466]=this.list.probeSlot
    u[467]=q>0&&(w.wet>.035||frame.garage)&&(!(frame.hood||frame.cockpit)||frame.opponents.length>0)?1:0
    for(let index=0;index<grid.length;index++){
      const driver=grid[index]
      const address=pilotOffset(index)
      u[address]=driver.x;u[address+1]=driver.y;u[address+2]=driver.z;u[address+3]=driver.a
      u[address+4]=driver.look;u[address+5]=clamp(driver.ax*.0083,-.114,.084);u[address+6]=clamp(driver.ay*.0086,-.135,.135);u[address+7]=driver.reach
      u[address+8]=driver.leverX;u[address+9]=driver.leverZ;u[address+10]=driver.spec.id==='nsx'?-1:1;u[address+11]=steeringRotation(driver.steer)
      u.set(this.windshields.get(driver.spec.id+'_arms')!,address+12)
      uploadInstruments(u,address+84,driver)
      if(index===0){
        if(this.glass.populated)u.set(this.windows.get(driver.spec.id+'_dash')!,address+86)
        else u[address+86]=0
        continue
      }
      let prevMat=this.previousDrivers.get(driver)
      const rigid=tmpMatD.makeRotationY(-driver.a).setPosition(driver.x,driver.y,driver.z)
      if(!prevMat){prevMat=rigid.clone();this.previousDrivers.set(driver,prevMat)}
      tmpMatE.copy(this.previousVP).multiply(prevMat).multiply(tmpJitter.copy(rigid).invert()).multiply(inv).toArray(u,address+16)
      prevMat.copy(rigid)
    }
    const phase=this.frame%8
    const x=jitterX[phase]+.0546875
    const y=jitterY[phase]/6
    u[400]=this.valid?1:0;u[401]=phase;u[402]=x;u[403]=y
    const orbit=w.orbit
    const l=tmpSun.copy(w.sun)
    if(orbit)l.lerp(orbit.sun,orbit.weight)
    l.normalize().multiplyScalar(1400).add(camera.position).project(camera)
    u[404]=.5+l.x*.5;u[405]=.5-l.y*.5;u[406]=l.z;u[407]=frame.garage?1:0
    const p=v.road
    const grade=p?p.slope*Math.cos(v.a-p.a)+p.bank*Math.sin(v.a-p.a):0
    const inside=enclosure(p)
    const light=this.lamps.update(u,grid,w,frame.lamps,q,Math.abs(dt),!this.valid,!!frame.garage)
    u[408]=inside;u[409]=grade;u[410]=frame.photo?1:0;u[411]=light
    u.set(tunnelSamples,412)
    const ulen=u.length
    if(orbit){
      orbit.sun.toArray(u,ulen-24)
      orbit.moon.toArray(u,ulen-20)
      u[ulen-21]=orbit.weight
      u[ulen-17]=orbit.rotation
    }else{
      w.sun.toArray(u,ulen-24)
      u[ulen-21]=0;u[ulen-20]=-.726;u[ulen-19]=.172;u[ulen-18]=.651;u[ulen-17]=0
    }
    const g=gallery
    u[ulen-16]=g.x;u[ulen-15]=g.y;u[ulen-14]=g.z;u[ulen-13]=(g.end-g.start)*.5
    u[ulen-12]=g.dx;u[ulen-11]=g.dz;u[ulen-10]=g.slope;u[ulen-9]=g.bend
    this.cabin.upload(u,inv,!!frame.cockpit)
    this.previousVP.copy(base)
    this.previousBody.copy(body)
    this.valid=true
    tmpJitter.copy(camera.projectionMatrix)
    tmpJitter.elements[8]+=2*x/this.width
    tmpJitter.elements[9]+=2*y/this.height
    this.cameraUpload(this.main,camera,tmpJitter)
  }
  render(frame:Frame){
    const {camera,player:v,opponents,paint,quality:q}=frame
    const {list,pipes:p,device}=this
    this.resize(frame.scale,frame.lens?.busy?frame.lens.width:0)
    focus.set(v.x,v.y,v.z)
    const moved=frame.weather.sun.distanceToSquared(this.lastLighting)
    const jump=this.lastEye.distanceToSquared(focus)>18*18||moved>.021
    const change=moved>.00009
    const far=jump||change||this.frame%12===0
    this.lastEye.copy(focus);this.lastLighting.copy(frame.weather.sun)
    list.begin(focus)
    list.race=!!frame.race
    list.photo=!!frame.photo
    if(!frame.garage){
      const amount=frame.weather.rain*snowCover(v.y,v.z)
      if(amount>=.012)list.add('flurry',transform(v.x,v.y,v.z,0,41),white,[37,amount,0,0],false)
    }
    if(!frame.garage){
      shuttles(list,frame.time,v.x,v.z)
      ferry(list,frame.time,v.x,v.z,this.uniforms)
    }
    express(list,frame.time,v.x,v.z)
    if(!frame.garage)gondolas(list,frame.time,v.x,v.z)
    addCar(list,v,paintRGB(paint),frame.hood||frame.cockpit,0,this.uniforms)
    this.cabin.wash(v,frame.weather.rain,frame.dt,!!frame.still)
    if(frame.cockpit)this.cabin.add(list,v,camera)
    for(const [i,rival] of opponents.entries()){
      addCar(list,rival,paintRGB(i===0&&frame.rivalPaint?frame.rivalPaint:rival.spec.paint),false,i+1,this.uniforms)
    }
    const ghost=frame.ghost
    if(ghost&&ghost.opacity>.019){
      const from=list.dynamic.length
      addCar(list,ghost.car,[1,1,1])
      for(let i=from;i<list.dynamic.length;i++){
        const o=list.dynamic[i]
        o.data=[35,ghost.opacity,o.data[2],o.data[1]]
        o.cast=false
      }
    }
    const nearby=localTraffic(list,frame.drivers,v)
    const metric=(driver:Vehicle)=>Math.hypot(v.x-driver.x,v.z-driver.z)
    const order=opponents.slice().sort((a,b)=>metric(a)-metric(b))
    nearby.unshift(...order)
    if(!frame.garage)this.flock.draw(list,v,nearby,frame.time,!frame.still)
    if(frame.race)course(list,frame.race)
    if(!frame.garage)markers(list,frame.practice,v)
    if(frame.book&&!frame.garage&&!frame.race)roadside(list,v,frame.book)
    const smoky=q>0&&!frame.garage&&this.plume.prepare(v,frame.effects)
    frame.effects?.draw(list,camera,frame.time,smoky)
    look.copy(focus)
    look.x+=Math.sin(v.a)*13;look.z-=Math.cos(v.a)*13
    // Keep the forest in a fixed light projection for four frames. The
    // wind moves the leaves less than a texel during a normal interval.
    const rebuild=!this.canopyValid||jump||!this.valid||q>1||frame.photo||this.frame%4===2||
      Math.abs(frame.time-this.canopyAt)>.084||Math.abs(frame.weather.rain-this.canopyRain)>.12||
      look.distanceToSquared(this.canopyCenter)>16||frame.weather.sun.distanceToSquared(this.canopySun)>.0000021
    if(rebuild){
      this.canopyCenter.copy(look)
      this.canopyAt=frame.time;this.canopyRain=frame.weather.rain
      this.canopySun.copy(frame.weather.sun)
      this.fitShadow(this.nearCamera,frame.weather.sun,49,look,N)
    }
    if(far)this.fitShadow(this.farCamera,frame.weather.sun,176,focus,F)
    if(jump)this.valid=false
    const faces=captureMask(this.frame,q,jump,!!frame.garage)
    for(let f=0;f<6;f++)if(faces&(1<<f)){
      this.uniforms.set([focus.x,focus.y+1.219,focus.z,frame.time],480+4*f)
    }
    // Keep the other car out of its own reflection. A second lower-resolution
    // probe sees the player and the same road from the rival's windscreen.
    // Hold the second probe on the nearest opponent until a new subject
    // is clearly closer. Stable driver slots keep motion vectors continuous.
    const last=this.reflectiveRival
    const other=last&&opponents.includes(last)&&metric(last)<metric(order[0])+3.6?last:order[0]
    list.probeSlot=other?opponents.indexOf(other)+1:0
    this.reflectiveRival=other
    if(other)partner.set(other.x,other.y,other.z)
    const close=!!other&&q>0&&partner.distanceToSquared(focus)<(this.companionVisible?55:46)**2
    const shift=jump||last!==other||!this.companionVisible||partner.distanceToSquared(this.lastOpponent)>18**2
    const reverse=close?captureMask(this.frame+3,1,shift,false):0
    this.companionVisible=close
    if(close){
      this.lastOpponent.copy(partner)
      for(let f=0;f<6;f++)if(reverse&(1<<f)){
        this.uniforms.set([partner.x,partner.y+1.219,partner.z,frame.time],504+4*f)
      }
    }
    // Update one sample per 4x4 sky tile in a Bayer sequence instead of
    // sweeping a visible boundary across the cloud deck.
    const i=(q===0?this.frame>>1:this.frame)%16
    const stride=jump?1:4
    const x=((i&1)<<1)+((i>>2)&1),y=(((i>>1)&1)<<1)+(i>>3)
    this.uniforms.set([jump?0:x,jump?0:x^y,stride,smoky?(frame.photo||frame.shot?2:1):0],528)
    const water=this.waterView
    water.update(camera,!frame.garage&&q>0)
    const query=water.open&&!frame.photo&&!jump?this.coverage.request(camera,this.frame,water):undefined
    this.uniforms.set([0,water.normal.y,water.normal.z,water.offset,water.fade,margin,Number(water.river),frame.weather.rain],this.uniforms.length-8)
    const encoder=device.createCommandEncoder()
    if(frame.cockpit)this.glass.draw(encoder,frame,this.cabin,jump)
    this.configure(frame,nearby)
    list.sheets!.update(encoder,this.main.buffer,this.uniforms,v,opponents)
    this.radiance(encoder,frame.weather.orbit,camera.position.y,q)
    this.tracks.draw(encoder,v,frame.garage?undefined:frame.effects?.tracks)
    const screen=(target:GPUTextureView,program:GPURenderPipeline,bind?:GPUBindGroup,second?:GPUTextureView)=>{
      const pass=encoder.beginRenderPass({colorAttachments:second?attachments(target,second):attachments(target)})
      pass.setPipeline(program);pass.setBindGroup(0,this.main.bind)
      if(bind)pass.setBindGroup(1,bind)
      pass.draw(3);pass.end()
    }
    // Each texel holds the optical transmission on a ray parallel to
    // the sunlight. A partial refresh tracks moving clouds between jumps.
    if(jump||change)screen(this.sunMask,p.sunMask,this.landGroup)
    else if(this.frame%2===0){
      const pass=encoder.beginRenderPass({colorAttachments:[{view:this.sunMask,loadOp:'load',storeOp:'store'}]})
      pass.setPipeline(p.sunMask)
      pass.setBindGroup(0,this.main.bind)
      pass.setBindGroup(1,this.landGroup)
      pass.setScissorRect(48*((this.frame>>1)%8),0,48,384)
      pass.draw(3);pass.end()
    }
    if(jump||this.frame%2===0||q>0){
      const pass=encoder.beginComputePass()
      pass.setPipeline(p.cloud)
      pass.setBindGroup(0,this.skyGroup)
      pass.dispatchWorkgroups(256/stride,64/stride)
      pass.end()
    }
    const drawShadowGroup=(pass:GPURenderPassEncoder,items:Draw[],staticPipe:GPURenderPipeline,bodyPipe:GPURenderPipeline,solidPipe:GPURenderPipeline,cutPipe:GPURenderPipeline)=>{
      const stat:Draw[]=[],bodies:Draw[]=[],anim:Draw[]=[],cut:Draw[]=[],fade:Draw[]=[]
      for(const d of items){
        if(d.hasFade){fade.push(d);continue}
        const m=d.model
        const hasSolid=d.part?m.solid===m.size:m.solid>0||(m.inside?m.inside.solid>0:false)
        const hasCut=d.part?m.solid<m.size:m.solid<m.size||(m.inside?m.inside.solid<m.inside.size:false)
        if(hasSolid){
          if(d.allStatic)stat.push(d)
          else if(vehicleBody(list.data[d.first*24+20]))bodies.push(d)
          else anim.push(d)
        }
        if(hasCut)cut.push(d)
      }
      if(stat.length){pass.setPipeline(staticPipe);list.draw(pass,stat,false,'solid')}
      if(bodies.length){pass.setPipeline(bodyPipe);list.draw(pass,bodies,false,'solid')}
      if(anim.length){pass.setPipeline(solidPipe);list.draw(pass,anim,false,'solid')}
      if(cut.length||fade.length){
        pass.setPipeline(cutPipe)
        if(cut.length)list.draw(pass,cut,false,'cutout')
        if(fade.length)list.draw(pass,fade)
      }
    }
    const shadow=(which:'near'|'far',cam:OrthographicCamera,radius:number)=>{
      const a=list.prepare(cam,focus,which,radius)
      const leaves=a.filter(d=>d.model.forest)
      const local=which==='near'
      const attachment=depth(local?this.near:this.farSun,1)
      if(local){
        if(rebuild){
          const amount=leaves.reduce((n,d)=>n+d.n*(d.part??d.model).size,0)
          this.canopyValid=q<2&&!frame.photo&&amount>492000
          if(this.canopyValid){
            const tree=encoder.beginRenderPass({colorAttachments:[],depthStencilAttachment:depth(this.canopyView,1)})
            tree.setPipeline(p.nearTrees);tree.setBindGroup(0,this.main.bind)
            list.draw(tree,leaves)
            tree.end()
          }
        }
        if(this.canopyValid){
          encoder.copyTextureToTexture({texture:this.canopyTexture},{texture:this.nearTexture},[N,N])
          attachment.depthLoadOp='load'
        }
      }
      const pass=encoder.beginRenderPass({colorAttachments:[],depthStencilAttachment:attachment})
      pass.setBindGroup(0,this.main.bind)
      drawShadowGroup(pass,a.filter(d=>!d.model.forest),
        local?p.nearStatic:p.farStatic,local?p.nearBody:p.farBody,local?p.nearSolid:p.farSolid,p[which])
      if(leaves.length&&!(local&&this.canopyValid)){
        pass.setPipeline(which==='near'?p.nearTrees:p.farTrees)
        list.draw(pass,leaves)
      }
      pass.end()
    }
    shadow('near',this.nearCamera,96)
    if(far)shadow('far',this.farCamera,267)
    if(this.lamps.active){
      const map=encoder.beginRenderPass({label:'Projector shadows',colorAttachments:[],depthStencilAttachment:depth(this.projectorMap,1)})
      const casters=list.prepare(this.lamps.volume,focus,'beam',101)
      map.setBindGroup(0,this.main.bind)
      const size=q===1?1024:F
      for(let i=0;i<2;i++){
        map.setViewport(0,i*F/2,size,size/2,0,1)
        map.setScissorRect(0,i*F/2,size,size/2)
        drawShadowGroup(map,casters,
          i===0?p.leftStatic:p.rightStatic,i===0?p.leftBody:p.rightBody,
          i===0?p.leftSolid:p.rightSolid,i===0?p.leftBeam:p.rightBeam)
      }
      map.end()
    }
    if(q>0&&!frame.garage){
      const pass=encoder.beginComputePass({label:'Valley air'})
      pass.setPipeline(p.fog)
      pass.setBindGroup(0,this.airGroup)
      pass.dispatchWorkgroups(q===1?16:24,q===1?9:14)
      pass.end()
    }
    const hasSolidSpan=(d:Draw)=>{
      const m=d.model
      return d.part?m.solid===m.size:m.solid>0||(m.inside?m.inside.solid>0:false)
    }
    const hasCutSpan=(d:Draw)=>{
      const m=d.model
      return d.part?m.solid<m.size:m.solid<m.size||(m.inside?m.inside.solid<m.inside.size:false)
    }
    const reflection=(pass:GPURenderPassEncoder,group:Group,items:Draw[])=>{
      const bodySolid:Draw[]=[],bodyCut:Draw[]=[],envStatic:Draw[]=[],envAnim:Draw[]=[],envCut:Draw[]=[],envFull:Draw[]=[],groves:Draw[]=[],body:Draw[]=[],surroundings:Draw[]=[]
      for(const d of items){
        const role=list.data[d.first*24+20]
        if(vehicleBody(role)){
          body.push(d)
          if(hasSolidSpan(d))bodySolid.push(d)
          if(hasCutSpan(d))bodyCut.push(d)
        }else if(d.model.forest){
          groves.push(d)
        }else{
          surroundings.push(d)
          if(d.hasFade||role===18||role===31){envFull.push(d);continue}
          if(hasSolidSpan(d))(d.allStatic?envStatic:envAnim).push(d)
          if(hasCutSpan(d))envCut.push(d)
        }
      }
      pass.setBindGroup(0,group.bind)
      pass.setBindGroup(1,this.probeBind)
      if(bodySolid.length){pass.setPipeline(p.probeBodySolid);list.draw(pass,bodySolid,false,'solid')}
      if(bodyCut.length){pass.setPipeline(p.probeBody);list.draw(pass,bodyCut,false,'cutout')}
      if(envStatic.length){pass.setPipeline(p.probeSolid);list.draw(pass,envStatic,false,'solid')}
      if(envAnim.length){pass.setPipeline(p.probeAnimSolid);list.draw(pass,envAnim,false,'solid')}
      if(envCut.length||envFull.length){
        pass.setPipeline(p.probe)
        if(envCut.length)list.draw(pass,envCut,false,'cutout')
        if(envFull.length)list.draw(pass,envFull)
      }
      if(groves.length){pass.setPipeline(p.probeGrove);list.draw(pass,groves)}
      pass.setPipeline(p.probe)
      list.draw(pass,surroundings,true)
      if(body.length){
        pass.setPipeline(p.probeBody)
        list.draw(pass,body,true)
      }
      pass.setPipeline(p.probeSky);pass.draw(3)
    }
    const capture=(face:number,opposite=false)=>{
      const map=opposite?this.companion:this.environment
      const depthView=opposite?this.companionDepth:this.cubeDepth
      const center=opposite?partner:focus
      const group=this.otherViews[face+(opposite?7:0)]
      const cam=this.probeCamera,dir=dirs[face]
      cam.position.copy(center);cam.position.y+=1.219
      cam.up.set(0,dir[1]===0?1:0,-dir[1])
      cam.lookAt(cam.position.x+dir[0],cam.position.y+dir[1],cam.position.z+dir[2])
      cam.updateMatrixWorld()
      this.cameraUpload(group,cam)
      const a=list.prepare(cam,center,opposite?'opposite':'probe',opposite?91:131)
      const pass=encoder.beginRenderPass({colorAttachments:attachments(map.faces[face]),depthStencilAttachment:depth(depthView)})
      reflection(pass,group,a)
      pass.end()
    }
    for(let f=0;f<6;f++)if(faces&(1<<f))capture(f)
    for(let f=0;f<6;f++)if(faces&(1<<f))this.environment.convolve(encoder,f)
    for(let f=0;f<6;f++)if(reverse&(1<<f))capture(f,true)
    for(let f=0;f<6;f++)if(reverse&(1<<f))this.companion.convolve(encoder,f)
    if(frame.cockpit){
      const visible=this.mirrors.update(v,camera)
      const pass=encoder.beginRenderPass({label:'Rear and wing mirrors',colorAttachments:attachments(this.mirror),depthStencilAttachment:depth(this.mirrorDepth)})
      for(const [i,pane] of this.mirrors.panes.entries()){
        if(!(visible&(1<<i)))continue
        const group=this.otherViews[i===0?6:12+i]
        this.cameraUpload(group,pane.camera)
        const behind=list.prepare(pane.camera,focus,i===0?'mirror':'wing',q===0?89:i?121:187)
        pass.setViewport(...pane.rect,0,1)
        pass.setScissorRect(...pane.rect)
        reflection(pass,group,behind)
      }
      pass.end()
    }
    if(water.open){
      const waves=encoder.beginComputePass()
      waves.setPipeline(p.swell);waves.setBindGroup(0,this.waves)
      waves.dispatchWorkgroups(32,32);waves.end()
      const group=this.otherViews[15]
      const eye=water.camera
      this.cameraUpload(group,eye)
      water.crop()
      const opposite=list.prepare(eye,focus,'water',water.river?304:q===2?780:558,[water.normal.y,water.normal.z,water.offset])
      water.restore()
      let sx=0,sy=0,sw=0,sh=0
      if(water.clip){
        const [l,t,r,b]=water.clip
        const w=this.width/2,h=this.height/2
        sx=Math.floor(l*w);sy=Math.floor(t*h);sw=Math.ceil(r*w)-sx;sh=Math.ceil(b*h)-sy
      }
      const bAS:Draw[]=[],bAC:Draw[]=[],bCS:Draw[]=[],bCC:Draw[]=[],bAG:Draw[]=[],bCG:Draw[]=[]
      const eAS:Draw[]=[],eAA:Draw[]=[],eAC:Draw[]=[],eAF:Draw[]=[],eCS:Draw[]=[],eCA:Draw[]=[],eCC:Draw[]=[],eCF:Draw[]=[],eAG:Draw[]=[],eCG:Draw[]=[]
      const gA:Draw[]=[],gC:Draw[]=[],gAL:Draw[]=[],gCL:Draw[]=[]
      for(const d of opposite){
        const role=list.data[d.first*24+20]
        const above=!!d.aboveWater
        if(vehicleBody(role)){
          (above?bAG:bCG).push(d)
          if(hasSolidSpan(d))(above?bAS:bCS).push(d)
          if(hasCutSpan(d))(above?bAC:bCC).push(d)
        }else if(d.model.forest){
          (above?gA:gC).push(d)
          if(role!==42)(above?gAL:gCL).push(d)
        }else{
          (above?eAG:eCG).push(d)
          if(d.hasFade||role===18||role===31){(above?eAF:eCF).push(d);continue}
          if(hasSolidSpan(d))(above?(d.allStatic?eAS:eAA):(d.allStatic?eCS:eCA)).push(d)
          if(hasCutSpan(d))(above?eAC:eCC).push(d)
        }
      }
      const preW=encoder.beginRenderPass({label:'Water reflection depth',colorAttachments:[],depthStencilAttachment:depth(this.reflectionDepth)})
      if(water.clip)preW.setScissorRect(sx,sy,sw,sh)
      preW.setBindGroup(0,group.bind)
      if(bAS.length){preW.setPipeline(p.depthBody);list.draw(preW,bAS,false,'solid')}
      if(bCS.length){preW.setPipeline(p.coastDepthBody);list.draw(preW,bCS,false,'solid')}
      if(eAS.length){preW.setPipeline(p.depthStatic);list.draw(preW,eAS,false,'solid')}
      if(eAA.length){preW.setPipeline(p.depthAnim);list.draw(preW,eAA,false,'solid')}
      if(eCS.length){preW.setPipeline(p.coastDepthStatic);list.draw(preW,eCS,false,'solid')}
      if(eCA.length){preW.setPipeline(p.coastDepthAnim);list.draw(preW,eCA,false,'solid')}
      if(gAL.length){preW.setPipeline(p.depthBranch);list.draw(preW,gAL)}
      if(gCL.length){preW.setPipeline(p.coastDepthBranch);list.draw(preW,gCL)}
      preW.end()
      const reflected=encoder.beginRenderPass({label:'Above the waterline',colorAttachments:attachments(this.reflectionLight),depthStencilAttachment:{view:this.reflectionDepth,depthLoadOp:'load',depthStoreOp:'store'}})
      if(water.clip)reflected.setScissorRect(sx,sy,sw,sh)
      reflected.setBindGroup(0,group.bind);reflected.setBindGroup(1,this.probeBind)
      if(bAS.length){reflected.setPipeline(p.probeBodySolid);list.draw(reflected,bAS,false,'solid')}
      if(bCS.length){reflected.setPipeline(p.coastBodySolid);list.draw(reflected,bCS,false,'solid')}
      if(bAC.length){reflected.setPipeline(p.probeBody);list.draw(reflected,bAC,false,'cutout')}
      if(bCC.length){reflected.setPipeline(p.coastBody);list.draw(reflected,bCC,false,'cutout')}
      if(eAS.length){reflected.setPipeline(p.probeSolid);list.draw(reflected,eAS,false,'solid')}
      if(eAA.length){reflected.setPipeline(p.probeAnimSolid);list.draw(reflected,eAA,false,'solid')}
      if(eCS.length){reflected.setPipeline(p.coastEnvSolid);list.draw(reflected,eCS,false,'solid')}
      if(eCA.length){reflected.setPipeline(p.coastEnvAnimSolid);list.draw(reflected,eCA,false,'solid')}
      if(eAC.length||eAF.length){
        reflected.setPipeline(p.probe)
        if(eAC.length)list.draw(reflected,eAC,false,'cutout')
        if(eAF.length)list.draw(reflected,eAF)
      }
      if(eCC.length||eCF.length){
        reflected.setPipeline(p.coastEnv)
        if(eCC.length)list.draw(reflected,eCC,false,'cutout')
        if(eCF.length)list.draw(reflected,eCF)
      }
      if(gA.length){reflected.setPipeline(p.probeGrove);list.draw(reflected,gA)}
      if(gC.length){reflected.setPipeline(p.coastGrove);list.draw(reflected,gC)}
      if(eAG.length){reflected.setPipeline(p.probe);list.draw(reflected,eAG,true)}
      if(eCG.length){reflected.setPipeline(p.coastEnv);list.draw(reflected,eCG,true)}
      if(bAG.length){reflected.setPipeline(p.probeBody);list.draw(reflected,bAG,true)}
      if(bCG.length){reflected.setPipeline(p.coastBody);list.draw(reflected,bCG,true)}
      reflected.setPipeline(p.probeSky);reflected.draw(3);reflected.end()
    }
    const a=list.prepare(camera,focus,'scene',q===0?388:671)
    const body:Draw[]=[],interior:Draw[]=[],environment:Draw[]=[],surface:Draw[]=[],grove:Draw[]=[]
    for(const draw of a){
      const role=list.data[draw.first*24+20]
      const mesh=draw.model.model
      if(mesh==='river'||mesh==='nanaseStream'||mesh==='shiosaiInlet'||mesh==='lake_surface')surface.push(draw)
      else if(role>=24&&role<=26)interior.push(draw)
      else if(vehicleBody(role))body.push(draw)
      else if(draw.model.forest)grove.push(draw)
      else environment.push(draw)
    }
    const iSol:Draw[]=[],iCut:Draw[]=[],bSol:Draw[]=[],bCut:Draw[]=[],bFull:Draw[]=[],eStat:Draw[]=[],eAnim:Draw[]=[],eCut:Draw[]=[],eFull:Draw[]=[]
    if(!frame.photo){
      for(const d of interior){
        if(hasSolidSpan(d))iSol.push(d)
        if(hasCutSpan(d))iCut.push(d)
      }
      for(const d of body){
        const role=list.data[d.first*24+20]
        if(role===2&&(frame.hood||frame.cockpit)){bFull.push(d);continue}
        if(hasSolidSpan(d))bSol.push(d)
        if(hasCutSpan(d))bCut.push(d)
      }
      for(const d of environment){
        const role=list.data[d.first*24+20]
        if(d.hasFade||role===18||role===31){eFull.push(d);continue}
        if(hasSolidSpan(d))(d.allStatic?eStat:eAnim).push(d)
        if(hasCutSpan(d))eCut.push(d)
      }
      const leaves=grove.length?grove.filter(d=>list.data[d.first*24+20]!==42):[]
      const pre=encoder.beginRenderPass({label:'Depth pre-pass',colorAttachments:[],depthStencilAttachment:depth(this.depth)})
      pre.setBindGroup(0,this.main.bind)
      if(iSol.length){pre.setPipeline(p.depthAnim);list.draw(pre,iSol,false,'solid')}
      if(bSol.length){pre.setPipeline(p.depthBody);list.draw(pre,bSol,false,'solid')}
      if(eStat.length){pre.setPipeline(p.depthStatic);list.draw(pre,eStat,false,'solid')}
      if(eAnim.length){pre.setPipeline(p.depthAnim);list.draw(pre,eAnim,false,'solid')}
      if(leaves.length){pre.setPipeline(p.depthBranch);list.draw(pre,leaves)}
      pre.end()
    }
    const mainDepth:GPURenderPassDepthStencilAttachment=frame.photo?depth(this.depth):{view:this.depth,depthLoadOp:'load',depthStoreOp:'store'}
    const pass=encoder.beginRenderPass({colorAttachments:attachments(this.light,this.normals),depthStencilAttachment:mainDepth})
    pass.setBindGroup(0,this.main.bind);pass.setBindGroup(1,this.worldBind)
    if(frame.photo){
      const covers=a.filter(d=>{
        const i=d.first*24,role=list.data[i+20]
        return role>=24&&role<=26||(role===2||role===6)&&
          (list.data[i+12]-camera.position.x)**2+(list.data[i+14]-camera.position.z)**2<13**2
      })
      if(covers.length){pass.setPipeline(p.cover);list.draw(pass,covers)}
      if(interior.length){pass.setPipeline(p.interior);list.draw(pass,interior)}
      pass.setPipeline(p.body);list.draw(pass,body)
      pass.setPipeline(p.main);list.draw(pass,environment)
      if(grove.length){pass.setPipeline(p.grove);list.draw(pass,grove)}
    }else{
      if(iSol.length){pass.setPipeline(p.interiorSolid);list.draw(pass,iSol,false,'solid')}
      if(iCut.length){pass.setPipeline(p.interior);list.draw(pass,iCut,false,'cutout')}
      if(bSol.length){pass.setPipeline(p.bodySolid);list.draw(pass,bSol,false,'solid')}
      if(bCut.length||bFull.length){
        pass.setPipeline(p.body)
        if(bCut.length)list.draw(pass,bCut,false,'cutout')
        if(bFull.length)list.draw(pass,bFull)
      }
      if(eStat.length){
        const eRoad:Draw[]=[],eUrban:Draw[]=[],eTerr:Draw[]=[],eOther:Draw[]=[]
        for(const d of eStat){
          const c=d.model.matClass
          if(c===6)eRoad.push(d)
          else if(c===7)eUrban.push(d)
          else if(c===4)eTerr.push(d)
          else eOther.push(d)
        }
        if(eRoad.length){pass.setPipeline(p.mainRoad);list.draw(pass,eRoad,false,'solid')}
        if(eUrban.length){pass.setPipeline(p.mainUrban);list.draw(pass,eUrban,false,'solid')}
        if(eTerr.length){pass.setPipeline(p.mainTerrain);list.draw(pass,eTerr,false,'solid')}
        if(eOther.length){pass.setPipeline(p.mainSolid);list.draw(pass,eOther,false,'solid')}
      }
      if(eAnim.length){pass.setPipeline(p.mainAnimSolid);list.draw(pass,eAnim,false,'solid')}
      if(eCut.length||eFull.length){
        pass.setPipeline(p.main)
        if(eCut.length)list.draw(pass,eCut,false,'cutout')
        if(eFull.length)list.draw(pass,eFull)
      }
      if(grove.length){pass.setPipeline(p.grove);list.draw(pass,grove)}
    }
    if(surface.length){
      pass.setPipeline(p.openWater)
      pass.setBindGroup(1,this.waterBind)
      list.draw(pass,surface)
      pass.setBindGroup(1,this.worldBind)
    }
    pass.setPipeline(p.sky);pass.draw(3)
    {
      let glassPipe:GPURenderPipeline|undefined
      const run:Draw[]=[]
      for(const d of a){
        if(!d.model.glass)continue
        const role=list.data[d.first*24+20]
        const next=d.model.glassClass===0?p.glassSimple
          :vehicleBody(role)?p.glassBody
          :d.model.glassClass===1?(d.allStatic?p.glassEnv:p.glassEnvAnim)
          :p.glassPass
        if(next!==glassPipe){
          if(run.length){list.draw(pass,run,true);run.length=0}
          glassPipe=next;pass.setPipeline(next)
        }
        run.push(d)
      }
      if(run.length)list.draw(pass,run,true)
    }
    if(ghost&&ghost.opacity>.019){
      // Write only the nearest face into depth before shading it. Otherwise
      // every layer of the transparent body draws on top of its cabin.
      const car=list.prepare(camera,focus,'ghost',161)
      pass.setPipeline(p.ghostDepth)
      list.draw(pass,car);list.draw(pass,car,true)
      pass.setPipeline(p.ghostLight)
      list.draw(pass,car);list.draw(pass,car,true)
    }
    pass.end()
    if(this.uniforms[467]){
      // Reuse the instanced body and wheel transforms, reflected in each
      // contact plane. The small silhouette meshes are sufficient for the
      // filtered, half-resolution image except in high quality stills.
      const reflected=[]
      for(const draw of body){
        const index=24*draw.first
        const role=list.data[index+20]
        if(role===5||role===40||((role===2||role===3)&&(frame.hood||frame.cockpit)))continue
        if((list.data[index+12]-camera.position.x)**2+(list.data[index+14]-camera.position.z)**2>73**2)continue
        const model=draw.model
        if(!frame.lens?.busy&&model.reduced)reflected.push(list.reflection(draw))
        else reflected.push(draw)
      }
      const pool=encoder.beginRenderPass({label:'Vehicle reflections',colorAttachments:attachments(this.wetLight),depthStencilAttachment:depth(this.wetDepth)})
      pool.setPipeline(p.receivers)
      pool.setBindGroup(0,this.main.bind)
      pool.setBindGroup(1,this.postFinal)
      pool.draw(3)
      pool.setPipeline(p.imageDepth)
      pool.setBindGroup(1,this.worldBind)
      list.draw(pool,reflected)
      list.draw(pool,reflected,true)
      pool.setPipeline(p.image)
      list.draw(pool,reflected)
      list.draw(pool,reflected,true)
      pool.end()
    }
    if(!frame.lens?.busy){
      // All sub-frames of a long photographic exposure use the same meter.
      const read=encoder.beginComputePass()
      read.setPipeline(p.metering);read.setBindGroup(0,this.metering)
      read.dispatchWorkgroups(1)
      read.end()
    }
    if(smoky)this.plume.draw(encoder,this.width,this.height)
    screen(this.effects,p.effects,this.post)
    screen(this.glow,p.extract,this.post,this.mist)
    for(const level of this.diffusion)screen(level.target,p.diffusion,level.source)
    screen(this.bloom,p.spread,this.postSpread)
    screen(this.composed,p.finish,this.finishGroup)
    const back=this.frame%2
    const output=encoder.beginRenderPass({colorAttachments:attachments(this.context.getCurrentTexture().createView(),this.history[1-back])})
    output.setPipeline(p.resolve)
    output.setBindGroup(0,this.main.bind)
    output.setBindGroup(1,this.temporalGroups[back])
    output.draw(3)
    if(!frame.garage&&frame.weather.rain>.011&&camera.position.y<453){
      output.setPipeline(p.precipitation)
      output.draw(6,q===0?14336:q===1?32768:49152)
    }
    output.end()
    if(query)encoder.copyBufferToBuffer(this.iris,12,query.buffer!,0,20)
    list.upload()
    device.queue.submit([encoder.finish()])
    if(query)this.coverage.read(query)
    this.frame++
  }
}
