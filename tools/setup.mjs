import { chromium } from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5192,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1536,height:864}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1800))})
page.on('pageerror',e=>errors.push(e.message))
const key=k=>page.keyboard.press(k)
const shot=async name=>{await page.waitForTimeout(325);await page.screenshot({path:'artifacts/tune-'+name+'.png'})}
const state=()=>page.evaluate(()=>{
  const {drive:v,session:g,ui}=window.dev
  return {screen:g.screen,car:v.spec.id,diff:v.setup.differential,p:g.settings.setups,
    group:ui.bench?.group,name:ui.bench?.name,draft:ui.bench?.value}
})
const ready=async()=>{await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'));assert.deepEqual(errors,[])}
try{
  await page.goto(server.resolvedUrls.local[0]);await ready()
  await key('g');await shot('garage')
  await page.locator('.tune-car').click()
  assert.equal((await state()).name,'Factory')
  await shot('factory')
  await key('t')
  assert.equal((await state()).name,'Drift')
  await key('c')
  await shot('drift')
  await key('ArrowDown')
  await key('ArrowLeft')
  assert.equal((await state()).name,'Custom')
  await key('Escape')
  assert.equal((await state()).screen,'garage')
  assert.equal((await state()).p[0].damping,75)
  await key('t')
  await page.locator('[data-prescription="2"]').click()
  await page.locator('[data-group="2"]').click()
  await page.locator('[aria-label="Increase Rear pressure"]').click()
  const value=await state()
  assert.equal(value.group,2)
  assert.equal(value.draft.rear,215)
  const track=await page.locator('.tune-slider i').first().boundingBox()
  const y=track.y+track.height/2
  await page.mouse.move(track.x+.2*track.width,y)
  await page.mouse.down()
  await page.mouse.move(track.x+.7*track.width,y,{steps:5})
  await page.mouse.up()
  await shot('tires')
  assert.equal((await state()).draft.front,240)
  await key('Enter')
  assert.equal((await state()).p[0].front,240)
  await key('ArrowLeft');await key('t')
  await key('t')
  await key('Enter')
  await shot('supra')
  await key('Enter')
  assert.equal((await state()).screen,'drive')
  assert.equal((await state()).diff,84)
  await key('i')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.dev.drive.kmh>58)
  await shot('dash')
  await page.keyboard.up('w')
  await key('o');await key('ArrowUp')
  await shot('options')
  assert.equal(await page.locator('.entry.current').first().innerText().then(x=>x.includes('Telemetry')),true)
  await key('Escape');await key('h')
  await shot('controls')
  await key('Escape')
  await page.reload();await ready()
  assert.equal(await page.evaluate(()=>window.dev.session.settings.telemetry),true)
  let s=await state()
  assert.equal(s.car,'supra')
  assert.equal(s.diff,84)
  assert.equal(s.p[0].front,240)
  await key('g');await key('t')
  for(const [width,height] of [[1280,720],[1024,768],[1366,768],[1728,1117]]){
    await page.setViewportSize({width,height})
    await shot(width)
    const problem=await page.evaluate(()=>{
      const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
      const rect=s=>document.querySelector(s).getBoundingClientRect()
      const boxes=['.exit','.tuning','.gear-chart','.tune-keys']
      return boxes.filter((sel,i)=>{
        const a=rect(sel)
        return a.left<0||a.right>innerWidth||a.bottom>innerHeight||a.top<0||boxes.slice(i+1).some(x=>overlap(a,rect(x)))
      })
    })
    console.log(width,problem)
    assert.deepEqual(problem,[])
  }
  await key('r');await key('Enter')
  assert.equal((await state()).p[6].differential,44)
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
