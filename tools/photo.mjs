import { chromium } from '@playwright/test'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const width=Number(process.env.WIDTH??1440),height=Number(process.env.HEIGHT??810)
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5210,host:'127.0.0.1',watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,acceptDownloads:true})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
const shoot=async name=>{await page.waitForTimeout(219);await page.screenshot({path:'artifacts/camera-'+name+'.png'})}
const press=key=>page.keyboard.press(key)
const lens=()=>page.evaluate(()=>{
 const l=window.dev.ui.lens
 return {count:l.count,focus:l.focus,stop:l.stop,focal:l.focal,guide:l.guide,panel:l.panel,width:l.width,frame:window.stats().size}
})
const capture=async(name,expected)=>{
 const start=performance.now()
 const [download]=await Promise.all([page.waitForEvent('download',{timeout:40000}),press('f')])
 const file='artifacts/camera-'+name+'.png'
 await download.saveAs(file)
 const {readFile}=await import('node:fs/promises')
 const buffer=await readFile(file)
 const size=[buffer.readUInt32BE(16),buffer.readUInt32BE(20)]
 console.log(name,size,Math.round(performance.now()-start)+'ms',await lens())
 assert.equal(size[0],expected)
 assert.ok(Math.abs(size[1]-expected*height/width)<2.1)
}
try{
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:45000})
 assert.deepEqual(errors,[])
 await page.evaluate(()=>{
   const {session:g,ui}=window.dev
   g.warp(13);g.changeCar(2);g.condition(3,true)
   ui.onClear()
   ui.open('drive')
 })
 await press('p');await press('o');await press('h')
 assert.equal((await lens()).guide,true)
 assert.equal((await lens()).panel,true)
 await press('ArrowRight')
 await press('ArrowRight')
 await press('ArrowDown');await press('ArrowLeft');await press('ArrowLeft')
 assert.equal((await lens()).focal,50)
 assert.equal((await lens()).stop,1.8)
 await shoot('grid')
 await press('h')
 await press('v')
 assert.equal(await page.locator('.lens').isVisible(),false)
 await capture('shallow',width)
 await press('v')
 await press('ArrowDown')
 for(let i=0;i<17;i++)await press('ArrowRight')
 await capture('front',width)
 await press('r')
 await page.locator('.lens>button').last().click()
 await press('ArrowRight')
 assert.equal((await lens()).width,3840)
 await page.evaluate(()=>{
   const {camera}=window.dev
   camera.orbit=-.287;camera.tilt=.048;camera.zoom=1.238
 })
 await shoot('export')
 await capture('ultra',3840)
 await press('Escape')
 assert.equal(await page.evaluate(()=>window.dev.session.screen),'drive')
 await press('p')
 await press('f')
 await press('Escape')
 assert.equal(await page.evaluate(()=>window.dev.session.screen),'photo')
 await press('Escape')
 assert.equal(await page.evaluate(()=>window.dev.session.screen),'drive')
 assert.deepEqual(errors,[])
 console.log('Pass lens settings, aperture accumulation, focus, hide, 4K export, cancel and exit')
}finally{await browser.close();await server.close()}
