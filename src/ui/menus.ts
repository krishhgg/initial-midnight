import {HandlingLab} from './handlingLab'
import {inputPanel,updateInputPanel} from './pedals'
import {baseline,inputFields} from '../sim/calibration'
import { parkingRoad } from '../sim/parking-road'
import { networkLength,sevenBends } from '../sim/roads'
import { Navigation, pin, type Waypoint } from '../sim/navigation'
import { cars } from '../sim/cars'
import { type Action, type Controls } from '../sim/input'
import { clamp, wrap } from '../sim/math'
import { clubRace,events,opponentFor,type Race } from '../sim/race'
import { members,rollCall } from '../sim/meet'
import { rates,Replay,views } from '../sim/replay'
import { assists,detail,difficulty,formatTime,palette,spawnSites,type Screen,type Session } from '../sim/session'
import { forecasts } from '../sim/weather'
import { solarCycle } from '../sim/day'
import { windowStops } from '../sim/windows'
import { Camera } from '../render/camera'
import { Lens,photoRays } from '../render/lens'
import { type Audio } from '../sim/audio'
import { icon,logo,type Icon } from './art'
import {mapName} from './lettering'
import {Workshop} from './workshop'
import {nameOfSetup} from '../sim/setup'
import { overview } from './map'
import { AtlasInput } from './chart'
import { logbook } from './logbook'
import { sections,startFor } from '../sim/records'
import { bendPoints } from '../sim/hairpins'
import { lessons } from '../sim/school'
import { updateComparison,school,controllerReadout,updateReadout,report,saveTelemetry } from './school'

type Item={title:string,icon:Icon,run:()=>void}
const cameraLabels=['Chase','Close chase','Hood','Cockpit']
const categories=[
  ['','All'],['drift','Drift'],['duel','Duels'],['grid','Grid'],['clock','Timed'],['tandem','Tandem'],['club','Mio']
].map(([kind,label])=>{
  if(kind==='club')return {label,ids:rollCall.map(clubRace)}
  const ids=events.flatMap((e,i)=>!kind||kind===e.mode?[i]:[])
  if(kind==='drift')ids.sort((a,b)=>Number(events[b].route===sevenBends)-Number(events[a].route===sevenBends))
  return {label,ids}
})
const chevron=icon('arrow')
const hot=(key:string,label:string,action:string)=>`<button class="hot" data-act="${action}"><kbd>${key}</kbd>${label}</button>`
const weatherIcon=(i:number)=>i===1||i===solarCycle?'sun':'weather'
function finish(car:number,won:boolean){
  const {shade,paint}=members[car]
  return `<span class="reward"><i style="background:${paint}"></i>${won?'Unlocked':'Win'} &nbsp; ${shade} &nbsp; / &nbsp; ${cars[car].chassis}</span>`
}
const topLabel=(label:string,title:string)=>`<div class="eyebrow">${label}</div><h1>${title}</h1>`
const keysets=[
  ['Accelerate','W / ↑','RT'],['Brake or reverse','S / ↓','LT'],['Steer','A D / ← →','Left stick'],['Handbrake','Space','X / A'],
  ['Clutch','Hold X','D-pad up'],['Shift down / up','Q / F','D-pad ← / →'],['Transmission','B','Options'],
  ['Change view','C','RB'],['Look left / right',', / .','Right stick'],['Look back','Hold Shift','LB'],['Recover car','R','Left stick click'],['Photo mode','P','Right stick click'],
  ['Free roam map','M','View'],['Pause','Esc','Menu'],['Choose event','E','Pause menu'],['Garage','G','Y'],
  ['Headlights','L','D-pad down'],['Side windows','J','Options'],['Cycle weather','T','Options'],['Mute sound','N','Options'],['Road records','U','Pause menu'],['Telemetry','I','Options']
]
function scorecard(r:Race){
  if(r.tandem){
    const t=r.tandem
    const rows=t.turns.map(({entry,contact,passed,distance,score,clearance,error},i)=>{
      const state=contact||passed?'lost':score>=r.spec.target/t.turns.length?'clean':'short'
      const match=contact?'Contact':passed?'Overtake':distance<.1?'No match':
        `${(Math.max(0,clearance)/distance).toFixed(1)} m &nbsp; / &nbsp; ±${Math.round(57.296*error/distance)}°`
      return `<li class="${state}"><b>0${i+1}</b><span>${entry.side>0?'Right':'Left'}</span><small>${match}</small><i><u style="width:${score}%"></u></i><strong>${score}</strong></li>`
    }).join('')
    return `<section class="classification bends pair"><header><span>Gap &nbsp; / &nbsp; Angle error</span><span>Points out of 100</span></header><ol>${rows}</ol></section>`
  }
  const sheet=r.drift.bends
  if(!sheet)return ''
  const rows=sheet.scores.map(({seconds,angle,score},i)=>{
    const points=Math.round(score)
    const label=points>=bendPoints?'clean':sheet.lost[i]?'lost':'short'
    const line=seconds>0?seconds.toFixed(1)+' s &nbsp; / &nbsp; '+Math.round(angle)+'°':sheet.lost[i]?'Lost chain':'No slide'
    return `<li class="${label}"><b>0${i+1}</b><span>${sheet.turns[i].side>0?'Right':'Left'}</span><small>${line}</small><strong>${points.toLocaleString()} pts</strong></li>`
  }).join('')
  return `<section class="classification bends"><header><span>${sheet.count} of ${sheet.turns.length} hairpins banked</span><span>${bendPoints} pts per bend</span></header><ol>${rows}</ol></section>`
}
function classification(r:Race){
  const order=r.standings
  const rows=order.map(({vehicle,time,s},i)=>{
    const car=vehicle.spec
    const gap=!isFinite(time)?Math.ceil(r.spec.route.length-s)+' m left':i===0?formatTime(time):'+'+(time-order[0].time).toFixed(2)+' s'
    return `<li class="${vehicle===r.car?'player':''}"><b>${i+1}</b><span>${car.make} ${car.model}</span><strong>${gap}</strong></li>`
  }).join('')
  return `<section class="classification"><header><span>Race order</span><span>Gap to first</span></header><ol>${rows}</ol></section>`
}
export class Menus{
  atlas:AtlasInput
  get waypoint(){const w=this.custom??spawnSites[this.index];return w.road.at(w.s,w.offset)}
  updateMap(dt:number){
    const c=this.input
    if(c.pad&&this.pad)this.atlas.tick(dt,c.yaw,c.pitch,c.trigger(7),c.trigger(6),this.waypoint)
  }
  lens=new Lens()
  index=0
  recordIndex=0
  lab?:HandlingLab
  private lessonIndex=0
  private schoolReturn:Screen='home'
  category=0
  private selected=categories.map(t=>t.ids[0])
  showCategory(index:number){
    this.selected[this.category]=this.index
    this.category=wrap(index,categories.length)
    if(!categories[this.category].ids.includes(this.index))this.index=this.selected[this.category]
    this.render()
  }
  direction=1
  bench?:Workshop
  garageCar=0
  turntable=-.872
  elevation=.119
  lastGarage=0
  garagePaint:number[]=[]
  custom?:Waypoint
  items:Item[]=[]
  actionSeconds=0
  onPhoto:()=>void=()=>{}
  onClear:()=>void=()=>{}
  get car(){return this.lab?.car??(this.game.screen==='garage'?this.garageCar:this.game.settings.car)}
  get color(){
    const i=this.car
    if(this.lab)return this.game.paint(i)
    return this.game.screen==='garage'?palette(i,this.game.settings)[this.garagePaint[i]]:this.game.color
  }
  get pad(){return this.input.recentPad}
  constructor(private root:HTMLElement,private hud:HTMLCanvasElement,public game:Session,private input:Controls,private camera:Camera,private audio:Audio){
    this.atlas=new AtlasInput(root)
    root.addEventListener('input',ev=>{
      const scrub=ev.target as HTMLInputElement
      const replay=game.replay
      if(replay&&scrub.matches('.scrub')){
        replay.seek(replay.take.start+Number(scrub.value))
        this.updateReplay()
      }
    })
    let slider:{id:number,row:number,left:number,width:number}|undefined
    const scrubSetting=(e:PointerEvent)=>{
      if(slider&&this.bench&&e.pointerId===slider.id){
        this.bench.fraction(slider.row,(e.clientX-slider.left)/slider.width)
        this.render()
      }
    }
    root.addEventListener('pointerdown',e=>{
      const range=(e.target as HTMLElement).closest<HTMLElement>('.tune-slider')?.querySelector('i')
      if(!this.bench||!range)return
      const {left,width,top,height}=range.getBoundingClientRect()
      if(Math.abs(e.clientY-top-height*.5)>Math.max(7,height*2.87))return
      const row=Number(range.closest<HTMLElement>('[data-adjust]')!.dataset.adjust)
      slider={id:e.pointerId,row,left,width}
      root.setPointerCapture(e.pointerId)
      scrubSetting(e)
    })
    root.addEventListener('pointermove',scrubSetting)
    root.addEventListener('lostpointercapture',()=>{slider=undefined})
    root.addEventListener('click',e=>{
      const node=e.target as HTMLElement
      if(this.bench){
        const bank=node.closest<HTMLElement>('[data-group]')
        const recipe=node.closest<HTMLElement>('[data-prescription]')
        const tap=node.closest<HTMLElement>('[data-tap]')
        if(bank)this.bench.tab(Number(bank.dataset.group))
        else if(recipe)this.bench.selectPreset(Number(recipe.dataset.prescription))
        else if(tap){
          const row=Number(tap.closest<HTMLElement>('[data-adjust]')!.dataset.adjust)
          if(Number(tap.dataset.tap))this.bench.change(row,Number(tap.dataset.tap))
          else this.bench.row=row
        }
        if(bank||recipe||tap){this.audioCue();this.render();return}
      }
      const filter=node.closest<HTMLElement>('[data-category]')
      if(filter){
        this.audioCue()
        this.showCategory(Number(filter.dataset.category))
        return
      }
      const slot=node.closest<HTMLElement>('[data-idx]')
      const action=node.closest<HTMLElement>('[data-act]')
      const site=node.closest<HTMLElement>('[data-site]')
      const sheet=node.closest<SVGSVGElement>('.map .route-art')
      if(sheet&&this.atlas.dragged)return
      const zoom=node.closest<HTMLElement>('[data-zoom]')
      if(zoom){this.atlas.zoom(Number(zoom.dataset.zoom),this.waypoint);return}
      const paint=node.closest<HTMLElement>('[data-paint]')
      if(slot){
        if(this.game.screen==='photo'){
          this.lens.selected=Number(slot.dataset.idx)
          this.lens.adjust(node.closest('[data-decrease]')?-1:1)
          this.render()
          return
        }
        this.index=Number(slot.dataset.idx)
        this.custom=undefined
        if(this.lab){this.lab.adjust(this.index,node.closest('[data-decrease]')?-1:1);this.render()}
        else if(this.input.calibrating)this.adjustInput(node.closest('[data-decrease]')?-1:1)
        else if(this.game.screen==='settings')this.adjust(node.closest('[data-decrease]')?-1:1)
        else if(this.game.screen==='map'||this.game.screen==='events'||this.game.screen==='records'||this.game.screen==='school'){
          if(this.game.screen==='map')this.atlas.select(this.waypoint)
          this.render()
        }
        else this.confirm()
      }else if(action)this.act(action.dataset.act! as Action)
      else if(site){this.index=Number(site.dataset.site);this.custom=undefined;this.render()}
      else if(sheet){
        const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(sheet.getScreenCTM()!.inverse())
        this.custom=pin(point.x,point.y)
        this.render()
      }
      else if(paint){this.garagePaint[this.garageCar]=Number(paint.dataset.paint);this.render()}
    })
    root.addEventListener('pointermove',ev=>{
      const button=(ev.target as HTMLElement).closest<HTMLElement>('[data-idx]')
      if(!button || this.game.screen==='settings')return
      if(['pause','home','results'].includes(this.game.screen))this.active(Number(button.dataset.idx))
    })
    root.addEventListener('focusin',ev=>{
      const button=(ev.target as HTMLElement).closest<HTMLElement>('[data-idx]')
      if(button)this.active(Number(button.dataset.idx))
    })
    const match=location.hash||document.documentElement.dataset.match
    game.lab=match==='#lab'||!!match?.startsWith('#test=')
    if(match?.startsWith('#test=')){
      const draft=new HandlingLab(game,this.lessonIndex)
      if(draft.fromLink(match)){
        game.parent='home';game.screen='lab'
        this.lab=draft
      }
    }
    this.render()
  }
  active(i:number){
    this.index=i
    this.root.querySelectorAll<HTMLElement>('[data-idx]').forEach(el=>el.classList.toggle('current',Number(el.dataset.idx)===i))
  }
  audioCue(t='tap'){this.audio.cue(t)}
  open(screen:Screen,from?:Screen){
    const g=this.game
    if(from)g.parent=from
    else if(screen!=='drive' && screen!=='pause' && screen!=='home')g.parent=g.screen
    g.screen=screen;this.index=0;this.bench=undefined
    this.lab=screen==='lab'?new HandlingLab(g,this.lessonIndex):undefined
    this.input.calibrating=false
    if(screen==='school'){
      if(g.parent==='home'||g.parent==='pause')this.schoolReturn=g.parent
      this.index=this.lessonIndex
    }
    if(screen==='events'){
      const challenge=g.challenger
      this.index=challenge?clubRace(challenge.id):g.event
      if(challenge)this.category=categories.length-1
      if(!categories[this.category].ids.includes(this.index))this.category=0
    }
    if(screen==='records'){
      const nearby=g.book.active??g.book.approaching??g.book.result
      this.index=nearby?sections.indexOf(nearby.section):this.recordIndex
    }
    if(screen==='replay'&&g.replay)g.replay.cut=true
    if(screen==='map'){
      this.atlas.reset(Math.max(this.input.trigger(6),this.input.trigger(7))>.1)
      const target=g.navigation?.target??g.lastPin
      const selected=spawnSites.findIndex(pt=>pt===target)
      this.index=selected>=0?selected:g.location
      this.custom=selected<0?target:undefined
    }
    if(screen==='garage'){
      this.turntable=-.872;this.elevation=.119
      this.garageCar=g.settings.car
      this.lastGarage=this.garageCar
      this.garagePaint=[...g.settings.colors]
    }
    if(screen==='photo'){
      this.camera.orbit=-.741;this.camera.tilt=.144;this.camera.zoom=1
      this.lens.count=0;this.lens.panel=false;this.lens.hidden=false
    }
    if(screen==='drive'){
      g.resetCamera=true
      this.input.axis=0;this.input.disconnected=false
      this.input.pressed.delete('Space')
      this.input.suppressConfirm=this.input.trigger(0)>.12
    }
    this.render()
  }
  back(){
    const g=this.game
    if(g.playing){this.open('pause');return}
    if(g.screen==='home')return
    if(g.screen==='school'){
      g.replay=g.demo=undefined;g.resetCamera=true;this.onClear()
      this.open(this.schoolReturn)
      return
    }
    if(g.screen==='replay'){
      if(g.demo){
        g.replay=undefined
        this.onClear();this.open('school',this.schoolReturn)
        return
      }
      g.replay=undefined;g.resetCamera=true
      this.onClear();this.open('results','results');return
    }
    if(g.screen==='results'){g.quitRace();this.onClear();this.open('drive');return}
    if(g.screen==='pause'){this.open('drive');return}
    if(g.screen==='photo'||g.screen==='garage')g.resetCamera=true
    const parent=g.parent
    this.open(parent,parent)
  }
  confirm(){
    this.audioCue()
    const g=this.game
    switch(g.screen){
      case 'lab':this.lessonIndex=this.lab!.bend;this.lab!.start();this.onClear();this.open('drive');this.actionSeconds=15;break
      case 'school':
        g.startLesson(this.index);this.onClear();this.open('drive');this.actionSeconds=15;break
      case 'garage':
        g.settings.colors=this.garagePaint.slice()
        g.changeCar(this.garageCar)
        this.onClear();this.open('drive');this.actionSeconds=0;break
      case 'events':
        g.begin(this.index);this.onClear();this.open('drive');break
      case 'records':{
        const target=startFor(sections[this.index],this.direction)
        g.warp(0,target);this.onClear();this.open('drive');this.actionSeconds=15
        g.toast(target.name);break
      }
      case 'map':{
        const target=this.custom??spawnSites[this.index]
        g.warp(this.index,target);this.onClear();this.open('drive');this.actionSeconds=0;g.toast(target.name);break
      }
      case 'settings':this.adjust(1);break
      case 'controls':this.back();break
      case 'photo':this.onPhoto();break
      default:this.items[this.index]?.run()
    }
  }
  hold(dt:number){
    const c=this.input,s=this.game.screen
    const offers=['lab','events','map','records','settings','school'].includes(s)
    c.repeat(dt,(offers&&s!=='records')||c.calibrating,offers||s==='garage'||c.calibrating)
    if(c.calibrating)updateInputPanel(c,this.root,dt)
  }
  adjustInput(dir:number){
    const c=this.input
    const [key,,limit,step]=inputFields[this.index]
    c.tuning[key]=clamp(c.tuning[key]+dir*step,0,limit)
    if(key==='vibration')c.rumble(.492,.441,92)
    this.game.save()
    this.render()
  }
  adjust(dir:number){
    const g=this.game,p=g.settings
    if(this.index===1&&g.forecast.orbit){g.localTime(dir);this.render();return}
    switch(this.index-Number(g.forecast.orbit&&this.index>1)){
      case 0:if(g.race)return;g.condition(p.forecast+dir,true);break
      case 1:p.graphics=wrap(p.graphics+dir,3);break
      case 2:p.steering=wrap(p.steering+dir,assists.length);g.tune();break
      case 3:p.difficulty=wrap(p.difficulty+dir,3);break
      case 4:p.camera=wrap(p.camera+dir,cameraLabels.length);break
      case 6:p.traffic=wrap(p.traffic+dir,3);break
      case 7:p.manual=!p.manual;g.tune();break
      case 8:p.windows=wrap(p.windows+dir,windowStops.length);break
      case 9:p.ghost=!p.ghost;break
      case 10:p.telemetry=!p.telemetry;break
      case 11:p.launch=!p.launch;g.tune();break
      case 5:p.audio=clamp(p.audio+dir,0,10);p.muted=p.audio===0;break
    }
    g.save();this.render()
  }
  private compareStart(){
    this.game.startLesson(this.lessonIndex,false,true)
    this.onClear();this.open('drive');this.actionSeconds=15
  }
  act(action:Action){
    const g=this.game,p=g.settings
    const compare=g.lab&&(action==='view'||(this.pad&&action==='garage'&&
      (g.screen==='home'||!!g.lesson||this.input.rear)))
    if(this.lab&&action!=='mute'){
      if(action==='view'||this.pad&&action==='garage')this.lab.alternate=!this.lab.alternate
      else if(action==='start'){this.confirm();return}
      else if(action==='back'||action==='pause'){this.back();return}
      else if(action==='next'||action==='previous'||action==='drive'){
        this.index=wrap(this.index+(action==='next'?1:-1),HandlingLab.count)
      }else if(action==='left'||action==='right'){
        this.lab.adjust(this.index,action==='left'?-1:1)
      }else return
      this.audioCue();this.render();return
    }
    if(compare&&g.screen==='home'){this.compareStart();return}
    const reference=g.lab&&(action==='reference'||(this.pad&&action==='map'))
    if(g.lab&&g.playing&&!g.race&&(action==='reference'||reference&&this.input.rear)){
      g.toggleMarker(this.input.axis);return
    }
    if(reference&&g.lesson&&g.comparison){
      if(g.playing){g.cycleReference();return}
      if(g.screen==='replay'&&g.replay&&g.recording){
        g.replay=g.comparison.swapReplay(g.replay,g.recording)
        this.onClear();this.render();this.updateReplay();return
      }
    }
    if(compare&&(g.playing||g.lesson&&(g.screen==='pause'||g.screen==='results'))){
      g.switchModel()
      if(g.lesson){this.onClear();this.open('drive')}
      else if(g.marker)this.onClear()
      return
    }
    if(action==='reset'&&g.screen==='results'&&g.lesson){
      g.reset();this.onClear();this.open('drive');return
    }
    if(g.screen==='controls'&&(action==='change'||this.input.calibrating)){
      if(action==='change'||action==='start'||action==='back'||action==='pause'||action==='controls'){
        this.input.calibrating=!this.input.calibrating;this.index=0;this.input.axis=0
      }else if(action==='reset'){
        Object.assign(this.input.tuning,baseline)
        g.save()
      }else if(action==='left'||action==='right'){
        this.adjustInput(action==='left'?-1:1)
        return
      }else if(action==='next'||action==='previous'){
        this.index=wrap(this.index+(action==='next'?1:-1),inputFields.length)
      }else return
      this.audioCue();this.render()
      return
    }
    if(g.screen==='photo'&&this.lens.busy){
      if(action==='back'||action==='pause'){this.lens.busy=false;this.render()}
      return
    }
    if(action==='mute'){p.muted=!p.muted;g.toast(p.muted?'Sound off':'Sound on');g.save();if(!g.playing)this.render();return}
    if(g.screen==='garage'){
      if(this.bench){
        if(action==='back'||action==='pause'){
          this.audioCue('back');this.bench=undefined
        }else if(action==='start'){
          p.setups[this.car]={...this.bench.value}
          g.tune();g.save()
          this.audioCue();this.bench=undefined
        }else if(this.bench.input(action))this.audioCue()
        else return
        this.render()
        return
      }
      if(action==='weather'||action==='events'){
        this.bench=new Workshop(cars[this.car],p.setups[this.car])
        this.audioCue();this.render()
        return
      }
    }
    if(action==='back'||action==='pause'){
      this.audioCue('back')
      if(action==='pause' && g.screen==='home'){this.open('drive');return}
      this.back();return
    }
    if(g.screen==='school'){
      if(action==='events'){
        p.teacher=!p.teacher;g.save();this.audioCue();this.render();return
      }
      if(action==='change'){
        this.audioCue();g.showLesson(this.index);this.onClear();this.open('replay','school')
        return
      }
    }
    if(action==='weather'&&!g.race&&!g.demo){
      const wasCycle=g.forecast.orbit
      g.condition(p.forecast+1,g.screen!=='drive')
      if(g.screen==='settings'&&this.index>0)this.index+=Number(g.forecast.orbit)-Number(wasCycle)
      if(g.playing)g.toast(forecasts[p.forecast]+(g.forecast.orbit?'   '+g.forecast.timeOfDay:''))
      else this.render()
      return
    }
    if(g.screen==='replay'&&g.replay){
      const track=g.replay
      if(action==='start')track.play()
      if(action==='change')track.selectView()
      if(action==='garage')track.switchCar()
      if(action==='events'||action==='view')track.hide=!track.hide
      if(action==='photo'){this.open('photo');return}
      if(action==='left'||action==='right'){
        const delta=this.input.rear?1/60:5
        track.seek(track.time+(action==='right'?delta:-delta))
        if(track.ended)track.paused=true
      }
      if(action==='previous'||action==='next')track.rate=wrap(track.rate+(action==='next'?-1:1),rates.length)
      this.updateReplay()
      return
    }
    if(g.playing){
      if(action==='start'&&this.pad&&g.challenger&&g.player.speed<1.5){
        this.audioCue();this.open('events');return
      }
      if(action==='windows'){
        p.windows=wrap(p.windows+1,windowStops.length)
        g.save();g.toast('Side windows  ·  '+windowStops[p.windows].name)
        return
      }
      if(action==='telemetry'){p.telemetry=!p.telemetry;g.save();return}
      if(action==='transmission'){
        p.manual=!p.manual;g.tune();g.save()
        g.toast(p.manual?'Manual  ·  Q down  /  F up':'Automatic transmission')
      }
      if(action==='shiftUp'||action==='shiftDown'){
        if(!p.manual)g.toast(this.pad?'Select Manual in Options':'Press B for manual shifting')
        else if(!g.shift(action==='shiftUp'?1:-1)&&g.player.shift<=0&&g.player.gear>1&&action==='shiftDown')g.toast('Too fast to downshift',1.25)
      }
      if(action==='lights'){
        g.headlights=wrap(g.headlights+1,4)
        g.toast(['Automatic headlights','Low beams','High beams','Headlights off'][g.headlights])
      }
      if(action==='change'){p.camera=wrap(p.camera+1,cameraLabels.length);g.toast(cameraLabels[p.camera]);g.resetCamera=true;g.save()}
      if(action==='reset'){
        g.reset();this.onClear()
        if(g.lesson)this.open('drive')
        else if(!g.marker)g.toast('Back on the road')
      }
      if(action==='photo')this.open('photo')
      if(action==='controls')this.open('controls')
      if(action==='settings')this.open('settings')
      if(!g.race && (action==='garage'||action==='events'||action==='map'||action==='records'))this.open(action)
      return
    }
    if(action==='start'){this.confirm();return}
    if(g.screen==='map'){
      if(action==='zoomIn'||action==='zoomOut'||action==='reset'){
        this.atlas.zoom(action==='reset'?0:action==='zoomIn'?1:-1,this.waypoint)
        return
      }
      if(action==='photo'&&this.pad){
        const p=this.atlas.aim??this.atlas.position
        this.custom=pin(p.x,p.z)
        this.atlas.select(this.waypoint)
        this.render()
        return
      }
      if(action==='drive'&&this.pad)return
    }
    if(g.screen==='records'&&(action==='shiftUp'||action==='events')){
      g.navigate(startFor(sections[this.index],this.direction))
      this.audioCue();this.open('drive')
      return
    }
    if(g.screen==='map'&&(action==='shiftUp'||action==='events')){
      const selected=this.custom??spawnSites[this.index]
      if(g.navigation?.target===selected){g.navigation=undefined;g.toast('Route cleared')}
      else g.navigate(selected)
      this.audioCue();this.open('drive')
      return
    }
    if(g.screen==='photo'){
      const lens=this.lens
      if(action==='save'||action==='shiftUp')this.onPhoto()
      if(action==='photo'){this.back();return}
      if(action==='view'||action==='change')lens.hidden=!lens.hidden
      if(action==='settings'||action==='events'){lens.hidden=false;lens.panel=!lens.panel}
      if(action==='controls'||action==='garage')lens.guide=!lens.guide
      if(action==='reset')lens.reset()
      if(lens.panel&&!lens.hidden){
        if(action==='next'||action==='drive'||action==='previous')lens.selected=wrap(lens.selected+(action==='next'?1:-1),lens.length)
        if(action==='left'||action==='right')lens.adjust(action==='right'?1:-1)
      }
      this.render()
      return
    }
    if(g.screen==='controls'){
      if(action==='controls')this.back()
      return
    }
    if(action==='drive' && g.screen==='home'){
      this.open('drive');this.actionSeconds=0;return
    }
    if((g.screen==='home'||g.screen==='pause')&&(action==='controls'||action==='settings'||!g.race&&(action==='map'||action==='garage'||action==='events'||action==='records'))){
      this.open(action);return
    }
    if(action===g.screen && (action==='garage'||action==='map'||action==='events'||action==='settings'||action==='records')){
      this.back();return
    }
    if(action==='drive'&&g.screen==='garage')return
    if(action==='drive')action='previous'
    const delta=action==='previous'||action==='left'?-1:action==='next'||action==='right'?1:0
    if(!delta)return
    this.custom=undefined
    this.audioCue()
    const horizontal=action==='left'||action==='right'
    if(g.screen==='garage'){
      if(horizontal){this.lastGarage=this.garageCar;this.garageCar=wrap(this.garageCar+delta,cars.length)}
      else this.garagePaint[this.garageCar]=wrap(this.garagePaint[this.garageCar]+delta,palette(this.garageCar,p).length)
    }else if(g.screen==='events'){
      if(horizontal){this.showCategory(this.category+delta);return}
      const list=categories[this.category].ids
      this.index=list[wrap(list.indexOf(this.index)+delta,list.length)]
    }else if(g.screen==='records'&&horizontal){this.direction*=-1}
    else if(g.screen==='settings' && horizontal){this.adjust(delta);return}
    else{
      const total=g.screen==='school'?lessons.length:g.screen==='records'?sections.length:g.screen==='map'?spawnSites.length:g.screen==='settings'?12+Number(g.forecast.orbit):this.items.length
      this.index=wrap(this.index+delta,total)
      if(g.screen==='map')this.atlas.select(this.waypoint)
      if(['home','pause','results'].includes(g.screen)){this.active(this.index);return}
    }
    this.render()
  }
  list(items:Item[]){
    this.items=items
    return '<nav class="choices">'+items.map((item,i)=>`<button class="choice ${this.index===i?'current':''}" data-idx="${i}"><span>${icon(item.icon)}${item.title}${chevron}</span></button>`).join('')+'</nav>'
  }
  updateReplay(){
    const t=this.game.replay
    if(!t||this.game.screen!=='replay')return
    this.root.classList.toggle('clean',t.hide)
    if(t.hide)return
    const patch=(name:string,value:string)=>{
      const node=this.root.querySelector<HTMLElement>(name)
      if(node&&node.textContent!==value)node.textContent=value
    }
    patch('.take-car',t.car.spec.model+'     /     '+views[t.view])
    patch('.take-motion',Math.round(t.car.kmh)+' km/h')
    patch('.take-position',formatTime(t.cursor))
    patch('.take-rate',t.speed+'×')
    patch('.take-play',t.ended?'Replay':t.paused?'Play':'Pause')
    patch('.take-owner',t.rivals.length>1?'Next car':t.other?'Your car':'Rival')
    if(this.game.demo)updateReadout(this.root,t,this.game.demo,this.pad)
    else if(this.game.lab&&this.game.comparison)updateComparison(this.root,t,this.game.comparison)
    const track=this.root.querySelector<HTMLInputElement>('.scrub')
    if(track){
      track.value=String(t.cursor)
      track.style.setProperty('--progress',100*t.cursor/Math.max(.001,t.duration)+'%')
    }
  }
  updateCamera(){
    if(this.lens.busy){
      const progress=this.root.querySelector<HTMLProgressElement>('progress')
      if(progress)progress.value=this.lens.count
    }
    const label=this.root.querySelector('output')
    if(label){
      const value=this.lens.focus.toFixed(1)+' m'
      if(label.textContent!==value)label.textContent=value
    }
  }
  get exit(){return `<button class="exit" data-act="back" aria-label="Back">${icon('back')} Back</button>`}
  get footer(){
    return `<div class="strip">${hot(this.pad?'D-pad':'↑ ↓','Select','next')}${hot(this.pad?'A':'Enter','Confirm','start')}${hot(this.pad?'B':'Esc','Back','back')}</div>`
  }
  render(){
    const g=this.game,p=g.settings,screen=g.screen,car=cars[this.car],r=g.race
    const editor=this.root
    const changing=editor.className!==screen
    editor.className=screen
    this.hud.hidden=screen!=='drive'
    this.items=[]
    const roam=()=>{g.quitRace();this.onClear();this.open('drive');this.actionSeconds=0}
    const home=()=>{g.warp(0);this.onClear();this.open('home');this.actionSeconds=0}
    const restart=()=>{if(g.lesson)g.startLesson(g.lesson.lesson.id,true);else g.begin(g.event);this.onClear();this.open('drive')}
    const driveList:Item[]=[
      {title:'Events',icon:'flag',run:()=>this.open('events')},
      {title:'Garage',icon:'garage',run:()=>this.open('garage')},
      {title:'Explore map',icon:'map',run:()=>this.open('map')},
      {title:'Road records',icon:'trophy',run:()=>this.open('records')},
      {title:'Drift school',icon:'school',run:()=>this.open('school')},
    ]
    const options:Item={title:'Options',icon:'settings',run:()=>this.open('settings')}
    const controls:Item={title:'Controls',icon:'controls',run:()=>this.open('controls')}
    const common=`<div class="location">${icon('pin')}<span>Kasane Pass</span><i></i>${icon(weatherIcon(p.forecast))}${forecasts[p.forecast]}${g.forecast.orbit?'<i></i>'+g.forecast.timeOfDay:''}</div>`
    let html=''
    if(screen==='drive'){
      html=`<button class="pause-control" aria-label="Pause" data-act="pause">${icon('pause')}<kbd>${this.pad?'Menu':'Esc'}</kbd></button>`
    }else if(screen==='home'){
      html=`${common}<div class="shelf">${logo}${this.list([
        {title:'Free roam',icon:'road',run:()=>this.open('drive')},
        ...(g.lab?[{title:'Handling test',icon:'reset',run:()=>this.open('lab')} as Item]:[]),
        ...driveList,options
      ])}</div>
      <div class="car-tag"><span>${car.year}  &nbsp; ${car.make} &nbsp; / &nbsp; ${car.chassis}</span><strong>${car.model}</strong></div>
      <div class="strip">${hot(this.pad?'A':'Enter','Select','start')}${hot(this.pad?'D-pad':'↑ ↓','Navigate','next')}${g.lab?hot(this.pad?'Y':'V','A/B test','view'):''}${hot('H','Controls','controls')}${hot('N',p.muted?'Sound off':'Sound on','mute')}</div>`
    }else if(screen==='lab'){
      html=this.exit+this.lab!.html(this.index,this.pad)+`<div class="strip">${hot(this.pad?'D-pad':'← →','Adjust','right')}${hot(this.pad?'Y':'V','Swap model','view')}${hot(this.pad?'A':'Enter','Drive','start')}${hot(this.pad?'B':'Esc','Back','back')}</div>`
    }else if(screen==='pause'){
      const raceOptions:Item[]=[{title:g.lesson?'Retry hairpin':'Restart event',icon:'reset',run:restart},{title:g.lesson?'Leave lesson':'Leave event',icon:'road',run:roam}]
      if(g.lesson&&g.lab)raceOptions.splice(1,0,{title:'Test setup',icon:'settings',run:()=>this.open('lab')})
      html=`<div class="shelf">${topLabel(this.input.disconnected?'Gamepad disconnected':r?.spec.title??'Free roam','Paused')}${this.list([
        {title:'Resume',icon:'play',run:()=>this.open('drive')},...(r?raceOptions:driveList),
        {title:'Photo mode',icon:'photo',run:()=>this.open('photo')},controls,options,{title:'Main menu',icon:'home',run:home}
      ])}</div>${this.footer}`
    }else if(screen==='school'){
      this.lessonIndex=this.index
      g.previewLesson(this.index)
      html=this.exit+school(g,this.index)+`<div class="strip">${hot('↑ ↓','Hairpin','next')}${hot(this.pad?'A':'Enter','Start','start')}${hot(this.pad?'RB':'C','Demo','change')}${hot(this.pad?'X':'E',p.teacher?'Hide guide':'Show guide','events')}${hot(this.pad?'B':'Esc','Back','back')}</div>`
    }else if(screen==='events'){
      const chosen=g.eventSpec(this.index)
      const objective=chosen.grid?'Finish first':chosen.mode==='duel'?'vs '+cars[opponentFor(chosen,p.car)].model:
        chosen.pair?'Follow '+cars[opponentFor(chosen,p.car)].chassis+' &nbsp; / &nbsp; '+chosen.target+' pts':
        chosen.mode==='clock'?'Beat '+formatTime(chosen.target):'Bank '+chosen.target.toLocaleString()+' pts'+(chosen.bends?' over '+chosen.bends+' bends':'')
      const mode={grid:'Grid race',duel:'Head to head',drift:'Drift run',clock:'Time trial',tandem:'Tandem drift'}
      const best=p.records[this.index]
      const value=best?(chosen.mode==='drift'||chosen.pair?Math.round(best).toLocaleString()+' pts':formatTime(best)):'No finish yet'
      const ids=categories[this.category].ids
      const tabs=categories.map(({label},id)=>`<button data-category="${id}" aria-pressed="${id===this.category}">${label}</button>`)
      const rows=ids.map(i=>{
        const e=events[i]
        const tag=e.club?members[e.opponent].name+' &nbsp; / &nbsp; '+cars[e.opponent].chassis:mode[e.mode]
        return `<button class="entry ${i===this.index?'current':''}" data-idx="${i}"><span>${e.title}<small>${tag} &nbsp; / &nbsp; ${(e.route.length/1000).toFixed(2)} km</small></span>${icon(p.victories[i]?'trophy':'flag')}</button>`
      })
      html=`${this.exit}<div class="shelf">${topLabel(ids.filter(i=>p.victories[i]).length+' of '+ids.length+' won','Events')}
        <nav class="disciplines" aria-label="Event filter">${tabs.join('')}</nav>
        <div class="entries">${rows.join('')}</div></div>
        <div class="map-panel">${overview(chosen.route)}<div class="caption"><strong>${chosen.title}</strong><span>${chosen.detail}</span><span class="best">${difficulty[p.difficulty]} &nbsp; / &nbsp; ${objective} &nbsp; / &nbsp; Best &nbsp; ${value}</span>
        ${chosen.club?finish(chosen.opponent,p.victories[this.index]):''}
        <button class="cta" data-act="start">Start event ${chevron}</button></div></div>
        <div class="strip">${hot('↑ ↓','Select','next')}${hot('← →','Filter','right')}${hot(this.pad?'A':'Enter','Race','start')}${hot(this.pad?'B':'Esc','Back','back')}</div>`
    }else if(screen==='records'){
      this.recordIndex=this.index
      html=this.exit+logbook(this.index,this.direction,p.marks,this.pad)+
        `<div class="strip">${hot('↑ ↓','Select','next')}${hot('← →','Direction','right')}${hot(this.pad?'B':'Esc','Back','back')}</div>`
    }else if(screen==='map'){
      const target=this.custom??spawnSites[this.index]
      const trip=new Navigation(target,g.player)
      const dist=trip.remaining>999?(trip.remaining/1000).toFixed(2)+' km':Math.round(trip.remaining)+' m'
      const routed=g.navigation?.target===target
      html=`${this.exit}<div class="shelf">${topLabel(((networkLength+parkingRoad.length)/1000).toFixed(2)+' km of roads','Explore map')}<div class="entries">
      ${spawnSites.map((site,i)=>`<button class="entry ${!this.custom&&i===this.index?'current':''}" data-idx="${i}"><b>${i+1}</b><span>${site.name}</span>${mapName(site.kanji)}</button>`).join('')}</div>
      <p>${this.pad?'Zoom with LT / RT. Move the right stick and click it to drop a pin.':'Scroll to zoom, drag to pan, or click a road to drop a pin.'}</p></div>
      <div class="map-panel">${overview(trip.route,this.custom?-1:this.index,g.player,this.atlas.position,this.pad,g.traffic.cars.map(n=>n.vehicle))}<div class="caption"><strong>${this.custom?'Pin  /  ':''}${target.name} <em>${trip.remaining<14?'Here':dist}</em></strong>
      <div class="map-actions"><button class="cta directions" data-act="shiftUp"><kbd>${this.pad?'X':'F'}</kbd> ${routed?'Clear route':'Set route'}</button><button class="cta" data-act="start"><kbd>${this.pad?'A':'Enter'}</kbd>Drive here ${chevron}</button></div></div></div>${this.footer}`
    }else if(screen==='settings'){
      const labels=['Weather','Graphics','Steering assist','Difficulty','Camera','Engine and effects','Free roam traffic','Transmission']
      const values=[forecasts[p.forecast],detail[p.graphics],assists[p.steering],difficulty[p.difficulty],cameraLabels[p.camera],p.muted?'Muted':p.audio*10+'%',['None','Light','Busy'][p.traffic],p.manual?'Manual':'Automatic']
      const help=[r?'Leave the event to change the weather.':g.forecast.orbit?'One minute passes every second. Expect fog at dawn and an afternoon shower.':'Choose Day cycle for a full day in 24 minutes.','Balanced adjusts the resolution for smoother driving.',p.steering===3?'Light countersteer lets you hold a wider angle under power.':'Countersteering helps catch the rear tires as they slide.','Sets rival pace and event targets for the next run.','Switch views on the road with C or RB.','Press N to mute or restore sound.','Traffic stays off the course during events.',this.pad?'Shift with the D-pad. Hold up to disengage the clutch.':'Shift with Q and F. Hold X to disengage the clutch.']
      if(g.forecast.orbit){
        labels.splice(1,0,'Local time')
        values.splice(1,0,g.forecast.timeOfDay)
        help.splice(1,0,r?'Leave the event to set the time.':'Adjust by 15 minutes. Hold left or right to move faster.')
      }
      labels.push('Side windows')
      values.push(windowStops[p.windows].name)
      help.push(this.pad?'Lower the front windows to hear more of the road in cockpit view.':'Press J while driving to lower or raise the front windows.')
      labels.push('Time trial ghost')
      values.push(p.ghost?'On':'Off')
      help.push('Follow your fastest recorded line. Your ghost has no collisions.')
      labels.push('Telemetry')
      values.push(p.telemetry?'On':'Off')
      help.push('Show tire and brake temperatures, pedal inputs, G-force and slip angle while driving.')
      labels.push('Launch assist')
      values.push(p.launch?'Auto':'Off')
      help.push(p.manual?'Inactive with manual gears. Control wheelspin with the throttle.':p.steering===3||p.setups[p.car].lock>=49?'Inactive with Drift steering or 49° of lock and above.':'Limit wheelspin on straight automatic starts. Steering into a bend or tapping the handbrake releases it.')
      html=`${this.exit}<div class="shelf">${topLabel('Driver preferences','Options')}
      <div class="entries${g.forecast.orbit?' cycle':''}">${labels.map((l,i)=>`<button class="entry ${i===this.index?'current':''}" data-idx="${i}">${l}<strong><i data-decrease>‹</i>${values[i]}<i>›</i></strong></button>`).join('')}</div>
      <p>${help[this.index]}</p></div>${this.footer}`
    }else if(screen==='controls'&&this.input.calibrating){
      html=`${this.exit}${inputPanel(this.input,this.index)}<div class="strip">
        ${hot(this.pad?'D-pad':'← →','Adjust','right')}${hot(this.pad?'LS':'R','Defaults','reset')}
        ${hot(this.pad?'A':'Enter','Done','start')}</div>`
    }else if(screen==='controls'){
      html=`${this.exit}<div class="shelf">${topLabel('Keyboard and gamepad','Controls')}
      <div class="key-sheet">${keysets.map(row=>'<div>'+row[0]+'<span>'+row[1]+'</span><span>'+row[2]+'</span></div>').join('')}</div>
      <p>${g.lab?'Free roam · K / LB + View saves or clears a corner. V / LB + Y swaps models. In a hairpin, V / Y swaps and K / View changes the ghost.':'Brake before a bend, turn in and tap the handbrake. Ease onto the throttle as you countersteer.'}</p></div>
      <div class="strip">${hot(this.pad?'RB':'C','Input settings','change')}${hot(this.pad?'B':'Esc','Back','back')}</div>`
    }else if(screen==='garage'&&this.bench){
      html=this.exit+this.bench.html(this.pad)
    }else if(screen==='garage'){
      const colors=palette(this.car,p)
      const names=['Factory','Pearl','Scarlet','Sunflower','Cobalt','Pine','Graphite','Silver','Copper',members[this.car].shade]
      const drivetrain=car.awd?'AWD':car.id==='nsx'?'MR':'FR'
      html=`${this.exit}<div class="shelf">${topLabel('Garage &nbsp; / &nbsp; 0'+(this.car+1)+' &nbsp; of &nbsp; 07',car.model)}
      <div class="make">${car.year} &nbsp; ${car.make} &nbsp; / &nbsp; ${car.chassis} &nbsp; / &nbsp; ${(p.odometer[this.car]/1000).toFixed(1)} km</div>
      <div class="metrics"><div><b>${car.power}</b> PS</div><div><b>${car.mass}</b> KG</div><div><b>${drivetrain}</b> ${car.gears.length} MT</div></div>
      <p>${car.tune}</p><div class="swatches">${colors.map((color,i)=>`<button class="${this.garagePaint[this.car]===i?'selected':''}" style="--swatch:${color}" aria-label="${names[i]}" title="${names[i]}" data-paint="${i}"></button>`).join('')}<output>${names[this.garagePaint[this.car]]}</output></div>
      <div class="garage-actions"><button class="cta" data-act="start">Drive ${car.chassis} ${chevron}</button>
      <button class="tune-car" data-act="weather"><kbd>${this.pad?'X':'T'}</kbd> Tune <small>${nameOfSetup(car,p.setups[this.car])}</small></button></div></div>
      <div class="car-nav"><button aria-label="Previous car" data-act="left">‹</button><span>${car.engine}</span><button aria-label="Next car" data-act="right">›</button></div>
      <div class="strip">${hot(this.pad?'D-pad ← →':'← →','Car','right')}${hot(this.pad?'D-pad ↑ ↓':'↑ ↓','Paint','next')}<span class="hot"><kbd>${this.pad?'Right stick':'Drag'}</kbd>Orbit</span><span class="hot"><kbd>${this.pad?'RT':'W'}</kbd>Rev engine</span>${hot(this.pad?'A':'Enter','Drive','start')}${hot(this.pad?'B':'Esc','Back','back')}</div>`
    }else if(screen==='results'&&r&&g.lesson){
      const id=this.lessonIndex=g.lesson.lesson.id
      const score=g.lesson.blocked?0:r.drift.total,won=r.outcome==='won'
      const retry:Item={title:g.lab?'Retry '+g.model:'Retry hairpin',icon:'reset',run:restart}
      const swap:Item={title:'Switch to '+(g.swapTarget?.name??'A'),icon:'reset',run:()=>this.act('view')}
      const next:Item={title:id===6?'Full descent':'Next hairpin',icon:'arrow',run:()=>{
        if(id===6)g.begin(events.findIndex(e=>e.bends))
        else g.startLesson(id+1,false,g.guideMode===0,g.entryDelta,g.testSetup)
        this.onClear();this.open('drive')
      }}
      html=`<div class="shelf">${topLabel(r.spec.title,won?'Cleared':'Try again')}<div class="result-value">${score.toLocaleString()} pts</div>
        <p>${g.newBest?'Personal best &nbsp; / &nbsp; ':''}Bank 100 pts in the hairpin</p>
        ${this.list([...(g.lab?[retry,swap,{title:'Test setup',icon:'settings',run:()=>this.open('lab')} as Item,next]:won?[next,retry]:[retry,next]),{title:g.lab?'Compare replays':'Your replay',icon:'play',run:()=>{
          if(!g.recording?.frames.length)return
          g.replay=new Replay(g.recording);this.open('replay')
        }},...(g.lab&&g.comparison?[{title:'Save telemetry',icon:'controls',run:()=>saveTelemetry(g.comparison!.trace)} as Item]:[]),
          {title:'Drift school',icon:'school',run:()=>{
          g.quitRace();this.onClear();this.schoolReturn='pause';this.open('school','pause')
        }},{title:'Free roam',icon:'road',run:roam}])}</div>${report(g)}${this.footer}`
    }else if(screen==='results'&&r){
      const won=r.outcome==='won',drift=r.spec.mode==='drift'||!!r.tandem
      const bends=r.spec.bends??r.tandem?.turns.length
      const outcome=r.field?['First','Second','Third','Fourth','Fifth','Sixth'][r.position-1]+' place':r.spec.mode==='duel'?won?'First place':'Second place':won?'Target beaten':'Target missed'
      html=`<div class="shelf">${topLabel(r.spec.title,outcome)}<div class="result-value">${drift?(r.tandem?.total??r.drift.total).toLocaleString()+' pts':formatTime(r.elapsed)}</div>
      ${won&&r.spec.club?finish(r.spec.opponent,true):''}
      <p>${bends?(g.newBest?'Personal best &nbsp; / &nbsp; ':'')+'Target '+r.spec.target.toLocaleString()+' pts over '+bends+' bends':g.newBest?'Personal best':r.field?won?'You won the race.':'Classified '+r.position+' of '+(r.rivals.length+1):r.spec.mode==='duel'?won?'You crossed the line first.':'Your rival reached the finish first.':drift?'Target '+r.spec.target.toLocaleString()+' pts':'Target '+formatTime(r.spec.target)}</p>
      ${r.lapTimes.length>1?'<p>'+r.lapTimes.map((t,i)=>'Lap '+(i+1)+' &nbsp; '+formatTime(t)).join(' &nbsp; / &nbsp; ')+'</p>':''}
      ${this.list([{title:'Run again',icon:'reset',run:restart},{title:'Watch replay',icon:'play',run:()=>{
        if(!g.recording?.frames.length)return
        g.replay=new Replay(g.recording)
        this.open('replay')
      }},{title:'Events',icon:'flag',run:()=>this.open('events')},{title:'Free roam',icon:'road',run:roam},{title:'Main menu',icon:'home',run:home}])}</div>${r.field?classification(r):scorecard(r)}${this.footer}`
    }else if(screen==='replay'&&g.replay){
      const t=g.replay
      html=`${this.exit}<div class="take-name"><b>${g.demo?'Drift demo':'Replay'}</b>${t.spec.title}</div>${g.demo||g.lab&&g.comparison?controllerReadout:''}
      <div class="transport">
        <div class="take-title"><strong class="take-car"></strong><span class="take-motion"></span><span class="take-rate"></span></div>
        <div class="take-timeline"><time class="take-position"></time>
          <input type="range" min="0" max="${t.duration}" step=".001" class="scrub" aria-label="Replay position" />
          <time>${formatTime(t.duration)}</time></div>
        <div class="take-keys">
        ${hot(this.pad?'A':'Space','<span class="take-play"></span>','start')}
        ${hot('← →','Seek 5 s','right')}
        ${hot('↑ ↓','Speed','previous')}${hot(this.pad?'RB':'C','Camera','change')}
        ${g.lab&&g.comparison?hot(this.pad?'View':'K','Swap car','reference'):''}
        ${t.rival?hot(this.pad?'Y':'G','<span class="take-owner"></span>','garage'):''}
        ${hot(this.pad?'RS':'P','Photo','photo')}${hot(this.pad?'X':'V','Hide','view')}
        </div></div>`
    }else if(screen==='photo'){
      const lens=this.lens
      if(lens.busy){
        html=`<div class="taking"><strong>Saving photo</strong><progress max="${photoRays}" value="0"></progress>${hot(this.pad?'B':'Esc','Cancel','back')}</div>`
      }else if(!lens.hidden){
        if(lens.guide)html='<div class="thirds"></div>'
        if(lens.panel)html+=`<section class="lens"><header>Lens <output></output></header>
        ${lens.labels().map(([name,value],i)=>`<button class="${lens.selected===i?'chosen':''}" data-idx="${i}">${name}<span><i data-decrease>‹</i>${value}<i>›</i></span></button>`).join('')}
        <footer>${hot(this.pad?'D-pad':'↑ ↓ ← →','Adjust','right')}${hot(this.pad?'LS':'R','Reset','reset')}</footer></section>`
        html+=`${this.exit}<div class="strip">
          <span class="hot"><kbd>${this.pad?'Right stick':'Drag'}</kbd>Orbit</span>
          <span class="hot"><kbd>${this.pad?'LT / RT':'Scroll'}</kbd>Distance</span>
          ${hot(this.pad?'X':'O',lens.panel?'Close lens':'Lens','settings')}
          ${hot(this.pad?'Y':'H','Grid','controls')}
          ${hot(this.pad?'RB':'V','Hide controls','view')}${hot(this.pad?'A':'F','Save photo','save')}</div>`
      }
    }
    const scroll=editor.querySelector('.entries')?.scrollTop??0
    editor.innerHTML=html
    if(!changing)editor.querySelector<HTMLElement>('.shelf')?.style.setProperty('animation','none')
    if(screen==='map')this.atlas.apply()
    if(screen==='replay')this.updateReplay()
    const list=editor.querySelector<HTMLElement>('.entries')
    if(list){
      list.scrollTop=scroll
      const item=list.querySelector<HTMLElement>('.current')
      if(item){
        const top=item.getBoundingClientRect().top-list.getBoundingClientRect().top
        list.scrollTop+=top<0?top:Math.max(0,top+item.offsetHeight-list.clientHeight)
      }
    }
  }
}
