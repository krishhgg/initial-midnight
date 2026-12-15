import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5187,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const width=Number(process.env.WIDTH??1440),height=Number(process.env.HEIGHT??810)
const page=await browser.newPage({viewport:{width,height}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const press=k=>page.keyboard.press(k)
const shot=async name=>{await page.waitForTimeout(321);await page.screenshot({path:'artifacts/'+name+'.png'})}
await page.addInitScript(()=>{
  const pad={connected:true,mapping:'standard',index:1,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
  window.testPad=pad
  window.haptics=[]
  pad.vibrationActuator={playEffect:async(...args)=>{window.haptics.push(args);return 'complete'}}
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,pad,null,null]})
})
const set=async(i,value=0)=>page.evaluate(async ([i,value])=>{
  const pad=window.testPad
  if(i>=0){pad.buttons[i].value=value;pad.buttons[i].pressed=value>.44}
  else pad.axes[-i-1]=value
  await new Promise(requestAnimationFrame)
  await new Promise(requestAnimationFrame)
},[i,value])
const button=async i=>{await set(i,1);await set(i,0)}

try{
 const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==='yes')
 await page.goto(server.resolvedUrls.local[0])
 await ready()
 await press('m')
 await page.getByText('Mio car meet',{exact:true}).first().click()
 await shot('club-map')
 await press('Enter')
 await shot('club-meet')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.dev.drive.z<730)
 await page.keyboard.up('w')
 await page.keyboard.down('s')
 await page.waitForFunction(()=>window.dev.drive.speed<.63)
 await page.keyboard.up('s')
 await shot('club-hud')
 const challenge=()=>page.evaluate(()=>window.dev.session.challenger?.id)
 assert.equal(await challenge(),0)
 await button(0)
 await shot('club-pad')
 const current=()=>page.locator('.events .entry.current').innerText()
 assert.match(await current(),/NITTA/i)
 await button(13)
 assert.match(await current(),/ARAI/i)
 await button(1)
 await press('e')
 assert.match(await current(),/NITTA/i)
 assert.equal(await page.locator('.events .entry').count(),7)
 await shot('club-offer')
 await press('Enter')
 await shot('club-start')
 const status=await page.evaluate(async()=>{
   const {session,ui,drive}=window.dev
   const {Driver}=await import('/src/sim/race.ts')
   const r=session.race
   const ai=new Driver(r.spec.route,drive,.84)
   ai.lateral=-1.75
   for(let tick=0;tick<54000&&!r.outcome;tick++)session.tick(ai.think(session.forecast.current.wet,r.driver.vehicle))
   if(r.outcome)ui.open('results')
   return {rival:r.driver.vehicle.spec.id,result:r.outcome,elapsed:r.elapsed}
 })
 assert.equal(status.rival,'ae86')
 assert.equal(status.result,'won')
 await shot('club-winner')
 assert.match(await page.locator('.results .reward').innerText(),/WILD CHERRY/i)
 await press('Escape')
 await press('g')
 await press('ArrowUp')
 await shot('club-garage')
 assert.equal(await page.locator('.swatches .selected').getAttribute('aria-label'),'Wild cherry')
 await press('Enter')
 assert.equal(await page.evaluate(()=>window.dev.session.color),'#a11a31')
 await page.reload()
 await ready()
 assert.equal(await page.evaluate(()=>window.dev.session.color),'#a11a31')
 await press('g')
 await press('ArrowRight')
 assert.equal(await page.locator('.swatches button').count(),9)
 assert.deepEqual(errors,[])
 console.log('PASS challenge from car park, pad, keyboard, one-make duel, reward, selection and persistence',status)
}finally{await browser.close();await server.close()}
