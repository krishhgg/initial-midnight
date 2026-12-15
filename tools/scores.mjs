import { chromium } from '@playwright/test'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const width=Number(process.env.WIDTH??1440)
const height=Number(process.env.HEIGHT??810)
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5187,host:'127.0.0.1'}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--disable-background-timer-throttling']})
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,acceptDownloads:true})
let errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(!['debug','info'].includes(m.type())&&errors.length<5)console.log(m.type(),m.text().slice(0,2000))})
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
const shoot=async name=>{await page.waitForTimeout(337);await page.screenshot({path:resolve('artifacts/'+name+'.png')})}
const press=key=>page.keyboard.press(key)
const stats=()=>page.evaluate(()=>window.stats())
const screen=async name=>{assert.equal((await stats()).screen,name);await shoot('ui-'+name)}
try{
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:45000})
 if(errors.length)throw Error('start')
  await screen('home')
  await press('h')
  await screen('controls')
  await press('Escape')
  await press('u')
  await screen('records')
  await page.locator('.direction [data-act="right"]').click()
  assert.match(await page.locator('.direction').textContent(),/Reverse/)
  await press('f')
  assert.equal((await stats()).screen,'drive')
  assert.ok(await page.evaluate(()=>dev.session.navigation.remaining>1000))
  await shoot('record-navigate')
  await press('u')
  await press('ArrowLeft')
  assert.match(await page.locator('.direction').textContent(),/Forward/)
  await press('Enter')
  assert.equal((await stats()).screen,'drive')
  const run=async(id,sign,until)=>page.evaluate(async({id,sign,until})=>{
    const {session,ui}=window.dev
    const {Driver}=await import('/src/sim/race.ts')
    const {Route}=await import('/src/sim/roads.ts')
    const {sections,routeFor}=await import('/src/sim/records.ts')
    const {SlidingDriver}=await import('/tools/drift-run.ts')
    session.settings.traffic=0
    const v=session.player,s=sections[id]
    const line=routeFor(s,sign).parts[0]
    const route=new Route([[s.road,line.from,line.to+sign*19]])
    if(!window.actual)window.actual=session.tick.bind(session)
    session.tick=()=>{}
    const driver=window.driver??new Driver(route,v,.914)
    driver.lateral=-1.64
    window.driver=driver
    for(let j=0;j<29310&&!session.book.result;j++){
      window.actual(driver.think(session.forecast.current.wet))
      if(until==='approach'&&session.book.approaching?.meters<17)break
      if(until==='inside'&&session.book.active?.distance>174)break
    }
    session.resetCamera=true
    return {name:s.name,car:session.settings.car,road:v.road?.road.id,s:v.road?.s,speed:v.kmh,
      result:session.book.result?.value,cancelled:session.book.result?.cancelled,active:session.book.active?.distance,
      approach:session.book.approaching?.meters,score:session.book.current,mark:session.settings.marks[id]}
  },{id,sign,until})
  const start=await run(0,1,'approach')
  console.log(start)
  assert.ok(start.approach<17)
  await shoot('record-approach')
  const scored=await run(0,1,'exit')
  console.log(scored)
  assert.ok(scored.result>100&&scored.result===scored.mark.value)
  await shoot('record-post')
  await press('u')
  await page.locator('[data-idx="11"]').click()
  await page.locator('.direction [data-act="right"]').click()
  await shoot('record-city')
  await press('Enter')
  await page.evaluate(()=>window.driver=null)
  const paced=await run(11,-1,'inside')
  console.log(paced)
  assert.ok(paced.active&&paced.score)
  await shoot('record-pace')
  const city=await run(11,-1,'exit')
  assert.ok(city.result>90&&!city.cancelled)
  await shoot('record-finish')
  await page.reload()
  await page.waitForFunction(()=>window.dev)
  await press('u')
  const marks=await page.evaluate(()=>dev.session.settings.marks)
  assert.deepEqual(scored.mark,marks[0])
  assert.deepEqual(city.mark,marks[11])
  await shoot('record-loaded')
  assert.deepEqual(errors,[])
  console.log('Speed',marks[0],'pace',marks[11])
}finally{await browser.close();await server.close()}
