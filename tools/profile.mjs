import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const site=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:5192,watch:null,hmr:false}})
await site.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1536))})
page.on('pageerror',e=>errors.push(e.message))
await page.addInitScript(test=>{
  const make=GPUDevice.prototype.createShaderModule
  GPUDevice.prototype.createShaderModule=function(d){
    if(test && d.label==='world'){
      if(test==='lighting')d.code=d.code.replace(/fn bulbs\([^]*?(?=\n\})/,r=>r.slice(0,r.indexOf('{')+1)+'return vec3f(0.);')
      if(test==='forward')d.code=d.code.replace(/fn surface\([^]*?(?=\n\})/,r=>r.slice(0,r.indexOf('{')+1)+'return Color(vec4f(p.tint,1.),vec4f(0.));')
      if(test==='moving')d.code=d.code.replaceAll('u32(view.drive.w)','0u')
      if(test==='cabin')d.code=d.code.replace('if(dark>.013||view.weather.y>.07){','if(false){')
      if(test==='gloss')d.code=d.code.replace(/fn carLights\([^]*?(?=\n\})/,r=>r.slice(0,r.indexOf('{')+1)+'return vec3f(0.);')
      if(test==='facade')d.code=d.code.replace(/fn facadeRay\([^]*?(?=\n\})/,r=>r.slice(0,r.indexOf('{')+1)+'return environment;')
      if(test==='window')d.code=d.code.replace(/fn office\([^]*?(?=\n\})/,r=>r.slice(0,r.indexOf('{')+1)+'return Office(tint,vec3f(0.),.46,.27,vec3f(0.));')
      if(test==='street')d.code=d.code.replace(/fn lights\([^]*?(?=\n\})/,r=>r.slice(0,r.indexOf('{')+1)+'return vec3f(0.);')
    }
    return make.call(this,d)
  }
  const req=GPUAdapter.prototype.requestDevice
  GPUAdapter.prototype.requestDevice=function(a={}){
    if(this.features.has('timestamp-query'))a.requiredFeatures=['timestamp-query']
    return req.call(this,a)
  }
},process.env.TEST)
try{
  await page.goto(site.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  const results=await page.evaluate(async({road,s,car,weather,mode,count,exclude,bypass,plume,stage,pace,fullCabins,difficulty,variant})=>{
    window.sample(road,s,car,weather,mode)
    const {renderer:g,effects,drive:v,session}=window.dev
    if(fullCabins)for(const model of g.list.table.values())model.middle=undefined
    if(stage!==undefined){
      const {prepare}=await import('/tools/takes.ts')
      const tick=prepare(session,{stage:+stage,car,weather,pace,difficulty})
      const r=session.race
      let steps=0
      while(r.progress<s && steps++<120000&&!r.outcome){
        tick()
        if(plume&&r.progress>s-156&&steps%2===0)effects.update(1/60,v,session.forecast.current.wet,r.opponents)
      }
      if(steps>=120000)throw Error('Target not reached')
      session.screen='sample'
      session.resetCamera=true
      effects.update(1/60,v,session.forecast.current.wet,r.opponents)
    }
    if(plume&&stage===undefined){
      const {roads}=await import('/src/sim/roads.ts')
      for(let i=145;i>=0;i--){
        v.place(roads[road].at(s-19*i/60,-1.55),19)
        v.a+=.53
        v.slip=-.53
        v.skid=1
        v.braking=.7
        v.v=19*Math.sin(v.slip);v.u=19*Math.cos(v.slip)
        effects.update(1/60,v,Number(plume)-1)
      }
    }
    const frame=()=>new Promise(requestAnimationFrame)
    const dev=g.device
    window.dev.setClock(13.52)
    const render=g.render.bind(g)
    g.frame=0;g.valid=false
    let paused=false
    g.render=f=>{if(!paused)render({...f,dt:1/60})}
    if(plume&&mode==='cockpit'){
      // Keep the traffic at the recorded point, but allow the wipers to
      // move and the glass to refill at the same rate as a live frame.
      const draw=g.glass.draw.bind(g.glass)
      if(variant==='dryGlass')g.glass.draw=()=>{g.glass.populated=false}
      else if(variant!=='stillGlass')g.glass.draw=(encoder,f,cabin,jump)=>{
        cabin.wash(f.player,f.weather.rain,f.dt,false)
        return draw(encoder,{...f,still:false},cabin,jump)
      }
    }
    if(variant==='cleanAir')g.plume.prepare=()=>false
    if(variant?.startsWith('contacts')){
      const {markPanels}=await import('/tools/contacts.ts')
      for(const car of [v,...(session.race?.opponents??[])])markPanels(car)
    }
    if(variant==='headlightsOff')session.headlights=3
    if(variant){
      const draw=g.list.draw.bind(g.list)
      g.list.draw=(pass,calls,glass)=>{
        let out=calls
        const role=d=>g.list.data[d.first*24+20]
        if(variant==='contactsWheel'&&pass.material!==g.pipes.body)out=out.filter(d=>![3,8].includes(role(d)))
        if(variant==='contactsSlot'&&pass.material===g.pipes.body)out=out.filter(d=>![3,8].includes(role(d)))
        if(variant==='contactsShadow'&&[g.pipes.leftBeam,g.pipes.rightBeam,g.pipes.near,g.pipes.far].includes(pass.material))out=out.filter(d=>![2,3,6,8].includes(role(d)))
        if(variant==='contactsLite'&&[g.pipes.body,g.pipes.cover].includes(pass.material))out=out.map(d=>role(d)===6?g.list.reflection(d):d)
        if(variant==='contactsSkip'&&[g.pipes.image,g.pipes.imageDepth].includes(pass.material))return
        if(variant==='contactsClear'&&pass.material===g.pipes.imageDepth)return
        if(variant==='contactsNoCover'&&pass.material===g.pipes.cover)out=out.filter(d=>![2,6].includes(role(d)))
        if(variant==='contactsBody'&&pass.material===g.pipes.cover)out=out.map(d=>d.model.seats?
          {...d,model:{...d.model,inside:undefined,size:d.model.size-(d.model.inside?0:d.model.seats)}}:d)
        if(variant==='contactsTrim'&&pass.material===g.pipes.cover)out=out.filter(d=>![2,6].includes(role(d))||role(d)===2)
        if(variant==='contactsDistant'&&pass.material===g.pipes.cover)out=out.filter(d=>![2,6].includes(role(d))||role(d)===6)
        if(variant==='lamps'&&[g.pipes.leftBeam,g.pipes.rightBeam].includes(pass.material))return
        if(variant==='forest'&&pass.material===g.pipes.grove)return
        if(variant==='trees'&&[g.pipes.nearTrees,g.pipes.farTrees].includes(pass.material))return
        if(variant==='bareTree'&&pass.material===g.pipes.nearTrees)return
        if(variant==='aperture'&&pass.material===g.pipes.branchCover)out=out.filter(d=>!d.model.model.startsWith('take'))
        if(variant==='understory'&&pass.material===g.pipes.grove)out=out.filter(d=>role(d)!==42)
        if(variant==='uncovered'&&pass.material===g.pipes.branchCover)return
        if(variant==='lite'&&pass.material===g.pipes.body)out=out.map(d=>role(d)===6&&d.model.reduced?{...d,model:d.model.reduced}:d)
        if(variant==='dark'&&[g.pipes.near,g.pipes.far,g.pipes.leftBeam,g.pipes.rightBeam].includes(pass.material))out=out.filter(d=>![2,3,6,8].includes(role(d)))
        if(variant==='dull'&&pass.material===g.pipes.probeBody)return
        if(variant==='dry'&&pass.material===g.pipes.image)return
        if(variant==='bare'&&![g.pipes.cover,g.pipes.body,g.pipes.glassPass].includes(pass.material))out=out.filter(d=>![2,3,6,8].includes(role(d)))
        if(variant==='depth'&&pass.material===g.pipes.cover)out=out.filter(d=>role(d)!==6)
        if(variant==='shell'&&pass.material!==g.pipes.body&&pass.material!==g.pipes.cover){
          out=out.map(d=>d.model.seats?{...d,part:{start:d.model.start,size:d.model.size-d.model.seats}}:d)
        }
        if(variant==='small'||variant==='outer')out=out.map(d=>role(d)===6&&d.model.reduced?{...d,model:d.model.reduced}:d)
        if(variant==='outer')out=out.filter(d=>![2,3,6,8].includes(role(d)))
        return draw(pass,out,glass)
      }
    }
    for(let i=0;i<19;i++)await frame()
    const timing=!bypass&&dev.features.has('timestamp-query')
    const records=[],jobs=[]
    const make=dev.createCommandEncoder.bind(dev)
    const n=96
    const queries=timing?dev.createQuerySet({type:'timestamp',count:n}):null
    const resolve=dev.createBuffer({size:n*8,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.QUERY_RESOLVE})
    let current
    dev.createCommandEncoder=(...a)=>{
      const e=make(...a)
      const record={names:[],tri:{},objects:{},ms:[],top:{}}
      records.push(record);current=record
      if(!timing)return e
      for(const m of ['beginRenderPass','beginComputePass']){
        const open=e[m].bind(e)
        e[m]=(d={})=>{
          const i=record.names.length
          d.timestampWrites={querySet:queries,beginningOfPassWriteIndex:i*2,endOfPassWriteIndex:i*2+1}
          const p=open(d),set=p.setPipeline.bind(p)
          const draw=p.draw?.bind(p),drawIndexed=p.drawIndexed?.bind(p)
          if(draw&&(variant==='clear'||variant==='mask')){
            p.draw=(...args)=>{if(p.material!==g.pipes.receivers)draw(...args)}
          }
          if(drawIndexed&&(variant==='clear'||variant==='layers')){
            p.drawIndexed=(...args)=>{if(p.material!==g.pipes.imageDepth)drawIndexed(...args)}
          }
          record.names.push('')
          p.setPipeline=program=>{
            p.material=program
            if(!record.names[i])record.names[i]=program.label||d.label||m
            set(program)
          }
          return p
        }
      }
      const finish=e.finish.bind(e)
      e.finish=()=>{
        const size=record.names.length*16
        const out=dev.createBuffer({size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
        e.resolveQuerySet(queries,0,record.names.length*2,resolve,0)
        e.copyBufferToBuffer(resolve,0,out,0,size)
        jobs.push(Promise.resolve().then(async()=>{
          await out.mapAsync(GPUMapMode.READ)
          const p=new BigInt64Array(out.getMappedRange())
          record.span=Number(p.at(-1)-p[0])/1e6
          record.ms=record.names.map((_,i)=>Number(p[i*2+1]-p[i*2])/1e6)
          out.unmap()
          out.destroy()
        }))
        return finish()
      }
      return e
    }
    const prepare=g.list.prepare.bind(g.list)
    g.list.prepare=(cam,focus,kind,range)=>{
      const calls=prepare(cam,focus,kind,range).filter(d=>!exclude||!new RegExp(exclude).test(kind+'/'+d.model.model))
      const tris=d=>d.n*((d.part??d.model).size+(d.model.inside?.size??0))/3
      current.tri[kind]=calls.reduce((sum,d)=>sum+tris(d),0)
      current.objects[kind]=calls.reduce((sum,d)=>sum+d.n,0)
      current.top[kind]=calls.map(d=>[d.model.model+(d.model.inside?"/mid":""),Math.round(tris(d))]).sort((a,b)=>b[1]-a[1]).slice(0,40)
      return calls
    }
    const t0=await frame()
    for(let i=0;i<count;i++)await frame()
    const t1=await frame()
    paused=true
    dev.createCommandEncoder=make;g.list.prepare=prepare
    await Promise.all(jobs)
    const values={}
    const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
    const percentile=(a,p)=>a.toSorted((x,y)=>x-y)[Math.floor((a.length-1)*p)]
    const totals=[]
    for(const r of records.slice(3)){
      for(let i=0;i<r.names.length;i++)(values[r.names[i]]??=[]).push(r.ms[i])
      totals.push(r.span??0)
    }
    values.total=totals
    const stats=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,[mean(v),percentile(v,.5),percentile(v,.95)].map(n=>Math.round(n*100)/100)]))
    const peak=records.toSorted((a,b)=>b.tri.probe-a.tri.probe)[0]
    return {water:[g.waterView.open,g.waterView.fade,g.waterView.offset,g.waterView.clip,g.coverage.samples],timing,player:[v.x,v.y,v.z],distances:session.race?.opponents.map(o=>Math.round(Math.hypot(o.x-v.x,o.z-v.z))),frames:records.length,fps:Math.round((count+1)*1000/(t1-t0)*100)/100,stats,...peak}
  },{road:Number(process.env.ROAD??0),s:Number(process.env.AT??368),car:Number(process.env.CAR??1),weather:Number(process.env.WEATHER??2),mode:process.env.VIEW??'cockpit',count:Number(process.env.FRAMES??122),exclude:process.env.EXCLUDE,bypass:process.env.NO_TIMER,plume:process.env.PLUME,stage:process.env.STAGE,difficulty:Number(process.env.DIFFICULTY??0),fullCabins:!!process.env.FULL_CABINS,pace:Number(process.env.PACE??.84),variant:process.env.VARIANT})
  if(process.env.SCREEN)await page.screenshot({path:'artifacts/'+process.env.SCREEN+'.png'})
  console.log(JSON.stringify(results,null,2))
  assert.deepEqual(errors,[])
}finally{await browser.close();await site.close()}
