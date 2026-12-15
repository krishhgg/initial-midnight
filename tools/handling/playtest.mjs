import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const tag=process.env.TAG??'B01'
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1440,height:810},offline:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,630))})
const shoot=name=>page.screenshot({path:'artifacts/'+tag+'-lab-'+name+'.png'})
await page.addInitScript(()=>{
  window.badges=[]
  const orig=CanvasRenderingContext2D.prototype.fillText
  CanvasRenderingContext2D.prototype.fillText=function(str,...args){
    if(typeof str==='string'&&/ORIGINAL|EXPERIMENTAL/.test(str)&&str!==window.badges.at(-1))window.badges.push(str)
    return orig.call(this,str,...args)
  }
  const buttons=Array.from({length:16},()=>({value:0,pressed:false,touched:false}))
  const pad={id:'Test controller',index:0,axes:[0,0,0,0],connected:true,mapping:'standard',buttons}
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]})
  window.button=(key,state)=>{buttons[key].value=Number(state);buttons[key].pressed=state}
})
try{
  await page.goto(pathToFileURL(resolve(process.env.BUILD??'release/Play.html')).href)
  await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:45000})
  assert.deepEqual(errors,[])
  await page.waitForTimeout(320)
  await shoot('home')
  await page.keyboard.press('v')
  await page.waitForFunction(()=>window.badges.at(-1)?.includes('ORIGINAL'),null,{timeout:3600})
  await page.waitForTimeout(770)
  await shoot('A')
  await page.keyboard.press('v')
  await page.waitForFunction(()=>window.badges.at(-1)?.includes('EXPERIMENTAL'),null,{timeout:1700})
  await page.waitForTimeout(770)
  await shoot('B')
  await page.waitForTimeout(1640)
  await page.keyboard.down('d')
  await page.keyboard.down('Space')
  await page.waitForTimeout(300)
  await page.keyboard.up('Space')
  await page.keyboard.down('w')
  await page.waitForTimeout(195)
  await page.keyboard.up('d')
  await page.waitForTimeout(263)
  await shoot('slide')
  await page.keyboard.up('w')
  await page.keyboard.press('r')
  await page.waitForTimeout(150)
  await shoot('retry')
  await page.evaluate(()=>window.button(3,true))
  await page.waitForFunction(()=>window.badges.at(-1)?.includes('ORIGINAL'),null,{timeout:1700})
  await page.evaluate(()=>window.button(3,false))
  await page.waitForTimeout(468)
  await shoot('gamepad')
  assert.equal(await page.locator('#menus').getAttribute('class'),'drive')
  const badges=await page.evaluate(()=>window.badges)
  console.log('Mode changes',badges,errors)
  assert.deepEqual(errors,[])
  assert.equal(badges.length,3)
}finally{await browser.close()}
