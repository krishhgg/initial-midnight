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
 await page.goto(server.resolvedUrls.local[0]+(process.env.INSPECT||process.env.DECK_DETAIL==='0'?'?inspect':''))
 const adapter=await page.evaluate(async()=>{const a=await navigator.gpu?.requestAdapter();return a?[a.info.vendor,a.info.architecture]:null})
 console.log('Adapter',adapter)
 await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:45000})
 if(errors.length || await page.locator('[data-error]').count())throw Error('Browser startup failed')
 console.log('Startup time',Date.now()-before)
 if(process.env.CONTROL)await page.evaluate(([occlusion,sections,cover,deck,detail,stands,grove,fullCab])=>{
   // Compare one stable temporal sample rather than two different
   // subpixel patterns, positions of traffic or cloud histories.
   const {renderer:g,setClock}=window.dev
   const {list}=g
   if(stands){
     const prepare=list.prepare.bind(list)
     list.prepare=(...args)=>{list.race=true;return prepare(...args)}
   }
   if(fullCab)for(const group of list.table.values())group.hood=undefined
   if(grove)for(const group of list.table.values())if(group.forest){
     group.far=group.reduced=undefined
   }
   const render=g.render.bind(g)
   const sample=window.sample
   let count=0
   g.render=frame=>{if(grove)g.canopyValid=false;if(count++<13)render({...frame,dt:1/60})}
   window.sample=(...args)=>{
     setClock(5.39)
     g.frame=0
     count=0
     sample(...args)
   }
   if(!occlusion){list.occlusion.project=()=>false;list.relief.project=()=>false}
   if(!deck)list.deck.prepare=()=>false
   if(!detail)for(const obj of list.world.objects)obj.detail=undefined
   if(!sections)for(const group of list.table.values())group.sections=undefined
   if(cover!=='1'){
     let pipeline
     const select=GPURenderPassEncoder.prototype.setPipeline
     GPURenderPassEncoder.prototype.setPipeline=function(p){pipeline=p;select.call(this,p)}
     const draw=list.draw.bind(list)
     list.draw=(pass,draws,glass)=>draw(pass,pipeline===g.pipes.cover?
       draws.filter(d=>list.data[d.first*24+20]===45?cover==='base':!(/^(?:shop|inn|office|pavement\/)/.test(d.model.model))):draws,glass)
   }
 },[process.env.OCCLUSION!=='0',process.env.SECTIONS!=='0',process.env.COVER??'1',process.env.DECK_SIGHT!=='0',process.env.DECK_DETAIL!=='0',process.env.STAND,process.env.FULL_THICKET,process.env.FULL_CAB])
 const shots={
   start:[0,54,0,0],show:[0,54,0,0,'display'],turn:[0,321,1,1],bridge:[2,152,3,0],
   town:[3,389,2,0],rain:[3,636,4,2],night:[3,301,5,3],ridge:[1,1519,6,1],
   harbor:[4,544,0,0],shrine:[0,63,0,0,'display',1.376]
 }
 const survey=process.env.SURVEY?JSON.parse(process.env.SURVEY):null
 for(const key of survey?Object.keys(survey):process.argv.length>2?process.argv.slice(2):Object.keys(shots)){
   const params=shots[key]??key.split(',').map(a=>Number.isNaN(Number(a))?a:Number(a))
   if(survey){
     await page.evaluate(([road,d,sky,seconds,eye,target,fov=44,minutes])=>{
       const {camera,session}=window.dev
       if(minutes!==undefined)session.forecast.start=minutes
       window.sample(road,d,0,sky,'chase',0,.1,1,seconds)
       camera.chase=function(){
         const cam=this.camera
         cam.position.set(...eye)
         cam.lookAt(...target)
         cam.fov=fov
         cam.clearViewOffset()
         cam.updateProjectionMatrix()
         cam.updateMatrixWorld(true)
       }
     },survey[key])
   }else await page.evaluate(p=>window.sample(...p),params)
   if(process.env.COLLISION)await page.evaluate(pattern=>{
     const v=window.dev.drive
     const a=Math.sin(v.a),b=Math.cos(v.a),c=v.spec
     for(const [right,back,angle,speed,slip,wall=1] of pattern){
       const sx=right*c.width*.5,sz=back*c.length*.5-v.center
       v.impactCooldown=0
       v.registerImpact(speed,{x:v.x+sx*b-sz*a,z:v.z+sx*a+sz*b,
         nx:Math.cos(angle+v.a),nz:Math.sin(angle+v.a),wall:!!wall,slip})
       v.impact=v.impactCooldown=0
     }
   },JSON.parse(process.env.COLLISION))
   if(process.env.RESIDUE)await page.evaluate(layers=>{
     const f=window.dev.drive.deposits
     if(![4,8,16].includes(layers.length))throw Error('Expected one, two or four sets of wheel coatings')
     for(let i=0;i<f.length;i++)f[i]=layers[i%layers.length]
   },process.env.RESIDUE.split(',').map(Number))
   if(process.env.TRAFFIC)await page.evaluate(([level,elapsed])=>{
     const {drive,session}=window.dev
     const traffic=session.traffic
     traffic.time=0
     traffic.reset(drive,level)
     for(let j=0;j<elapsed*120;j++)traffic.tick(drive,session.forecast.current.wet)
   },[Number(process.env.TRAFFIC),Number(process.env.ELAPSED??6)])
   await page.evaluate(async()=>{for(let j=0;j<13;j++)await new Promise(requestAnimationFrame)})
   console.log(key,await page.evaluate(()=>window.stats()))
   if(process.env.METER)console.log('Exposure',key,await page.evaluate(async()=>{
     const d=window.gpu,buf=d.createBuffer({size:16,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
     const op=d.createCommandEncoder()
     op.copyBufferToBuffer(window.dev.renderer.iris,0,buf,0,16)
     d.queue.submit([op.finish()]);await buf.mapAsync(GPUMapMode.READ)
     const data=Array.from(new Float32Array(buf.getMappedRange())).map(n=>+n.toFixed(3))
     buf.destroy()
     return data
   }))
   if(process.env.PERF){
     console.log('timing',await page.evaluate(async n=>{
       let last=performance.now(),times=[]
       await window.gpu.queue.onSubmittedWorkDone()
       for(let i=0;i<n;i++){
          await new Promise(requestAnimationFrame)
          const t=performance.now()
          if(i>15)times.push(t-last)
          last=t
       }
       const avg=times.reduce((a,b)=>a+b)/times.length
       times.sort((a,b)=>a-b)
       return {fps:1000/avg,p50:times[Math.floor(times.length*.50)],p95:times[Math.floor(times.length*.95)],max:times.at(-1)}
     },Number(process.env.PERF)))
   }
   await page.screenshot({path:resolve('artifacts/'+key+'.png')})
 }
 if(errors.length)throw Error(errors[0])
}finally{await browser.close();await server.close()}
