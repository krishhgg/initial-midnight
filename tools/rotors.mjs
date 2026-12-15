import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:5182,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1536,height:864}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
try{
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
 assert.deepEqual(errors,[])
 await page.evaluate(()=>{
  const draw=dev.renderer.render.bind(dev.renderer)
  dev.renderer.render=f=>draw({...f,still:false,dt:1/60})
 })
 for(let i=0;i<7;i++){
  const results=[]
  for(const condition of ['still','turn','turn-hot']){
   const result=await page.evaluate(async({i,condition})=>{
    const {pilotOffset}=await import('/src/render/wheels.ts')
    const {Vector3}=await import('/node_modules/three/build/three.module.js')
    if(condition==='still')window.sample(13,84,i,1,'display',1.505,.033,.827,14)
    const {drive:v,renderer:g,camera}=dev
    v.wheelSpeed.fill(condition==='still'?0:111)
    v.discCelsius.fill(condition==='turn-hot'?693:35)
    const canvas=document.createElement('canvas')
    const image=document.querySelector('#world')
    canvas.width=image.width
    canvas.height=image.height
    const ctx=canvas.getContext('2d')
    for(let j=0;j<19;j++)await new Promise(requestAnimationFrame)
    ctx.drawImage(image,0,0)
    const base=pilotOffset(0)+36
    const {uniforms}=g
    const center=new Vector3().fromArray(uniforms,base)
    const axis=new Vector3().fromArray(uniforms,base+4)
    center.addScaledVector(axis,.078)
    const up=center.clone().add(new Vector3(0,v.spec.radius*.698,0)).project(camera.camera)
    center.project(camera.camera)
    const x=(center.x*.5+.5)*canvas.width,y=(.5-center.y*.5)*canvas.height
    const r=Math.floor((up.y-center.y)*canvas.height*.5)
    const pixel=ctx.getImageData(x-r,y-r,r*2,r*2).data
    let contrast=0,red=0,count=0
    const luma=j=>.299*pixel[j]+.587*pixel[j+1]+.114*pixel[j+2]
    for(let y=3;y<r*2-3;y++)for(let x=3;x<r*2-3;x++){
      const t=Math.hypot(x-r,y-r)/r
      if(t<.386||t>.913)continue
      const j=(x+y*r*2)*4
      contrast+=Math.abs(luma(j+4)-luma(j-4))+Math.abs(luma(j+r*8)-luma(j-r*8))
      red+=pixel[j]-pixel[j+1];count++
    }
    return {x:Math.floor(x),y:Math.floor(y),r,contrast:contrast/count,red:red/count}
   },{i,condition})
   results.push(result)
   if([1,2,5].includes(i))await page.screenshot({path:'artifacts/rotor-'+i+'-'+condition+'.png'})
  }
  const [still,turn,hot]=results
  console.log('Wheel',i,still.x,still.y,still.r,'spoke contrast',still.contrast.toFixed(1),turn.contrast.toFixed(1),'rotor tint',turn.red.toFixed(1),hot.red.toFixed(1))
  assert.ok(still.r>35)
  assert.ok(turn.contrast<still.contrast*.82)
  assert.ok(hot.red>turn.red+3)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
