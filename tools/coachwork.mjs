import outlets from '../src/sim/tailpipes.json' with {type:'json'}
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

// Poses in the body's frame, so a change in length, weight balance or rake
// doesn't disturb comparisons across detail levels, coatings and lenses.
const angles={
  rear:  [13,83,1,[3.93,1.586,5.955],[0,.673,.417],25],
  nose:  [13,83,1,[-3.05,1.082,-5.113],[0,.604,-.683],32],
  beach: [4,227,0,[-4.545,1.398,5.19],[0,.634,.421],26],
  side:  [13,83,1,[-7.136,.867,.078],[0,.722,.021],23],
  trunk: [5,201,3,[1.345,.947,4.311],[0,.545,1.94],32],
  back:  [13,83,1,[.387,1.29,5.482],[0,.633,.84],27],
  flap:  [3,317,0,[1.646,.815,2.844],[.709,.621,1.771],36],
  boot:  [3,317,1,[-2.698,.761,3.52],[-.508,.572,1.787],29],
  head:  [35,230,1,[1.512,.86,-3.31],[.485,.477,-1.854],32],
  glass: [13,83,1,[2.349,1.233,2.669],[.475,.918,.894],30],
  hood:  [3,317,1,[2.844,1.99,-3.379],[0,.647,-1.64],24],
  wheel: [13,83,1,[-1.807,.476,2.09],[-.797,.318,1.247],34],
  rim:   [13,83,1,[1.583,.378,1.26],[.748,.329,1.268],52],
  track: [13,83,1,[-1.124,.142,-2.427],[-.783,.234,-1.333],24],
  feet:  [3,317,2,[-1.126,.287,-2.591],[-.759,.297,-1.195],25],
  door:  [13,83,1,[2.739,.837,-1.633],[.827,.553,-.185],31],
  seat:  [13,83,1,[-2.361,1.377,-1.329],[-.202,.835,.235],21],
  knob:  [13,83,1,[-.167,1.062,.162],[.018,.522,-.129],37],
  shifter:[13,83,1,[-.291,.784,-.342],[.035,.562,-.141],46],
  arm:   [13,83,1,[.003,1.083,.413],[.512,.636,.036],34],
  console:[13,83,1,[-.216,.978,-.015],[.023,.581,-.232],52],
  column:[13,83,1,[.253,.956,-.186],[.354,.775,-.482],51],
  glove:[13,83,1,[.038,1.029,.101],[.283,.789,-.369],47],
  gauge:[13,83,1,[.337,.915,-.055],[.35,.839,-.576],32],
  rearSeat:[13,83,1,[-.021,1.048,-.554],[0,.819,.969],53],
  controls:[13,83,1,[-.291,1.011,.109],[.21,.707,-.547],69],
  bucket:[13,83,1,[-.543,1.089,-.586],[-.347,.852,.17],48],
  belt:  [13,83,1,[-.347,1.027,-.397],[.347,.791,-.082],39],
  pane:[13,83,1,[2.017,1.207,-.472],[.691,1.016,-.171],33],
  storm:[3,321,2,[1.785,1.196,-.598],[.702,1.041,-.153],39],
  racer:[13,83,1,[1.967,1.22,-.233],[.387,.99,-.119],24],
  helmet:[13,83,1,[.817,1.057,-.427],[.364,1.024,-.008],34],
  cockpit:[13,83,1,[.014,1.12,.095],[.122,.719,-.695],63],
  harness:[13,83,1,[1.598,1.038,1.183],[.291,.933,.121],23],
  lock:  [3,56,0,[2.05,1.276,-1.443],[.354,.869,-.173],24],
  shade: [4,491,1,[1.975,1.083,-.481],[.354,1.089,.025],22],
  wing:  [3,317,0,[1.67,1.068,.116],[.888,.861,-.594],23],
  shelf: [3,317,1,[.609,2.676,3.186],[0,.89,1.473],29],
  mirror:[13,83,1,[1.549,.937,-1.617],[.93,.947,-.678],24],
  summit:[18,722,0,[1.68,1.113,5.756],[0,.627,1.25],27],
  wake:  [18,122,3,[-1.993,.748,5.006],[0,.608,1.922],32],
  cloud: [18,653,1,[-1.734,.522,3.765],[0,.46,1.968],29],
  road:  [0,62,0,[-1.859,1.973,5.875],[0,.826,.363],35]
}
const cars=(process.env.CARS??'0,1,2,3,4,5,6').split(',').map(Number)
const selected=(process.env.VIEWS??'rear,nose,side,back').split(',')
const name=process.env.NAME??'coachwork'
const width=Number(process.env.WIDTH??1540)
const height=Math.round(width*9/16)
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width,height}})
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
try{
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:50000})
  assert.deepEqual(errors,[])
  await page.evaluate(async ([quality,brake,frames,rpm,throttle,oil,bare,steering,reach,opening])=>{
    const {chassis}=await import('/src/render/camera.ts')
    const {session,camera,drive:v,renderer:g,setClock}=window.dev
    session.settings.traffic=0
    session.settings.graphics=quality
    let count=0
    const render=g.render.bind(g)
    g.render=frame=>{if(count++<21)render({...frame,dt:1/60})}
    window.picture=async (car,[road,s,w,eye,subject,fov],turn=steering,hand=reach)=>{
      setClock(4.36)
      count=g.frame=0
      window.sample(road,s,car,w,'chase',0,.1,1,4.36)
      if(bare)g.list.table.get(v.spec.id).glass=0
      if(brake)v.braking=1
      v.windowTravel=opening
      v.rpm=rpm;v.throttle=throttle;v.oilC=oil;v.steer=turn;v.reach=hand
      for(let i=0;i<frames;i++)window.dev.effects.update(1/60,v,session.forecast.current.wet)
      camera.chase=function(){
        const c=this.camera
        const matrix=chassis(v)
        const p=position=>c.position.clone().fromArray(position).applyMatrix4(matrix).toArray()
        c.position.set(...p(eye))
        c.lookAt(...p(subject))
        c.fov=fov
        c.clearViewOffset()
        c.updateProjectionMatrix()
        c.updateMatrixWorld(true)
      }
      for(let i=0;i<22;i++)await new Promise(requestAnimationFrame)
      return [v.spec.id,g.list.tris,window.dev.effects.exhaust.jets.length]
    }
  },[Number(process.env.QUALITY??2),process.env.BRAKE==='1',Number(process.env.FRAMES??92),Number(process.env.RPM??920),Number(process.env.THROTTLE??0),Number(process.env.OIL??71),process.env.BARE==='1',Number(process.env.STEER??0),Number(process.env.REACH??0),Number(process.env.WINDOW??0)])
  for(const car of cars)for(const id of selected){
    let view=angles[id]
    if(car===4&&['pane','storm','racer','seat','bucket','harness','lock','shade','knob','shifter','arm','console','controls','glove','column','gauge','helmet','belt','cockpit'].includes(id)){
      view=view.map((v,k)=>k===3||k===4?[-v[0],v[1]-.061,v[2]]:v)
    }
    if(['tail','cold','stack','diffuser','tip'].includes(id)){
      const carID=['ae86','fd','r32','evo','nsx','s15','supra'][car]
      const spec=outlets[carID],x=spec.centres[0],s=Math.sign(x),h=spec.height
      const z=[4.205,4.28,4.545,4.33,4.405,4.445,4.52][car]*.5
      view={
        tail:[13,83,1,[x+s*.369,h+.214,z+.761],[x,h+.046,z-.058],31],
        cold:[18,722,1,[x+s*.868,h+.513,z+1.99],[x,h+.136,z-.076],34],
        stack:[13,83,1,[x+s*.449,.089,z+.697],[x,h,z-.081],34],
        diffuser:[3,318,0,[x+s*.51,.278,z+2.04],[0,.372,z-.101],35],
        tip:[13,83,1,[x,h,z+.561],[x,h,z],38]
      }[id]
    }
    const poses=process.env.POSES?JSON.parse(process.env.POSES):{'':[undefined,undefined]}
    for(const [suffix,[turn,hand]] of Object.entries(poses)){
    const [model,count,jets]=await page.evaluate(p=>window.picture(...p),[car,view,turn,hand])
    await page.screenshot({path:'artifacts/'+name+'-'+model+'-'+id+suffix+'.png'})
    console.log(model,id+suffix,count,jets)
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
