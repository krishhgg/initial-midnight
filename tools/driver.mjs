import { chromium } from '@playwright/test'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const width=Number(process.env.WIDTH??1440)
const height=Number(process.env.HEIGHT??810)
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5187,host:'127.0.0.1'}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true,args:['--disable-background-timer-throttling']})
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,acceptDownloads:true})
let errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(!['debug','info'].includes(m.type())&&errors.length<5)console.log(m.type(),m.text().slice(0,2000))})
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
const shoot=async name=>{await page.waitForTimeout(337);await page.screenshot({path:resolve('artifacts/'+name+'.png')})}
const press=key=>page.keyboard.press(key)
const stats=()=>page.evaluate(()=>window.stats())
const screen=async name=>{assert.equal((await stats()).screen,name);await shoot('ui-'+name)}
try{
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:45000})
 if(errors.length)throw Error('start')
  const pose=async(car,reach,look,steer,exterior)=>{
    return await page.evaluate(async({car,look,reach,steer,exterior})=>{
      const dir=car===4?-1:1
      window.sample(13,84,car,1,exterior?'display':'cockpit',dir*-2.93,.092,.773,12.413)
      const v=dev.drive
      v.reach=reach;v.look=look;v.steer=steer;v.leverX=.033;v.leverZ=.04
      v.ay=7.36
      v.ax=-6.7
      for(let n=0;n<13;n++)await new Promise(requestAnimationFrame)
      const screen=document.querySelector('#world')
      const c=document.createElement('canvas')
      c.width=screen.width;c.height=screen.height
      const ctx=c.getContext('2d')
      ctx.drawImage(screen,0,0)
      const data=ctx.getImageData(0,0,c.width,c.height).data
      let left=0,right=0,middle=0
      const prev=window.last
      if(prev)for(let i=0;i<data.length;i+=4){
        const x=(i/4%c.width)/c.width,y=Math.floor(i/4/c.width)/c.height
        if(Math.abs(data[i]-prev[i])+Math.abs(data[i+1]-prev[i+1])+Math.abs(data[i+2]-prev[i+2])<24)continue
        if(y>.724){if(x<.5)left++;else right++}
        if(y>.19&&y<.56&&x>.29&&x<.71)middle++
      }
      window.last=data
      return [left,right,middle]
    },{car,reach,look,steer,exterior})
  }
  for(const id of [0,1,2,3,4,5,6]){
    await pose(id,0,0,0,false)
    const [left,right]=await pose(id,1,0,0,false)
    console.log('hand',id,left,right)
    assert.ok((id===4?right:left)>160)
    assert.ok((id===4?right:left)>(id===4?left:right)*1.6)
    if(id===4||id===0)await shoot('driver-shift-'+id)
    await pose(id,0,0,0,true)
    const changed=await pose(id,0,.716,-.426,true)
    console.log('head',id,changed)
    assert.ok(changed[2]>320)
    if(id===1||id===4)await shoot('driver-helmet-'+id)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
