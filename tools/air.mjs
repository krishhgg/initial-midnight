import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const server=await createServer({logLevel:'error',server:{port:5191,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1440,height:810}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  for(const q of [1,2]){
    const sweep=[]
    for(const [i,[road,s,weather]] of [[3,298,1],[3,298,5],[0,54,0],[17,5438,5],[3,400,3],[3,391,2]].entries()){
      const values=await page.evaluate(async ([q,road,s,weather])=>{
        const {session,renderer}=window.dev
        const gpu=window.gpu
        session.settings.graphics=q
        window.sample(road,s,1,weather,'chase',0,.1,1,47)
        for(let i=0;i<7;i++)await new Promise(requestAnimationFrame)
        const [w,h,d]=q===1?[128,72,48]:[192,112,64]
        const size=w*h*d*8
        const buffer=gpu.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
        const encoder=gpu.createCommandEncoder()
        encoder.copyTextureToBuffer({texture:renderer.air},{buffer,bytesPerRow:w*8,rowsPerImage:h},[w,h,d])
        gpu.queue.submit([encoder.finish()])
        await buffer.mapAsync(GPUMapMode.READ)
        const out=new Float16Array(buffer.getMappedRange())
        let failure=0,floor=1,peak=0,lit=0,mass=0
        for(let j=0;j<h*w;j++){
          let last=1
          const lane=[0,0,0]
          for(let k=0;k<d;k++){
            const a=(k*h*w+j)*4
            const t=out[a+3]
            if(!(t>=0&&t<=last&&(k!==0||t===1)))failure++
            for(let c=0;c<3;c++){
              const v=out[a+c]
              if(!(v>=lane[c]&&v<24&&(k!==0||v===0)))failure++
              lane[c]=v
              peak=Math.max(peak,v)
            }
            last=t
          }
          floor=Math.min(floor,last)
          mass+=last
          lit+=lane[1]
        }
        buffer.destroy()
        return {q,weather,road,s,samples:w*h*d,failure,lit:lit/(h*w),trans:mass/(h*w),floor,peak}
      },[q,road,s,weather])
      assert.equal(values.failure,0)
      assert.ok(values.peak>0&&values.trans<1)
      sweep.push(values)
      if(process.env.CAPTURE)await page.screenshot({path:'artifacts/air-'+q+'-'+i+'.png'})
    }
    console.table(sweep.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,+v.toFixed(4)]))))
    assert.ok(sweep[1].trans+.34<sweep[0].trans)
    assert.ok(sweep[3].trans>sweep[1].trans)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
