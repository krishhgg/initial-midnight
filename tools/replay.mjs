import { chromium } from '@playwright/test'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const width=Number(process.env.WIDTH??1440),height=Number(process.env.HEIGHT??810)
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5202,host:'127.0.0.1',watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,acceptDownloads:true})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
const shoot=async name=>{await page.waitForTimeout(219);await page.screenshot({path:'artifacts/replay-'+name+'.png'})}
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
 const summary=await page.evaluate(async({event,car,weather})=>{
  const {session:g,ui}=window.dev
  const {Driver}=await import('/src/sim/race.ts')
  const {SlidingDriver}=await import('/tools/drift-run.ts')
  g.changeCar(car)
  g.condition(weather,true)
  g.begin(event)
  const r=g.race
  const driver=r.spec.mode==='drift'?new SlidingDriver(r,.83):new Driver(r.spec.route,g.player,.83)
  driver.lateral=-1.7
  if(r.field){driver.field=r.field;driver.lane.side=driver.lane.bias=-1}
  for(let i=0;i<68000&&!r.outcome;i++){
    g.tick(driver.think(g.forecast.current.wet,r.driver?.vehicle))
    g.worldTime+=1/120
  }
  ui.open(g.screen)
  return {outcome:r.outcome,elapsed:r.elapsed,frames:g.recording.frames.length,rival:!!r.driver}
 },{event:+(process.env.STAGE??0),car:+(process.env.CAR??1),weather:+(process.env.WEATHER??0)})
 console.log(summary)
 assert.ok(summary.outcome)
 await shoot('result')
 const live=await state()
 await page.getByRole('button',{name:'Watch replay'}).click()
 await page.waitForFunction(()=>window.dev.session.replay?.time>.82)
 await press('Space')
 assert.equal((await state()).paused,true)
 await shoot('play')
 const t=(await state()).time
 await press('ArrowUp')
 await press('ArrowRight')
 assert.equal((await state()).rate,1.5)
 assert.equal((await state()).time,t+5)
 await shoot('post')
 await press('c')
 await shoot('tele')
 for(const name of ['chase','close','hood','cockpit','orbit']){
    await press('c')
    await shoot(name)
    if(name==='cockpit'&&summary.rival){
      await press('g');assert.ok((await state()).other)
      await shoot('rival');await press('g')
    }
 }
 await press('v')
 assert.equal(await page.locator('.transport').isVisible(),false)
 await press('v');await press('c')
 await press('p');assert.equal((await state()).screen,'photo')
 const [download]=await Promise.all([page.waitForEvent('download'),press('f')])
 assert.ok(download.suggestedFilename().startsWith('Kasane-'))
 await press('Escape');assert.equal((await state()).screen,'replay')
 const handle=await page.locator('.scrub').boundingBox()
 await page.mouse.click(handle.x+handle.width*.63,handle.y+handle.height*.5)
 assert.ok(Math.abs((await state()).time/summary.elapsed-.63)<.02)
 await press('v')
 for(const time of (process.env.POINTS??'0.25,4,5.56,6.4,9.2,12,13.3,17.4,20.3,21,23.7,26.2,34,38,55,97,135.7').split(',').map(Number)){
   if(time>=summary.elapsed)continue
   await page.evaluate(s=>window.dev.session.replay.seek(s),time)
   await shoot('shot-'+time)
 }
 await page.evaluate(()=>{const r=window.dev.session.replay;r.seek(r.take.stop-.123)})
 await press('Space')
 await page.waitForFunction(()=>window.dev.session.replay.ended)
 assert.equal((await state()).paused,true)
 await press('Space')
 await page.waitForFunction(()=>window.dev.session.replay.time<.8)
 await press('Escape')
 assert.deepEqual(await state(),live)
 await press('Enter')
 assert.equal((await state()).screen,'drive')
 assert.deepEqual(errors,[])
 console.log('Pass replay controls, camera cuts, rival, photo export, timeline, end and restart')
}finally{await browser.close();await server.close()}
