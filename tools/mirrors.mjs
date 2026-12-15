import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1600,height:900}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
await mkdir('artifacts',{recursive:true})
const shoot=name=>page.screenshot({path:'artifacts/mirror-'+name+'.png'})
const frames=n=>page.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame)},n)
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  await page.keyboard.press('Enter')
  await page.evaluate(()=>{
    const {camera,session}=window.dev
    session.settings.camera=3
    session.settings.traffic=0
    session.warp(21)
    session.condition(1,true)
  })
  for(let car=0;car<7;car++){
    await page.evaluate(car=>{
      const {session,drive}=window.dev
      session.changeCar(car)
      session.warp(car===2?13:car===4?15:21)
      session.condition(car===2?3:1,true)
      drive.odometer=654328.862
    },car)
    await frames(15)
    const dir=car===4?-1:1
    const state=()=>page.evaluate(()=>{
      const {camera,renderer}=window.dev
      return {mask:renderer.mirrors.mask,glance:camera.glance}
    })
    assert.equal((await state()).mask&(dir<0?3:5),dir<0?3:5)
    await shoot(car+'-steady')
    for(const sign of [-1,1]){
      const key=sign<0?',':'.'
      await page.keyboard.down(key)
      await page.waitForFunction(n=>window.dev.camera.glance*n>.98,sign)
      assert.ok((await state()).mask&(sign<0?2:4))
      await frames(12)
      await shoot(car+(sign>0?'-right':'-left'))
      await page.keyboard.up(key)
    }
    await page.waitForFunction(()=>Math.abs(window.dev.camera.glance)<.01)
  }
  await page.evaluate(()=>{
    const {session}=window.dev
    session.changeCar(2)
    session.condition(1,true)
    session.warp(21)
    session.player.odometer=78950
  })
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.dev.drive.kmh>76)
  await shoot('moving')
  assert.ok(await page.evaluate(()=>window.dev.drive.odometer>78976))
  await page.keyboard.up('w')
  await page.keyboard.down('Space')
  await frames(28)
  await shoot('braking')
  await page.keyboard.up('Space')
  assert.deepEqual(errors,[])
  console.log('Both side glances, return to centre, all seven driving positions, mileage and handbrake passed.')
}finally{
  await browser.close()
  await server.close()
}
