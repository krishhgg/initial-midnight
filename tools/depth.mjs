import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

// A covered pixel must be overwritten by its actual surface before
// compositing. Leave a negative, impossible radiance in the clear.
const site=await createServer({logLevel:'error',server:{host:'127.0.0.1',hmr:false,watch:null}})
await site.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const viewport={width:Number(process.env.WIDTH??1440),height:Number(process.env.HEIGHT??810)}
const page=await browser.newPage({viewport,deviceScaleFactor:1})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
try{
  await page.goto(site.resolvedUrls.local[0])
  await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:45000})
  assert.deepEqual(errors,[])
  const scans=await page.evaluate(async()=>{
    const {renderer:g,session}=window.dev
    const open=GPUCommandEncoder.prototype.beginRenderPass
    GPUCommandEncoder.prototype.beginRenderPass=function(d){
      const first=d.colorAttachments[0]
      if(first&&first.view===g.light)first.clearValue=[-10,-10,-10,-10]
      return open.call(this,d)
    }
    const dev=g.device
    const code=[
      '@group(0) @binding(0) var light:texture_2d<f32>;',
      'struct Defects{ holes:atomic<u32>, first:atomic<u32>, }',
      '@group(0) @binding(1) var<storage,read_write> output:Defects;',
      '@compute @workgroup_size(8,8) fn check(@builtin(global_invocation_id) id:vec3u){',
      'let size=textureDimensions(light);',
      'if(any(id.xy>=size)){return;}',
      'if(all(textureLoad(light,id.xy,0).rgb<vec3f(-.8))){',
      'atomicAdd(&output.holes,1u);atomicMax(&output.first,id.x+id.y*size.x);}}'
    ].join('\n')
    const program=await dev.createComputePipelineAsync({layout:'auto',compute:{module:dev.createShaderModule({code}),entryPoint:'check'}})
    const frame=()=>new Promise(requestAnimationFrame)
    const count=dev.createBuffer({size:8,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST|GPUBufferUsage.STORAGE})
    const dst=dev.createBuffer({size:64,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    session.settings.traffic=0
    const cameras=[
      [3,308,2,1,'hood'],[4,69,6,1],[8,247,4,3],[9,205,1,2,'cockpit'],[1,1519,6,1],
      [3,159,2,3],[3,474,0,0],[3,543,6,1,'hood'],[3,954,2,1],
      [5,55,0,3],[5,298,2,2,'cockpit'],[6,159,3,0],[7,258,0,5],
      [0,54,0,0],[0,327,0,1],[0,1247,2,0],[0,3106,3,2,'hood'],
      [2,397,1,0],[4,228,0,3],[10,616,5,2],[18,640,4,1],
      [21,821,2,3],[25,555,5,3],[26,85,4,6,'hood'],[34,220,1,3],
      [30,720,6,1],[30,1443,4,0],[30,1690,4,0],[30,1956,5,0],
      [41,74,2,3],[43,90,0,0],[48,160,1,1,'hood']
    ]
    const rows=[]
    for(const shot of cameras){
      window.sample(...shot)
      await frame()
      const bind=dev.createBindGroup({layout:program.getBindGroupLayout(0),entries:[
        {binding:0,resource:g.light},{binding:1,resource:{buffer:count}}
      ]})
      for(let j=0;j<8;j++){
        await frame()
        const enc=dev.createCommandEncoder()
        enc.clearBuffer(count)
        const pass=enc.beginComputePass()
        pass.setPipeline(program)
        pass.setBindGroup(0,bind)
        pass.dispatchWorkgroups(Math.ceil(g.width/8),Math.ceil(g.height/8))
        pass.end()
        enc.copyBufferToBuffer(count,0,dst,8*j,8)
        dev.queue.submit([enc.finish()])
      }
      await dst.mapAsync(GPUMapMode.READ)
      const stats=new Uint32Array(dst.getMappedRange())
      let holes=0,locations=[]
      for(let j=0;j<16;j+=2){
        holes+=stats[j]
        if(stats[j])locations.push([stats[j+1]%g.width,Math.floor(stats[j+1]/g.width)])
      }
      dst.unmap()
      rows.push({shot,holes,locations})
    }
    dst.destroy();count.destroy()
    return rows
  })
  console.log(scans.length*8,'depth checks at',viewport)
  for(const scan of scans.filter(row=>row.holes))console.log(JSON.stringify(scan))
  assert.deepEqual(errors,[])
  assert.equal(scans.reduce((sum,test)=>sum+test.holes,0),0,'some prepass pixels received no colour')
}finally{await browser.close();await site.close()}
