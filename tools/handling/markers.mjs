import assert from 'node:assert/strict'
import {playwrightContainer} from './test-page.mjs'

const {page,browser,errors,shot}=await playwrightContainer(()=>{
  const original=CanvasRenderingContext2D.prototype.fillText
  window.markLabels=[]
  CanvasRenderingContext2D.prototype.fillText=function(label,...a){
    if(typeof label==='string'&&/CORNER|Corner (saved|cleared)|SAME CORNER/.test(label)&&window.markLabels.at(-1)!==label){
      window.markLabels.push(label)
    }
    return original.call(this,label,...a)
  }
  const buttons=Array.from({length:16},()=>({pressed:false,value:0}))
  const pad={id:'Test pad',mapping:'standard',buttons,axes:[0,0,0,0],index:0,connected:true}
  window.buttons=(ids,state)=>{for(const i of ids)Object.assign(buttons[i],{pressed:state,value:+state})}
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
})
const push=async(...ids)=>{
  await page.evaluate(ids=>window.buttons(ids,true),ids)
  await page.waitForTimeout(130)
  await page.evaluate(ids=>window.buttons(ids,false),ids)
  await page.waitForTimeout(182)
}
const last=()=>page.evaluate(()=>window.markLabels.filter(s=>s.includes('RETRY')&&s.includes('CORNER')).at(-1))
try{
  await page.keyboard.press('Enter')
  await page.waitForSelector('#menus.drive')
  await page.keyboard.down('w')
  await page.waitForTimeout(2735)
  await page.keyboard.press('k')
  await page.waitForTimeout(475)
  const a=await last()
  const speed=Number(a.match(/(\d+) KM\/H/)[1])
  assert.match(a,/^A .*K  CLEAR/)
  assert.ok(speed>10)
  await shot('mark')
  await page.keyboard.press('v')
  await page.keyboard.up('w')
  await page.waitForTimeout(328)
  assert.match(await last(),/^B\d+/)
  await page.keyboard.press('r')
  await page.waitForTimeout(235)
  assert.ok((await last()).includes(speed+' KM/H'))
  await shot('retryMarker')
  await push(4,3)
  assert.match(await last(),/^A .*VIEW  CLEAR/)
  await push(10)
  assert.ok((await last()).includes(speed+' KM/H'))
  await shot('padMarker')
  await push(4,8)
  await page.waitForFunction(()=>window.markLabels.some(s=>s.toLowerCase().includes('corner cleared')),null,{timeout:2700})
  assert.equal(await page.locator('#menus').getAttribute('class'),'drive')
  await page.evaluate(()=>window.markLabels=[])
  await push(4,8)
  assert.match(await last(),/^A .*LB \+ Y/)
  await page.keyboard.press('k')
  await page.keyboard.press('h')
  await page.waitForSelector('#menus.controls')
  await shot('controls')
  assert.deepEqual(errors,[])
  console.log('Marked a rolling start at',speed,'km/h. Keyboard swap, retry, pad swap and clear passed.')
}finally{await browser.close()}
