import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'

const label=process.env.NAME??'startline'
const runs=Number(process.env.REPEAT??3)
const races=(process.env.STAGES??'0,20').split(',').map(Number)
const viewport={width:Number(process.env.WIDTH??1920),height:Number(process.env.HEIGHT??1080)}
await mkdir('artifacts',{recursive:true})
const site=await createServer({logLevel:'error',server:{host:'127.0.0.1',hmr:false,watch:null}})
await site.listen()
const browser=await chromium.launch({headless:true,channel:'chromium'})
const errors=[]
const rows=[]
try{
  for(const stage of races)for(let i=0;i<runs;i++){
    const page=await browser.newPage({viewport,deviceScaleFactor:1})
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(omit=>{
      if(omit){
        const ctx=CanvasRenderingContext2D.prototype
        if(omit==='hud'){
          for(const method of ['fill','drawImage','stroke','fillRect','fillText','strokeRect','strokeText'])ctx[method]=()=>{}
        }else if(omit==='shadow'){
          const prop=Object.getOwnPropertyDescriptor(ctx,'shadowBlur')
          Object.defineProperty(ctx,'shadowBlur',{...prop,set:()=>{}})
        }else if(omit==='go'){
          const fn=ctx.fillText
          ctx.fillText=function(tag,...args){if(tag!=='GO')fn.call(this,tag,...args)}
        }
      }
      const real=window.requestAnimationFrame.bind(window)
      let item
      const now=performance.now.bind(performance)
      window.begin=()=>{
        const {session,effects,renderer:g}=window.dev
        const race=session.race
        const frames=window.line=[]
        for(const [obj,name,id] of [[session,'tick','tick'],[effects,'update','effects'],[g,'render','render'],[race.car,'step','car']]){
          const orig=obj[name].bind(obj)
          obj[name]=(...args)=>{
            const t=now()
            const value=orig(...args)
            item[id]+=now()-t
            return value
          }
        }
        let last=0
        window.wrap=cb=>time=>{
          const t=now()
          item={clock:race.elapsed,interval:time-last,late:t-time,tick:0,effects:0,render:0,car:0,cpu:0}
          last=time
          cb(time)
          item.cpu=now()-t
          item.kmh=race.car.kmh
          item.tracks=g.tracks.count
          item.plume=g.plume.count
          item.points=effects.points.length
          item.width=g.width
          if(race.elapsed>-.539&&race.elapsed<1.01){
            frames.push(item)
            const sample=item
            g.device.queue.onSubmittedWorkDone().then(()=>{sample.complete=now()-t})
          }
          if(race.elapsed>1.31)window.finished=true
        }
      }
      window.requestAnimationFrame=cb=>real(time=>{
        if(cb.name==='run'&&window.wrap)window.wrap(cb)(time)
        else cb(time)
      })
    },process.env.OMIT)
    await page.goto(site.resolvedUrls.local[0])
    await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:50000})
    assert.deepEqual(errors,[])
    await page.keyboard.press('Enter')
    await page.keyboard.down('w')
    await page.evaluate(stage=>{
      const {ui,session}=window.dev
      session.settings.difficulty=2
      session.condition(stage?3:1,true)
      session.changeCar(0)
      session.begin(stage)
      ui.onClear()
      ui.open('drive')
      window.begin()
    },stage)
    await page.waitForFunction(()=>window.finished,null,{timeout:15000,polling:250})
    const frames=await page.evaluate(()=>window.line)
    assert.ok(frames.at(-1)?.kmh>3)
    const maxima={}
    for(const f of frames)for(const [key,value] of Object.entries(f)){
      if(key!=='clock'&&key!=='kmh'&&key!=='width')maxima[key]=Math.max(maxima[key]??0,Math.round(value*100)/100)
    }
    console.log(stage,i,JSON.stringify(maxima))
    rows.push({stage,run:i,maxima,frames})
    await writeFile('artifacts/'+label+'.json',JSON.stringify(rows))
    await page.close()
    assert.deepEqual(errors,[])
  }
}finally{await browser.close();await site.close()}
