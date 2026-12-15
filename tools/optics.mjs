import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5182,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1320,height:840}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  for(let i=0;i<7;i++){
    const results=[]
    for(const mode of ['park','reverse','brake']){
      const r=await page.evaluate(async({i,mode})=>{
        if(mode==='park')window.sample(13,84,i,3,'display',.083,.104,.779,15)
        const v=window.dev.drive
        v.gear=mode==='reverse'?-1:1
        v.braking=mode==='brake'?1:0
        for(let j=0;j<16;j++)await new Promise(requestAnimationFrame)
        const src=document.querySelector('#world')
        const c=document.createElement('canvas')
        c.width=src.width;c.height=src.height
        const ctx=c.getContext('2d')
        ctx.drawImage(src,0,0)
        const image=ctx.getImageData(c.width*.2,c.height*.375,c.width*.59,c.height*.482)
        let whites=0,reds=0,max=0
        const data=image.data
        for(let j=0;j<data.length;j+=4){
          const r=data[j],g=data[j+1],b=data[j+2]
          max=Math.max(max,r,g,b)
          if(Math.min(r,g,b)>169)whites++
          if(r>166&&r-g>86&&r-b>78)reds++
        }
        return {whites,reds,max}
      },{i,mode})
      if(process.env.RECORD)await page.screenshot({path:'artifacts/optics-'+i+'-'+mode+'.png'})
      results.push(r)
    }
    const [park,reverse,brake]=results
    console.log(i,'brake pixels',brake.reds-park.reds,'reverse pixels',reverse.whites-park.whites,park)
    assert.ok(brake.reds>park.reds+100)
    assert.ok(reverse.whites>park.whites+60)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
