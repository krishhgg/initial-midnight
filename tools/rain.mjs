import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

// Compare an identical frozen frame with and without the last instanced draw.
// No difference should be visible inside a closed bore. Only the openings
// and the solid edge of the portal divide the falling rain in the gallery.
await mkdir('artifacts',{recursive:true})
const site=await createServer({logLevel:'error',server:{hmr:false,watch:null,host:'127.0.0.1'}})
await site.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const tab=await browser.newPage({viewport:{width:1440,height:810}})
const errors=[]
tab.on('pageerror',e=>errors.push(e.message))
tab.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
try{
  await tab.addInitScript(()=>{
    const pass=GPURenderPassEncoder.prototype
    const pipe=pass.setPipeline,draw=pass.draw
    const precipitation=new WeakSet()
    pass.setPipeline=function(p){
      if(p.label==='rainV / rainF')precipitation.add(this)
      else precipitation.delete(this)
      return pipe.call(this,p)
    }
    pass.draw=function(...args){
      if(precipitation.has(this)){
        window.countRain=args[1]
        if(window.omitRain)return
      }
      return draw.apply(this,args)
    }
  })
  await tab.goto(site.resolvedUrls.local[0])
  await tab.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  const rows=await tab.evaluate(async()=>{
    const {renderer:g,session}=dev
    const source=document.querySelector('#world')
    const plane=document.createElement('canvas')
    const context=plane.getContext('2d',{willReadFrequently:true})
    async function grab(skip){
      g.frame=11
      g.valid=false
      g.lastEye.setScalar(Infinity)
      window.countRain=0;window.omitRain=skip
      for(let i=0;i<20;i++)await new Promise(requestAnimationFrame)
      plane.width=source.width;plane.height=source.height
      context.drawImage(source,0,0)
      return context.getImageData(0,0,plane.width,plane.height).data
    }
    session.settings.traffic=0
    const rows={}
    for(const [name,road,s,sky,mode] of [
      ['summit',0,47,2,'chase'],['trees',0,378,2,'chase'],
      ['city',3,78,2,'chase'],['driver',3,58,2,'cockpit'],['sun',3,78,1,'chase'],
      ['west',10,538,2,'chase'],['harbor',21,3325,2,'hood'],
      ['entrance',30,932,2,'chase'],['columns',30,985,2,'chase']
    ]){
      sample(road,s,1,sky,mode,0,0,1,6.429)
      session.resetCamera=true
      await grab(true)
      const ref=await grab(true),test=await grab(false)
      let touched=0,strong=0,left=0,right=0,lowest=0
      for(let i=0;i<ref.length;i+=4){
        const d=Math.abs(ref[i]-test[i])+Math.abs(ref[i+1]-test[i+1])+Math.abs(ref[i+2]-test[i+2])
        if(d<16)continue
        touched++
        if(d>122)strong++
        if((i/4)%plane.width<plane.width*.32)left++
        if((i/4)%plane.width>plane.width*.68)right++
        if(i>ref.length*.76)lowest++
      }
      rows[name]={touched,strong,left,right,lowest,count:window.countRain}
    }
    return rows
  })
  console.table(rows)
  for(const key of ['summit','trees','city','driver','entrance']){
    assert.ok(rows[key].count>0&&rows[key].touched>1700,key)
  }
  assert.equal(rows.sun.count,0)
  for(const key of ['sun','west','harbor'])assert.equal(rows[key].touched,0,key)
  assert.ok(rows.columns.left>47&&rows.columns.right<10)
  assert.equal(rows.driver.lowest,0)
  assert.deepEqual(errors,[])
}finally{await browser.close();await site.close()}
