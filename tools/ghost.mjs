import { chromium } from '@playwright/test'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const width=Number(process.env.WIDTH??1440),height=Number(process.env.HEIGHT??810)
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5203,host:'127.0.0.1',watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,acceptDownloads:true})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
const shoot=async name=>{await page.waitForTimeout(219);await page.screenshot({path:'artifacts/ghost-'+name+'.png'})}
const press=key=>page.keyboard.press(key)
const state=()=>page.evaluate(()=>{
  const g=window.dev.session,r=g.replay
  return {screen:g.screen,time:r?.time,other:r?.other,view:r?.view,rate:r?.speed,paused:r?.paused,
    finish:g.race?.elapsed,points:g.settings.records,location:[g.player.x,g.player.z],rpm:r?.car.rpm}
})
try{
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:45000})
 assert.deepEqual(errors,[])

 const best=await page.evaluate(async()=>{
  const {session:g,ui}=window.dev
  const {Driver}=await import('/src/sim/race.ts')
  g.condition(0,true)
  g.changeCar(1)
  g.begin(10)
  const r=g.race
  const driver=new Driver(r.spec.route,g.player,.84)
  for(let i=0;i<30000&&!r.outcome;i++){
    g.tick(driver.think(g.forecast.current.wet))
    g.worldTime+=1/120
  }
  ui.open('results')
  return {outcome:r.outcome,seconds:g.settings.records[10],bytes:localStorage.getItem('kasane.handling.ghost.1.10')?.length}
 })
 console.log(best)
 assert.ok(best.bytes>14000)
 await page.reload()
 await page.waitForFunction(()=>document.body.dataset.ready,null,{timeout:45000})
 await press('e')
 await page.locator('.entry').nth(10).click()
 await press('Enter')
 await page.evaluate(async()=>{
   const {session:g}=window.dev
   const {Driver}=await import('/src/sim/race.ts')
   const r=g.race
   const driver=new Driver(r.spec.route,g.player,.67)
   for(let i=0;i<1234;i++)g.tick(driver.think(g.forecast.current.wet))
   const tick=g.tick.bind(g)
   g.tick=()=>tick(driver.think(g.forecast.current.wet))
 })
 await page.waitForFunction(()=>window.dev.session.ghost?.opacity>.94,null,{timeout:10000})
 await shoot('ghost')
 await page.waitForFunction(()=>window.dev.session.race.splits.length)
 await shoot('split')
 await press('o')
 await press('ArrowUp');await shoot('option')
 await press('ArrowLeft')
 assert.equal(await page.evaluate(()=>window.dev.session.settings.ghost),false)
 await press('Escape')
 await shoot('disabled')
 await press('o');await press('ArrowUp');await press('ArrowRight');await press('Escape')
 await press('c');await press('c');await press('c')
 await shoot('dashboard')
 await press('Escape');await press('ArrowDown');await press('ArrowDown');await press('Enter')
 assert.equal(await page.evaluate(()=>window.dev.session.ghost),undefined)
 assert.deepEqual(errors,[])
 console.log('Pass persisted best line, split, option, cockpit, leave event')
}finally{await browser.close();await server.close()}
