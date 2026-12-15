import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5182,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1600,height:900}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  await page.evaluate(async()=>{
    const {session,renderer}=window.dev
    const {cars}=await import('/src/sim/cars.ts')
    const {Vehicle}=await import('/src/sim/dynamics.ts')
    const {roads}=await import('/src/sim/roads.ts')
    const {captureMask}=await import('/src/render/reflection.ts')
    for(const [mode,n] of [[0,12],[1,6],[2,3]]){
      let bits=0
      for(let k=0;k<n;k++)bits|=captureMask(k,mode,false,false)
      if(bits!==63 || captureMask(8,mode,false,true)||captureMask(9,mode,true,true)!==63)throw Error('Reflection coverage')
    }
    session.settings.traffic=0
    const add=renderer.list.add.bind(renderer.list)
    renderer.list.add=(...args)=>{
      add(...args)
      const recent=renderer.list.dynamic.at(-1)
      if(recent.data[0]===6||recent.data[0]===8)recent.reflect=window.reflect
    }
    let opponent
    const draw=renderer.render.bind(renderer)
    renderer.render=frame=>draw({...frame,opponents:[opponent],rivalPaint:'#f5150a',dt:0,time:17})
    window.setup=(index,s,car,other,weather,a,tilt,zoom,offset,lead,turn=0)=>{
      window.sample(index,s,car,weather,'display',a,tilt,zoom,17,-1.46,turn)
      opponent=new Vehicle(cars[other])
      opponent.place(roads[index].at(s+lead,offset))
      opponent.braking=.63
    }
    window.inspect=async reflect=>{
      window.reflect=reflect
      window.dev.clear()
      for(let i=0;i<22;i++)await new Promise(requestAnimationFrame)
      const src=document.querySelector('#world')
      const target=document.createElement('canvas')
      target.width=src.width;target.height=src.height
      const ctx=target.getContext('2d')
      ctx.drawImage(src,0,0)
      const data=ctx.getImageData(0,0,target.width,target.height).data
      const arr=window.previous
      window.previous=data
      if(!arr)return
      let changed=0,red=0,difference=0
      for(let i=0;i<data.length;i+=4){
        if(Math.abs(data[i]-arr[i])+Math.abs(data[i+1]-arr[i+1])+Math.abs(data[i+2]-arr[i+2])>36)changed++
        const brighter=data[i]-data[i+1]-(arr[i]-arr[i+1])
        if(brighter>29)red++
        difference+=Math.abs(data[i]-arr[i])
      }
      return {changed,red,delta:difference/(target.width*target.height)}
    }
  })
  let revealed=0
  for(const [name,...params] of [
    ['overtake',3,303,2,4,1,-1.104,.069,.875,1,-1.7],
    ['pair',5,285,1,4,3,-.572,.047,.93,1.487,2.59],
    ['mirage',13,83,2,4,0,-.443,.077,.719,-1.27,-3.987],
    ['tandem',19,532,5,4,6,-.473,.081,1,1.616,1],
    ['wing',3,214,2,4,1,-.337,.131,.733,1.139,-3.888],
    ['duel',17,1759,6,4,2,-.742,.079,1.496,1.358,4.73]
  ]){
    await page.evaluate(p=>window.setup(...p),params)
    await page.evaluate(()=>window.inspect(false))
    const diff=await page.evaluate(()=>window.inspect(true))
    await page.screenshot({path:'artifacts/reflect-'+name+'.png'})
    console.log(name,diff)
    revealed+=diff.red
  }
  assert.ok(revealed>150)
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
