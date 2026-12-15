import { chromium } from '@playwright/test'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1440,height:810}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  const agreement=await page.evaluate(async()=>{
    const {pavement,filmAt,runoff}=await import('/src/sim/pavement.ts')
    const {roads}=await import('/src/sim/roads.ts')
    const d=window.gpu
    const raw=(await import('/src/render/shaders/scene.wgsl?raw')).default
    const source=raw.slice(raw.indexOf('fn roadDepth('),raw.indexOf('fn projectedLight('))
    const program=d.createShaderModule({code:source+`
      struct Probe{p:vec4f,n:vec4f}
      @group(0) @binding(0) var road:texture_2d<f32>;
      @group(0) @binding(1) var repeatS:sampler;
      @group(0) @binding(2) var<storage,read> probes:array<Probe>;
      @group(0) @binding(3) var<storage,read_write> result:array<f32>;
      @compute @workgroup_size(64) fn compare(@builtin(global_invocation_id) cell:vec3u){
        let q=probes[cell.x];
        let wear=textureSampleLevel(road,repeatS,q.p.xy*.041+.35,0.).g;
        let relief=textureSampleLevel(road,repeatS,q.p.xy*.147,0.).g;
        result[cell.x]=roadDepth(wear,relief,q.p.z,q.p.w,q.n.xyz);
      }`})
    const pipe=await d.createComputePipelineAsync({layout:'auto',compute:{module:program,entryPoint:'compare'}})
    const texture=d.createTexture({size:[1024,1024],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
    d.queue.writeTexture({texture},pavement(),{bytesPerRow:4096},[1024,1024])
    const sr=d.createSampler({addressModeU:'repeat',addressModeV:'repeat',magFilter:'linear',minFilter:'linear'})
    const n=16384,data=new Float32Array(n*8),reference=new Float32Array(n)
    for(let i=0;i<n;i++){
      const r=roads[i%roads.length]
      const lateral=Math.sin(i*3.99)*4.57
      const p=r.at((i*.617241%1)*r.length,lateral)
      const wet=i%5===0?.57:1
      data.set([p.x,p.z,lateral,wet,p.slope,1,p.bank,1],i*8)
      reference[i]=filmAt(p.x,p.z,lateral,wet,runoff(p.slope,p.bank))
    }
    const probe=d.createBuffer({size:data.byteLength,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.STORAGE})
    const out=d.createBuffer({size:n*4,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.STORAGE})
    const download=d.createBuffer({size:n*4,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    const group=d.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[texture.createView(),sr,{buffer:probe},{buffer:out}].map((resource,binding)=>({binding,resource}))})
    d.queue.writeBuffer(probe,0,data)
    const commands=d.createCommandEncoder()
    const pass=commands.beginComputePass()
    pass.setPipeline(pipe);pass.setBindGroup(0,group);pass.dispatchWorkgroups(n/64);pass.end()
    commands.copyBufferToBuffer(out,0,download,0,n*4)
    d.queue.submit([commands.finish()]);await download.mapAsync(GPUMapMode.READ)
    const depths=new Float32Array(download.getMappedRange())
    const errors=depths.map((depth,i)=>Math.abs(depth-reference[i])).sort()
    const stats={samples:n,mean:errors.reduce((a,b)=>a+b,0)/n,p99:errors[Math.floor(n*.99)],worst:errors[n-1]}
    download.unmap()
    for(const obj of [texture,probe,out,download])obj.destroy()
    return stats
  })
  console.log('Tyre / surface depth (mm)',agreement)
  assert.ok(agreement.p99<.054&&agreement.worst<.178)
  for(const [name,road,distance,sky,offset,grip,delay] of [
    ['street',5,363,3,-1.98,0,0],['dry',13,76,1,-2.3,1,.51],
    ['puddle',3,327,2,-2.29,0,0],['snow',18,612,2,-.68,.531,.35],
    ['hill',0,102,0,-2.28,.635,.22],['refill',5,363,3,-1.98,0,2.6],
    ['lap',13,76,1,-2.3,1,283],['uphill',18,612,2,-.68,.531,224],
    ['expired',13,76,1,-2.3,1,730]
  ]){
    const result=await page.evaluate(async([road,distance,sky,offset,grip,delay])=>{
      const {camera,session,drive:v,effects,renderer:g}=window.dev
      const {roads}=await import('/src/sim/roads.ts')
      const r=roads[road]
      session.settings.traffic=0
      window.sample(road,distance,1,sky,'chase',0,.1,1,22.3)
      const frozen=road===18
      const h=(s,d=0)=>r.at(s,offset+.68*Math.sin(.201*(s-distance))+d)
      const point=h(distance-12.3,-2.13),target=h(distance-4.8)
      camera.chase=function(){
        const cam=this.camera
        cam.position.set(point.x,point.y+(frozen?3.6:2.489),point.z)
        cam.lookAt(target.x,target.y+.3,target.z)
        cam.fov=44;cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
      }
      const wet=session.forecast.current.wet
      for(let i=160;i>=0;i--){
        const p=h(distance-i*.386)
        v.place(p,23.16)
        v.skid=grip
        v.a+=.359*grip
        effects.update(1/60,v,wet)
      }
      effects.tracks.advance(delay)
      // At lap age, neither smoke nor lingering spray can obscure the road.
      if(delay>3)effects.points.length=0
      const image=async()=>{
        g.frame=11;g.lastEye.setScalar(Infinity);g.valid=false
        for(let i=0;i<20;i++)await new Promise(requestAnimationFrame)
        const src=document.querySelector('#world'),c=document.createElement('canvas')
        c.width=src.width;c.height=src.height
        const ctx=c.getContext('2d')
        ctx.drawImage(src,0,0)
        return ctx.getImageData(0,0,c.width,c.height).data
      }
      const tracks=effects.tracks
      effects.tracks=undefined
      const ref=await image()
      effects.tracks=tracks
      const test=await image()
      let changed=0,upper=0
      for(let i=0;i<ref.length;i+=4){
        const e=Math.abs(ref[i]-test[i])+Math.abs(ref[i+1]-test[i+1])+Math.abs(ref[i+2]-test[i+2])
        if(e>22){
          changed++
          if(i<ref.length*.285)upper++
        }
      }
      return {segments:g.tracks.count,changed,upper}
    },[road,distance,sky,offset,grip,delay])
    console.log(name,result)
    await page.screenshot({path:'artifacts/traces-'+name+'.png'})
    if(name==='refill'||name==='expired')assert.equal(result.changed,0)
    else assert.ok(result.segments>(delay>60?30:100)&&result.changed>100&&result.upper<60)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
