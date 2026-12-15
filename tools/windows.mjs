import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1600,height:900}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
await mkdir('artifacts',{recursive:true})
const shoot=name=>page.screenshot({path:'artifacts/window-'+name+'.png'})

const frames=n=>page.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame)},n)
const ready=async()=>{
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
}
try{
  await page.goto(server.resolvedUrls.local[0])
  await ready()
  await page.keyboard.press('Enter')
  const install=()=>page.evaluate(async()=>{
    const {session,renderer:g}=window.dev,device=g.device
    session.settings.camera=3
    session.settings.traffic=0
    session.warp(21)
    session.condition(2,true)
    // An open pane has tag 242 in the auxiliary attachment. Count the
    // pixels the rain and refraction passes must leave free of droplets.
    const scan=await device.createComputePipelineAsync({layout:'auto',compute:{
      entryPoint:'tally',module:device.createShaderModule({code:[
      '@group(0) @binding(0) var mask:texture_2d<f32>;',
      '@group(0) @binding(1) var<storage,read_write> count:atomic<u32>;',
      '@compute @workgroup_size(8,8) fn tally(@builtin(global_invocation_id) id:vec3u){',
      'if(any(id.xy>=textureDimensions(mask))){return;}',
      'if(round(textureLoad(mask,id.xy,0).a*255.)==242.){atomicAdd(&count,1u);}',
      '}'].join('\n')})}})
    const counter=device.createBuffer({size:4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})
    const output=device.createBuffer({size:4,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    window.tally=async()=>{
      const commands=device.createCommandEncoder()
      commands.clearBuffer(counter)
      const step=commands.beginComputePass()
      step.setPipeline(scan)
      step.setBindGroup(0,device.createBindGroup({layout:scan.getBindGroupLayout(0),entries:[
        {binding:0,resource:g.normals},{binding:1,resource:{buffer:counter}}]}))
      step.dispatchWorkgroups(Math.ceil(g.width/8),Math.ceil(g.height/8))
      step.end()
      commands.copyBufferToBuffer(counter,0,output,0,4)
      device.queue.submit([commands.finish()])
      await output.mapAsync(GPUMapMode.READ)
      const result=new Uint32Array(output.getMappedRange())[0]
      output.unmap()
      return result/(g.width*g.height)
    }
  })
  await install()
  const sample=()=>page.evaluate(()=>window.tally())
  const stop=async drop=>{
    await page.keyboard.press('j')
    await page.waitForFunction(drop=>window.dev.drive.windowTravel===drop,drop,{timeout:5500})
    await frames(4)
    return sample()
  }
  await page.keyboard.down('.')
  await page.waitForFunction(()=>window.dev.camera.glance>.99)
  await frames(8)
  await shoot('closed')
  const closed=await sample()
  const vent=await stop(.12)
  await shoot('vent')
  const half=await stop(.5)
  await shoot('half')
  const open=await stop(1)
  await shoot('open')
  console.log('Seal, vent, half, open',closed,vent,half,open)
  assert.ok(closed<.0001&&vent>=closed&&half>vent+.02&&open>half+.026)
  await page.keyboard.up('.')
  await page.reload();await ready()
  assert.equal(await page.evaluate(()=>window.dev.drive.windowTravel),1)
  await page.keyboard.press('Enter')
  await install()
  await page.evaluate(()=>window.dev.session.changeCar(4))
  await page.keyboard.down(',')
  await page.waitForFunction(()=>window.dev.camera.glance<-.99)
  await frames(13)
  const left=await sample()
  await shoot('left')
  assert.ok(left>.087)
  const shut=await stop(0)
  assert.ok(shut<.0001)
  await page.keyboard.up(',')
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await server.close()
}
