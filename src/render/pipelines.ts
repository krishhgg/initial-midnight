import beads from './shaders/beads.wgsl?raw'
import impressions from './shaders/tracks.wgsl?raw'
import particles from './shaders/plume.wgsl?raw'
import common from './shaders/common.wgsl?raw'
import beams from './shaders/beams.wgsl?raw'
import {wakeFloats} from './shipwater'
import {beamOffset,headlightFloats} from './headlights'
import opticalDepth from './shaders/atmosphere.wgsl?raw'
import clouds from './shaders/clouds.wgsl?raw'
import lightGrid from './shaders/light-grid.wgsl?raw'
import valley from './shaders/valley.wgsl?raw'
import evening from './shaders/evening.wgsl?raw'
import offices from './shaders/offices.wgsl?raw'
import wildlife from './shaders/wildlife.wgsl?raw'
import residents from './shaders/residents.wgsl?raw'
import parking from './shaders/parking.wgsl?raw'
import paint from './shaders/paint.wgsl?raw'
import forming from './shaders/sheets.wgsl?raw'
import dents from './shaders/dents.wgsl?raw'
import spectrum from './shaders/spectrum.wgsl?raw'
import water from './shaders/water.wgsl?raw'
import scene from './shaders/scene.wgsl?raw'
import meter from './shaders/meter.wgsl?raw'
import glare from './shaders/glare.wgsl?raw'
import rain from './shaders/rain.wgsl?raw'
import post from './shaders/post.wgsl?raw'
import staticShadow from './shaders/shadow.wgsl?raw'

export const hdrFormat:GPUTextureFormat='rgba16float'
export const auxFormat:GPUTextureFormat='rgba8unorm'
export const depthFormat:GPUTextureFormat='depth32float'
export const shadowFormat:GPUTextureFormat='depth24plus'
// Base view, one player and five opponents. Layout is shared with common.wgsl.
export const viewSize=(beamOffset+headlightFloats+wakeFloats+24)*4
const alphaBlend:GPUBlendState={
  color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha',operation:'add'},
  alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}
}

export async function programs(device:GPUDevice,format:GPUTextureFormat){
  const frag=GPUShaderStage.FRAGMENT
  const both=GPUShaderStage.VERTEX|frag
  const layout=(entries:GPUBindGroupLayoutEntry[])=>device.createBindGroupLayout({entries})
  const tex=(binding:number,depth=false,viewDimension:GPUTextureViewDimension='2d'):GPUBindGroupLayoutEntry=>({
    binding,visibility:frag,texture:{sampleType:depth?'depth':'float',viewDimension}
  })
  const global=layout([
    {binding:0,visibility:both,buffer:{type:'uniform',minBindingSize:viewSize}},
    {binding:1,visibility:frag,sampler:{}},{binding:2,visibility:both,sampler:{}},
    tex(3),tex(4),tex(5,false,'2d-array'),tex(6,false,'3d'),tex(7,false,'2d-array'),tex(8,false,'3d'),
    {binding:9,visibility:frag,buffer:{type:'read-only-storage'}},
    {binding:10,visibility:frag,buffer:{type:'read-only-storage'}},{...tex(11,false,'2d-array'),visibility:both},
    {binding:12,visibility:GPUShaderStage.VERTEX,buffer:{type:'read-only-storage'}},
    {binding:13,visibility:frag,buffer:{type:'read-only-storage'}},
    {binding:14,visibility:GPUShaderStage.VERTEX,buffer:{type:'read-only-storage'}}
  ])
  const hills=layout([tex(0)])
  const world=layout([tex(0,true),tex(1,true,'2d-array'),{binding:2,visibility:frag,sampler:{type:'comparison'}},tex(3),tex(4,false,'cube'),tex(5),tex(6),tex(7),tex(8),tex(9,false,'cube')])
  const fx=layout([tex(0),tex(1),tex(2,true),tex(3),tex(4),tex(5,true),tex(6,true,'2d-array'),
    {binding:7,visibility:frag,sampler:{type:'comparison'}},tex(8),{binding:9,visibility:frag,buffer:{type:'read-only-storage'}},tex(10)])
  // Finishing uses the glass field in place of the cascaded sun maps.
  // Keep the global + local texture count below the baseline WebGPU limit.
  const develop=layout([tex(0),tex(1),tex(2,true),tex(3),tex(4),tex(8),
    {binding:9,visibility:frag,buffer:{type:'read-only-storage'}},tex(10),tex(11)])
  const pipeline=(...groups:GPUBindGroupLayout[])=>device.createPipelineLayout({bindGroupLayouts:[global,...groups]})
  const worldLayout=pipeline(world),shadowLayout=pipeline(),postLayout=pipeline(fx)
  async function shader(label:string,source:string){
    const code='diagnostic(off, derivative_uniformity);\n'+common+'\n'+beams+'\n'+source
    const result=device.createShaderModule({label,code})
    const info=await result.getCompilationInfo()
    const issues=info.messages.filter(m=>m.type==='error')
    if(issues.length)throw Error(issues.map(m=>label+' '+m.lineNum+' '+m.message+'\n'+code.split('\n')[m.lineNum-1]).join('\n'))
    return result
  }

  const max:GPUBlendComponent={operation:'max',srcFactor:'one',dstFactor:'one'}
  function stamp(label:string,code:string,vertex:string,fragment:string){
    const module=device.createShaderModule({label,code})
    return device.createRenderPipelineAsync({
      label,layout:'auto',
      vertex:{module,entryPoint:vertex,buffers:[{arrayStride:32,stepMode:'instance',attributes:[
        {shaderLocation:0,offset:0,format:'float32x4'},{shaderLocation:1,offset:16,format:'float32x4'}
      ]}]},
      fragment:{module,entryPoint:fragment,targets:[{format:'rgba8unorm',blend:{color:max,alpha:max}}]}
    })
  }
  const sheets=shader('Body deformation',dents+'\n'+forming).then(module=>
    device.createComputePipelineAsync({label:'Panel shape',layout:'auto',compute:{module,entryPoint:'form'}}))
  const tracks=stamp('Tread and wake',impressions,'imprint','depositTrack')
  const film=stamp('Water on glass',beads,'beadV','beadF')
  const [optics,object,screen,atmosphere,exposure,plume,air,waves,storm,shadowMod]=await Promise.all([shader('atmosphere',opticalDepth),shader('world',lightGrid+'\n'+residents+'\n'+wildlife+'\n'+evening+'\n'+offices+'\n'+paint+'\n'+dents+'\n'+parking+'\n'+scene+'\n'+water),shader('finish',post+'\n'+glare),shader('weather',clouds),shader('meter',meter),shader('aerosol',particles),shader('valley',lightGrid+'\n'+valley),shader('water',spectrum),shader('rain',lightGrid+'\n'+rain),shader('shadow',staticShadow)])
  const vertices:GPUVertexBufferLayout[]=[
    {arrayStride:32,attributes:[
      {shaderLocation:0,offset:0,format:'float32x3'},
      {shaderLocation:1,offset:12,format:'snorm16x2'},
      {shaderLocation:2,offset:16,format:'unorm8x4'},
      {shaderLocation:3,offset:20,format:'unorm8x4'},
      {shaderLocation:4,offset:24,format:'float32x2'}
    ]},
    {arrayStride:96,stepMode:'instance',attributes:Array.from({length:6},(_,i)=>({
      shaderLocation:i+5,offset:i*16,format:'float32x4' as const
    }))}
  ]
  function make(module:GPUShaderModule,layout:GPUPipelineLayout,vert:string,entryPoint:string,targets:GPUColorTargetState[],depth?:GPUDepthStencilState,family?:number,opaqueOnly=false){
    return device.createRenderPipelineAsync({
      label:vert+' / '+entryPoint+(opaqueOnly?' (solid)':''),layout,
      vertex:{module,entryPoint:vert,buffers:vert==='full'||vert==='rainV'?[]:vertices},
      fragment:{module,entryPoint,targets,constants:family===undefined?{}:{family,reflectedView:entryPoint==='imageF'?1:0,opaqueOnly:opaqueOnly?1:0}},primitive:{topology:'triangle-list',cullMode:'none'},
      depthStencil:depth
    })
  }
  function depthOnly(module:GPUShaderModule,layout:GPUPipelineLayout,vert:string,depth:GPUDepthStencilState){
    return device.createRenderPipelineAsync({
      label:vert+' / depth',layout,
      vertex:{module,entryPoint:vert,buffers:vertices},
      primitive:{topology:'triangle-list',cullMode:'none'},
      depthStencil:depth
    })
  }
  const forward=[{format:hdrFormat},{format:auxFormat}]
  const high=[{format:hdrFormat}]
  const glass=[{format:hdrFormat,blend:alphaBlend},{format:auxFormat,writeMask:GPUColorWrite.ALPHA}]
  const z:GPUDepthStencilState={format:depthFormat,depthCompare:'greater',depthWriteEnabled:true}
  const readZ:GPUDepthStencilState={...z,depthCompare:'greater-equal',depthWriteEnabled:false}
  const shadow:GPUDepthStencilState={format:shadowFormat,depthCompare:'less',depthWriteEnabled:true,depthBias:2,depthBiasSlopeScale:1.8}
  const noColor=forward.map(t=>({...t,writeMask:0}))
  const atmosphereStage=(entryPoint:string)=>device.createComputePipelineAsync({
    label:entryPoint,layout:'auto',compute:{module:optics,entryPoint}
  })
  const [extinction,bounce,atmosphereView,near,far,leftBeam,rightBeam,nearStatic,farStatic,leftStatic,rightStatic,nearBody,farBody,leftBody,rightBody,nearSolid,farSolid,leftSolid,rightSolid,nearTrees,farTrees,depthStatic,depthBody,depthAnim,depthBranch,coastDepthStatic,coastDepthBody,coastDepthAnim,coastDepthBranch,cover,main,mainSolid,mainRoad,mainUrban,mainTerrain,mainAnimSolid,grove,body,bodySolid,interior,interiorSolid,receivers,imageDepth,image,glassPass,glassSimple,glassEnv,glassEnvAnim,glassBody,ghostDepth,ghostLight,sky,probe,probeSolid,probeAnimSolid,probeGrove,probeBody,probeBodySolid,probeSky,coastEnv,coastEnvSolid,coastEnvAnimSolid,coastGrove,coastBody,coastBodySolid,openWater,swell,cloud,fog,sunMask,effects,extract,diffusion,spread,finish,resolve,precipitation,metering,deposit,scatter,attenuate]=await Promise.all([
    atmosphereStage('extinction'),atmosphereStage('bounce'),atmosphereStage('atmosphereView'),
    make(object,shadowLayout,'nearV','shadowF',[],shadow),
    make(object,shadowLayout,'farV','shadowF',[],shadow),
    make(object,shadowLayout,'leftV','shadowF',[],shadow),
    make(object,shadowLayout,'rightV','shadowF',[],shadow),
    depthOnly(shadowMod,shadowLayout,'nearV',shadow),
    depthOnly(shadowMod,shadowLayout,'farV',shadow),
    depthOnly(shadowMod,shadowLayout,'leftV',shadow),
    depthOnly(shadowMod,shadowLayout,'rightV',shadow),
    depthOnly(object,shadowLayout,'bodyNearV',shadow),
    depthOnly(object,shadowLayout,'bodyFarV',shadow),
    depthOnly(object,shadowLayout,'bodyLeftV',shadow),
    depthOnly(object,shadowLayout,'bodyRightV',shadow),
    depthOnly(object,shadowLayout,'solidNearV',shadow),
    depthOnly(object,shadowLayout,'solidFarV',shadow),
    depthOnly(object,shadowLayout,'solidLeftV',shadow),
    depthOnly(object,shadowLayout,'solidRightV',shadow),
    make(object,shadowLayout,'lowSunV','branchShadowF',[],shadow),
    make(object,shadowLayout,'highSunV','branchShadowF',[],shadow),
    // A small bias away from the camera leaves the regular opaque depth
    // comparison untouched, including overlapping decals and kerbs.
    depthOnly(shadowMod,shadowLayout,'mainV',{...z,depthBias:-4,depthBiasSlopeScale:-.052}),
    depthOnly(object,shadowLayout,'bodyDepthV',{...z,depthBias:-4,depthBiasSlopeScale:-.052}),
    depthOnly(object,shadowLayout,'sceneDepthV',{...z,depthBias:-4,depthBiasSlopeScale:-.052}),
    make(object,shadowLayout,'branchDepthV','branchDepthF',[],{...z,depthBias:-4,depthBiasSlopeScale:-.052}),
    make(shadowMod,shadowLayout,'coastStaticV','coastStaticClipF',[],{...z,depthBias:-4,depthBiasSlopeScale:-.052}),
    make(object,shadowLayout,'coastBodyV','coastClipF',[],{...z,depthBias:-4,depthBiasSlopeScale:-.052}),
    make(object,shadowLayout,'coastAnimV','coastClipF',[],{...z,depthBias:-4,depthBiasSlopeScale:-.052}),
    make(object,shadowLayout,'branchDepthV','coastBranchDepthF',[],{...z,depthBias:-4,depthBiasSlopeScale:-.052}),
    make(object,worldLayout,'sceneV','coverF',noColor,{...z,depthBias:-4,depthBiasSlopeScale:-.052}),
    make(object,worldLayout,'sceneV','mainF',forward,z,0),
    make(object,worldLayout,'staticV','mainF',forward,z,0,true),
    make(object,worldLayout,'staticV','mainF',forward,z,6,true),
    make(object,worldLayout,'staticV','mainF',forward,z,7,true),
    make(object,worldLayout,'staticV','mainF',forward,z,4,true),
    make(object,worldLayout,'sceneV','mainF',forward,z,0,true),
    make(object,worldLayout,'groveV','mainF',forward,z,4),
    make(object,worldLayout,'bodyV','mainF',forward,z,1),
    make(object,worldLayout,'bodyV','mainF',forward,z,1,true),
    make(object,worldLayout,'sceneV','mainF',forward,z,2),
    make(object,worldLayout,'sceneV','mainF',forward,z,2,true),
    make(screen,postLayout,'full','receivers',[noColor[0]],{...z,depthCompare:'always'}),
    make(object,worldLayout,'imageV','imageDepth',[noColor[0]],{...z,depthBias:-4,depthBiasSlopeScale:-.052}),
    make(object,worldLayout,'imageV','imageF',high,z,1),
    make(object,worldLayout,'sceneV','transparentF',glass,readZ),
    make(object,worldLayout,'sceneV','simpleGlassF',glass,readZ),
    make(object,worldLayout,'staticV','transparentF',glass,readZ,5),
    make(object,worldLayout,'sceneV','transparentF',glass,readZ,5),
    make(object,worldLayout,'bodyV','transparentF',glass,readZ,1),
    make(object,worldLayout,'sceneV','maskF',noColor,z),
    make(object,worldLayout,'sceneV','ghostF',[{format:hdrFormat,blend:alphaBlend},noColor[1]],{...readZ,depthCompare:'equal'}),
    make(object,worldLayout,'full','skyF',forward,readZ),
    make(object,worldLayout,'sceneV','probeF',high,z,0),
    make(object,worldLayout,'staticV','probeF',high,z,0,true),
    make(object,worldLayout,'sceneV','probeF',high,z,0,true),
    make(object,worldLayout,'groveV','probeF',high,z,4),
    make(object,worldLayout,'bodyV','probeF',high,z,1),
    make(object,worldLayout,'bodyV','probeF',high,z,1,true),
    make(object,worldLayout,'full','probeSky',high,readZ),
    make(object,worldLayout,'sceneV','coastF',high,z,0),
    make(object,worldLayout,'staticV','coastF',high,z,0,true),
    make(object,worldLayout,'sceneV','coastF',high,z,0,true),
    make(object,worldLayout,'groveV','coastF',high,z,4),
    make(object,worldLayout,'bodyV','coastF',high,z,1),
    make(object,worldLayout,'bodyV','coastF',high,z,1,true),
    make(object,worldLayout,'waterV','waterF',forward,z),
    device.createComputePipelineAsync({label:'Gravity and capillary waves',layout:'auto',compute:{module:waves,entryPoint:'spectrum'}}),
    device.createComputePipelineAsync({label:'Cloud integration',layout:'auto',compute:{module:atmosphere,entryPoint:'clouds'}}),
    device.createComputePipelineAsync({label:'Valley air',layout:'auto',compute:{module:air,entryPoint:'valley'}}),
    make(atmosphere,pipeline(hills),'full','transmission',[{format:'rg8unorm'}]),
    make(screen,postLayout,'full','effects',high),
    make(screen,postLayout,'full','extract',[...high,{format:'rg16float'}]),
    make(screen,postLayout,'full','diffusion',high),
    make(screen,postLayout,'full','spread',high),
    make(screen,pipeline(develop),'full','finish',high),
    make(screen,postLayout,'full','resolve',[{format},{format:hdrFormat}]),
    make(storm,postLayout,'rainV','rainF',[{format,blend:alphaBlend},{format:hdrFormat,writeMask:0}]),
    device.createComputePipelineAsync({label:'Exposure',layout:'auto',compute:{module:exposure,entryPoint:'expose'}}),
    device.createComputePipelineAsync({label:'Source deposition',layout:'auto',compute:{module:plume,entryPoint:'deposit'}}),
    device.createComputePipelineAsync({label:'Smoke lighting',layout:'auto',compute:{module:plume,entryPoint:'scatterMist'}}),
    device.createComputePipelineAsync({label:'Smoke transmission',layout:'auto',compute:{module:plume,entryPoint:'attenuate'}})
  ])
  return {sheets:await sheets,film:await film,develop,tracks:await tracks,extinction,bounce,atmosphereView,global,hills,world,fx,near,far,leftBeam,rightBeam,nearStatic,farStatic,leftStatic,rightStatic,nearBody,farBody,leftBody,rightBody,nearSolid,farSolid,leftSolid,rightSolid,nearTrees,farTrees,depthStatic,depthBody,depthAnim,depthBranch,coastDepthStatic,coastDepthBody,coastDepthAnim,coastDepthBranch,cover,main,mainSolid,mainRoad,mainUrban,mainTerrain,mainAnimSolid,grove,body,bodySolid,interior,interiorSolid,receivers,imageDepth,image,glassPass,glassSimple,glassEnv,glassEnvAnim,glassBody,ghostDepth,ghostLight,sky,probe,probeSolid,probeAnimSolid,probeGrove,probeBody,probeBodySolid,probeSky,coastEnv,coastEnvSolid,coastEnvAnimSolid,coastGrove,coastBody,coastBodySolid,openWater,swell,cloud,fog,sunMask,effects,extract,diffusion,spread,finish,resolve,precipitation,metering,deposit,scatter,attenuate}
}
export type Programs=Awaited<ReturnType<typeof programs>>
