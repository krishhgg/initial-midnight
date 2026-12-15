// Compare the same finished frame after swapping a single render path.
// Fix the camera, clock, temporal pattern and traffic before each sample.
import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'

const server=await createServer({logLevel:'error',server:{watch:null,hmr:false,host:'127.0.0.1'}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const width=Number(process.env.WIDTH||1440),height=Math.round(width*9/16)
const page=await browser.newPage({viewport:{width,height}})
const poses={
  moss:[30,712,0],needles:[10,924,1],bank:[18,729,1],pine:[51,1694,3,Math.PI],
  bend:[51,672,3,Math.PI],launch:[51,998,1,1.607],landing:[51,982,0,.665],after:[51,1023,6,2.872],
  between:[51,924,1,1.532],village:[51,895,3,Math.PI],jetty:[4,1530,1,1.69],bay:[21,815,1,2.752],
}
const selected=process.env.VIEWS?.split(',')??Object.keys(poses)
const cases=process.env.CASES?.split(',')??['plants','water']
const errors=[]
const report=[]
page.on('console',a=>{if(a.type()==='error')errors.push(a.text().slice(0,1034))})
page.on('pageerror',e=>errors.push(e.message))
try{
  await mkdir('artifacts',{recursive:true})
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  await page.evaluate(()=>{
    const {renderer:g,session,setClock}=window.dev
    const render=g.render.bind(g)
    const {grove,main}=g.pipes
    const {coverage}=g
    const run=coverage.request.bind(coverage)
    let n=100
    g.render=frame=>{
      if(n++<13)render({...frame,dt:1/60})
    }
    window.testPose=async ([road,s,sky,turn=0],kind)=>{
      session.settings.traffic=0
      setClock(7.153)
      g.frame=0
      n=0
      g.pipes.grove=kind==='plants'?main:grove
      coverage.latest=-1
      coverage.samples=-1
      coverage.request=kind==='water'?()=>undefined:run
      window.sample(road,s,3,sky,'chase',.13,.177,1,7.153,turn===Math.PI?1.411:-1.312,turn)
      while(n<13)await new Promise(requestAnimationFrame)
      await g.device.queue.onSubmittedWorkDone()
      const w=g.waterView
      return {open:w.open,clip:w.clip,samples:coverage.samples}
    }
    window.delta=async ([a,b])=>{
      const fetchPixels=async src=>{
        const im=await createImageBitmap(await (await fetch('data:image/png;base64,'+src)).blob())
        const c=new OffscreenCanvas(im.width,im.height).getContext('2d')
        c.drawImage(im,0,0)
        return c.getImageData(0,0,im.width,im.height).data
      }
      const x=await fetchPixels(a),y=await fetchPixels(b)
      let peak=0,sum=0,changed=0
      for(let k=0;k<x.length;k+=4){
        let largest=0
        for(let j=k;j<k+3;j++){
          const t=Math.abs(x[j]-y[j])
          sum+=t
          largest=Math.max(largest,t)
        }
        peak=Math.max(peak,largest)
        if(largest>10)changed++
      }
      return {mean:+(4*sum/(3*x.length)).toFixed(4),peak,over10:+(400*changed/x.length).toFixed(4)}
    }
  })
  for(const name of selected){
    let ref=''
    for(const kind of ['normal',...cases]){
      const settings=await page.evaluate(([p,k])=>window.testPose(p,k),[poses[name],kind])
      const image=await page.screenshot({path:'artifacts/shoreline-'+name+'-'+kind+'.png'})
      const code=image.toString('base64')
      if(kind==='normal'){ref=code;console.log(name,settings.samples,settings.open,settings.clip?.map(x=>x.toFixed(2)))}
      else{
        const delta=await page.evaluate(pair=>window.delta(pair),[ref,code])
        report.push({name,kind,...delta})
        console.log(kind,delta)
      }
    }
  }
  await writeFile('artifacts/shoreline.json',JSON.stringify(report,null,2))
  assert.deepEqual(errors,[])
  for(const row of report){
    assert.ok(row.mean<.73&&row.over10<1.24,JSON.stringify(row))
  }
}finally{
  await browser.close()
  await server.close()
}
