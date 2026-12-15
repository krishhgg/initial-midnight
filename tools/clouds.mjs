import { chromium } from '@playwright/test'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const width=Number(process.env.WIDTH??1440)
const height=Number(process.env.HEIGHT??810)
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5187,host:'127.0.0.1'}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--disable-background-timer-throttling']})
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,acceptDownloads:true})
let errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(!['debug','info'].includes(m.type())&&errors.length<5)console.log(m.type(),m.text().slice(0,2000))})
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
try{
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:45000})
 assert.deepEqual(errors,[])
 const groups=await page.evaluate(async()=>{
   const {session,drive,renderer}=window.dev
   const {kogane}=await import('/src/sim/roads.ts')
   const count=49
   const d=window.gpu
   const size=512*80*4
   const samples=d.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
   const data=d.createBuffer({size:size*count,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
   const module=d.createShaderModule({code:`
    @group(0) @binding(0) var sky:texture_2d<f32>;
    @group(0) @binding(1) var<storage,read_write> output:array<u32>;
    @compute @workgroup_size(8,8)
    fn sampleSky(@builtin(global_invocation_id) s:vec3u){
      let q=vec2u((s.x/4u)*16u+s.x%4u,40u+(s.y/4u)*12u+s.y%4u);
      let light=textureLoad(sky,q,0);
      output[s.y*512u+s.x]=pack2x16float(light.ra);
    }
   `})
   const program=await d.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'sampleSky'}})
   const bind=d.createBindGroup({layout:program.getBindGroupLayout(0),entries:[
     {binding:0,resource:renderer.sky},{binding:1,resource:{buffer:samples}}
   ]})
   window.sample(14,3800,1,1)
   session.screen='drive'
   let s=3800
   session.tick=()=>{
     s+=.25
     drive.place(kogane.at(s,-1.5),30)
   }
   for(let j=0;j<count;j++){
     await new Promise(requestAnimationFrame)
     const op=d.createCommandEncoder()
     const pass=op.beginComputePass()
     pass.setPipeline(program)
     pass.setBindGroup(0,bind)
     pass.dispatchWorkgroups(64,10)
     pass.end()
     op.copyBufferToBuffer(samples,0,data,j*size,size)
     d.queue.submit([op.finish()])
   }
   await data.mapAsync(GPUMapMode.READ)
   const atlas=new Uint32Array(data.getMappedRange())
   const phases=[]
   for(let j=1;j<count;j++){
     const bucket=Array(16).fill(0)
     const base=j*size/4
     for(let i=0;i<size/4;i++){
       if(atlas[base+i]!==atlas[base+i-size/4])bucket[i%4+4*(Math.floor(i/512)%4)]++
     }
     phases.push(bucket)
   }
   samples.destroy();data.destroy()
   return phases
 })
 for(let i=0;i<3;i++){
   const phases=groups.slice(i*16,i*16+16)
   const indices=phases.map(c=>c.findIndex(v=>v>0))
   console.log('Sky pass',i+1,indices.join(' '),'minimum changed',Math.min(...phases.map(c=>Math.max(...c))))
   assert.equal(new Set(indices).size,16)
   for(const row of phases){
     assert.equal(row.filter(n=>n>0).length,1)
     assert.ok(Math.max(...row)>420)
   }
 }
 assert.deepEqual(errors,[])
 console.log('Pass three complete sky refreshes at 108 km/h')
}finally{await browser.close();await server.close()}
