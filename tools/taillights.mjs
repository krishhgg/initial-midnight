import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
await mkdir('artifacts',{recursive:true})
const site=await createServer({logLevel:'error',server:{hmr:false,watch:null,host:'127.0.0.1'}})
await site.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const tab=await browser.newPage({viewport:{width:1440,height:810}})
const errors=[]
tab.on('pageerror',e=>errors.push(e.message))
tab.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const tag=process.env.TAG??'stops'
try{
  await tab.goto(site.resolvedUrls.local[0]+'?inspect')
  await tab.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  const results=[]
  for(const i of [0,1,2,3,4,5,6]){
    const {row,image}=await tab.evaluate(async i=>{
      const {chassis}=await import('/src/render/camera.ts')
      const {Vector3}=await import('/node_modules/three/build/three.module.js')
      const {renderer:g,camera,drive:v,session}=dev
      session.settings.traffic=0
      const canvas=document.createElement('canvas')
      const contact=document.createElement('canvas')
      const image=document.querySelector('#world')
      const context=canvas.getContext('2d',{willReadFrequently:true})
      const output=contact.getContext('2d')
      const stats=[]
      const conditions=[[2,3,0],[2,0,0],[2,0,1],[3,0,0],[3,0,1],[1,0,1]]
      const w=562,h=203
      contact.width=w*2;contact.height=h*3
      for(const [j,[forecast,beam,pedal]] of conditions.entries()){
        sample(0,378,i,forecast,'close',0,.121,1,4.712)
        v.braking=pedal
        session.headlights=beam
        g.valid=false;g.frame=11;g.lastEye.setScalar(Infinity)
        for(let n=0;n<15;n++)await new Promise(requestAnimationFrame)
        canvas.width=image.width;canvas.height=image.height
        context.drawImage(image,0,0)
        const mesh=g.list.world.meshes.get(v.spec.id)
        const p=new Vector3(),matrix=chassis(v)
        const vertices=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.byteLength/4)
        const lamp=[]
        for(let a=0;a<vertices.length;a+=8)if(mesh.vertices[4*a+19]===3&&vertices[a+2]>1){
          p.fromArray(vertices,a).applyMatrix4(matrix).project(camera.camera)
          lamp.push([(p.x+1)*canvas.width*.5,(1-p.y)*canvas.height*.5])
        }
        const l=Math.min(...lamp.map(a=>a[0])),r=Math.max(...lamp.map(a=>a[0]))
        const t=Math.min(...lamp.map(a=>a[1])),b=Math.max(...lamp.map(a=>a[1]))
        const scale=Math.max(1,(r-l)/w*1.15)
        output.drawImage(canvas,(l+r-scale*w)*.5,(b+t-scale*h)*.5,w*scale,h*scale,w*(j%2),h*Math.floor(j/2),w,h)
        const data=context.getImageData(0,0,canvas.width,canvas.height).data
        let red=0,excess=0
        const samples=new Set(lamp.map(([x,y])=>Math.floor(x)+canvas.width*Math.floor(y)))
        for(const k of samples){
          const x=k*4
          red+=data[x]
          excess+=data[x]-.5*(data[x+1]+data[x+2])
        }
        stats.push([Math.round(red/samples.size),Math.round(excess/samples.size)])
      }
      return {row:{model:v.spec.id,off:stats[0][0],on:stats[1][0],brake:stats[2][0],night:stats[3][0],stop:stats[4][0],dayStop:stats[5][0],tint:stats[1][1]},image:contact.toDataURL('image/png').split(',')[1]}
    },i)
    await writeFile('artifacts/'+tag+'-'+i+'.png',Buffer.from(image,'base64'))
    results.push(row)
  }
  console.table(results)
  assert.deepEqual(errors,[])
  for(const r of results){
    assert.ok(r.on>=r.off+24&&r.tint>=64,r.model+' running lamps')
    assert.ok(r.brake>=r.on+25&&r.stop>=r.night+25&&r.dayStop>125,r.model+' brake lamps')
  }
}finally{await browser.close();await site.close()}
