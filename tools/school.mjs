import { chromium } from '@playwright/test'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const width=Number(process.env.WIDTH??1440)
const height=Number(process.env.HEIGHT??810)
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5198,hmr:false,watch:null,host:'127.0.0.1'}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--disable-background-timer-throttling']})
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,acceptDownloads:true})
let errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(!['debug','info'].includes(m.type())&&errors.length<5)console.log(m.type(),m.text().slice(0,2000))})
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
const shoot=async name=>{await page.waitForTimeout(337);await page.screenshot({path:resolve('artifacts/'+label+'-'+name+'.png')})}
const press=key=>page.keyboard.press(key)
const stats=()=>page.evaluate(()=>window.stats())
const screen=async name=>{assert.equal((await stats()).screen,name);await shoot('ui-'+name)}
await page.addInitScript(()=>{
  const pad={connected:true,mapping:'standard',index:1,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
  window.testPad=pad
  window.haptics=[]
  pad.vibrationActuator={playEffect:async(...args)=>{window.haptics.push(args);return 'complete'}}
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,pad,null,null]})
})
const set=async(i,value=0)=>page.evaluate(async ([i,value])=>{
  const pad=window.testPad
  if(i>=0){pad.buttons[i].value=value;pad.buttons[i].pressed=value>.44}
  else pad.axes[-i-1]=value
  await new Promise(requestAnimationFrame)
  await new Promise(requestAnimationFrame)
},[i,value])
const button=async i=>{await set(i,1);await set(i,0)}

const label=process.env.NAME||'learn'
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:45000})
  if(errors.length)throw Error('startup')
  await screen('home')
  await page.getByRole('button',{name:'Drift school'}).click()
  await screen('school')
  for(let i=1;i<=7;i++){
    await press('ArrowDown');await shoot('bend'+i)
  }
  if(!process.env.ONLYPREVIEW){
  await press('c');await screen('replay')
  await page.waitForFunction(()=>window.dev.session.replay.time>3.4)
  await shoot('replay2')
  await press('Escape');await screen('school')
  await press('Enter');await screen('drive')
  await page.waitForFunction(()=>window.dev.session.race.elapsed>1.3)
  await shoot('entry')
  await page.keyboard.down('d')
  await page.keyboard.down('Space')
  await page.waitForTimeout(235)
  await page.keyboard.up('Space')
  await page.keyboard.down('w')
  await shoot('turn')
  await page.keyboard.up('w')
  await page.keyboard.up('d')
  await page.waitForFunction(()=>window.dev.session.screen==='results',null,{timeout:35000})
  await screen('results')
  await button(13);await button(13);await button(0);await screen('replay')
  await button(1);await screen('results')
  for(let i=0;i<3;i++)await button(13)
  await button(0);await screen('school')
  await button(2)
  assert.equal(await page.evaluate(()=>window.dev.session.settings.teacher),false)
  await button(13);await button(5);await screen('replay')
  await button(1);await button(0);await screen('drive')
  await button(10)
  await page.waitForTimeout(1042)
  await shoot('pad-restart')
  await button(9);await screen('pause')
  await button(13);await button(13);await button(0)
  assert.equal(await page.evaluate(()=>window.dev.session.lesson),undefined)
  assert.deepEqual(errors,[])
  console.log('Passed',await stats())
  }
}finally{await browser.close();await server.close()}
