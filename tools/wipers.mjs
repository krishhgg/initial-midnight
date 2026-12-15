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

  const pose=async(car,phase)=>{
    return await page.evaluate(async({car,phase})=>{
      const dir=car===4?-1:1
      window.sample(13,84,car,2,'display',dir*-2.94,.36,.635,12.413)
      const {drive,renderer}=dev
      renderer.cabin.previous=drive.spec.id
      renderer.cabin.phase=phase
      for(let n=0;n<17;n++)await new Promise(requestAnimationFrame)
      const screen=document.querySelector('#world')
      const c=document.createElement('canvas')
      c.width=screen.width;c.height=screen.height
      const ctx=c.getContext('2d')
      ctx.drawImage(screen,0,0)
      const data=ctx.getImageData(0,0,c.width,c.height).data
      let front=0,side=0
      const prev=window.last
      if(prev)for(let i=0;i<data.length;i+=4){
        const x=(i/4%c.width)/c.width,y=Math.floor(i/4/c.width)/c.height
        if(Math.abs(data[i]-prev[i])+Math.abs(data[i+1]-prev[i+1])+Math.abs(data[i+2]-prev[i+2])<52)continue
        if(y>.141&&y<.586&&x>.284&&x<.716)front++
        if(x<.141||x>.859)side++
      }
      window.last=data
      return [front,side,renderer.cabin.phase]
    },{car,phase})
  }
  for(const id of [0,1,2,3,4,5,6]){
    await pose(id,0)
    if(id===1)await shoot('blade-1-park')
    const [front,side,phase]=await pose(id,.222)
    assert.equal(phase,.222)
    console.log(id,front,side)
    assert.ok(front>86)
    if(id===0||id===1||id===4)await shoot('blade-'+id+'-rise')
    const [top]=await pose(id,.5)
    assert.ok(top>69)
    if(id===1||id===4)await shoot('blade-'+id+'-turn')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
