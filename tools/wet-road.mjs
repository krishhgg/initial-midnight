import { chromium } from '@playwright/test'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1440,height:810}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev&&document.body.dataset.ready||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  await page.evaluate(async()=>{
    const {renderer:g,session}=window.dev
    const original=g.cameraUpload.bind(g)
    g.cameraUpload=(...args)=>{
      if(args[0]===g.main){
        window.scheduled=Boolean(g.uniforms[467])
        if(window.skip)g.uniforms[467]=0
      }
      original(...args)
    }
    session.settings.traffic=0
    window.measure=async disabled=>{
      window.skip=disabled
      g.frame=24
      window.dev.clear()
      for(let i=0;i<21;i++)await new Promise(requestAnimationFrame)
      const c=document.createElement('canvas')
      const src=document.querySelector('#world')
      c.width=src.width;c.height=src.height
      const ctx=c.getContext('2d')
      ctx.drawImage(src,0,0)
      const pixels=ctx.getImageData(0,0,c.width,c.height).data
      const old=window.previous
      window.previous=pixels
      if(disabled)return
      let area=0,sky=0,peak=0
      for(let i=0;i<old.length;i+=4){
        const d=Math.abs(pixels[i]-old[i])+Math.abs(pixels[i+1]-old[i+1])+Math.abs(pixels[i+2]-old[i+2])
        peak=Math.max(peak,d)
        if(d>27){
          if(i<pixels.length*.323)sky++
          else area++
        }
      }
      return {active:window.scheduled,area,sky,peak}
    }
  })
  for(const [id,show,...args] of [
    ['arcade',true,5,350,1,3,'display',.696,-.034,.945],
    ['downhill',true,0,1298,2,2,'display',-.358,-.108,1.776],
    ['ascent',true,0,561,0,0,'display',-.349,-.127,1.634],
    ['underpass',true,10,551,1,2,'display',.315,-.127,1.634],
    ['dry-underpass',false,10,551,1,1,'display',.315,-.127,1.634],
    ['dry',false,13,81,1,1,'display',.696,-.034,.945],
    ['hood',false,5,319,2,3,'hood'],
  ]){
    await page.evaluate(args=>window.sample(...args),args)
    await page.evaluate(()=>window.measure(true))
    const delta=await page.evaluate(()=>window.measure(false))
    console.log(id,delta)
    await page.screenshot({path:'artifacts/rain-film-'+id+'.png'})
    assert.equal(delta.active,show)
    assert.ok(delta.sky<17)
    if(show)assert.ok(delta.area>60)
    else assert.equal(delta.area,0)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
