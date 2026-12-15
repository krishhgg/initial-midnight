import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

// Sample a full day on the same patch of pavement, with the same clouds.
// Keep time and weather locked for each temporal reconstruction.
const scenes={
  lake:[4,372,1],street:[5,303,0],crest:[18,827,4],banks:[15,1280,3],
  bay:[31,278,0],forest:[0,321,5],ocean:[21,1540,6],coast:[21,1540,6,'sun'],
  sun:[18,827,4,'sun'],moon:[18,827,4,'moon'],north:[18,827,4,'north'],
  west:[18,827,4,'west'],east:[18,827,4,'east']
}
const selected=(process.env.SCENES??'lake,street,sun,moon').split(',')
const times=(process.env.TIMES??'0,363,437,717,861,982,1030,1067,1091,1127,1217').split(',').map(Number)
const name=process.env.NAME??'sunlight'
const width=Number(process.env.WIDTH??1320)
const height=Math.round(width*9/16)
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width,height}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:50000})
  assert.deepEqual(errors,[])
  await page.evaluate(quality=>{
    const {session,camera,drive:v,renderer:g,setClock}=window.dev
    session.settings.traffic=0
    session.settings.graphics=quality
    const chase=camera.chase
    let count=0
    const render=g.render.bind(g)
    g.render=frame=>{if(count++<21)render({...frame,dt:1/60})}
    window.sunlight=async (minutes,[road,s,car,aim])=>{
      setClock(5.13)
      count=g.frame=0
      session.forecast.start=minutes
      window.sample(road,s,car,7,'chase',0,.1,1,5.13)
      const {sun,moon}=session.forecast.current.orbit
      camera.chase=aim?function(){
        const c=this.camera
        c.position.set(v.x,v.y+42,v.z)
        const a=aim==='moon'?moon:aim==='sun'?sun:{x:aim==='east'?1:aim==='west'?-1:0,y:.118,z:aim==='north'?-1:0}
        c.lookAt(v.x+a.x,v.y+42+Math.max(.051,a.y),v.z+a.z)
        c.fov=aim==='moon'?12:aim==='sun'?31:43
        c.clearViewOffset()
        c.updateProjectionMatrix()
        c.updateMatrixWorld(true)
      }:chase
      for(let i=0;i<22;i++)await new Promise(requestAnimationFrame)
      return [session.forecast.timeOfDay,sun.y.toFixed(3),moon.y.toFixed(3),g.list.tris]
    }
  },Number(process.env.QUALITY??2))
  for(const id of selected)for(const minutes of times){
    const info=await page.evaluate(p=>window.sunlight(...p),[minutes,scenes[id]])
    if(process.env.STILLS!=='0')await page.screenshot({path:'artifacts/'+name+'-'+id+'-'+minutes+'.png'})
    console.log(id,...info)
    assert.deepEqual(errors,[])
  }
}finally{await browser.close();await server.close()}
