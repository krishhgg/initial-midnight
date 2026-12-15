import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1920,height:1080}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await page.addInitScript(()=>{
  const allocate=GPUDevice.prototype.createBuffer
  GPUDevice.prototype.createBuffer=function(info){
    if(info.label==='Panel positions and octahedral normals')info={...info,usage:info.usage|GPUBufferUsage.COPY_SRC}
    return allocate.call(this,info)
  }
})
const shot=async name=>{
  await page.evaluate(async()=>{for(let i=0;i<13;i++)await new Promise(requestAnimationFrame)})
  await page.screenshot({path:'artifacts/'+(process.env.NAME??'strike')+'-'+name+'.png'})
  assert.deepEqual(errors,[])
}
try{
  await mkdir('artifacts',{recursive:true})
  await page.goto(server.resolvedUrls.local[0]+'?inspect')
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
  for(const [id,side,heading,sky] of [[1,1,.378,6],[0,-1,.527,0],[6,1,.861,1]]){
    const result=await page.evaluate(async({id,side,heading,sky})=>{
      const [{nanase},{stepTime,idle},{Race,events,resolveWalls},{Recording,Replay}]=await Promise.all([
        import('/src/sim/roads.ts'),import('/src/sim/dynamics.ts'),import('/src/sim/race.ts'),import('/src/sim/replay.ts')])
      window.sample(30,148,id,sky,'display',-side*1.12,.183,.934,5.5)
      const {effects,drive:v,session:g}=window.dev
      const r=new Race(events[2],v)
      r.rivals.length=0
      const p=nanase.at(148,1.45*side)
      p.a+=heading*side
      v.place(p,25.5)
      v.gear=3;v.rpm=4490
      const f=new Recording(r)
      const wet=g.forecast.current.wet
      let first=-1
      for(let i=0;i<=158;i++){
        if(i){
          v.step(idle,wet)
          resolveWalls(v)
        }
        r.elapsed=i*stepTime
        if(first<0&&v.impact>2.4)first=r.elapsed
        f.capture(g.forecast,r.elapsed,1,g.practice)
      }
      const q=new Replay(f)
      window.seekHit=t=>{
        q.seek(first+t)
        effects.restore(q)
        const a=q.player
        Object.assign(v,a)
        g.resetCamera=true
        return {count:effects.points.filter(p=>p.mode===21).length,speed:v.speed,impact:v.impact,
          x:v.scars[0],z:v.scars[2],d:v.scars[3],turn:v.yaw,time:first+t}
      }
      return {first,before:window.seekHit(-.001),after:window.seekHit(.074)}
    },{id,side,heading,sky})
    console.log(id,result)
    const {first,before,after}=result
    assert.ok(first>.01&&first<1)
    assert.equal(before.d+before.impact+before.count,0)
    assert.ok(after.count>0&&after.d>0&&side*after.x>0&&after.z<0)
    await shot(id+'-contact')
    const turn=await page.evaluate(side=>{
      const {camera}=window.dev
      camera.orbit=-side*2.134
      camera.zoom=.756
      return window.seekHit(.41)
    },side)
    assert.ok(turn.d>0&&turn.speed<before.speed)
    await shot(id+'-wing')
    const revisit=await page.evaluate(()=>{
      window.seekHit(-.21)
      return window.seekHit(.074)
    })
    assert.deepEqual(revisit,after)
    assert.ok(await page.evaluate(()=>{
      dev.session.reset()
      return dev.drive.scars.every(n=>n===0)
    }))
  }
  const paired=await page.evaluate(async()=>{
    const {bruise}=await import('/src/sim/impact.ts')
    const {session:g,renderer:renderer}=window.dev
    const {device,list}=renderer,cache=list.sheets
    window.sample(13,84,1,0,'chase',0,0,1,14)
    g.begin(26)
    g.screen='sample'
    const a=g.player,b=g.race.rivals[0].vehicle
    b.spec=a.spec;b.setup=a.setup
    const first=cache.revisions
    const show=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
    for(const v of [a,b]){
      const side=v===a?1:-1
      const sx=.731*side,sz=1.984-v.center
      const r=Math.cos(v.a),f=Math.sin(v.a)
      bruise(v,14,{x:v.x+sx*r-sz*f,z:v.z+sx*f+sz*r,nx:-f,nz:r,slip:5,wall:true})
    }
    g.headlights=3
    await show(7)
    const built=cache.revisions
    const check=async(index,id)=>{
      const data=list.world.meshes.get(id)
      const orig=new Float32Array(data.vertices.buffer,data.vertices.byteOffset,data.vertices.length/4)
      const {count,first}=cache.bodies.get(id)
      const buf=device.createBuffer({size:16*count,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
      const cmd=device.createCommandEncoder()
      cmd.copyBufferToBuffer(cache.output,16*(cache.stride*index+first),buf,0,16*count)
      device.queue.submit([cmd.finish()])
      await buf.mapAsync(GPUMapMode.READ)
      const shape=new Float32Array(buf.getMappedRange())
      let left=0,right=0,active=0,y=0
      for(let i=0;i<count;i++){
        const k=data.vertices[i*32+19]
        if(k===59)y=Math.max(y,shape[4*i+1]-orig[8*i+1])
        if(orig[8*i+2]<1.5)continue
        const delta=orig[8*i+2]-shape[4*i+2]
        if(delta>.003)active++
        if(orig[8*i]<-.312)left=Math.max(left,delta)
        if(orig[8*i]>.312)right=Math.max(right,delta)
      }
      buf.unmap();buf.destroy()
      return {left,right,active,y}
    }
    const full=await check(0,'fd'),small=await check(0,'fd_lite')
    const rival=await check(1,'fd'),far=await check(1,'fd_lite')
    const still=cache.revisions
    g.headlights=1
    await show(39)
    const lit=await check(0,'fd')
    const moving=cache.revisions
    await show(5)
    const raised=cache.revisions
    return {full,small,rival,far,lit,first,built,still,moving,raised}
  })
  console.log(paired)
  assert.equal(paired.built-paired.first,2)
  assert.equal(paired.built,paired.still)
  assert.ok(paired.moving>paired.built)
  assert.equal(paired.moving,paired.raised)
  for(const hit of [paired.full,paired.small])assert.ok(hit.right>.075&&hit.left<.009&&hit.active>70)
  for(const hit of [paired.rival,paired.far])assert.ok(hit.left>.075&&hit.right<.009&&hit.active>70)
  assert.ok(paired.lit.y>paired.full.y+.074)
  assert.equal(paired.full.right,paired.lit.right)
  await shot('pair')
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await server.close()
}
