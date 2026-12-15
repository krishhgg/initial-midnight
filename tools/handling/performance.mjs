import assert from 'node:assert/strict'
import {cpus,totalmem} from 'node:os'
import {writeFile} from 'node:fs/promises'
import {harness} from './harness.mjs'
import {roadRun} from './drivers.ts'
import candidate from '../../src/sim/candidate.ts'

const {env}=process
const width=Number(env.WIDTH??1920),height=Number(env.HEIGHT??1080)
const quality=Number(env.DETAIL??1)
const tests=JSON.parse(env.ROUTES??'null')??[
  {car:5,bend:3,keys:true,driver:'A',weather:1,from:1.35,until:8.15},
  {car:0,bend:0,keys:false,driver:'A',weather:2,from:1.35,until:6.18},
  {car:1,stage:0,weather:0,from:3,until:21},
]
const order=env.ORDER??'ABBA'
const {page,problems,browser}=await harness(width,height)
try{
  await page.keyboard.press('Enter')
  const device=await page.evaluate(async()=>{
    const adapter=await navigator.gpu.requestAdapter()
    const {vendor,architecture,description,device}=adapter.info
    window.rawTick=dev.session.tick.bind(dev.session)
    return {vendor,architecture,description,device}
  })
  const machine={width,height,quality,device,cpu:cpus()[0].model,memory:Math.round(totalmem()/2**30),
    browser:browser.version(),profile:candidate.name}
  console.log(machine)
  const results=[]
  for(const options of tests){
    const {car,bend,keys,weather}=options
    const tape=bend==null?null:roadRun({car,bend,keys,wet:[.57,0,1,.726][weather]},options.driver==='A'?undefined:candidate,true).inputs
    for(const model of order){
      const report=await page.evaluate(async({options,model,quality,tape})=>{
        const {session:g,ui,clear,setClock}=window.dev
        const {car,bend,weather,from,until}=options
        const none={steer:0,throttle:0,brake:0,handbrake:0}
        if(g.race)g.quitRace()
        g.tick=window.rawTick
        g.player.handling=model==='B'?tools.candidate:undefined
        g.settings.graphics=quality
        g.settings.manual=false;g.settings.steering=2;g.settings.camera=0
        let step
        if(tape){
          g.changeCar(car)
          g.condition(weather,true)
          g.startLesson(bend,false,true)
          let k=0
          step=()=>window.rawTick(g.race.elapsed< -1/120?none:tape[k++]??none)
        }else step=tools.prepare(g,options)
        ui.onClear();ui.open('drive');ui.actionSeconds=22
        clear();setClock(14)
        const times=[],ticks=[],sizes={},v=g.player,r=g.race
        let peak=0,angle=0,triangles=0,hits=0,cost=0,count=0,highest=0
        // Animation timestamps are rounded to the display clock. Also
        // measure the wall clock between completed JS render callbacks
        // and sample the remaining GPU queue delay without stalling.
        const wall=[],pending=[],latency=[]
        let last=0,prev=0,previous=0,initialFrame=0,finalFrame=0
        g.tick=()=>{
          const start=performance.now()
          const impact=v.impactCooldown
          step()
          if(r.elapsed>=from){
            count++
            cost+=performance.now()-start
            if(v.impactCooldown>impact)hits++
          }
        }
        await new Promise((resolve,reject)=>{
          const measure=now=>{
            if(!g.playing)return reject(new Error('Drive stopped at '+r.elapsed+' s on '+g.screen))
            if(r.elapsed>=from){
              const actual=performance.now()
              if(!last)initialFrame=window.stats().frames
              if(last&&now>last){
                wall.push(actual-previous)
                finalFrame=window.stats().frames
                if(times.length%30===0){
                  pending.push(window.gpu.queue.onSubmittedWorkDone().then(()=>latency.push(performance.now()-actual)))
                }
                const dt=now-last
                times.push(dt)
                ticks.push(cost)
                highest=Math.max(highest,cost)
                peak=Math.max(peak,v.kmh)
                angle=Math.max(angle,Math.abs(v.slip)*180/Math.PI)
                const {size,tris}=window.stats(),resolution=size.join('x')
                triangles=Math.max(triangles,tris)
                sizes[resolution]=(sizes[resolution]??0)+1
              }
              last=now;previous=actual;cost=0
              prev=r.elapsed
            }
            if(r.elapsed>=until)return resolve()
            requestAnimationFrame(measure)
          }
          requestAnimationFrame(measure)
        })
        await Promise.all(pending)
        const sum=a=>a.reduce((s,x)=>s+x,0)
        const at=(a,f)=>a.slice().sort((a,b)=>a-b)[Math.ceil(f*a.length)-1]
        const val=x=>Number(x.toFixed(3))
        return {model:g.model,paired:!!tape,from,until:val(prev),sizes,frames:times.length,
          rendered:finalFrame-initialFrame,wallFps:val((finalFrame-initialFrame)*1000/sum(wall)),
          wall95:val(at(wall,.95)),wall99:val(at(wall,.99)),wall25:wall.filter(t=>t>25).length,
          queueSamples:latency.length,queue95:val(at(latency,.95)),wallWorst:val(Math.max(...wall)),
          fps:val(times.length*1000/sum(times)),median:val(at(times,.5)),p95:val(at(times,.95)),
          p99:val(at(times,.99)),over25:times.filter(x=>x>25).length,worst:val(Math.max(...times)),
          stepCount:count,cpuPerFrame:val(sum(ticks)/times.length),cpu95:val(at(ticks,.95)),highest:val(highest),
          peakSpeed:val(peak),slip:val(angle),triangles,hits}
      },{options,model,quality,tape})
      assert.deepEqual(problems,[])
      assert.ok(report.frames>10)
      assert.equal(report.rendered,report.frames)
      assert.equal(report.model,model==='A'?'A':candidate.name)
      results.push({options,...report})
      console.log(report.model,bend??'race',report.frames,report.fps,report.p95,report.over25,report.cpuPerFrame,report.wallFps,report.wall95,report.queue95,JSON.stringify(report.sizes))
      await writeFile(env.OUT??'artifacts/handling-performance.json',JSON.stringify({machine,results},null,2)+'\n')
    }
  }
}finally{await browser.close()}
