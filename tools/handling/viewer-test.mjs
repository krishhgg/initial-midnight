import {chromium} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chromium',headless:true})
const errors=[]
const tag=process.env.TAG??'viewer'
const csv=await readFile(process.env.CSV??'artifacts/'+tag+'-telemetry.csv','utf8')
const [header,...samples]=csv.trim().split(/\r?\n/)
const columns=header.split(',')
const field=(row,key)=>row.split(',')[columns.indexOf(key)]
const last=samples.filter(row=>field(row,'clean')==='1').at(-1)
const url=file=>pathToFileURL(resolve(file)).href
try{
  const page=await browser.newPage({viewport:{width:1170,height:860},offline:true})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',req=>{if(!req.url().startsWith('file:'))errors.push('Unexpected request')})
  const frames=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const shot=name=>page.screenshot({path:'artifacts/'+tag+'-'+name+'.png',fullPage:true})
  const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
  const check=async()=>{
    await frames()
    assert.ok(await fits())
    assert.ok(await page.locator('#plot').evaluate(el=>{
      const px=el.getContext('2d').getImageData(0,0,el.width,el.height).data
      return px.filter((n,i)=>i%4===3&&n).length>1600
    }))
    assert.match(await page.innerText('#valueA'),/^[−-]?\d/)
    assert.match(await page.innerText('#valueB'),/^[−-]?\d/)
    assert.notEqual(await page.innerText('#a'),await page.innerText('#b'))
  }
  await page.goto(url('release/Compare.html'))
  await check()
  await shot('comparison')
  assert.equal(await page.innerText('#a'),'B05')
  assert.equal(await page.locator('#car option').count(),7)
  for(let i=0;i<7;i++){
    await page.selectOption('#car',{index:i})
    await page.selectOption('#metric',{index:i})
    for(const index of [0,1]){
      await page.selectOption('#wet',{index})
      await check()
    }
  }
  const metrics=await page.locator('#metric option').count()
  for(let index=7;index<metrics;index++){
    await page.selectOption('#metric',{index})
    await check()
  }
  const versions=await page.locator('#first option').count()
  assert.ok(versions>10)
  for(let index=0;index<versions;index++){
    await page.selectOption('#first',{index})
    await page.selectOption('#second',{index})
    await check()
  }
  await page.click('#restore')
  await page.locator('#time').press('Home')
  await frames()
  assert.equal(await page.locator('.control b').last().innerText(),'100%')
  await page.locator('#time').press('End')
  await frames()
  assert.equal(await page.locator('.control b').nth(1).innerText(),'100%')
  await page.locator('#plot').click({position:{x:46,y:92}})
  await frames()
  assert.equal(await page.locator('.control b').last().innerText(),'100%')
  const open=async text=>{
    await page.locator('#file').setInputFiles({name:'comparison.csv',mimeType:'text/csv',buffer:Buffer.from(text)})
  }
  await open(csv)
  await page.waitForFunction(()=>document.querySelector('nav').style.display==='none'||document.querySelector('#status').textContent)
  assert.equal(await page.innerText('#status'),'')
  await page.locator('#time').press('End')
  await check()
  assert.equal(await page.innerText('#a'),field(last,'baseline')??'A')
  assert.equal(await page.innerText('#b'),field(last,'candidate'))
  for(const k of ['a','b']){
    const n=Math.abs(Number(field(last,k+'_slip_deg')))
    assert.equal(await page.innerText('#value'+k.toUpperCase()),n.toFixed(1)+'°')
  }
  assert.equal(await page.innerText('#stamp'),Number(field(last,'seconds')).toFixed(2)+' s')
  await shot('import')
  for(let index=0;index<metrics;index++){
    await page.selectOption('#metric',{index})
    await check()
    for(const kind of ['a','b']){
      const v=name=>Number(field(last,kind+'_'+name))
      const rear=v('rear_load_n'),front=v('front_load_n')
      const expected=[Math.abs(v('slip_deg')),v('kmh'),v('yaw_deg_s'),Math.abs(v('rear_fy_n'))/rear,
        50*(Math.abs(v('rear_l_slip'))+Math.abs(v('rear_r_slip'))),v('road_offset_m'),v('rack_deg'),
        -v('slip_deg'),Math.abs(v('sideways_ms')),v('roll_deg'),100*front/(front+rear),v('rpm')]
      const precision=[1,1,1,2,1,2,1,1,2,2,1,0]
      const displayed=Number.parseFloat(await page.innerText('#value'+kind.toUpperCase()))
      assert.ok(Math.abs(displayed-expected[index])<=.501*10**-precision[index])
    }
  }
  for(const bad of ['speed,heading\n1,2',header+'\n'+samples[0]+'\n'+samples[0],csv.replace('a_kmh','a_unknown')]){
    await page.evaluate(()=>document.querySelector('#status').textContent='')
    await open(bad)
    await page.waitForFunction(()=>document.querySelector('#status').textContent.length)
    await check()
  }
  await page.click('#restore')
  assert.ok(await page.locator('nav').isVisible())
  await page.setViewportSize({width:390,height:812})
  await check()
  await shot('narrow')
  await page.goto(url('artifacts/compare-inline.html'))
  for(const [width,dark] of [[730,false],[390,true]]){
    await page.setViewportSize({width,height:720})
    await page.addStyleTag({content:':root{--foreground:'+(dark?'#eceeee':'#182532')+';--background:'+(dark?'#121318':'#fff')+';--chart-1:'+ (dark?'#69ccc4':'#007d74')+';--chart-3:'+(dark?'#f9bc60':'#c46500')+';--border:'+(dark?'#3d444c':'#d4dbe4')+';--muted-foreground:'+(dark?'#b8bac4':'#586477')+';--card:var(--background);--font-sans:system-ui;--font-mono:Menlo;color:var(--foreground);background:var(--background)}'})
    await page.selectOption('#metric',{index:dark?3:0})
    await check()
    await shot('inline-'+width)
    console.log(width,await page.locator('main').evaluate(e=>e.offsetHeight))
  }
  assert.deepEqual(errors,[])
  console.log('Checked 14 corner runs, '+metrics+' measurements, real export, invalid files, reset and compact views.')
}finally{await browser.close()}
