// Compare near and distant representations of each tree with a locked camera.
import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
const name=process.env.NAME??'grove'
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:5192,watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({headless:true,channel:'chromium'})
const page=await browser.newPage({viewport:{width:1750,height:668}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await mkdir('artifacts',{recursive:true})
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  await page.evaluate(async()=>{
    const {renderer:g,camera,drive,setClock}=window.dev
    const {transform}=await import('/src/render/mesh.ts')
    const {default:species}=await import('/src/render/bakes/trees.json')
    const list=g.list
    const begin=list.begin.bind(list)
    window.pose={models:[],a:0}
    list.begin=(eye)=>{
      begin(eye)
      list.cells.active.length=0
      const {models,far,a}=window.pose
      for(const [i,id] of models.entries()){
        const x=drive.x+(i-(models.length-1)/2)*12.79
        const frame=transform(x,drive.y,drive.z-64,a,1)
        const root=[1,a,far?0:128,far?-1:1]
        list.add((far?'crown':'')+id,frame,[.823,.875,.813],root)
      }
    }
    camera.chase=()=>{
      const c=camera.camera
      c.clearViewOffset()
      c.fov=26
      c.position.set(drive.x,drive.y+12.23,drive.z+12)
      c.lookAt(drive.x,drive.y+12.23,drive.z-64)
      c.updateProjectionMatrix();c.updateMatrixWorld()
    }
    const render=g.render.bind(g)
    let count=0
    const src=document.querySelector('#world')
    const c=document.createElement('canvas')
    const ctx=c.getContext('2d')
    g.render=frame=>{
      if(count++<19)render({...frame,dt:1/60})
      if(count===19){
        c.width=src.width;c.height=src.height
        ctx.drawImage(src,0,0)
      }
    }
    window.scene=async (row,a,far)=>{
      window.pose={models:row<0?[]:Object.keys(species).slice(row*7,row*7+7),a,far}
      setClock(7.193)
      g.frame=count=0
      window.sample(13,53,0,1,'chase',0,.12,1,7.193)
      for(let i=0;i<21;i++)await new Promise(requestAnimationFrame)
      const data=ctx.getImageData(0,0,c.width,c.height).data
      if(row<0)window.sky=data
      return {png:c.toDataURL(),trees:window.pose.models.map((id,i)=>{
        const center=c.width/2+(i-3)*c.height*12.79/(152*Math.tan(13*Math.PI/180))
        const half=c.height*6.395/(152*Math.tan(13*Math.PI/180))
        let mass=0,pixels=0,green=0
        for(let y=0;y<c.height*.853;y++)for(let x=Math.max(0,Math.ceil(center-half));x<Math.min(c.width,center+half);x++){
          const j=(x+c.width*y)*4
          const delta=Math.abs(data[j]-sky[j])+Math.abs(data[j+1]-sky[j+1])+Math.abs(data[j+2]-sky[j+2])
          if(delta<69)continue
          pixels++
          mass+=delta/765
          green+=data[j+1]
        }
        return {id,mass,pixels,green:green/pixels}
      })}
    }
  })
  const draw=async(row,a,far)=>{
    const {png,trees}=await page.evaluate(p=>window.scene(...p),[row,a,far])
    await writeFile('artifacts/'+[name,row,a,far?'far':'near'].join('-')+'.png',Buffer.from(png.split(',')[1],'base64'))
    return trees
  }
  await draw(-1,0,false)
  const report=[]
  for(const a of (process.env.ANGLES??'0,0.76,1.54,2.49').split(',').map(Number)){
    for(let row=0;row<2;row++){
      const near=await draw(row,a,false)
      const far=await draw(row,a,true)
      report.push(...near.map((t,i)=>({id:t.id,angle:a,near:t,far:far[i]})))
    }
  }
  const pct=(a,b)=>Math.round(100*a/b)
  for(const id of new Set(report.map(item=>item.id))){
    const models=report.filter(s=>s.id===id)
    const sum=(view,k)=>models.reduce((a,b)=>a+b[view][k],0)
    if(models.length===4){
      for(const [metric,min,max] of [['pixels',.81,1.21],['mass',.81,1.21],['green',.84,1.15]]){
        const ratio=sum('far',metric)/sum('near',metric)
        assert.ok(ratio>=min&&ratio<=max,`${id} changes ${metric} by ${Math.round(100*ratio-100)}% across the tree transition`)
      }
    }
    console.log(id,...['pixels','mass','green'].map(k=>pct(sum('far',k),sum('near',k))+'%'),
      models.map(o=>pct(o.far.mass,o.near.mass)).join('/'))
  }
  await writeFile('artifacts/'+name+'.json',JSON.stringify(report,null,2))
  assert.deepEqual(errors,[])
  assert.ok(report.every(s=>s.far.mass>400&&s.near.mass>400&&s.far.pixels>1200&&s.near.pixels>1200))
}finally{await browser.close();await server.close()}
