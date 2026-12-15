import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const views={"shore":[4,1528,1,8,[-486,14,897],[-534,8,956],40],"jetty":[4,1530,0,8,[-496,14,892],[-504,6,933],38],"atPier":[25,1480,1,151,[2066,14,-362],[2115,11,-399],39],"rapid":[2,1180,1,9,[-704,18.8,539],[-716,10,562],42],"bank":[2,172,1,11,[-696,56,65],[-688,50,94],40],"below":[21,1657,1,106,[2284,13,-456],[2377,18,-396],38],"under":[25,1348,1,198,[1995,15,-362],[2224,15,-384],27],"city":[21,1561,3,0,[2545,36,-342],[1857,66,-171],46],"pier":[4,1120,1,5,[-125,9,1009],[-93,15,958],38],"park":[4,1120,3,5,[-19,10,1011],[-90,24,958],37]}
const id=process.env.TAG??'water'
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1536,height:864}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
try{
  await page.addInitScript(()=>{
    const create=GPUDevice.prototype.createTexture
    const view=GPUTexture.prototype.createView
    GPUDevice.prototype.createTexture=function(d){
      if(d.format==='rgba16float'&&d.size[0]===768)d={...d,usage:d.usage|GPUTextureUsage.COPY_SRC}
      return create.call(this,d)
    }
    GPUTexture.prototype.createView=function(...a){
      if(this.label==='Water reflection')window.water=this
      return view.apply(this,a)
    }
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  const misses=[]
  for(const [name,shot] of Object.entries(views)){
    const {pic,...stats}=await page.evaluate(async([road,d,sky,seconds,eye,target,fov])=>{
      const {camera,renderer:g}=window.dev
      window.sample(road,d,0,sky,'chase',0,.1,1,seconds)
      camera.chase=function(){
        const cam=this.camera
        cam.position.set(...eye);cam.lookAt(...target)
        cam.fov=fov;cam.clearViewOffset()
        cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
      }
      for(let i=0;i<15;i++)await new Promise(requestAnimationFrame)
      const device=g.device,texture=window.water
      const {width:w,height:h}=texture
      const buffer=device.createBuffer({size:w*h*8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
      const enc=device.createCommandEncoder()
      enc.copyTextureToBuffer({texture},{buffer,bytesPerRow:w*8,rowsPerImage:h},[w,h])
      device.queue.submit([enc.finish()])
      await buffer.mapAsync(GPUMapMode.READ)
      const a=new Float16Array(buffer.getMappedRange())
      const out=document.createElement('canvas')
      out.width=w;out.height=h
      const c=out.getContext('2d')
      const pixels=c.createImageData(w,h)
      // The scissor intentionally leaves texels outside the reflected
      // frustum clear. Require a valid depth throughout the drawn region.
      const [l,t,r,b]=g.waterView.clip??[0,0,1,1]
      const x0=Math.floor(l*w),x1=Math.ceil(r*w),y0=Math.floor(t*h),y1=Math.ceil(b*h)
      let average=0,area=0,close=0,zeros=0,outside=0
      for(let i=0;i<w*h*4;i+=4){
        const y=a[i]*.212+a[i+1]*.715+a[i+2]*.073
        average+=y/(w*h)
        area+=Number(a[i+3]>0&&a[i+3]<2000)
        close+=Number(a[i+3]>0&&a[i+3]<144)
        const col=(i>>2)%w,row=Math.floor((i>>2)/w)
        if(col>=x0&&col<x1&&row>=y0&&row<y1)zeros+=Number(!(a[i+3]>0))
        else outside+=Number(a[i+3]!==0)
        for(let j=i;j<i+3;j++)pixels.data[j]=255*Math.pow(a[j]/(.51+a[j]),.454)
        pixels.data[i+3]=255
      }
      c.putImageData(pixels,0,0)
      buffer.unmap();buffer.destroy()
      return {open:g.waterView.open,river:g.waterView.river,fade:g.waterView.fade,area,close,average:+average.toFixed(4),zeros,outside,pic:out.toDataURL().split(',')[1]}
    },shot)
    console.log(name,stats)
    await writeFile('artifacts/'+id+'-ref-'+name+'.png',Buffer.from(pic,'base64'))
    await page.screenshot({path:'artifacts/'+id+'-view-'+name+'.png'})
    if(!stats.open||stats.area<50||stats.zeros>3||stats.outside||!(stats.average>.0001&&stats.average<10))misses.push(name)
  }
  assert.deepEqual(misses,[])
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
