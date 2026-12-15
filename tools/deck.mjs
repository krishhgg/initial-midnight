import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5188,host:'127.0.0.1',hmr:false,watch:null}})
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
 await page.waitForFunction(()=>!!window.dev||!!document.querySelector('[data-error]'))
 const id=Number(process.env.STAGE??50)
 const car=Number(process.env.CAR??5)
 const tag=process.env.NAME??'floors'
 await page.evaluate(({car,mode})=>{
   const g=dev.session
   g.settings.difficulty=2
   g.changeCar(car)
   g.condition(mode,true)
 },{car,mode:Number(process.env.WEATHER??3)})
 await press('e')
 await page.locator('[data-idx="'+id+'"]').click()
 await shot(tag+'-event')

await press('Enter')
 await shot(tag+'-entry')
 const result=await page.evaluate(async()=>{
   const {session,ui}=dev
   const {Driver}=await import('/src/sim/race.ts')
   const {SlidePilot}=await import('/src/sim/slide.ts')
   const {preset,driftAssist}=await import('/src/sim/setup.ts')
   const r=session.race
   const driver=new Driver(r.spec.route,r.car,.961)
   if(r.drift.bends){
      r.car.assist=driftAssist
      r.car.setup=preset(r.car.spec,1)
      driver.specialist=new SlidePilot(r.car)
   }
   let hits=0
   for(let i=0;i<27000&&!r.outcome;i++){
     const prev=r.car.impactCooldown
     session.tick(driver.think(session.forecast.current.wet,r.driver?.vehicle))
     if(r.car.impactCooldown>prev)hits++
     session.worldTime+=1/120
   }
   ui.open(session.screen)
   return {outcome:r.outcome,hits,score:r.drift.total,s:r.progress,y:r.car.y,time:r.elapsed,bends:r.drift.bends?.count}
 })
 console.log(result)
 assert.ok(result.outcome)
 await shot(tag+'-results')
 if(id===50){
   assert.ok(Math.abs(result.y-36)<.035)
   assert.equal(result.bends,9)
   assert.equal(await page.locator('.classification li').count(),9)
 }
 await page.getByRole('button',{name:'Watch replay'}).click()
 await page.waitForFunction(()=>window.dev.session.replay?.time>.41)
 await press('Space')
 await shot(tag+'-replay')
 assert.deepEqual(errors,[])
}finally{
 await browser.close();await server.close()
}
