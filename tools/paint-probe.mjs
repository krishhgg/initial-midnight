import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'

const src = process.env.TAG||'probe'
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1600,height:900}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
try{
  // Copy the mip-zero HDR capture including linear distance in alpha.
  await page.addInitScript(()=>{
    const create=GPUDevice.prototype.createTexture
    GPUDevice.prototype.createTexture=function(desc){
      const capture=desc.label==='Local specular environment'&&desc.size[0]===256
      if(capture)desc={...desc,usage:desc.usage|GPUTextureUsage.COPY_SRC}
      const texture=create.call(this,desc)
      if(capture)window.radialProbe={device:this,texture}
      return texture
    }
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  let miss=0
  for(const [name,...sample] of [
    ['arcade',5,285,2,3,'display',-.729,.119,.827],
    ['ridge',1,2597,2,1,'display',.862,.08,.822],
    ['overpass',21,1634,2,6,'display',.65,.12,.85],
    ['apron',13,84,2,1,'display',-.718,.073,.846],
    ['backstreet',25,312,1,6,'display',.798,.107,.818],
    ['portal',10,593,2,3,'display',.798,.107,.818]
  ]){
    const {pic,stats}=await page.evaluate(async sample=>{
      window.dev.session.settings.traffic=0
      window.sample(...sample)
      window.dev.clear()
      for(let i=0;i<18;i++)await new Promise(requestAnimationFrame)
      const {device,texture}=window.radialProbe
      const n=texture.width
      const buffer=device.createBuffer({size:n*n*8*6,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
      const enc=device.createCommandEncoder()
      enc.copyTextureToBuffer({texture},{buffer,bytesPerRow:n*8,rowsPerImage:n},[n,n,6])
      device.queue.submit([enc.finish()])
      await buffer.mapAsync(GPUMapMode.READ)
      const a=new Float16Array(buffer.getMappedRange())
      const out=document.createElement('canvas')
      out.width=4*n;out.height=3*n
      const c=out.getContext('2d')
      const stats=[]
      for(let i=0;i<6;i++){
        const pixels=c.createImageData(n,n)
        let avg=0,peak=0,bright=0,sky=0
        for(let j=0;j<n*n;j++){
          const k=(i*n*n+j)*4
          const light=a[k]*.212+a[k+1]*.715+a[k+2]*.073
          avg+=light
          peak=Math.max(peak,light)
          bright+=light>1?1:0
          sky+=a[k+3]>10000?1:0
          for(let u=0;u<3;u++)pixels.data[j*4+u]=255*Math.pow(a[k+u]/(.48+a[k+u]),.4545)
          pixels.data[j*4+3]=255
        }
        const [x,y]=[[2,1],[0,1],[1,0],[1,2],[1,1],[3,1]][i]
        c.putImageData(pixels,x*n,y*n)
        stats.push([+(avg/(n*n)).toFixed(3),+peak.toFixed(2),bright,sky,+a[(i*n*n+(n+1)*n/2)*4+3].toFixed(3)])
      }
      buffer.unmap()
      buffer.destroy()
      return{stats,pic:out.toDataURL('image/png').split(',')[1]}
    },sample)
    await writeFile('artifacts/'+src+'-'+name+'.png',Buffer.from(pic,'base64'))
    console.log(name,'average',stats.map(s=>s[0]),'peak',Math.max(...stats.map(s=>s[1])),'below',stats[3])
    if(stats[3][4]<1.02||stats[3][4]>1.46||stats[3][3]>0)miss++
  }
  assert.deepEqual(errors,[])
  assert.equal(miss,0,'Ground at the player should be visible on every downward capture')
} finally{
  await browser.close()
  await server.close()
}
