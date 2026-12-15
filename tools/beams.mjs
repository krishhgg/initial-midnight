import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5182,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1440,height:810}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1600))})
page.on('pageerror',e=>errors.push(e.message))
const shoot=async name=>page.screenshot({path:'artifacts/beam-'+name+'.png'})
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  await page.evaluate(async()=>{
    const {session,drive:v,renderer:g}=window.dev
    const {apron}=await import('/src/sim/roads.ts')
    const {cars}=await import('/src/sim/cars.ts')
    const {Vehicle}=await import('/src/sim/dynamics.ts')
    const block=new Vehicle(cars[2])
    block.place(apron.at(69,0))
    window.sample(13,61,0,3,'hood',0,.1,1,11,0)
    const render=g.render.bind(g)
    g.render=f=>{
      f.drivers=[]
      if(window.occluder)f.opponents=[block]
      render(f)
    }
    const gpu=g.device
    const support=gpu.createShaderModule({code:`
      @group(0) @binding(0) var lamps:texture_depth_2d_array;
      @group(0) @binding(1) var<storage,read_write> taps:array<f32>;
      @compute @workgroup_size(1) fn main(@builtin(global_invocation_id) idx:vec3u){
        let i=idx.x*4u;
        let xy=vec2i(i32(taps[i]),i32(taps[i+1u]));
        var cover=0.;
        for(var y=-2;y<=2;y++){for(var x=-2;x<=2;x++){
          if(textureLoad(lamps,xy+vec2i(x,y),1,0)<taps[i+2u]){cover+=.04;}
        }}
        taps[i+3u]=cover;
      }`})
    const pipeline=gpu.createComputePipeline({layout:'auto',compute:{module:support,entryPoint:'main'}})
    const storage=gpu.createBuffer({size:32,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})
    const group=gpu.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:g.far},{binding:1,resource:{buffer:storage}}]})
    window.framesLater=async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)}
    window.checkLamp=async(withCar,quality)=>{
      window.occluder=withCar
      session.settings.graphics=quality
      await window.framesLater(8)
      const pitch=quality===1?1024:1536
      const taps=new Float32Array(8)
      for(const [i,lens] of g.lamps.bulbs.entries()){
        const p=apron.at(75,0)
        const aim=lens.position.clone().set(p.x,v.y+.59,p.z).project(lens)
        taps.set([pitch*(.5+aim.x*.5),768*i+pitch*(.25-aim.y*.25),aim.z-.000033,0],4*i)
      }
      const read=gpu.createBuffer({size:32,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      gpu.queue.writeBuffer(storage,0,taps)
      const e=gpu.createCommandEncoder()
      const pass=e.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0,group)
      pass.dispatchWorkgroups(2)
      pass.end()
      e.copyBufferToBuffer(storage,0,read,0,32)
      gpu.queue.submit([e.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const result=Array.from(new Float32Array(read.getMappedRange()))
      read.destroy()
      return [result[3],result[7]]
    }
  })
  for(const quality of [1,2]){
    for(const occluded of [false,true]){
      const visibility=await page.evaluate(a=>window.checkLamp(...a),[occluded,quality])
      console.log({quality,occluded,visibility})
      if(quality===1)await shoot(occluded?'blocked':'clear')
      for(const value of visibility)assert.ok(occluded?value>.97:value<.01)
    }
  }
  await page.evaluate(()=>{
    window.occluder=false
    window.dev.session.settings.graphics=1
    window.sample(0,439,2,3,'hood',0,.1,1,11,-1.3)
  })
  const values=[]
  for(const mode of [3,1,2]){
    const brightness=await page.evaluate(async mode=>{
      const {session,renderer:g}=window.dev
      session.headlights=mode
      g.valid=false
      await window.framesLater(26)
      const c=document.createElement('canvas')
      c.width=360;c.height=202
      const ctx=c.getContext('2d')
      ctx.drawImage(document.querySelector('#world'),0,0,360,202)
      const data=ctx.getImageData(78,65,204,83).data
      let light=0
      for(let i=0;i<data.length;i+=4)light+=data[i+1]
      return light/(data.length/4)
    },mode)
    values.push(brightness)
    await shoot(['auto','low','high','off'][mode])
  }
  console.log('Road and barrier luminance',values)
  assert.ok(values[1]>values[0]+3)
  assert.ok(values[2]>values[1]+1)
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
