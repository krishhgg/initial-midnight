import { chromium } from '@playwright/test'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
const width=Number(process.env.WIDTH??1440)
const height=Number(process.env.HEIGHT??810)
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5189,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--disable-background-timer-throttling']})
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
let errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(!['debug','info'].includes(m.type()) && errors.length<6)console.log(m.type(),m.text().slice(0,2300))})
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
try{
 const before=Date.now()
 await page.goto(server.resolvedUrls.local[0])
 const adapter=await page.evaluate(async()=>{const a=await navigator.gpu?.requestAdapter();return a?[a.info.vendor,a.info.architecture]:null})
 console.log('Adapter',adapter)
 await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:45000})
 if(errors.length || await page.locator('[data-error]').count())throw Error('Browser startup failed')
 console.log('Startup time',Date.now()-before)

const count=await page.evaluate(async()=>{
  const {fleet}=await import('/src/sim/traffic.ts')
  const {paintRGB}=await import('/src/render/camera.ts')
  const {transform,white}=await import('/src/render/mesh.ts')
  const {renderer:{list},drive}=window.dev
  const add=list.add.bind(list)
  const colors=['#c0d0dc','#f8f2e2','#344237','#cc4332','#d8cebe','#37597e','#448c7b','#f1f1ed']
  list.add=function(mesh,matrix,tint,data,...rest){
    if(data?.[0]===3)return
    if(data?.[0]!==2)return add(mesh,matrix,tint,data,...rest)
    if(mesh!==drive.spec.id)return
    const c=fleet[window.fleetIndex??0]
    const m=transform(drive.x,drive.y+.01,drive.z,-drive.a,1,drive.pitch.x,drive.roll.x)
    add(c.id,m,paintRGB(colors[window.fleetIndex??0]),[5,0,0,0])
    for(const axle of [-1,1])for(const sign of [-1,1]){
      const u=transform(sign*c.track/2,c.radius,axle*c.wheelbase*.5,sign<0?Math.PI:0,[1,c.radius,c.radius])
      add('fleet_wheel',u.premultiply(m),white,[40,0,0,0])
    }
  }
  return fleet.length
 })
 const tag=process.env.TAG??'fleet'
 for(const i of process.env.ONLY?process.env.ONLY.split(',').map(Number):Array.from({length:count},(_,i)=>i)){
   for(const [view,a,b,sky] of [['front',2.442,.124,0],['back',-.869,.156,1],['profile',1.65,.085,1],['lights',2.587,.096,3],['wet',-.459,.16,2]]){
     if(process.env.VIEWS&&!process.env.VIEWS.split(',').includes(view))continue
     await page.evaluate(async([i,a,b,sky])=>{
       window.sample(3,334,4,sky,'display',a,b,.969,6.67,0,0)
       window.fleetIndex=i
       for(let f=0;f<15;f++)await new Promise(requestAnimationFrame)
     },[i,a,b,sky])
     await page.screenshot({path:resolve('artifacts/'+tag+'-'+i+'-'+view+'.png')})
   }
   console.log(i,await page.evaluate(()=>window.stats().tris))
 }
 if(errors.length)throw Error(errors[0])
}finally{await browser.close();await server.close()}
