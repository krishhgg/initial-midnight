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
 const id=Number(process.env.STAGE??20)
 const car=Number(process.env.CAR??1)
 const tag=process.env.NAME??'grid'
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
 await shot(tag+'-start')
 const expected=await page.evaluate(()=>dev.session.race.spec.grid.length)
 const result=await page.evaluate(async()=>{
   const {session,ui}=dev
   const {Driver}=await import('/src/sim/race.ts')
   const r=session.race
   const pilot=new Driver(r.spec.route,r.car,.831)
   pilot.lateral=-1.7;pilot.lane.side=pilot.lane.bias=-1;pilot.field=r.field
   const views={},frames=[]
   let last=0
   for(let i=0;i<85000&&!r.outcome;i++){
     const commands=pilot.think(session.forecast.current.wet)
     session.tick(commands)
     session.worldTime+=1/120
     if(i===1200||i===2400||i===4500)frames.push([r.elapsed,r.position,r.car.kmh])
   }
   ui.open(session.screen)
   return {outcome:r.outcome,elapsed:r.elapsed,frames,rank:r.position,order:r.standings.map(o=>o.vehicle.spec.id),count:session.recording.frames.length}
 })
 console.log(result)
 assert.ok(result.outcome)
 assert.equal(result.order.length,expected)
 assert.equal(new Set(result.order).size,expected)
 assert.equal(await page.locator('.classification li').count(),expected)
 await shot(tag+'-order')
 await page.getByRole('button',{name:'Watch replay'}).click()
 await page.waitForFunction(()=>window.dev.session.replay?.time>.61)
 await press('Space')
 await shot(tag+'-intro')
 await press('c');await press('c')
 const sample=async t=>await page.evaluate(t=>dev.session.replay.seek(t),t)
 await sample(6.29)
 await shot(tag+'-group')
 const seen=[]
 for(let i=0;i<expected;i++){
   await press('g')
   const vehicle=await page.evaluate(()=>dev.session.replay.car.spec.id)
   seen.push(vehicle)
   if(i===1||i===2||i===expected-2)await shot(tag+'-driver'+i)
 }
 assert.equal(new Set(seen).size,expected)
 assert.equal(await page.evaluate(()=>dev.session.replay.other),false)
 for(const t of [9.35,17.4,30,32.32,44.2]){
   await sample(t)
   await shot(tag+'-chase'+t)
 }
 await press('c');await press('c');await press('c')
 await sample(8.63)
 await shot(tag+'-cab')
 await press('g')
 await shot(tag+'-lead')
 await press('c');await press('c')
 await sample(9.21)
 await press('Space')
 await press('v')
 for(const t of [1.72,4.52,7.18,16.82,30.4,51.27]){
   await sample(t)
   await shot(tag+'-cut'+t)
 }
 assert.deepEqual(errors,[])
 console.log('Pass standings and cameras',seen)
}finally{
 await browser.close()
 await server.close()
}
