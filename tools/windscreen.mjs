import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1920,height:1080}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
await mkdir('artifacts',{recursive:true})
const prefix=process.env.NAME??'windscreen'
const shoot=name=>page.screenshot({path:'artifacts/'+prefix+'-'+name+'.png'})
const frames=n=>page.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame)},n)
const advance=async n=>{
  await page.evaluate(n=>{window.wetFrames=n},n)
  await page.waitForFunction(()=>window.wetFrames===0)
  await frames(8)
  return page.evaluate(()=>window.metrics())
}
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'),null,{timeout:45000})
  assert.deepEqual(errors,[])
  await page.evaluate(()=>{
    const {renderer:g}=window.dev
    const render=g.render.bind(g)
    window.wetFrames=0
    g.render=frame=>{
      if(window.wetFrames>0){window.wetFrames--;frame.dt=1/60;frame.still=false}
      return render(frame)
    }
    window.metrics=()=>{
      const {count,unions,captures,previous,load,x,y,clock}=g.glass.field
      return {count,unions,captures,previous,phase:g.cabin.phase,side:g.cabin.hand,clock,
        liquid:g.cabin.liquid,wet:g.glass.populated,left:g.glass.left.count,right:g.glass.right.count,mass:load.reduce((a,b)=>a+b),x:x[7],y:y[7]}
    }
  })
  const measures=[]
  for(let id=0;id<7;id++){
    await page.evaluate(id=>{
      const {session,drive,renderer:g}=window.dev
      const night=id===1||id===4
      window.sample(id%2?3:30,id%2?308:646,id,night?3:2,'cockpit',0,0,1,12.427)
      if(night)session.forecast.current={...session.forecast.current,rain:1,wet:1}
      g.cabin.phase=.013
      g.cabin.previous=drive.spec.id
      drive.u=25;drive.v=3;drive.ay=6
    },id)
    const start=await advance(0)
    assert.ok(start.count>1100&&start.wet&&start.left>500&&start.right>500)
    assert.notEqual(start.left,start.right)
    assert.equal(start.side,id===4?-1:1)
    const sweep=await advance(10)
    assert.ok(sweep.captures>0&&sweep.mass>0&&sweep.unions>0)
    assert.equal(sweep.previous,sweep.phase)
    assert.ok(sweep.phase>.2&&sweep.phase<.252)
    await shoot(id+'-rise')
    if(id===1||id===4){
      await page.evaluate(()=>{const v=window.dev;v.camera.glance=.865*v.renderer.cabin.hand})
      await frames(12)
      await shoot(id+'-side')
      assert.deepEqual(await page.evaluate(()=>window.metrics()),sweep)
      if(id===4){
        const both=await page.evaluate(()=>window.metrics())
        await page.evaluate(()=>{window.dev.drive.windowTravel=.5})
        await advance(1)
        await shoot('vent')
        const half=await page.evaluate(()=>window.metrics())
        assert.ok(half.left<.68*both.left&&half.right<.68*both.right)
        await page.evaluate(()=>{window.dev.drive.windowTravel=1})
        const open=await advance(1)
        assert.equal(open.right+open.left,0)
        await shoot('open')
        await page.evaluate(()=>{window.dev.drive.windowTravel=0})
        const closed=await advance(1)
        assert.ok(closed.left+closed.right>0&&closed.left+closed.right<32)
        await shoot('wiped')
      }
      await page.evaluate(()=>{window.dev.camera.glance=0})
    }
    const fall=await advance(id===4?20:23)
    assert.ok(fall.mass&&fall.phase>.68&&fall.phase<.76)
    assert.ok(fall.unions>sweep.unions&&fall.captures>sweep.captures)
    if([0,1,2,4].includes(id))await shoot(id+'-fall')
    const park=await advance(14)
    assert.ok(park.phase<.032)
    if(id===0||id===1||id===4)await shoot(id+'-park')
    measures.push([id,park.count,park.captures,park.unions,Math.round(park.mass)])
  }
  console.table(measures)
  await page.evaluate(()=>window.sample(10,579,2,2,'cockpit',0,0,1,32))
  const roof=await advance(4)
  assert.equal(roof.liquid,0);assert.equal(roof.wet,false)
  await shoot('bore')
  await page.evaluate(()=>window.sample(3,342,5,0,'cockpit',0,0,1,1))
  assert.equal((await advance(4)).wet,false)
  await shoot('clear')
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await server.close()
}
