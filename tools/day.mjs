import { chromium } from '@playwright/test'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const name=process.env.NAME??'day'
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
const shoot=async shot=>{
  await page.waitForTimeout(366)
  await page.screenshot({path:'artifacts/'+name+'-'+shot+'.png'})
}
const press=async(...keys)=>{for(const key of keys)await page.keyboard.press(key)}
const ready=async()=>{
  await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:45000})
  assert.deepEqual(errors,[])
}
const state=()=>page.evaluate(()=>{
  const {session:g,ui,renderer}=window.dev
  const {dayStart,forecast,graphics,launch}=g.settings
  const {minutes,clock,timeOfDay}=g.forecast
  return {dayStart,forecast,graphics,launch,minutes,clock,timeOfDay,toast:g.toastTime,
    screen:g.screen,index:ui.index,lit:g.forecast.current.orbit?.weight,
    hour:renderer.uniforms[renderer.uniforms.length-17]}
})
try{
  await page.goto(server.resolvedUrls.local[0])
  await ready()
  await press('o','ArrowLeft','ArrowDown')
  let s=await state()
  assert.equal(s.forecast,7)
  assert.equal(s.timeOfDay,'16:45')
  for(const [width,height] of [[1440,810],[1024,768],[1280,640],[854,480]]){
    await page.setViewportSize({width,height})
    await shoot('settings'+width)
    const layout=await page.evaluate(()=>{
      const bottom=selector=>document.querySelector(selector).getBoundingClientRect().bottom
      const top=selector=>document.querySelector(selector).getBoundingClientRect().top
      return [top('.settings .shelf'),bottom('.settings p'),top('.strip')]
    })
    assert.ok(layout[0]>0&&layout[1]<layout[2],String([width,...layout]))
  }
  await page.setViewportSize({width:1440,height:810})
  await press('ArrowRight','ArrowRight','ArrowRight')
  assert.equal((await state()).timeOfDay,'17:30')
  await press('ArrowDown','ArrowRight')
  assert.equal((await state()).graphics,2)
  await press('t')
  s=await state()
  assert.equal(s.forecast,0)
  assert.equal(s.index,1)
  await press('ArrowUp','ArrowLeft','ArrowUp','ArrowRight')
  s=await state()
  assert.equal(s.index,12)
  assert.equal(s.launch,false)
  assert.equal(s.timeOfDay,'17:30')
  await press('ArrowRight','Escape')
  await shoot('home')
  await press('Enter')
  await page.waitForFunction(()=>window.dev.session.forecast.clock>1.05)
  await shoot('drive')
  const drive=await state()
  assert.equal(drive.lit,1)
  assert.equal(drive.toast,0)
  await press('c','c','c')
  await shoot('cockpit')
  await press('Escape')
  const pause=await state()
  await shoot('pause')
  assert.equal((await state()).clock,pause.clock)
  await press('o','ArrowDown','ArrowLeft')
  assert.equal((await state()).timeOfDay,'17:15')
  await page.reload()
  await ready()
  s=await state()
  assert.equal(s.dayStart,1035)
  assert.equal(s.timeOfDay,'17:15')
  await press('e','Enter','Escape','o','ArrowLeft','ArrowDown','ArrowRight')
  s=await state()
  assert.equal(s.screen,'settings')
  assert.equal(s.forecast,7)
  assert.equal(s.dayStart,1035)
  assert.deepEqual(errors,[])
  console.log('Time step, layout, shortcuts, cockpit, pause, reload and race lock passed',drive)
}finally{await browser.close();await server.close()}
