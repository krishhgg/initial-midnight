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
  const survey=await page.evaluate(async()=>{
    const {renderer:g,camera}=window.dev
    const {transform}=await import('/src/render/mesh.ts')
    const {roads,nearest}=await import('/src/sim/roads.ts')
    const population=g.world.objects.filter(o=>o.data[0]===13)
    const points=population.map(o=>{
      const [x,y,z]=o.matrix.elements.slice(12,15)
      const p=nearest(x,z)
      return {name:o.mesh,id:roads.indexOf(p.road),at:p.s,x,y,z,dy:p.y-y,width:p.offset,edge:p.edge,phase:o.data[1],yaw:Math.atan2(o.matrix.elements[8],o.matrix.elements[10])}
    })
    const list=g.list
    const begin=list.begin.bind(list)
    list.begin=(pos)=>{
      begin(pos)
      const {side,inPlace}=window.pose
      if(inPlace)return
      for(const [i,name] of ['stag','sika','fawn'].entries()){
        const x=996+(i-1)*2.09
        list.add(name,transform(x,12.008,818,side?(i===0?1.31:1.574):(i-1)*-.49,[1.08,.98,.63][i]),
          [1,1,1],[13,[16.14,4.71,7.89][i],0,0])
      }
    }
    camera.chase=()=>{
      const c=camera.camera
      const {target,from,fov}=window.pose
      c.clearViewOffset()
      c.fov=fov
      c.position.set(...from)
      c.lookAt(...target)
      c.updateProjectionMatrix();c.updateMatrixWorld()
    }
    window.pose={target:[996,12.87,818],from:[996,13.071,824.47],fov:26}
    return {points,types:['sika','fawn','stag'].map(id=>points.filter(p=>p.name===id).length)}
  })
  console.log('Doe, fawn, stag',survey.types)
  const herd=survey.points.find((p,i,a)=>p.name==='sika'&&a[i+1]?.name==='fawn'&&Math.abs(p.dy)<.42)
  const selected=[herd,survey.points.find(p=>p.name==='stag'),survey.points.find(p=>p.name==='fawn'&&p.id===10)]
  const views=[
    ['family',.72,false],['front',2.176,false],['ears',3.82,false],['alert',5.471,false],
    ['graze',.72,true],['rest',2.45,true],['rise',4.183,true],['eat',5.692,true],['profile',7.176,true],
    ['chest',2.71,false,[996,13.329,820.16],[996,13.097,818.453],24],
    ['antlers',5.471,false,[994.33,13.389,819.923],[994.278,13.368,818.646],29]
  ]
  for(const p of selected){
    if(!p)continue
    const sign=Math.sign(p.width)
    const x=p.x+3.95*Math.sin(p.yaw+.38*sign),z=p.z+3.95*Math.cos(p.yaw+.38*sign)
    views.push(['wild-'+p.name,14,false,[x,p.y+1.27,z],[p.x,p.y+.851,p.z],32,p])
    console.log(p.name,p.id,p.at,p.width)
  }
  for(const [label,t,side,from=[996,13.071,824.47],target=[996,12.87,818],fov=26,p] of views){
    await page.evaluate(async({t,side,from,target,fov,p})=>{
      window.pose={side,from,target,fov,inPlace:!!p}
      if(p)window.sample(p.id,p.at-3,0,1,'chase',0,.12,1,t)
      else window.sample(13,53,0,1,'chase',0,.21,1,t,17)
      for(let i=0;i<14;i++)await new Promise(requestAnimationFrame)
    },{t,side,from,target,fov,p})
    await page.screenshot({path:'artifacts/sika-'+label+'.png'})
  }
  assert.deepEqual(errors,[])
  assert.ok(survey.types.every(n=>n>8))
  assert.ok(survey.points.every(p=>p.edge>3.129))
}finally{await browser.close();await server.close()}
