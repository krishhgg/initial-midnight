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
 await press('m')
 await page.getByText('Drift yard',{exact:true}).first().click()
 await shot('dock-map')
 await press('Enter')
 assert.equal(await page.evaluate(()=>window.dev.drive.road.road.id),'yard')
 await shot('dock-yard')
 await press('e');await page.getByText('Dockside eight',{exact:false}).first().click()
 await shot('dock-stage')
 await press('Enter');await shot('dock-count')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.dev.drive.speed>14)
 await shot('dock-go')
 await page.keyboard.up('w')
 assert.deepEqual(errors,[])
 console.log('Yard menu, event and launch passed.')
}finally{
 await browser.close();await server.close()
}
