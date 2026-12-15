import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:5192,watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({headless:true,channel:'chromium'})
const page=await browser.newPage({viewport:{width:1620,height:764}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await mkdir('artifacts',{recursive:true})
try{
  await page.goto(server.resolvedUrls.local[0]+'?inspect')
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  const crowd=await page.evaluate(async()=>{
    const {renderer:g,camera}=window.dev
    const {transform}=await import('/src/render/mesh.ts')
    const list=g.list
    const begin=list.begin.bind(list)
    list.begin=(pos)=>{
      begin(pos)
      const {index,side,walk}=window.setup
      for(let i=0;i<4;i++){
        const k=(index+i)%10
        const walking=walk&&![0,2].includes(k)
        const x=996+(i-1.5)*1.634
        const z=818
        list.add('local'+k,transform(x,12.008,z,side?-1.432:(i-1.5)*-.24),[1,1,1],
          [walking?11:k===0?10:12,.037*i+.079,k===7?1:0,0])
      }
    }
    camera.chase=()=>{
      const c=camera.camera
      c.clearViewOffset()
      c.fov=29.4
      c.position.set(996,13.155,824.82)
      c.lookAt(996,13.017,818)
      c.updateProjectionMatrix();c.updateMatrixWorld()
    }
    window.setup={index:0,side:false,walk:false}
    window.sample(13,53,0,1,'chase',0,.21,1,0,17)
    const actors=g.world.objects.filter(o=>o.mesh.startsWith('local'))
    return {count:actors.length,skipper:g.world.meshes.has('localSkipper'),walk:actors.filter(o=>o.data[0]===11).length,types:Array.from(new Set(actors.map(o=>o.mesh)))}
  })
  console.log(crowd)
  for(const [index,weather,t,side,walk] of [[0,1,3],[4,1,3],[7,2,1],[4,2,1.8],[3,1,.02,1,1],[3,1,.22,1,1],[3,1,.43,1,1],[3,1,.64,1,1],[5,2,1.31,1,1]]){
    await page.evaluate(({index,weather,t,side,walk})=>{
      window.setup={index,side,walk}
      window.sample(13,53,0,weather,'chase',0,.21,1,t,17)
    },{index,weather,t,side,walk})
    await page.evaluate(async()=>{for(let i=0;i<14;i++)await new Promise(requestAnimationFrame)})
    await page.screenshot({path:'artifacts/people-'+index+'-'+t+'.png'})
  }
  for(let i=0;i<10;i++)assert.ok(crowd.types.includes('local'+i))
  assert.equal(crowd.skipper,true)
  for(const role of ['Zoom','Marshal','Mill0','Inspector','Scarf','Video','Applause'])assert.ok(crowd.types.includes('local'+role),role)
  assert.ok(crowd.walk>20)
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
