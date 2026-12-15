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
try{
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>!!window.dev||!!document.querySelector('[data-error]'))
 await press('m')
 await page.getByText('Sora Motors',{exact:true}).first().click()
 await shot('sora-map')
 await press('Enter')
 const atStation=()=>page.evaluate(()=>{const d=window.dev.drive;return Math.abs(d.x-263)+Math.abs(d.z-567.5)<.17})
 assert.ok(await atStation())
 await shot('sora-day')
 await press('g')
 await press('ArrowRight')
 await press('Enter')
 assert.ok(await atStation())
 assert.equal(await page.evaluate(()=>window.dev.drive.spec.id),'fd')
 await press('t');await press('t');await press('t')
 await page.waitForFunction(()=>window.dev.session.forecast.current.night>.992)
 await shot('sora-night')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.dev.drive.x>284)
 await page.keyboard.up('w')
 assert.equal(await page.evaluate(()=>window.dev.drive.impactCooldown),0)
 await press('r')
 assert.ok(await atStation())
 assert.deepEqual(errors,[])
 console.log('PASS map, fast travel, vehicle change, canopy, drive through, recovery')
}finally{await browser.close();await server.close()}
