import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { mkdir, stat } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const url='https://drive.test/game/kasane/'
const width=Number(process.env.WIDTH??1440)
const height=Number(process.env.HEIGHT??810)
await mkdir('artifacts',{recursive:true})
const browser=await chromium.launch({channel:'chromium',headless:true})
console.log('Chromium',browser.version())
async function check(mode){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,offline:mode==='offline'})
  const page=await ctx.newPage()
  const errors=[],requests=[]
  await page.addInitScript(()=>{
    window.opening={image:false,phase:false,complete:false}
    new MutationObserver(()=>{
      const root=document.querySelector('#status')
      const shot=root?.querySelector('img')
      window.opening.image||=Boolean(shot&&shot.complete&&shot.naturalWidth>1500)
      window.opening.phase||=root?.querySelector('span')?.textContent==='Opening the town'
      window.opening.complete||=root?.querySelector('b')?.textContent==='100%'
    }).observe(document,{subtree:true,childList:true,attributes:true})
  })
  await page.addInitScript(()=>{
    let active=null
    const node=window.AudioWorkletNode
    window.AudioWorkletNode=class extends node{
      constructor(...args){
        super(...args);active=this
      }
    }
    window.engineCheck=()=>active?.context?.state
  })
  page.on('console',m=>{if(m.type()==='warning')console.log(mode,m.text().slice(0,300));if(m.type()==='error')errors.push(m.text().slice(0,1000))})
  page.on('pageerror',e=>{errors.push(e.message.slice(0,1000));console.error(mode,e.message.slice(0,600))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  if(mode==='site'){
    // Serve each document from the actual production tree under a nested path.
    await ctx.route('**/*',async route=>{
      const request=route.request().url()
      if(!request.startsWith(url))return route.abort()
      const name=request.slice(url.length)||'index.html'
      const local=resolve('dist',name)
      if(!local.startsWith(resolve('dist')+sep)||!await stat(local).then(s=>s.isFile()).catch(()=>false))return route.abort()
      return route.fulfill({path:local})
    })
  }
  const start=Date.now()
  await page.goto(mode==='offline'?pathToFileURL(resolve('release/Play.html')).href:url)
  await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:25000})
  assert.equal(await page.locator('[data-error]').count(),0,errors.join('\n'))
  assert.deepEqual(await page.evaluate(()=>window.opening),{image:true,phase:true,complete:true})
  assert.equal(await page.locator('#status img').count(),0)
  // A normal launch offers no handling test or model swap.
  assert.equal(await page.getByText('Handling test',{exact:true}).count(),0)
  assert.equal(await page.getByText('A/B test',{exact:true}).count(),0)
  console.log(mode,await page.evaluate(async()=>{
    const adapter=await navigator.gpu?.requestAdapter()
    return {secure:isSecureContext,architecture:adapter?.info.architecture,vendor:adapter?.info.vendor,gameSize:[document.getElementById('world').width,document.getElementById('world').height],hooks:!!window.dev}
  }),Date.now()-start+'ms',requests.length,'network requests')
  assert.ok(requests.every(r=>r.startsWith(url)))
  if(mode==='offline')assert.equal(requests.length,0)
  assert.equal(await page.evaluate(()=>!!window.dev),false)
  await page.waitForTimeout(350)
  await page.screenshot({path:'artifacts/release-'+mode+'.png'})
  await page.getByRole('button',{name:'Garage',exact:true}).click()
  await page.getByRole('button',{name:'Next car',exact:true}).click()
  await page.getByRole('button',{name:'Scarlet',exact:true}).click()
  await page.getByRole('button',{name:'Drive FD3S',exact:true}).click()
  await page.keyboard.down('w')
  await page.waitForTimeout(1520)
  assert.equal(await page.evaluate(()=>window.engineCheck()),'running','Engine audio must be running')
  console.log('Audio worklet active')
  await page.keyboard.up('w')
  await page.screenshot({path:'artifacts/release-'+mode+'-drive.png'})
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#menus').getAttribute('class'),'pause')
  await page.getByRole('button',{name:'Main menu',exact:true}).click()
  await page.keyboard.press('e')
  await page.getByRole('button',{name:/Hibari hillclimb/}).click()
  assert.match(await page.locator('.caption strong').textContent(),/Hibari hillclimb/)
  await page.getByRole('button',{name:'Start event'}).click()
  assert.equal(await page.locator('#menus').getAttribute('class'),'drive')
  await page.waitForTimeout(455)
  await page.screenshot({path:'artifacts/release-'+mode+'-duel.png'})
  assert.deepEqual(errors,[])
  if(mode==='site'){
    // Test the packaged viewer under a nested URL with a saved garage
    // already present. Cancelling the draft must leave the game on its
    // default handling, which the reopened test offers as the Drive car.
    await page.goto(url+'Compare.html')
    const drive=page.locator('#drive')
    assert.match(await drive.getAttribute('href'),/^index.html#test=AE86,1,B05,B\d{2}$/)
    const opened=page.waitForEvent('popup')
    await drive.click()
    const lab=await opened
    lab.on('pageerror',e=>errors.push(e.message))
    await lab.waitForSelector('#menus.lab .cta',{timeout:35000})
    const models=await lab.locator('.lab .entry').allInnerTexts()
    assert.match(models[0],/AE86/)
    assert.match(models[8],/B05/)
    assert.match(await lab.innerText('.lab .cta'),/Experimental/i)
    await lab.keyboard.press('v')
    assert.match(await lab.innerText('.lab .cta'),/B05/i)
    await lab.keyboard.press('Escape')
    await lab.getByText('Handling test',{exact:true}).click()
    assert.match(await lab.locator('.lab .entry').first().innerText(),/FD3S/)
    assert.match(await lab.innerText('.lab .cta'),/B13 \/ Experimental/i)
    await lab.close()
    assert.deepEqual(errors,[])
    console.log('Opened the AE86 pair under a nested web path and restored the saved RX-7.')
  }
  console.log('Pass',mode)
  await ctx.close()
}
try{for(const mode of ['offline','site'])await check(mode)}finally{await browser.close()}
