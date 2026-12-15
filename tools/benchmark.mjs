import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { mkdir,writeFile } from 'node:fs/promises'
import { cpus,totalmem } from 'node:os'
const width=Number(process.env.WIDTH??1920)
const height=Number(process.env.HEIGHT??1080)
const stage=Number(process.env.STAGE??0)
const car=Number(process.env.CAR??1)
const forecast=Number(process.env.WEATHER??0)
const quality=Number(process.env.DETAIL??1)
const view=Number(process.env.VIEW??0)
const label=process.env.NAME??'benchmark'
await mkdir('artifacts',{recursive:true})
const site=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:5188,watch:null,hmr:false}})
await site.listen()
const browser=await chromium.launch({headless:true,channel:'chromium'})
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
const errors=[]
page.on('console',m=>{
  if(['warning','error'].includes(m.type()))console.log(m.type(),m.text().slice(0,1000))
  if(m.type()==='error')errors.push(m.text())
  if(m.text().startsWith('kilometre'))console.log(m.text())
})
page.on('pageerror',e=>errors.push(e.message))
try{
  await page.goto(site.resolvedUrls.local[0]+(process.env.INSPECT?'?inspect':''))
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  if(errors[0])throw Error(errors[0].slice(0,2000))
  await page.keyboard.press('Enter')
  const info=await page.evaluate(async ({stage,car,forecast,quality,view,seconds,pace,from,until,difficulty,trace,passTrace,scars})=>{
    const {session,ui}=window.dev
    const {prepare}=await import('/tools/takes.ts')
    const {cars}=await import('/src/sim/cars.ts')
    const gpu=await navigator.gpu.requestAdapter()
    session.settings.graphics=quality
    session.tick=prepare(session,{stage,car,view,weather:forecast,pace,difficulty})
    ui.onClear()
    ui.open('drive')
    const r=session.race
    if(scars){
      const {markPanels}=await import('/tools/contacts.ts')
      for(const v of [r.car,...r.opponents])markPanels(v)
    }
    // Pre-roll with the same controller, gearing and surface state as a
    // complete run. Allow the streaming cells, camera and history to settle.
    if(from>0){
      let ticks=0
      while(r.progress<from-51&&!r.outcome&&ticks++<120000)session.tick()
      if(ticks>=120000||r.outcome)throw Error('Segment does not fall within the drive')
      session.resetCamera=true
    }
    window.runData={frameTimes:[],widths:[],slowFrames:[],sections:{},positions:[],peaks:{speed:0,instances:0,triangles:0,draws:0},sector:0}
    const data=window.runData
    if(trace||passTrace){
      const calls=[]
      const wrap=(obj,key,name)=>{
        const fn=obj[key].bind(obj)
        obj[key]=(...args)=>{
          const start=performance.now()
          const result=fn(...args)
          const cost=performance.now()-start
          if(cost>12)calls.push([name,+r.elapsed.toFixed(3),Math.round(r.progress),+cost.toFixed(2)])
          return result
        }
      }
      wrap(session,'tick','simulation')
      const {renderer:g,audio,effects,camera}=window.dev
      wrap(g,'render','render')
      wrap(g.glass,'draw','glass')
      wrap(g.list,'prepare','visibility')
      const tasks=new PerformanceObserver(list=>{
        for(const entry of list.getEntries())calls.push(['task',+r.elapsed.toFixed(3),Math.round(r.progress),entry.duration])
      })
      tasks.observe({type:'longtask'})
      if(passTrace){
        wrap(audio,'tick','audio')
        wrap(camera,'chase','camera')
        wrap(effects,'update','effects')
        const seen=new WeakSet()
        const origin=performance.now()
        const stamp=(tag,cost=0)=>calls.push([tag,+r.elapsed.toFixed(3),Math.round(r.progress),+cost.toFixed(2),Math.round(performance.now()-origin)])
        for(const proto of [GPURenderPassEncoder.prototype,GPUComputePassEncoder.prototype]){
          const set=proto.setPipeline
          proto.setPipeline=function(p){
            if(!seen.has(p)){
              seen.add(p)
              stamp('first '+(Object.keys(g.pipes).find(k=>g.pipes[k]===p)||p.label))
            }
            set.call(this,p)
          }
        }
        const queue=g.device.queue
        const submit=queue.submit.bind(queue)
        let pending=false,prev=origin
        queue.submit=commands=>{
          const now=performance.now()
          if(now-prev>23){
            stamp('submit gap',now-prev)
            performance.mark('gap '+(now-prev).toFixed(1)+' at '+r.elapsed.toFixed(3))
          }
          prev=now
          submit(commands)
          if(pending)return
          pending=true
          queue.onSubmittedWorkDone().then(()=>{
            pending=false
            const cost=performance.now()-now
            if(cost>22)stamp('queue completed',cost)
          })
        }
        if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
          new PerformanceObserver(l=>{
            for(const f of l.getEntries())stamp('long frame '+Math.round(f.blockingDuration)+' blocked',f.duration)
          }).observe({type:'long-animation-frame'})
        }
      }
      data.trace=calls
    }
    let first,previous
    const measure=now=>{
      if(r.elapsed>0&&r.progress>=from){
        const s=window.stats()
        if(!first)first=now
        if(previous!==undefined && now>previous){
          const dt=now-previous
          data.frameTimes.push(dt)
          const part=100*Math.floor(s.race/100)
          const section=data.sections[part]??={frames:0,ms:0,slow:0,peakTriangles:0,draws:0}
          section.frames++
          section.ms+=dt
          section.peakTriangles=Math.max(section.peakTriangles,s.tris)
          section.draws=Math.max(section.draws,s.draws)
          if(dt>25){
            section.slow++
            const {road}=session.player
            data.slowFrames.push({frame:s.frames,route:Math.round(s.race),at:road?.road.id,s:Math.round(road?.s),dt:+dt.toFixed(2),
              speed:Math.round(s.speed),width:s.size[0],tris:s.tris,draws:s.draws,particles:s.particles,time:+r.elapsed.toFixed(3)})
          }
          data.widths.push(s.size[0])
          if(s.frames%60===0)data.positions.push([Math.round(s.race),Math.round(s.speed),s.size[0]])
        }
        data.peaks.speed=Math.max(s.speed,data.peaks.speed)
        data.peaks.instances=Math.max(s.objects,data.peaks.instances)
        data.peaks.triangles=Math.max(s.tris,data.peaks.triangles)
        data.peaks.draws=Math.max(s.draws,data.peaks.draws)
        const sector=Math.floor(r.progress/1000)
        if(sector>data.sector){data.sector=sector;console.info('kilometre '+sector+', '+Math.round(r.elapsed)+'s, '+Math.round(s.speed)+' km/h, '+s.size.join(' × '))}
        previous=now
      }
      if(r.elapsed>=seconds || r.progress>=until || r.outcome || session.screen!=='drive'){
        window.runOver=true;return
      }
      requestAnimationFrame(measure)
    }
    requestAnimationFrame(measure)
    return {driver:cars[car].model,stage:r.spec.title,km:r.spec.route.length/1000,weather:forecast,quality,view,pace,difficulty,
      damaged:scars,vendor:gpu.info.vendor,architecture:gpu.info.architecture}
  },{stage,car,forecast,quality,view,scars:!!process.env.SCARS,trace:!!process.env.TRACE,passTrace:!!process.env.PASSTRACE,difficulty:Number(process.env.DIFFICULTY??0),from:Number(process.env.FROM??0),until:Number(process.env.UNTIL??1e6),seconds:Number(process.env.SECONDS_TO_RUN??640),pace:Number(process.env.PACE??.84)})
  console.log('Running',info)
  const heaps=[]
  let sampleHeap
  if(process.env.HEAP){
    const runtime=await page.context().newCDPSession(page)
    const sample=async()=>{
      const {usedSize,embedderHeapUsedSize,backingStorageSize}=await runtime.send('Runtime.getHeapUsage')
      heaps.push([Date.now(),usedSize,embedderHeapUsedSize,backingStorageSize])
    }
    await sample()
    sampleHeap=setInterval(()=>sample().catch(()=>{}),3000)
    sampleHeap.unref()
  }
  if(process.env.TIMELINE){
    // Collect an opt-in, short timeline around an intermittent stutter.
    // Tracing the whole event would itself affect frame pacing.
    const [a,b]=process.env.TIMELINE.split(',').map(Number)
    assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&a<b)
    const client=await page.context().newCDPSession(page)
    const events=[]
    client.on('Tracing.dataCollected',payload=>events.push(...payload.value))
    const target=x=>page.waitForFunction(t=>window.runOver||window.dev.session.race.elapsed>=t,x,{timeout:900000,polling:104})
    await target(a)
    await client.send('Tracing.start',{categories:'-*,devtools.timeline,v8,v8.gc,blink.user_timing,toplevel,renderer.scheduler,gpu',options:'record-until-full'})
    await target(b)
    const done=new Promise(resolve=>client.once('Tracing.tracingComplete',resolve))
    await client.send('Tracing.end')
    await done
    const long=events.filter(e=>e.ph==='M'||e.dur>290||e.name.startsWith('gap '))
    await writeFile('artifacts/'+label+'-timeline.json',JSON.stringify({traceEvents:long}))
  }
  await page.waitForFunction(()=>window.runOver,null,{timeout:900000,polling:400})
  if(sampleHeap){
    clearInterval(sampleHeap)
    await writeFile('artifacts/'+label+'-heap.json',JSON.stringify(heaps))
  }
  const result=await page.evaluate(()=>{
    const {frameTimes:ms,widths,peaks,positions,sections,slowFrames}=window.runData
    const r=window.dev.session.race
    const elapsed=ms.reduce((a,b)=>a+b,0)
    const percentile=q=>Math.round(ms[Math.floor(ms.length*q)]*100)/100
    ms.sort((a,b)=>a-b)
    return {panelRevisions:window.dev.renderer.list.sheets.revisions,trace:window.runData.trace,driverTime:r.elapsed,screen:window.dev.session.screen,outcome:r.outcome,drift:r.drift.total,splits:r.splits.length,
      bends:r.drift.bends?.scores.map(b=>Math.round(b.score)),
      tandem:r.tandem&&{score:r.tandem.total,bends:r.tandem.turns.map(t=>t.score),collisions:r.tandem.incidents},
      frames:ms.length,wallSeconds:elapsed/1000,avgFPS:Math.round(1e5*ms.length/elapsed)/100,
      p50:percentile(.5),p95:percentile(.95),p99:percentile(.99),worst:ms.at(-1),over25ms:ms.filter(n=>n>25).length,
      minWidth:Math.min(...widths),maxWidth:Math.max(...widths),peaks,positions,sections,slowFrames}
  })
  const {positions,sections,slowFrames,trace,...stats}=result
  const report={browser:browser.version(),processor:cpus()[0].model,ram:totalmem(),width,height,...info,...stats}
  console.log('Results',report)
  await writeFile('artifacts/'+label+'.json',JSON.stringify({...report,positions,sections,slowFrames,trace},null,2))
  await page.waitForTimeout(408)
  await page.screenshot({path:'artifacts/'+label+'.png'})
  assert.ok(result.frames>60)
  if(!process.env.SECONDS_TO_RUN&&!process.env.UNTIL)assert.equal(result.screen,'results')
  assert.deepEqual(errors,[])
}finally{await browser.close();await site.close()}
