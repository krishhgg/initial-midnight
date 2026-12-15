import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:5192,watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({headless:true,channel:'chromium'})
const page=await browser.newPage({viewport:{width:1632,height:654}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await mkdir('artifacts',{recursive:true})
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  await page.evaluate(async variant=>{
    const {renderer:g,camera}=window.dev
    const {transform}=await import('/src/render/mesh.ts')
    const begin=g.list.begin.bind(g.list)
    g.list.begin=pos=>{
      begin(pos)
      const {start,yaw,full,focus,tag}=window.cast
      for(let j=0;j<3;j++){
        const k=(j+start)%10
        const phase=tag==='blink'?.084:[.016,.329,.661][j]
        const origin=996+(j-1)*(full||tag==='palm'?.966:.601)
        const angle=yaw+(j-1)*-.162
        g.list.add('local'+k+variant,transform(origin,12.008,818,angle),[1,1,1],[k===0?10:12,phase,k===7&&focus?1:0,0])
      }
    }
    camera.chase=()=>{
      const {full,tag}=window.cast
      const detail=tag==='blink'||tag==='look'||tag==='palm'
      const c=camera.camera
      c.clearViewOffset()
      c.fov=detail?5.36:full?18.063:10.1
      c.position.set(996,13.618,822.128)
      c.lookAt(tag==='palm'?995.486:996,tag==='palm'?13.619:full?13.218:13.597,818)
      c.updateProjectionMatrix();c.updateMatrixWorld(true)
    }
    window.cast={start:0,yaw:0}
    window.sample(13,53,0,1,'chase',0,.21,1,0,17)
  },process.env.VARIANT??'')
  const prefix=process.env.TAG||'face'
  const shots=[
    ['0',0,1,3,0],['3',3,1,2.3,0],['6',6,1,1.68,0],['9',9,0,.91,0],
    ['side',1,1,1.71,1.288],['side2',7,1,1.44,-1.316],
    ['hair',4,1,1.82,2.291],['angle',3,1,.22,.586],['night',1,3,2.9,.45],
    ['eyes',3,1,3.382,.076],['blink',3,1,3.625,.023],['look',3,1,1.476,.228],['palm',0,1,2.716,.273],['wrap',6,1,2.671,.177,true,true],['camera',1,1,.614,-.465,true],
    ['bags',4,1,1.23,2.695,true],['staff',6,2,.21,.885,true,true]
  ]
  for(const [tag,start,weather,t,yaw,full,focus] of shots){
    if(process.env.PICKS&&!process.env.PICKS.split(',').includes(tag))continue
    await page.evaluate(({tag,start,weather,t,yaw,full,focus})=>{
      window.cast={start,yaw,full,focus,tag}
      window.sample(13,53,0,weather,'chase',0,.21,1,t,17)
    },{tag,start,weather,t,yaw,full,focus})
    await page.evaluate(async variant=>{for(let i=0;i<14;i++)await new Promise(requestAnimationFrame)})
    await page.screenshot({path:'artifacts/'+prefix+'-'+tag+'.png'})
    console.log(tag,await page.evaluate(()=>window.stats().tris))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
