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
 const prefix=process.env.TAG||'plume'
 for(const [tag,index,s,car,sky,angle,slip,wet,speed] of [
   ['hill',0,365,1,1,.961,-.544,0,18],['forest',0,268,0,0,.765,-.524,0,23],
   ['chase',0,144,1,0,null,-.481,0,19],['track',0,105,6,1,2.577,-.598,0,18],
   ['wet',3,630,2,2,-.711,.112,1,25],['city',3,311,5,3,.741,-.469,.44,17],
   ['powder',18,571,3,1,-.556,.157,.694,23],['yard',13,67,5,6,2.083,-.474,0,14],
   ['spray',3,663,1,2,null,0,1,24],['red',5,247,2,3,0,.367,.053,25],
   ['smoke',13,54,2,1,-1.842,.752,0,11]
 ]){
   const info=await page.evaluate(async({index,s,car,sky,angle,slip,wet,speed})=>{
     const {drive:v,effects,session}=window.dev
     const {roads}=await import('/src/sim/roads.ts')
     window.sample(index,s,car,sky,angle===null?'chase':'display',angle??0,.153,1.183,16.1)
     session.headlights=1
     const lane=roads[index]
     for(let i=145;i>=0;i--){
       const p=lane.at(s-speed*i/60,-1.55)
       v.place(p,speed)
       v.a-=slip
       v.slip=slip
       v.steer=slip*.71
       v.skid=Math.min(1,Math.abs(slip)*2.3)
       v.braking=slip?.92:0
       v.v=speed*Math.sin(slip)
       v.u=speed*Math.cos(slip)
       v.rpm=6530
       effects.update(1/60,v,wet)
     }
     for(let n=0;n<20;n++)await new Promise(requestAnimationFrame)
     return {count:effects.points.length,trail:effects.tracks.traces.length,volume:window.dev.renderer.plume?.count}
   },{index,s,car,sky,angle,slip,wet,speed})
   console.log(tag,info)
   assert.ok(info.count>4)
   if(info.volume!==undefined)assert.ok(info.volume>2)
   await page.screenshot({path:resolve('artifacts/'+prefix+'-'+tag+'.png')})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
