import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5186,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
try{
  await page.goto(server.resolvedUrls.local[0]+'?inspect')
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  await page.keyboard.press('g')
  await page.waitForFunction(()=>window.dev.session.screen==='garage'&&document.elementFromPoint(891,511)?.tagName==='CANVAS')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.dev.audio.mix.previewRPM>6500)
  await page.keyboard.up('w')
  await page.waitForFunction(()=>window.dev.audio.mix.previewRPM<2850)
  assert.equal(await page.evaluate(()=>window.dev.ui.garagePaint[0]),0)
  await page.mouse.move(891,511)
  const before=await page.evaluate(()=>window.dev.ui.turntable)
  await page.mouse.down()
  await page.mouse.move(972,484,{steps:6})
  await page.mouse.up()
  const after=await page.evaluate(()=>window.dev.ui.turntable)
  assert.ok(Math.abs((after-before)-.648)<.012,`Expected .648 radians, observed ${after-before}`)
  for(let i=0;i<7;i++){
    if(i)await page.keyboard.press('ArrowRight')
    const bounds=await page.evaluate(async()=>{
      const {ui,camera,renderer}=window.dev
      const frame=()=>new Promise(requestAnimationFrame)
      let x0=1,x1=-1,y0=1,y1=-1
      for(let i=0;i<24;i++){
        ui.turntable=i*Math.PI/12
        await frame()
        const cam=camera.camera
        const mvp=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse)
        for(const obj of renderer.list.dynamic){
          if(obj.data[0]!==2&&obj.data[0]!==3)continue
          const mesh=renderer.world.meshes.get(obj.mesh)
          const v=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.byteLength/4)
          const e=mvp.clone().multiply(obj.matrix).elements
          for(let j=0;j<v.length;j+=8){
            const x=v[j],y=v[j+1],z=v[j+2]
            const w=e[3]*x+e[7]*y+e[11]*z+e[15]
            const a=(e[0]*x+e[4]*y+e[8]*z+e[12])/w
            const b=(e[1]*x+e[5]*y+e[9]*z+e[13])/w
            x0=Math.min(x0,a);x1=Math.max(x1,a)
            y0=Math.min(y0,b);y1=Math.max(y1,b)
          }
        }
      }
      return {choice:ui.car,x0,x1,y0,y1}
    })
    console.log(i,...['x0','x1','y0','y1'].map(key=>bounds[key].toFixed(3)))
    assert.equal(bounds.choice,i)
    assert.ok(bounds.x0>-.64&&bounds.x1<.993&&bounds.y0>-.851&&bounds.y1<.931)
    for(const [a,side] of [[-.946,'back'],[2.31,'front']]){
      await page.evaluate(async a=>{
        window.dev.ui.turntable=a
        for(let i=0;i<12;i++)await new Promise(requestAnimationFrame)
      },a)
      await page.screenshot({path:'artifacts/bay-'+i+'-'+side+'.png'})
    }
  }
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(()=>window.dev.session.settings.car),6)
  assert.equal(await page.evaluate(()=>window.dev.session.settings.colors[6]),1)
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
