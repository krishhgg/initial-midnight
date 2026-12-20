import {coverField} from '../sim/canopies'
import type {Region} from './region'
import {makeField,shoreOccluders,skyGrid} from './skylight'
import skyBake from './shaders/skylight.wgsl?raw'
import aggregate from './bakes/aggregate.webp'
import fracture from './bakes/fracture.webp'
import basalt from './bakes/basalt.webp'
import duff from './bakes/duff.webp'
import duffNormal from './bakes/duff_normal.webp'
import bark from './bakes/bark.webp'
import asahi from './bakes/asahi.webp'
import summit from './bakes/summit.webp'
import shin0 from './bakes/shin0.webp'
import shin1 from './bakes/shin1.webp'
import shin2 from './bakes/shin2.webp'
import shin3 from './bakes/shin3.webp'
import yakisugi from './bakes/yakisugi.webp'
import cove from './bakes/cove.webp'
import hamabe from './bakes/hamabe.webp'
import parking from './bakes/parking.webp'
import silt from './bakes/silt.webp'
import gouge from './bakes/gouge.webp'
import drinks from './bakes/drinks.webp'
import mizuno from './bakes/mizuno.webp'
import stands from './bakes/stands.webp'
import tsubaki from './bakes/tsubaki.webp'
import coveLight from './bakes/cove_light.webp'
import tea from './bakes/tea.webp'
import sencha from './bakes/sencha.webp'
import folds from './bakes/sencha_folds.webp'
import bends from './bakes/bends.webp'
import routes from './bakes/routes.webp'
import freight from './bakes/freight.webp'
import mio from './bakes/mio.webp'
import civil from './bakes/civil.webp'
import enamel from './bakes/enamel.webp'
import firn from './bakes/firn.webp'
import { paving } from './paving'
import type { World } from './mesh'
import faces from './bakes/signs.png'
import { foliage } from './artwork'
import {pavement} from '../sim/pavement'
export async function textureBank(device:GPUDevice,map:Promise<Region>){
  const sign=new Image()
  sign.src=faces
  const signDecode=sign.decode()
  const volume=weatherVolume(device)
  const skyModule=device.createShaderModule({label:'Diffuse sky integration',code:skyBake})
  const skyPipe=device.createComputePipelineAsync({label:'Sky visibility',layout:'auto',compute:{module:skyModule,entryPoint:'integrate'}})
  const usage=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT
  let waves!:GPUTextureView,tracks!:GPUTextureView
  const mipScratch=new Map<string,{el:HTMLCanvasElement,ctx:CanvasRenderingContext2D}>()
  function scratchCanvas(w:number,h:number){
    const key=w+'x'+h
    let entry=mipScratch.get(key)
    if(!entry){
      const el=document.createElement('canvas')
      el.width=w;el.height=h
      entry={el,ctx:el.getContext('2d')!}
      mipScratch.set(key,entry)
    }
    return entry
  }
  function textures(list:(HTMLCanvasElement|HTMLImageElement)[],extra=false){
    const n=list[0].width,h=list[0].height
    const mips=1+Math.floor(Math.log2(Math.max(n,h)))
    const target=device.createTexture({size:[n,h,list.length+2*Number(extra)],format:'rgba8unorm',mipLevelCount:mips,
      usage:extra?usage|GPUTextureUsage.STORAGE_BINDING:usage})
    if(extra){
      if(n!==1024||h!==1024||list.length<7)throw Error('Unexpected material atlas dimensions')
      device.queue.writeTexture({texture:target,origin:[0,0,10]},coverField,{bytesPerRow:n*4},[n,h])
      // Wave dispersion uses mip 2. Store tyre tracks in mip 0 of that
      // layer so the material layout stays inside the WebGPU texture limit.
      tracks=target.createView({dimension:'2d',baseArrayLayer:6,arrayLayerCount:1,baseMipLevel:0,mipLevelCount:1})
      waves=target.createView({dimension:'2d',baseArrayLayer:6,arrayLayerCount:1,baseMipLevel:2,mipLevelCount:1})
    }
    for(let i=0;i<list.length;i++){
      let source=list[i]
      const layer=extra&&i>=9?i+2:extra&&i>=6?i+1:i
      for(let j=0;j<mips;j++){
        const d=Math.max(1,n>>j),height=Math.max(1,h>>j)
        if(j>0){
          const {el,ctx}=scratchCanvas(d,height)
          ctx.clearRect(0,0,d,height)
          ctx.drawImage(source,0,0,d,height)
          source=el
        }
        device.queue.copyExternalImageToTexture({source},{texture:target,origin:[0,0,layer],mipLevel:j},[d,height])
      }
    }
    return target.createView({dimension:list.length>1?'2d-array':'2d'})
  }
  const plants=foliage()
  const atlas=await Promise.all([basalt,duff,duffNormal,bark,asahi,firn,enamel,civil,mio,freight,routes,shin0,shin1,shin2,shin3,summit,aggregate,fracture,bends,sencha,folds,tea,cove,yakisugi,coveLight,hamabe,tsubaki,parking,stands,silt,gouge,mizuno,drinks].map(async url=>{
    const src=new Image()
    src.src=url
    await src.decode()
    const tile=document.createElement('canvas')
    tile.width=src.width;tile.height=src.height
    tile.getContext('2d')!.drawImage(src,0,0)
    return tile
  }))
  const trees=textures(await plants)
  await signDecode
  const artwork=textures([sign])
  const n=1024
  const result=device.createTexture({size:[n,n],format:'rgba8unorm',mipLevelCount:11,usage})
  let src=pavement()
  for(let level=0;level<11;level++){
    const d=n>>level
    device.queue.writeTexture({texture:result,mipLevel:level},src,{bytesPerRow:4*d},[d,d])
    const dst=new Uint8Array(d*d)
    for(let y=0;y<d;y+=2)for(let x=0;x<d;x+=2)for(let k=0;k<4;k++){
      const p=(x+d*y)*4+k
      dst[(x+y*d/2)*2+k]=(src[p]+src[p+4]+src[p+4*d]+src[p+4*d+4])*.25
    }
    src=dst
  }
  const sampler=device.createSampler({addressModeU:'repeat',addressModeV:'repeat',magFilter:'linear',minFilter:'linear',mipmapFilter:'linear',maxAnisotropy:4})
  const linear=device.createSampler({addressModeU:'clamp-to-edge',addressModeV:'clamp-to-edge',magFilter:'linear',minFilter:'linear',mipmapFilter:'linear'})
  const compare=device.createSampler({magFilter:'linear',minFilter:'linear',compare:'less-equal'})
  const surfaces=textures(atlas,true)
  const ground=textures([paving()])
  const {world,survey}=await map
  const diffuse=canopy(device,world,skyPipe,survey?.field)
  const hills=heightfield(device,world)
  return {artwork,trees,surfaces,waves,tracks,paving:ground,...await diffuse,hills,volume:await volume,noise:result.createView(),sampler,linear,compare}
}

import volumeShader from './shaders/volume.wgsl?raw'

export async function weatherVolume(device:GPUDevice){
  const dimension=96
  const texture=device.createTexture({size:[dimension,dimension,dimension],dimension:'3d',format:'rgba8unorm',
    usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING})
  const compute=device.createShaderModule({label:'Cloud noise',code:volumeShader})
  const info=await compute.getCompilationInfo()
  const errors=info.messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(m=>'Clouds '+m.lineNum+' '+m.message).join('\n'))
  const pipe=await device.createComputePipelineAsync({layout:'auto',compute:{module:compute,entryPoint:'bake'}})
  const group=device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:texture.createView()}]})
  const encoder=device.createCommandEncoder()
  const pass=encoder.beginComputePass()
  pass.setPipeline(pipe)
  pass.setBindGroup(0,group)
  pass.dispatchWorkgroups(dimension/4,dimension/4,dimension/4)
  pass.end()
  device.queue.submit([encoder.finish()])
  return texture.createView()
}

// Integrate the terrain and the footprint of each real crown, rooftop and
// boulder once at load. The main shading pass needs two bilinear fetches.
async function canopy(device:GPUDevice,world:World,pipeline:Promise<GPUComputePipeline>,field=makeField(world)){
  const {width,height}=skyGrid
  const source=device.createTexture({size:[width,height],format:'rgba16uint',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
  device.queue.writeTexture({texture:source},field,{bytesPerRow:width*8},[width,height])
  const shoreline=shoreOccluders(field)
  const tex=device.createTexture({size:[width,height,2],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING})
  const result=tex.createView({dimension:'2d-array'})
  const program=await pipeline
  const group=device.createBindGroup({layout:program.getBindGroupLayout(0),entries:[
    {binding:0,resource:source.createView()},{binding:1,resource:result}
  ]})
  const encoder=device.createCommandEncoder()
  const pass=encoder.beginComputePass()
  pass.setPipeline(program);pass.setBindGroup(0,group)
  pass.dispatchWorkgroups(width/8,height/8)
  pass.end()
  device.queue.submit([encoder.finish()])
  source.destroy()
  return {canopy:result,shoreline}
}

const halfBase=new Uint32Array(512),halfShift=new Uint32Array(512)
for(let i=0;i<256;i++){
  const e=i-127
  if(e< -27){halfBase[i]=0;halfBase[i|256]=0x8000;halfShift[i]=24;halfShift[i|256]=24}
  else if(e< -14){halfBase[i]=0x0400>>(-e-14);halfBase[i|256]=halfBase[i]|0x8000;halfShift[i]=-e-1;halfShift[i|256]=-e-1}
  else if(e<=15){halfBase[i]=(e+15)<<10;halfBase[i|256]=halfBase[i]|0x8000;halfShift[i]=13;halfShift[i|256]=13}
  else if(e<128){halfBase[i]=0x7c00;halfBase[i|256]=0xfc00;halfShift[i]=24;halfShift[i|256]=24}
  else{halfBase[i]=0x7c00;halfBase[i|256]=0xfc00;halfShift[i]=13;halfShift[i|256]=13}
}
function heightfield(device:GPUDevice,world:World){
  const len=world.horizon.length,n=Math.sqrt(len)
  const tex=device.createTexture({size:[n,n],format:'r16float',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
  const terrain=new Uint16Array(len)
  const bits=new Uint32Array(world.horizon.buffer,world.horizon.byteOffset,len)
  for(let i=0;i<len;i++){
    const f=bits[i],e=(f>>>23)&0x1ff
    terrain[i]=halfBase[e]+((f&0x007fffff)>>>halfShift[e])
  }
  device.queue.writeTexture({texture:tex},terrain,{bytesPerRow:n*2},[n,n])
  return tex.createView()
}
