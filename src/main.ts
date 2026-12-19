import { bay, studio } from './render/workshop'
import {members} from './sim/meet'
import { cars } from './sim/cars'
import { Vehicle,stepTime } from './sim/dynamics'
import { roads } from './sim/roads'
import {parkingRoad} from './sim/parking-road'
import { Session } from './sim/session'
import { Controls } from './sim/input'
import { Audio } from './sim/audio'
import { clamp } from './sim/math'
import {factory} from './sim/setup'
import {compressedLibrary} from './render/mesh'
import {region} from './render/region'
import chart from './render/bakes/soundings.bin?url'
import {sheet} from './render/soundings'
import { Camera } from './render/camera'
import { Director } from './render/director'
import { photoRays } from './render/lens'
import { graphics } from './render/renderer'
import { Effects } from './render/effects'
import { HUD } from './ui/hud'
import { Menus } from './ui/menus'
import { logo } from './ui/art'

const canvas=document.querySelector<HTMLCanvasElement>('#world')!
const status=document.querySelector<HTMLElement>('#status')!
const menus=document.querySelector<HTMLElement>('#menus')!
const meters=document.querySelector<HTMLCanvasElement>('#meters')!
let failed=false
function fault(s:string){
  if(failed)return
  failed=true;status.hidden=false;status.textContent=s
  status.dataset.error='yes';console.error(s)
}
const label=status.querySelector('span')!,portion=status.querySelector('b')!
function loading(stage:string){
  label.textContent=stage
  portion.textContent=''
  status.dataset.phase=''
}
function progress(value:number){
  const pct=Math.floor(value*100)+'%'
  if(portion.textContent===pct)return
  portion.textContent=pct
  delete status.dataset.phase
  status.style.setProperty('--portion',String(value))
}
// Phones and tablets have no way to steer. Ask before the large download starts.
async function confirmDevice(){
  if(!matchMedia('(pointer:coarse)').matches||matchMedia('(any-pointer:fine)').matches)return
  const bar=status.querySelector<HTMLElement>('.startup')!
  const note=document.createElement('div')
  note.className='handheld'
  note.innerHTML='<p>Kasane Pass needs a desktop or laptop with a keyboard or controller. It has no touch controls, and the first load is a large download.</p><button class="cta">Load anyway</button>'
  bar.hidden=true;status.append(note)
  await new Promise(done=>note.querySelector('button')!.addEventListener('click',done,{once:true}))
  note.remove();bar.hidden=false
}
async function boot(){
  status.insertAdjacentHTML('beforeend',logo)
  await confirmDevice()
  loading('Loading cars and scenery')
  const g=await graphics(canvas,async()=>{
    const source=compressedLibrary(progress)
    const r=await fetch(chart)
    if(!r.ok||!r.body)throw Error('Could not load the shoreline data.')
    const water=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).bytes()
    if(water.length!==sheet*sheet*4)throw Error('The shoreline data is damaged.')
    const site=await region({source,water},loading)
    loading('Preparing the lighting')
    return site
  },fault)
  if(failed)return
  const session=new Session(),drive=session.player
  drive.handling=session.experiment
  const displayCar=new Vehicle(cars[session.settings.car])
  const camera=new Camera(),controls=new Controls(session.settings.input),audio=new Audio()
  const ui=new Menus(menus,meters,session,controls,camera,audio)
  const hud=new HUD(meters),effects=new Effects()
  const director=new Director()
  const lens=ui.lens
  let wasPhoto=false
  const clear=()=>{effects.clear();g.lastEye.setScalar(Infinity)}
  ui.onClear=()=>{
    clear();accumulator=0
    if(session.marker){seconds=session.worldTime;controls.axis=session.marker.axis}
  }
  ui.onPhoto=()=>{
    if(session.screen!=='photo'||lens.busy)return
    lens.busy=true
    if(lens.width)lens.count=0
    ui.render()
  }
  controls.onUnlock=()=>{audio.unlock().catch(e=>{console.warn('Audio unavailable',e);session.toast('Audio unavailable')})}
  controls.onAction=action=>{ui.act(action)}
  const freeze=()=>{
    if(session.playing)ui.open('pause')
    if(session.replay){session.replay.paused=true;ui.updateReplay()}
    controls.clear();audio.silence();session.save()
  }
  controls.onLoss=freeze
  window.addEventListener('blur',freeze)
  window.addEventListener('pagehide',()=>session.save())
  document.addEventListener('visibilitychange',()=>{if(document.hidden)freeze()})
  let dragX=0,dragY=0
  canvas.addEventListener('pointerdown',e=>{
    if(e.isPrimary&&(session.screen==='photo'||session.screen==='garage')){
      dragX=e.clientX
      dragY=e.clientY
      canvas.setPointerCapture(e.pointerId)
    }
  })
  canvas.addEventListener('pointermove',e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return
    const dx=e.clientX-dragX,dy=e.clientY-dragY
    dragX=e.clientX;dragY=e.clientY
    if(session.screen==='garage'){
      ui.turntable+=dx*.008
      ui.elevation=clamp(ui.elevation-dy*.002,.023,.416)
      return
    }
    if(session.screen!=='photo'||lens.busy)return
    camera.orbit+=dx*.0066
    camera.tilt=clamp(camera.tilt-dy*.003,-.126,1.23)
  })
  canvas.addEventListener('wheel',e=>{
    if(session.screen==='photo'&&!lens.busy)camera.zoom=clamp(camera.zoom+e.deltaY*.001,.58,2.83)
  })
  let last=performance.now(),accumulator=0,seconds=0,wallClock=0
  let viewOverride='',paintOverride='',fixed=false
  let budget=1,windowFrames=0,windowMs=0
  let pad=false
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
  const renderFrame=(ms:number)=>{
    if(failed)return
    const raw=Math.max(0,(ms-last)*.001)
    last=ms
    const dt=Math.min(.09,raw)
    wallClock+=dt
    controls.poll(!session.playing)
    ui.hold(dt)
    if(pad!==controls.recentPad){pad=controls.recentPad;ui.render()}
    if(session.screen==='map')ui.updateMap(dt)
    const replay=session.replay
    const school=session.screen==='school'
    const watching=(session.screen==='replay'||school)&&replay
    if(replay&&school&&replay.time>replay.duration-1.792)replay.seek(2.889)
    const replayTime=watching?replay.advance(school&&reduceMotion?0:dt):0
    if(watching){
      if(replay.jumped){
        g.lastEye.setScalar(Infinity)
        effects.restore(replay)
        replay.jumped=false
      }else effects.update(replayTime,replay.car,replay.forecast.current.wet,replay.opponents)
      ui.updateReplay()
    }
    if(session.playing){
      accumulator+=dt
      while(accumulator>=stepTime){
        session.tick(controls.read(stepTime))
        controls.roadFeel(drive,stepTime)
        accumulator-=stepTime
      }
      if(session.screen==='results'){
        ui.open('results')
        audio.cue(session.race?.outcome==='won'?'win':'back')
      }
      ui.actionSeconds+=dt
      seconds+=dt
      effects.update(dt,drive,session.forecast.current.wet,session.race?.opponents)
    }else if(session.screen==='home'||session.screen==='garage')seconds+=dt
    if(!fixed&&session.settings.graphics===1&&g.frame>45&&raw<.16){
      windowMs+=raw;windowFrames++
      if(windowFrames>=72){
        const avg=windowMs/windowFrames
        if(avg>.0191)budget=Math.max(.61,budget-.082)
        else if(avg<.01736)budget=Math.min(1,budget+.022)
        windowFrames=0;windowMs=0
      }
    }
    const aspect=innerWidth/innerHeight
    camera.camera.aspect=aspect
    camera.mode=viewOverride==='cockpit'?3:viewOverride==='hood'?2:viewOverride==='close'?1:session.settings.camera
    const hero=session.screen==='home'||(session.parent==='home'&&['map','settings','controls','events'].includes(session.screen))
    const lab=ui.lab
    const garage=session.screen==='garage',photo=session.screen==='photo'
    const podium=session.screen==='results'&&!session.race?.field&&!session.race?.spec.bends
    if(wasPhoto!==photo){g.valid=false;wasPhoto=photo}
    let vehicle=lab?.preview??replay?.car??drive
    if(garage){
      displayCar.spec=cars[ui.car]
      if(ui.bench?.repeat(controls,dt))ui.render()
      displayCar.setup=ui.bench?.value??session.settings.setups[ui.car]
      displayCar.x=bay.x;displayCar.y=bay.y;displayCar.z=bay.z;displayCar.a=0
      ui.turntable+=dt*1.456*(controls.yaw+Number(controls.has('KeyL'))-Number(controls.has('KeyJ')))
      ui.elevation=clamp(ui.elevation+dt*.474*controls.pitch,.023,.416)
      displayCar.pitch.x=0;displayCar.roll.x=0
      vehicle=displayCar
    }
    if(viewOverride==='display')camera.display(drive,0)
    else if(lab){
      camera.mode=-1;camera.orbit=-.657+(reduceMotion?0:Math.sin(wallClock*.11)*.103)
      camera.tilt=.148;camera.zoom=Math.max(1.132,1.927/aspect)
      camera.display(vehicle,aspect<1.23?-.47:-.392,.05)
    }else if(hero||garage){
      const portrait=aspect<.91
      camera.orbit=(garage?ui.turntable:-.409)+(reduceMotion?0:Math.sin(wallClock*.114)*.085)
      camera.tilt=garage?ui.elevation:.115
      camera.zoom=garage?Math.max(1.004,1.49/aspect):portrait?2.054:.858*Math.max(1,1.54/aspect)
      camera.display(vehicle,portrait?0:-.317,portrait?.341:garage?.095:.205)
    }else if(school&&replay){
      const side=ui.index%2===0?1:-1
      camera.mode=-1
      camera.orbit=side*(-.982+.096*Math.sin(replay.time*.693))
      camera.zoom=Math.max(1.233,1.956/aspect)
      camera.tilt=.227
      camera.display(vehicle,-.357,-.116)
    }else if(podium){
      camera.finish(drive,session.race?.driver?.vehicle,wallClock)
    }else if(photo){
      if(!lens.busy){
        const arrows=lens.panel&&!lens.hidden?0:1
        camera.orbit+=(controls.yaw+arrows*(Number(controls.has('ArrowRight'))-Number(controls.has('ArrowLeft'))))*dt*1.354
        camera.tilt=clamp(camera.tilt+(controls.pitch+arrows*(Number(controls.has('ArrowUp'))-Number(controls.has('ArrowDown'))))*dt*.56,-.126,1.23)
        camera.zoom=clamp(camera.zoom+(controls.trigger(6)-controls.trigger(7))*dt,.586,2.8)
      }
      camera.display(vehicle,0)
      lens.apply(camera.camera,vehicle,lens.busy?lens.width:0)
      ui.updateCamera()
    }else if(watching){
      const orbit=controls.yaw+Number(controls.has('KeyL'))-Number(controls.has('KeyJ'))
      if(director.run(camera,replay,replayTime,orbit*dt*1.716))g.valid=false
    }else camera.chase(drive,session.playing?dt:0,session.playing&&controls.rear,session.resetCamera,session.playing?controls.yaw+Number(controls.has('Period'))-Number(controls.has('Comma')):0)
    if(!hero&&!garage)session.resetCamera=false
    const onboard=!lab&&!hero&&!garage&&!photo&&!podium&&viewOverride!=='display'&&!(session.playing&&controls.rear)
    const quality=photo?2:session.settings.graphics
    const scale=fixed||photo?1:quality===0?.735:quality===2?1.08:budget
    const worldTime=replay?.sceneTime??session.lessonTime??seconds
    const race=lab?undefined:replay??session.race
    const clubPaint=race?.spec.club?members[race.spec.opponent].paint:undefined
    g.render({player:vehicle,paint:session.demo?vehicle.spec.paint:replay?.other?clubPaint??vehicle.spec.paint:paintOverride||ui.color,rivalPaint:replay?.other?ui.color:clubPaint,
      ghost:session.playing?session.reference:undefined,
      lens:photo?lens:undefined,shot:!!watching&&camera.mode<0,
      opponents:lab?[]:replay?.opponents??session.race?.opponents??[],camera:camera.camera,
      race,book:session.book,drivers:race||garage||hero||lab?[]:session.traffic.cars,trafficTime:session.traffic.time,practice:replay?.practice??session.practice,
      lamps:replay?.lights??session.headlights,weather:garage?studio:lab?.sky.current??replay?.forecast.current??session.forecast.current,
      garage,photo:photo||viewOverride==='display',time:worldTime,dt:replay?replayTime:dt,quality,scale,still:!session.playing&&!replayTime,
      hood:onboard&&camera.mode===2,cockpit:onboard&&camera.mode===3,effects})
    if(photo&&lens.busy&&lens.count>=photoRays){
      lens.busy=false
      ui.render()
      canvas.toBlob(blob=>{
        if(!blob)return
        const a=document.createElement('a')
        a.download='Kasane-'+vehicle.spec.chassis+'-'+Date.now()+'.png'
        a.href=URL.createObjectURL(blob);a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),10000)
      })
    }
    if(session.playing&&!fixed)hud.draw(session,camera.camera,ui.pad,ui.actionSeconds,worldTime)
    session.worldTime=worldTime
    const ear=camera.camera.position,m=camera.camera.matrixWorld.elements
    audio.tick(session,dt,ui.car,garage?controls.read().throttle:0,
      {x:ear.x,y:ear.y,z:ear.z,a:Math.atan2(m[2],m[0]),mode:!onboard&&camera.mode>=0?0:camera.mode,phase:g.cabin.phase})
    if(g.frame===4){status.hidden=true;status.replaceChildren();document.body.dataset.ready='yes'}
    requestAnimationFrame(run)
  }
  if(import.meta.env.DEV){
    Object.assign(window,{
      sample:(road:number,s:number,car:number,w:number,mode='chase',a=-.768,tilt=.182,zoom=1,clock?:number,d=-1.3,turn=0)=>{
        if(clock!==undefined)seconds=clock
        fixed=true
        session.race=undefined;session.screen='sample' as typeof session.screen
        menus.hidden=true;meters.hidden=true
        const point=(road===roads.length?parkingRoad:roads[road]).at(s,d)
        point.a+=turn
        drive.spec=cars[car];drive.setup=factory(drive.spec);drive.place(point);paintOverride=cars[car].paint
        session.traffic.reset(drive,session.settings.traffic)
        viewOverride=mode;camera.orbit=a;camera.tilt=tilt;camera.zoom=zoom
        session.forecast.select(w,true);session.resetCamera=true;clear()
      },
      gpu:g.device,
      stats:()=>({frames:g.frame,objects:g.list.count,tris:g.list.tris,draws:g.list.draws,visible:g.list.cells.candidates,
        scale:budget,screen:session.screen,speed:drive.kmh,position:[drive.x,drive.y,drive.z],road:drive.road?.road.id,
        traffic:session.traffic.cars.filter(c=>!c.remote).length,drift:session.points.total,combo:session.points.combo,race:session.race?.progress,slip:drive.slip,audio:audio.context?.state,
        size:[g.width,g.height],rpm:drive.rpm,marks:effects.tracks.traces.length,particles:effects.points.length}),
      dev:{session,ui,controls,camera,renderer:g,drive,effects,audio,clear,
        setClock:(t:number)=>{seconds=t;accumulator=0;budget=1;windowFrames=windowMs=0}}
    })
  }
  function run(ms:number){
    try{renderFrame(ms)}
    catch(error){
      fault(error instanceof Error?error.message:String(error))
      if(import.meta.env.DEV)throw error
    }
  }
  requestAnimationFrame(run)
}
boot().catch(e=>fault(e.message??String(e)))
