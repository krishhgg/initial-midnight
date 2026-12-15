import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const width=Number(process.env.WIDTH??1440),height=Number(process.env.HEIGHT??810)
const page=await browser.newPage({viewport:{width,height}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const press=k=>page.keyboard.press(k)
const shot=async name=>{await page.waitForTimeout(321);await page.screenshot({path:'artifacts/'+name+'.png'})}
try{
 await page.goto(server.resolvedUrls.local[0])

await page.waitForFunction(()=>document.body.dataset.ready||!!document.querySelector('[data-error]'))
 await press('o');await press('ArrowUp');await shot('coached-settings');await press('Escape')
 await press('e');await shot('coached-events')
 const id=()=>page.evaluate(()=>dev.ui.index)
 assert.equal(await page.locator('.events .entry').count(),32)
 await press('ArrowRight')
 await shot('coached-drift')
 assert.equal(await id(),29)
 const numbers=await page.locator('.entry').evaluateAll(rows=>rows.map(r=>r.dataset.idx))
 assert.equal(numbers.length,7)
 await press('ArrowUp');assert.equal(await id(),+numbers.at(-1))
 await page.getByRole('button',{name:'Timed',exact:true}).click()
 assert.equal(await id(),1)
 await press('ArrowDown')
 const sub=await id()
 await press('ArrowLeft')
 await shot('coached-grid')
 await press('ArrowRight');assert.equal(await id(),sub)
 await page.getByRole('button',{name:'Drift',exact:true}).click()
 assert.equal(await id(),+numbers.at(-1))
 await press('ArrowDown');assert.equal(await id(),29)
 await press('Enter')
 await page.evaluate(async()=>{
   const {session:s}=dev
   if(s.event!==29)throw Error('Unexpected stage')
   const {prepare}=await import('/tools/takes.ts')
   const run=prepare(s,{stage:29,car:0,difficulty:2,weather:1})
   s.tick=()=>{}
   window.testStep=run
 })
 for(const n of [108,159,177,183,189,217,252,314,440,760,1420,2248,2600]){
   const status=await page.evaluate(n=>{
     const g=dev.session,r=g.race
     g.settings.camera=n===440?3:0
     while(r.progress<n&&!r.outcome&&r.elapsed<320)window.testStep()
     if(r.outcome)dev.ui.open('results')
     g.resetCamera=true;dev.renderer.valid=false
     return [r.progress,r.drift.total,r.drift.bends.count,r.outcome]
   },n)
   console.log(n,status)
   await shot('coached-'+n)
 }
 assert.equal(await page.locator('.bends li.clean').count(),7)
 assert.equal(await page.evaluate(()=>dev.session.race.outcome),'won')
 await press('ArrowDown');await press('Enter');await press('Space')
 assert.equal(await page.evaluate(()=>dev.session.screen),'replay')
 await press('Escape')
 assert.equal(await page.locator('.bends li.clean').count(),7)
 assert.deepEqual(errors,[])
}finally{
 await browser.close();await server.close()
}
