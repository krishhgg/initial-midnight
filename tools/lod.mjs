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


  const compare=async(car,front)=>page.evaluate(async({car,front})=>{
    window.sample(13,84,car,1,'display',front?-2.46:.594,.163,.914,12.413)
    const list=dev.renderer.list
    const origin=dev.drive.spec.id
    const ids=[origin,origin+'_wheel']
    const table=ids.map(id=>list.table.get(id))
    const c=document.createElement('canvas')
    c.width=480;c.height=270
    const ctx=c.getContext('2d')
    const image=async()=>{
      for(let j=0;j<22;j++)await new Promise(requestAnimationFrame)
      ctx.drawImage(document.querySelector('#world'),0,0,c.width,c.height)
      return ctx.getImageData(0,0,c.width,c.height).data
    }
    const a=await image()
    ids.forEach((id,i)=>list.table.set(id,table[i].reduced))
    const b=await image()
    const path=c.toDataURL('image/png')
    ids.forEach((id,i)=>list.table.set(id,table[i]))
    let e=0,area=0,count=0
    for(let i=0;i<b.length;i+=4){
      const x=i/4%c.width,y=Math.floor(i/4/c.width)
      if(x<80||x>400||y<81||y>210)continue
      const error=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
      e+=error/3;area++;if(error>210)count++
    }
    return {id:origin,mae:+(e/area).toFixed(3),lost:count/area,path}
  },{car,front})
  for(const car of [0,1,2,3,4,5,6]){
    for(const front of [false,true]){
      const {path,id,mae,lost}=await compare(car,front)
      console.log(id,front,mae,lost)
      const {writeFile}=await import('node:fs/promises')
      await writeFile('artifacts/lod-'+car+'-'+Number(front)+'.png',Buffer.from(path.split(',')[1],'base64'))
      assert.ok(mae<12&&lost<.048)
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
