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
 for(const [index,weather] of [[12,3],[13,0]]){
   if(index===13){
     await press('Escape')
     await page.getByText('Leave event',{exact:false}).first().click()
   }
   await page.evaluate(i=>window.dev.session.condition(i,true),weather)
   await press('e')
   await page.locator('[data-idx="'+index+'"]').click()
   await shot('street-'+index+'-map')
   await press('Enter')
   const turns=await page.evaluate(async()=>{
     const {session,ui}=window.dev
     const race=session.race,route=race.spec.route
     session.tick=()=>{}
     const {notes}=await import('/src/sim/guide.ts')
     window.move=(s)=>{
       session.player.place(route.at(s))
       race.progress=s
       race.nextGate=route.gates.find(q=>q>s)??route.length
       race.elapsed=4+s*.046
       if(race.driver){
         race.driver.s=s+10
         race.driver.vehicle.place(route.at(s+10,-1.41))
       }
       session.resetCamera=true
       ui.onClear()
     }
     return notes(route).filter(t=>t.apex<route.lapLength&&t.bend>.06).map(t=>Math.round(t.apex))
   })
   console.log({index,turns})
   for(const s of [17,...turns.map(t=>t-31),...(index===13?[3310,3336,6620]:[])]){
     await page.evaluate(s=>window.move(s),s)
     await shot('street-'+index+'-'+s)
   }
 }
 assert.deepEqual(errors,[])
 console.log('Both street courses passed')
}finally{await browser.close();await server.close()}
