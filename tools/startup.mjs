import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'

const name=process.env.NAME??'startup'
const width=Number(process.env.WIDTH??1600),height=Number(process.env.HEIGHT??900)
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({headless:true,channel:'chromium'})
const errors=[]
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,420))})
await mkdir('artifacts',{recursive:true})
try{
  const c=await page.context().newCDPSession(page)
  await page.addInitScript(()=>{
    const stages=[],values=[],tasks=[]
    window.loadMetrics={stages,values,tasks}
    let stage='',pct=''
    const record=()=>{
      const status=document.getElementById('status')
      if(!status)return
      const title=status.hidden?'Ready':status.dataset.error?'Error':status.querySelector('span')?.textContent
      const progress=status.querySelector('b')?.textContent??''
      if(title&&stage!==title){stage=title;stages.push([title,Math.round(performance.now())])}
      if(progress!==pct&&progress){pct=progress;values.push(parseInt(progress))}
    }
    new MutationObserver(record).observe(document,{subtree:true,attributes:true,childList:true})
    new PerformanceObserver(entries=>{
      for(const p of entries.getEntries())if(p.duration>80)tasks.push([Math.round(p.startTime),Math.round(p.duration)])
    }).observe({type:'longtask'})
  })
  let url=server.resolvedUrls.local[0]
  if(process.env.INSPECT)url+='?inspect'
  await page.goto(url,{waitUntil:'commit'})
  if(!process.env.NO_SHOT){
    await page.waitForFunction(()=>window.loadMetrics.values.some(v=>v>=27)||document.querySelector('[data-error]'))
    await page.screenshot({path:'artifacts/'+name+'-progress.png'})
  }
  await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:50000})
  const metrics=await page.evaluate(()=>({...window.loadMetrics,mode:window.dev?.renderer.list.cells.constructor.name}))
  const heap=await c.send('Runtime.getHeapUsage')
  console.log(metrics.stages,metrics.tasks,metrics.mode,heap)
  assert.deepEqual(errors,[])
  assert.equal(metrics.stages.at(-1)[0],'Ready')
  assert.equal(metrics.values.at(-1),100)
  assert.ok(metrics.values.every((v,i,a)=>i===0||v>a[i-1]))
  assert.equal(await page.locator('#status img').count(),0)
  if(!process.env.NO_SHOT)await page.screenshot({path:'artifacts/'+name+'-home.png'})
  await writeFile('artifacts/'+name+'.json',JSON.stringify({...metrics,heap},null,2))
}finally{
  await browser.close()
  await server.close()
}
