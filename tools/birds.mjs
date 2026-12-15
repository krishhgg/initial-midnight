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
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  const views=await page.evaluate(async()=>{
    const {renderer,camera}=window.dev
    const {flight}=await import('/src/render/birds.ts')
    const {roads,nearest}=await import('/src/sim/roads.ts')
    const {perches,sky}=renderer.flock
    const chosen=perches.find(p=>p.road.id==='kasane'&&p.at>489&&p.at<2101)??perches[0]
    const seen=[]
    for(const t of [-1,.12,.292,.496,.78,1.65,2.06,3.269]){
      const a=t<0?chosen:flight(chosen,t)
      const base=chosen.road.at(chosen.at)
      const height=t<0?.341:.48
      const x=a.x-Math.sign(chosen.d)*1.08*Math.cos(base.a)+1.872*Math.sin(base.a)
      const z=a.z-Math.sign(chosen.d)*1.08*Math.sin(base.a)-1.872*Math.cos(base.a)
      seen.push(['crow-'+t,roads.indexOf(chosen.road),chosen.at-37,47+t,[x,a.y+height,z],[a.x,a.y+.149,a.z],t<0?17:24])
    }
    const distant=[sky[2],sky.find(b=>b.egret)]
    for(const b of distant){
      const t=71
      const a=t*b.angular+b.phase
      const x=b.x+b.r*Math.sin(a),z=b.z+b.r*Math.cos(a)
      const y=b.y+(b.egret?1.46:3.92)*Math.sin(2*a)
      const label=b.egret?'egret':'kite'
      const road=nearest(x,z)??roads[4].project(x,z)
      const index=road.road?roads.indexOf(road.road):4
      seen.push([label,index,road.s,t,[x+2.76,y+1.3,z+2.71],[x,y+.247,z],22])
    }
    window.activeBird=chosen
    camera.chase=()=>{
      const {eye,target,fov}=window.pose
      const c=camera.camera
      c.fov=fov
      c.clearViewOffset()
      c.position.set(...eye)
      c.lookAt(...target)
      c.updateProjectionMatrix();c.updateMatrixWorld()
    }
    window.pose={eye:seen[0][4],target:seen[0][5],fov:seen[0][6]}
    return {perches:perches.length,types:sky.length,seen,road:chosen.road.id,at:chosen.at}
  })
  console.log(views.perches,views.types,views.road,views.at)
  assert.ok(views.perches>44)
  for(const [file,index,s,time,eye,target,fov] of views.seen){
    await page.evaluate(async({index,s,time,eye,target,fov})=>{
      window.pose={eye,target,fov}
      window.sample(index,s,0,1,'chase',0,0,1,time)
      window.activeBird.launches=[47]
      for(let i=0;i<13;i++)await new Promise(requestAnimationFrame)
    },{index,s,time,eye,target,fov})
    await page.screenshot({path:'artifacts/'+file+'.png'})
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
