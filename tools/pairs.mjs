import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1600,height:900}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const tag=process.env.NAME??'pair'
const press=x=>page.keyboard.press(x)
const shot=async name=>{
  await page.waitForTimeout(346)
  await page.screenshot({path:'artifacts/'+tag+'-'+name+'.png'})
  assert.deepEqual(errors,[])
}
const ready=async()=>{
  await page.waitForFunction(()=>window.dev||document.querySelector('[data-error]'))
  assert.deepEqual(errors,[])
}
const events=async()=>{
  await press('e')
  await press('ArrowLeft')
  await press('ArrowLeft')
  await page.getByRole('button',{name:'Tandem',exact:true}).waitFor()
  assert.equal(await page.locator('.disciplines [aria-pressed=true]').textContent(),'Tandem')
  assert.equal(await page.locator('.entry').count(),3)
}
try{
  await mkdir('artifacts',{recursive:true})
  await page.goto(server.resolvedUrls.local[0])
  await ready()
  const stage=Number(process.env.STAGE??53)
  const player=Number(process.env.CAR??1)
  const wet=Number(process.env.WEATHER??1)
  await page.evaluate(async({player,wet})=>{
    const {session:g}=dev
    const {preset}=await import('/src/sim/setup.ts')
    g.settings.difficulty=1
    g.changeCar(player);g.settings.setups[player]=preset(g.player.spec,1)
    g.settings.steering=3;g.tune()
    g.condition(wet,true)
    const tick=g.tick.bind(g)
    window.step=()=>{
      const r=g.race
      const previous=r.car.impactCooldown
      tick(window.pilot.think(g.forecast.current.wet))
      if(r.car.impactCooldown>previous)window.hits++
      g.worldTime+=1/120
    }
    g.tick=()=>{}
  },{player,wet})
  await events()
  await shot('events')
  for(let k=51;k<stage;k++)await press('ArrowDown')
  await shot('route')
  async function layout(kind){
    if(process.env.FAST)return
    for(const [width,height] of [[854,480],[1024,768],[1280,800],[1920,1080]]){
      await page.setViewportSize({width,height})
      await shot(kind+width)
      const stats=await page.evaluate(()=>{
        const panel=document.querySelector('.disciplines')??document.querySelector('.classification')
        const p=panel.getBoundingClientRect()
        const errors=[]
        if(p.top<0||p.bottom>innerHeight||p.right>innerWidth||panel.scrollWidth>p.width+2)errors.push([p.top,p.bottom,p.right,p.width,panel.scrollWidth])
        for(const b of panel.querySelectorAll('li,button')){
          if(b.scrollWidth>b.clientWidth+1||b.offsetHeight<b.scrollHeight-2)errors.push(b.textContent)
        }
        return errors
      })
      assert.deepEqual(stats,[],kind+width+' '+JSON.stringify(stats))
    }
    await page.setViewportSize({width:1600,height:900})
  }
  await layout('nav')
  await press('Enter')
  await page.evaluate(async stage=>{
    const {ChaseDriver}=await import('/tools/pair-driver.ts')
    if(dev.session.event!==stage)throw Error('Started the wrong event')
    window.pilot=new ChaseDriver(dev.session.race,.824);window.hits=0
  },stage)
  const seek=async(spec)=>{
    const stats=await page.evaluate(spec=>{
      const {session:g}=dev,r=g.race,t=r.tandem
      g.settings.camera=spec.camera??0
      for(let i=0;i<27000&&!r.outcome;i++){
        if(spec.cue===0&&r.progress>=t.turns[0].entry.start-26)break
        if(spec.cue===1&&t.quality>.78&&Math.abs(g.player.slip)>.385)break
        if(spec.cue===2&&t.index===1&&r.elapsed-t.crossing>.217)break
        if(spec.cue===3&&t.index===1&&t.quality>.74)break
        window.step()
      }
      if(r.outcome)dev.ui.open('results')
      g.resetCamera=true
      return {at:r.elapsed,turn:t.index,quality:t.quality,points:t.total,best:g.settings.records[g.event],won:r.outcome,
        contact:t.incidents,rows:t.turns.length,hits:window.hits}
    },spec)
    console.log(spec,stats)
    return stats
  }
  await shot('start')
  await seek({cue:0});await shot('brake')
  const slide=await seek({cue:1});await shot('slide')
  assert.ok(slide.quality>.77)
  await seek({cue:2});await shot('bank')
  await seek({cue:3,camera:3});await shot('cab')
  const end=await seek({cue:4})
  assert.equal(end.won,'won')
  assert.equal(end.best,end.points)
  assert.equal(end.contact+end.hits,0)
  assert.equal(await page.locator('.classification.pair li').count(),end.rows)
  assert.equal(await page.locator('.result-value').textContent(),end.points+' pts')
  await shot('end')
  await layout('result')
  await page.getByRole('button',{name:'Watch replay'}).click()
  await page.waitForFunction(()=>window.dev.session.replay?.time>.41)
  await press('Space')
  await press('g')
  await page.evaluate(t=>dev.session.replay.seek(t),slide.at+1)
  await shot('replay')
  await page.reload()
  await ready()
  await events()
  await page.locator('[data-idx="'+stage+'"]').click()
  assert.ok((await page.locator('.best').textContent()).includes(end.points+' pts'))
  await shot('record')
  assert.deepEqual(errors,[])
}finally{
  await browser.close();await server.close()
}
