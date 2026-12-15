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
 const values=await page.evaluate(async()=>{
    const {session,drive,ui,renderer}=window.dev
    const {karasu}=await import('/src/sim/roads.ts')
    const count=420
    const d=window.gpu
    const buf=d.createBuffer({size:16*count,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    window.sample(10,390,1,1,'chase')
    session.screen='drive'
    let s=390
    session.tick=()=>{
      s+=.499
      drive.place(karasu.at(s,-1.5),59.88)
    }
    const result=[]
    for(let i=0;i<count;i++){
      if(i===257){
        session.screen='photo'
        ui.lens.width=960
        ui.lens.busy=true
        ui.lens.count=0
        window.dev.camera.orbit=2.2
      }
      if(i===297){
        session.screen='drive'
        ui.lens.busy=false
        session.resetCamera=true
      }
      const t=await new Promise(requestAnimationFrame)
      const op=d.createCommandEncoder()
      op.copyBufferToBuffer(renderer.iris,0,buf,i*16,16)
      d.queue.submit([op.finish()])
      result.push({i,t,s})
    }
    await buf.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(buf.getMappedRange())
    for(const p of result){
      const a=p.i*4
      p.ev=data[a];p.target=data[a+1];p.luma=data[a+2]
    }
    buf.destroy()
    return result
 })
 const print=x=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,+v.toFixed(3)]))
 const freeze=values.slice(256,297).map(x=>x.ev)
 assert.equal(new Set(freeze).size,1)
 const track=values.filter(x=>x.i>2&&x.i<257||x.i>298)
 assert.ok(track.every(x=>Number.isFinite(x.luma)&&Number.isFinite(x.ev)&&Math.abs(x.ev)<1.39))
 const peak=Math.max(...track.map(x=>Math.abs(x.ev-values[x.i-1].ev)))
 const lag=Math.max(...track.map(x=>Math.abs(x.ev-x.target)))
 console.log('Peak EV change',peak,'maximum adaptation lag',lag)
 console.table(values.filter(x=>x.i%45===0).map(print))
 assert.ok(peak<.17&&lag>.082)
 assert.deepEqual(errors,[])
 console.log('Pass metering through the west tunnel and fixed exposure for a moving photo lens')
}finally{await browser.close();await server.close()}
