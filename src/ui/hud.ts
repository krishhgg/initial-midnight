import {floorSign} from '../sim/parking'
import {figureEight,millRun} from '../sim/yard'
import { inStation } from '../sim/station'
import { inMeet,members } from '../sim/meet'
import { Circuit } from '../sim/circuit'
import type { Race } from '../sim/race'
import { instruction } from '../sim/guide'
import { bendPoints,hairpinCue } from '../sim/hairpins'
import {pullTime} from '../sim/school'
import { Vector3, type PerspectiveCamera } from 'three'
import { JP, sectors } from '../sim/roads'
import type { Vehicle } from '../sim/dynamics'
import { clamp } from '../sim/math'
import {diagnostic} from './telemetry'
import {tandemGauge} from './tandem'
import { formatTime, landmark, type Session } from '../sim/session'
import {roamName} from './lettering'
import { Radar } from './map'
import {formatMark,grade,labels,units,sections} from '../sim/records'

const white='#fffdf5',amber='#ffcb46',aqua='#82f2d8',red='#ff573e'
const sans='Arial, Helvetica, sans-serif'
const digits='"Avenir Next Condensed","Arial Narrow",Arial,sans-serif'
const meter=(value:number)=>value>1000?(value/1000).toFixed(2)+' KM':Math.round(value)+' M'
function eventProgress(r:Race){
  const route=r.spec.route
  if(r.spec.lesson!==undefined)return 'HAIRPIN 0'+(r.spec.lesson+1)+'   /   '+meter(route.length-r.progress)+' LEFT'
  if(r.car.road?.road.kind==='parking')return floorSign(r.car.road.s)+'    /    '+meter(route.length-r.progress)+' LEFT'
  const label=route===millRun?'LAP '+(r.progress<route.length/2?1:2)+' OF 2':route instanceof Circuit&&route.laps>1?'LAP '+route.lap(r.progress)+' OF '+route.laps:Math.floor(clamp(r.progress/route.length)*100)+'%'
  return label+'    /    '+meter(route.length-r.progress)+' LEFT'
}
function eventStatus(r:Race){
  if(r.tandem)return r.tandem.total+' / '+r.spec.target+' PTS BANKED'
  if(r.spec.grid){
    const pos=r.position,group=r.standings
    const other=group[pos===1?1:pos-2]
    const gap=Math.abs(r.progress-other.s)
    const lead=pos===1
    const target=isFinite(other.time)?'FINISHED':meter(gap)+(lead?' BEHIND':' AHEAD')
    return pos+' / '+group.length+'    '+other.vehicle.spec.chassis+'   '+target
  }
  if(r.spec.mode==='duel')return r.progress>=(r.driver?.s??0)?'1 / 2   LEADING':'2 / 2   CHASING'
  if(r.spec.mode==='drift'){
    if(r.spec.lesson!==undefined){
      const row=r.drift.bends!.scores[r.spec.lesson]
      return Math.round(row.score).toLocaleString()+' / '+bendPoints+' PTS BANKED'
    }
    const bends=r.drift.bends?'     '+r.drift.bends.count+' / '+r.spec.bends+' BENDS':''
    return r.drift.total.toLocaleString()+' / '+r.spec.target.toLocaleString()+' PTS'+bends
  }
  return 'TARGET   '+formatTime(r.spec.target)
}
export class HUD {
  radar=new Radar()
  ctx:CanvasRenderingContext2D
  scale=1
  constructor(public canvas:HTMLCanvasElement){this.ctx=canvas.getContext('2d')!}
  speedo(v:Vehicle){
    const c=this.ctx
    const pct=clamp(v.rpm/v.spec.limit)
    const start=Math.PI*.759,end=Math.PI*2.18
    const arc=(a:number,b:number,r:number,color:string,width:number)=>{
      c.beginPath();c.arc(0,0,r,start+a*(end-start),start+b*(end-start))
      c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    const shadow=c.createRadialGradient(0,0,13,0,0,123)
    shadow.addColorStop(0,'rgba(7,17,24,.68)');shadow.addColorStop(.66,'rgba(6,18,24,.61)');shadow.addColorStop(1,'rgba(6,18,25,0)')
    c.fillStyle=shadow;c.fillRect(-125,-125,250,250)
    arc(0,1,99,'rgba(12,25,33,.75)',11)
    arc(0,.864,99,'rgba(241,245,243,.39)',7)
    arc(.87,1,99,'#e14330',7)
    for(let i=0;i<40;i++){
      const f=i/40
      if(pct>f)arc(f,Math.min(pct,f+.0213),99,f>.85?red:f>.65?amber:white,8.4)
    }
    const peak=v.spec.limit/1000
    c.textBaseline='middle';c.textAlign='center'
    for(let i=0;i<=Math.floor(peak);i++){
      const f=i/peak,angle=start+f*(end-start)
      c.fillStyle=f>.85?red:white;c.font='italic 700 13px '+digits
      c.fillText(String(i),Math.cos(angle)*83,Math.sin(angle)*83)
    }
    c.save()
    c.shadowColor='rgba(0,0,0,.46)';c.shadowBlur=7
    c.font='italic 900 72px '+digits;c.fillStyle=white;c.letterSpacing='-3px'
    c.fillText(String(Math.round(v.kmh)),0,4,149)
    c.letterSpacing='1.5px'
    c.font='italic 800 12px '+sans;c.fillStyle='#e8e7de';c.fillText('KM/H',-3,41)
    c.restore()
    c.save();c.translate(0,75);c.transform(1,0,-.14,1,0,0)
    c.fillStyle=v.clutch>.55?aqua:v.limiter>0?white:pct>.885?red:amber;c.fillRect(-19,-14,38,28)
    c.fillStyle='#0a1721';c.font='900 22px '+digits;c.fillText(v.gear<0?'R':String(v.gear),0,1);c.restore()
    c.font='italic 800 11px '+sans;c.fillStyle='rgba(255,255,255,.8)'
    c.fillText('RPM × 1000',62,76)
    c.fillStyle=v.clutch>.55?aqua:white
    c.fillText(v.clutch>.55?'CLUTCH':v.manual?'MAN':'AUTO',-46,76)
  }
  records(game:Session,w:number,cockpit:boolean){
    const {active,approaching,result}=game.book
    const s=(active??result??approaching)?.section
    if(!s)return
    const c=this.ctx,value=active?game.book.current:result?.value??0
    const award=grade(s,value)
    const color=result?.cancelled?red:s.kind==='angle'?amber:s.kind==='speed'?aqua:'#a5c8ff'
    const goal=s.targets[award]
    const current=active?Math.round(s.hi-s.lo-active.distance):0
    const mark=game.settings.marks[sections.indexOf(s)]
    const unit=units[s.kind].toUpperCase()
    c.save()
    c.translate(w-(cockpit?418:307),cockpit?23:78)
    if(result)c.globalAlpha=clamp(result.time*2.9)
    c.shadowBlur=0;c.shadowColor='transparent'
    const bg=c.createLinearGradient(-5,0,297,0)
    bg.addColorStop(0,'rgba(5,17,25,.88)');bg.addColorStop(1,'rgba(5,17,25,.641)')
    c.fillStyle=bg;c.fillRect(0,0,262,86)
    c.fillStyle=color;c.fillRect(0,0,4,86)
    c.textAlign='left';c.textBaseline='middle';c.font='bold 11px '+sans
    c.fillText(labels[s.kind].toUpperCase(),15,17)
    c.font='italic 900 24px '+digits;c.fillStyle=white
    const title=active||result?result?.cancelled?'RUN ENDED':formatMark(s,value)+' '+unit:s.name.toUpperCase()
    c.fillText(title,14,43,active||result?147:230)
    c.textAlign='right';c.font='bold 12px '+sans
    if(!result)c.fillText(active?meter(current)+' LEFT':meter(approaching?.meters??0),248,17)
    if(result&&!result.cancelled){
      c.fillStyle=color;c.fillText(result.best?'PERSONAL BEST':s.name.toUpperCase(),248,17,119)
    }
    if((active||result)&&!result?.cancelled){
      c.font='bold 21px '+sans
      for(let i=0;i<3;i++){
        c.fillStyle=i<award?amber:'#ffffff36'
        c.fillText('★',198+i*25,42)
      }
    }
    c.textAlign='left';c.font='bold 11px '+sans;c.fillStyle=white
    const target=goal===undefined?'ALL STARS':goal.toLocaleString()+' '+unit
    const best=mark.value?formatMark(s,mark.value)+' '+unit:'—'
    c.fillText(result?.cancelled?'Pass the first gate to retry.':goal===undefined?'ALL STARS':'NEXT   '+target,15,69)
    if(!result?.cancelled){
      c.textAlign='right';c.fillStyle='#d5e4e8'
      c.fillText('BEST   '+best,248,69)
    }
    if(active){
      c.fillStyle='#ffffff32';c.fillRect(4,83,258,3)
      c.fillStyle=color;c.fillRect(4,83,258*clamp(active.distance/(s.hi-s.lo)),3)
    }
    c.restore()
  }
  cockpit(game:Session,camera:PerspectiveCamera,w:number,h:number,pad:boolean){
    const c=this.ctx,v=game.player,r=game.race,nav=game.navigation
    const nsx=v.spec.id==='nsx'
    const ink='rgba(5,13,21,.79)'
    c.save()
    c.translate(w-115,h-74)
    c.fillStyle=ink;c.fillRect(-86,-31,159,62)
    c.textAlign='right';c.textBaseline='middle'
    c.fillStyle=white;c.font='italic 900 42px '+digits
    c.fillText(String(Math.round(v.kmh)),24,-4)
    c.fillStyle=amber;c.fillRect(34,-20,31,31)
    c.fillStyle='#08121b';c.font='italic 900 23px '+digits
    c.textAlign='center';c.fillText(v.gear===-1?'R':String(v.gear),49.5,-3)
    c.fillStyle=white;c.font='700 10px '+sans
    c.fillText('KM/H',-64,-8)
    c.fillStyle=v.clutch>.55?aqua:white;c.fillText(v.clutch>.55?'CLUTCH':v.manual?'MAN':'AUTO',-64,6)
    c.fillStyle='rgba(241,245,243,.36)';c.fillRect(-77,19,141,4)
    const rpm=clamp(v.rpm/v.spec.limit)
    c.fillStyle=rpm>.903?red:amber;c.fillRect(-77,19,141*rpm,4)
    c.restore()
    c.save();c.textAlign='left';c.textBaseline='middle'
    c.fillStyle=white;c.font='italic 900 22px '+digits
    if(r){
      c.fillText(r.spec.title.toUpperCase(),35,29,238)
      c.fillStyle=amber;c.font='italic 900 16px '+digits
      c.fillText(eventProgress(r),35,51)
      c.fillStyle=white;c.font='italic 900 22px '+digits;c.textAlign='right'
      c.fillText(formatTime(Math.max(0,r.elapsed)),w-151,31)
      c.fillStyle=amber;c.font='bold 13px '+sans
      const status=eventStatus(r)
      c.fillText(status,w-151,53)
      this.route(game,camera,w,h)
      c.save();c.translate(nsx?-12:w-272,-64)
      this.guide(game,pad);c.restore()
    }else if(nav){
      const note=nav.turn
      c.fillText(nav.target.name.toUpperCase()+'   /   '+meter(nav.remaining),35,27,327)
      c.fillStyle=nav.backward?red:amber;c.font='italic 800 15px '+digits
      c.fillText((nav.backward?'↶':note.side===1?'↱':note.side===-1?'↰':'◆')+'    '+(note.m>0?meter(note.m)+'    ':'')+note.kind.toUpperCase(),35,51)
    }
    c.restore()
  }
  route(game:Session,camera:PerspectiveCamera,w:number,h:number){
    const c=this.ctx,r=game.race!
    const left=r.nextGate>=r.spec.route.length-r.finishZone?r.spec.route.length:r.nextGate
    const next=r.spec.route.at(left)
    const route=r.spec.route
    const gate=left===route.length||route instanceof Circuit&&left===route.lapLength
    const decks=r.car.road?.road.kind==='parking'
    if(decks&&(Math.abs(next.y-r.car.y)>2.5||left-r.progress>92))return
    const loc=new Vector3(next.x,next.y+(decks?2.451:gate?11.25:5.41),next.z).project(camera)
    if(loc.z>1||loc.z<0||Math.abs(loc.x)>.82||left-r.progress<(gate?50:6)||r.elapsed<0)return
    const x=(loc.x*.5+.5)*w,y=clamp((.5-loc.y*.5)*h,112,h*.578)
    c.save();c.translate(x,y)
    c.textAlign='center';c.fillStyle=amber;c.font='italic 900 19px '+digits
    c.shadowColor='#0c1b26';c.shadowBlur=5
    c.fillText(meter(left-r.progress),0,0)
    c.fillStyle=white;c.font='800 10px '+sans;c.fillText(left===route.length?'FINISH':route instanceof Circuit&&left===route.lapLength?'NEXT LAP':'CHECKPOINT',0,15)
    c.fillStyle=amber;c.beginPath();c.moveTo(-9,22);c.lineTo(0,32);c.lineTo(9,22);c.lineTo(0,26);c.fill()
    c.restore()
  }
  guide(game:Session,pad:boolean){
    const c=this.ctx,r=game.race!
    if(game.lesson){
      const a=game.lesson,id=a.lesson.id,b=a.lesson.bend
      const note=hairpinCue(r.car,game.forecast.current.wet,r.drift.bends!,pad)
      const tone=note?.brake||a.blocked?red:amber
      const left=Math.max(0,Math.round(a.lesson.runIn-r.progress))
      const end=r.progress+a.lesson.from>b.end-3.7
      const side=b.side>0?'RIGHT':'LEFT'
      const action=a.blocked?a.blocked.toUpperCase():end?'STRAIGHTEN TO BANK':
        !a.released&&a.pullAt===undefined&&left>2?(game.guideMode===1?'FOLLOW THE SILVIA':'KEEP TO THE '+(b.side>0?'LEFT':'RIGHT')):
        !a.released&&a.firstPull>0?'TURN '+side:a.released&&a.afterPull<1.18?'HOLD THE LINE':note?.index===id?note.tip:'HOLD THE LINE'
      if(!game.lab){
        c.save();c.translate(44,162)
        c.fillStyle='rgba(7,17,28,.812)';c.fillRect(0,0,216,86)
        c.fillStyle=tone;c.fillRect(0,0,4,86)
        c.fillStyle=white;c.textAlign='left';c.font='italic 900 19px '+digits
        c.fillText(side+(left>0?'   /   '+meter(left):''),17,19)
        c.fillStyle=tone;c.font='bold 12px '+sans
        c.fillText(action,17,42,187)
        c.fillStyle='#cedade';c.font='bold 11px '+sans
        c.fillText((pad?'LS':'R')+'   RETRY HAIRPIN',17,66)
        c.restore()
        return
      }
      const v=r.car,accent=v.handling===game.comparison?.baseline?amber:aqua
      const other=game.comparison?.other.name
      const ghost=game.guideMode===0?other+' GHOST':game.guideMode===1?'INSTRUCTOR':'HIDDEN'
      c.save();c.translate(44,157)
      c.fillStyle='rgba(7,17,28,.822)';c.fillRect(0,0,265,110)
      c.fillStyle=accent;c.fillRect(0,0,4,110)
      c.textAlign='left';c.font='italic 900 18px '+digits
      c.fillText(game.model+'   /   '+game.modelName.toUpperCase(),16,19,155)
      c.textAlign='right';c.fillStyle=white;c.font='bold 12px '+sans
      c.fillText((pad?'Y':'V')+'   SWAP',250,19)
      c.fillText((pad?'LS':'R')+'   RETRY',250,42)
      c.fillText((pad?'VIEW':'K')+'   GHOST',250,65)
      c.textAlign='left'
      c.fillText(Math.round(v.slip*57.296)+'° SLIP     '+Math.round(v.yaw*57.296)+'°/s YAW',16,42,159)
      c.fillStyle='#cedade';c.fillText(ghost,16,65,161)
      c.fillStyle='#defbff2c';c.fillRect(16,79,234,1)
      c.fillStyle=tone;c.font='bold 11px '+sans
      c.fillText(side+(left>0?' '+meter(left):'')+'   /   '+action,16,94,234)
      c.restore()
      return
    }
    if(r.wrongWay||r.elapsed<.81)return
    if(r.tandem)return tandemGauge(c,r,game.forecast.current.wet,pad)
    const sheet=r.drift.bends
    if(sheet){
      const note=hairpinCue(game.player,game.forecast.current.wet,sheet,pad)
      const tone=note?.brake?red:amber
      c.save();c.translate(44,162)
      c.fillStyle='rgba(7,17,28,.766)';c.fillRect(0,0,216,76)
      c.fillStyle=tone;c.fillRect(0,0,4,76)
      c.textAlign='left';c.font='italic 900 19px '+digits;c.fillStyle=white
      c.fillText(note?'0'+(note.index+1)+'   '+note.side:'FINISH STRAIGHT',17,19)
      if(note&&note.distance>3){
        c.textAlign='right';c.fillStyle=tone
        c.fillText(meter(note.distance),201,19)
      }
      c.textAlign='left';c.font='bold 12px '+sans
      c.fillStyle=tone
      c.fillText(note?.tip??sheet.count+' HAIRPINS BANKED',17,42,185)
      for(const [i,b] of sheet.scores.entries()){
        const step=189/sheet.scores.length,x=17+step*i
        c.fillStyle='#ffffff36';c.fillRect(x,59,step-4,5)
        const count=Math.round(b.score)
        const previous=note===undefined||i<note.index
        if(count>=bendPoints||previous){
          c.fillStyle=count>=bendPoints?aqua:'#dd6c55';c.fillRect(x,59,step-4,5)
        }else if(i===note.index){
          c.fillStyle=white;c.fillRect(x,59,step-4,1)
          c.fillStyle=amber;c.fillRect(x,59,(step-4)*clamp((count+sheet.pending[i].score)/bendPoints),5)
        }
      }
      c.restore()
      return
    }
    if(r.spec.route===figureEight){
      const dist=r.progress<315?69-r.progress:402-r.progress
      const left=r.progress<315
      if(dist> -62){
        c.save();c.translate(44,162)
        c.fillStyle='rgba(9,20,28,.74)';c.fillRect(0,0,191,51)
        c.fillStyle=amber;c.fillRect(0,0,4,51)
        c.textAlign='left';c.font='italic 900 19px '+digits
        c.fillText(left?'01   LEFT LOOP':'02   RIGHT LOOP',20,18)
        c.fillStyle=white;c.font='bold 12px '+sans
        c.fillText(dist>5?'TURN IN   '+meter(dist):'DRIFT THROUGH THE GATES',20,37,159)
        c.restore()
        return
      }
    }
    const note=instruction(r.spec.route,r.progress,game.player,game.forecast.current.wet)
    if(!note)return
    const {side,hairpin,kmh,slow,m}=note
    c.save()
    c.translate(44,164)
    c.fillStyle='rgba(9,20,28,.74)'
    c.fillRect(0,0,164,54)
    const tone=slow?red:amber
    c.fillStyle=tone;c.fillRect(0,0,4,54)
    c.save();c.translate(32,26);c.scale(side,1)
    c.lineWidth=4.25;c.lineJoin='round';c.lineCap='round';c.strokeStyle=tone
    c.beginPath();c.moveTo(-9,15);c.lineTo(-9,hairpin?-3:2)
    if(hairpin){
      c.bezierCurveTo(-9,-18,12,-18,12,-3)
      c.lineTo(12,8);c.lineTo(6,2);c.moveTo(12,8);c.lineTo(18,2)
    }else{
      c.quadraticCurveTo(-9,-8,2,-8);c.lineTo(14,-8);c.lineTo(8,-14)
      c.moveTo(14,-8);c.lineTo(8,-2)
    }
    c.stroke();c.restore()
    c.textAlign='left';c.font='italic 900 20px '+digits;c.fillStyle=white
    c.fillText(m>4?meter(m):hairpin?'HAIRPIN':side>0?'RIGHT':'LEFT',62,18)
    c.font='bold 12px '+sans;c.fillStyle=tone
    c.fillText(slow?'BRAKE   '+kmh:kmh+' KM/H',62,38)
    c.restore()
  }
  pull(game:Session,mid:number,h:number,pad:boolean){
    const a=game.lesson!,r=game.race!,v=game.player,c=this.ctx
    if(a.afterPull>1.056||a.blocked||r.progress>a.lesson.runIn+24)return
    const hand=pad?'X':'SPACE',gas=pad?'RT':'W'
    const side=a.lesson.bend.side>0?(pad?'RIGHT':'D'):(pad?'LEFT':'A')
    const left=a.lesson.runIn-r.progress
    const length=pullTime(v)
    const trigger=left<v.speed*.147
    const pressed=a.firstPull>0
    const text=a.released?'EASE ONTO '+gas:
      pressed&&a.firstPull>length-.086?'RELEASE '+hand:
      trigger||pressed?side+' + '+hand+'   NOW':'COAST   /   READY '+side+' + '+hand
    const timer=a.released?'THROTTLE':pressed?'HOLD   '+length.toFixed(2)+' S':trigger?'TURN IN':Math.floor(left)+' M'
    const color=a.released?aqua:pressed&&a.firstPull>length+.109?red:amber
    const fraction=a.released?v.throttle:pressed?a.firstPull/length:1-left/a.lesson.runIn
    c.save()
    c.translate(mid,h-78)
    c.shadowBlur=0
    c.fillStyle='#06111de8';c.fillRect(-189,-28,378,57)
    c.textAlign='left';c.font='italic 900 20px '+digits;c.fillStyle=white
    c.fillText(text,-172,-4,217)
    c.textAlign='right';c.font='bold 13px '+sans;c.fillStyle=color
    c.fillText(timer,174,-4,121)
    c.fillStyle='#eff9ff36';c.fillRect(-172,12,346,5)
    c.fillStyle=color;c.fillRect(-172,12,346*clamp(fraction),5)
    c.restore()
  }
  draw(game:Session,camera:PerspectiveCamera,pad:boolean,seconds:number,worldTime:number){
    const c=this.ctx,canvas=this.canvas
    const ratio=Math.min(window.devicePixelRatio,2)
    if(canvas.width!==Math.round(innerWidth*ratio)||canvas.height!==Math.round(innerHeight*ratio)){
      canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio)
    }
    const scale=this.scale=Math.max(.561,Math.min(innerHeight/826,innerWidth/1398,1.354))
    const w=innerWidth/scale,h=innerHeight/scale
    const player=game.player,r=game.race,nav=game.navigation,kind=player.road?.road.kind??'pass'
    c.setTransform(ratio*scale,0,0,ratio*scale,0,0)
    c.clearRect(0,0,w,h)
    const cockpit=game.settings.camera===3
    c.save();c.translate(cockpit?109:148,h-(cockpit?108:148))
    if(cockpit)c.scale(.792,.792)
    const ghost=game.settings.ghost?game.ghost:undefined
    this.radar.draw(c,player,94,r?.spec.route??nav?.route,r?.opponents,r?undefined:game.traffic,kind==='parking'&&r?r.progress:nav?.progress??0,game.reference?.car,worldTime);c.restore()
    if(!cockpit){c.save();c.translate(w-156,h-145);this.speedo(player);c.restore()}
    c.save()
    c.shadowColor='rgba(7,18,27,.87)';c.shadowBlur=6;c.shadowOffsetY=1
    c.fillStyle=white;c.textAlign='left';c.textBaseline='middle'
    if(cockpit){
      this.cockpit(game,camera,w,h,pad)
      if(game.forecast.orbit){
        c.textAlign='center';c.font='bold 13px '+sans;c.fillStyle=white
        c.fillText(game.forecast.timeOfDay,109,h-14)
      }
    }
    else{
    const fade=c.createLinearGradient(0,0,423,0)
    fade.addColorStop(0,'rgba(7,17,28,.839)');fade.addColorStop(.71,'rgba(8,21,29,.604)');fade.addColorStop(1,'rgba(0,0,0,0)')
    c.fillStyle=fade;c.fillRect(0,43,419,r?104:65)
    c.fillStyle=amber;c.fillRect(44,43,4,r?104:65)
    c.font='italic 900 24px '+digits;c.fillStyle=white
    const location=landmark(player)
    c.fillText((r?.spec.title??location?.name??sectors[kind]).toUpperCase(),64,66,315)
    c.font='700 12px '+sans;c.fillStyle=amber
    if(r){
      const pct=clamp(r.progress/r.spec.route.length)
      c.fillText(eventProgress(r),64,95)
      c.fillStyle='rgba(252,252,251,.36)';c.fillRect(64,112,231,4)
      c.fillStyle=amber;c.fillRect(64,112,231*pct,4)
      c.fillStyle=white;c.fillText(eventStatus(r),64,134)
      c.font='italic 900 34px '+digits;c.textAlign='right';c.fillText(formatTime(Math.max(0,r.elapsed)),w-51,105)
      this.route(game,camera,w,h)
      this.guide(game,pad)
      const split=r.splits.at(-1)
      if(r.lapTimes.length&&r.elapsed-r.lapTimes[0]<4.25){
        c.fillStyle=amber;c.font='bold 13px '+sans;c.textAlign='right'
        c.fillText('LAP 1     '+formatTime(r.lapTimes[0]),w-51,137)
      }else if(split&&r.elapsed-split<2.261){
        c.fillStyle=amber;c.font='bold 13px '+sans;c.textAlign='right'
        c.fillText('SPLIT '+String(r.splits.length).padStart(2,'0')+'    '+formatTime(split),w-51,137)
      }
    }else if(nav){
      c.fillText(nav.target.name.toUpperCase()+'    /    '+meter(nav.remaining),64,92)
      const note=nav.turn
      const caption=note.m>0?meter(note.m)+'   '+note.kind.toUpperCase():note.kind.toUpperCase()
      c.font='italic 900 18px '+digits;c.fillStyle=nav.backward?red:white
      c.fillText((nav.backward?'↶':note.side===1?'↱':note.side===-1?'↰':'◆')+'    '+caption,61,136,278)
    }else{
      roamName(c,location?.kanji??JP[kind],64,92)
    }
    c.textAlign='center';c.font='bold 13px '+sans;c.fillStyle=white
    c.fillText(player.spec.make.toUpperCase()+'   '+player.spec.chassis,w-155,h-24)
    const mapLabel=r?'STAGE MAP':pad?'VIEW   /   MAP':'M   /   MAP'
    c.fillText(game.forecast.orbit?game.forecast.timeOfDay+'     ·     '+mapLabel:mapLabel,148,h-24)
    }
    c.textAlign='center';c.fillStyle=white
    const mid=w*.5
    if(game.marker){
      const a=game.marker,model=game.model
      c.save();c.translate(mid,h-24)
      c.fillStyle='rgba(5,17,26,.85)';c.fillRect(-239,-14,478,28)
      c.textAlign='center';c.font='bold 12px '+sans
      c.fillStyle=player.handling?aqua:amber
      const keys=pad?'LS  RETRY      LB + Y  SWAP      LB + VIEW  CLEAR':'R  RETRY      V  SWAP      K  CLEAR'
      c.fillText(model+'   /   CORNER   '+a.speed+' KM/H      '+keys,0,1,453)
      c.restore()
    }else if(game.lab&&!game.lesson&&player.handling){
      c.save();c.translate(mid,h-24)
      c.fillStyle='rgba(5,17,26,.78)';c.fillRect(-126,-13,252,26)
      c.fillStyle=aqua;c.textAlign='center';c.font='italic 900 13px '+digits
      c.fillText(game.model+'   /   EXPERIMENTAL       '+(pad?'LB + Y':'V')+'   SWAP',0,1,233)
      c.restore()
    }
    if(game.settings.telemetry)diagnostic(c,player,w-276,Math.max(194,h*.477-106))
    if(!r)this.records(game,w,cockpit)
    if(ghost&&r&&r.elapsed>1.5){
      const prev=r.splits.length-1
      const split=prev>=0&&r.elapsed-r.splits[prev]<2.51&&ghost.best.splits[prev]!==undefined
      const diff=split?r.splits[prev]-ghost.best.splits[prev]:ghost.gap
      c.save();c.translate(w-(cockpit?149:51),cockpit?82:166)
      c.fillStyle='rgba(5,16,23,.736)'
      c.fillRect(-195,-14,195,30)
      c.fillStyle=diff<0?aqua:amber
      c.textAlign='right';c.font='italic 900 18px '+digits
      c.fillText((diff<0?'−':'+')+Math.abs(diff).toFixed(2)+' s',-11,2)
      c.textAlign='left';c.font='bold 11px '+sans;c.fillStyle=white
      c.fillText(split?'SPLIT VS BEST':'VS BEST   /   '+ghost.car.spec.chassis,-184,2,102)
      c.restore()
    }
    const near=game.challenger
    if(!r&&inMeet(player.x,player.z)&&player.y<15&&player.speed<5.4){
      const canRace=near&&(!pad||player.speed<1.5)
      c.fillStyle='rgba(12,24,31,.82)'
      c.fillRect(mid-191,h-77,382,43)
      c.fillStyle=canRace?amber:white;c.font='italic 800 15px '+digits
      const prompt=canRace?(pad?'A':'E')+'    /    CHALLENGE '+members[near.id].name.toUpperCase()+'    /    '+near.car.chassis:
        near?'STOP TO CHALLENGE '+members[near.id].name.toUpperCase():'MIO   /   PULL UP BY A DISPLAY CAR TO RACE'
      c.fillText(prompt,mid,h-55,353)
    }else if(!r&&inStation(player.x,player.z)&&player.speed<2.78){
      c.fillStyle='rgba(12,24,31,.8)';c.fillRect(mid-141,h-72,282,38)
      c.fillStyle=amber;c.font='italic 800 14px '+digits
      c.fillText((pad?'Y':'G')+'    /    OPEN GARAGE',mid,h-52)
    }else if(!r && seconds<11 && !cockpit){
      c.fillStyle='rgba(12,24,31,.66)';c.fillRect(mid-213,h-72,426,38)
      c.fillStyle=white;c.font='700 13px '+sans
      c.fillText(pad?'RT   Accelerate       LT   Brake       X   Handbrake':'WASD   Drive      SPACE   Handbrake      E   Events',mid,h-52)
    }
    if(game.lesson&&game.toastTime<=0)this.pull(game,mid,h,pad)
    if(game.toastTime>0){
      c.fillStyle=white;c.font='italic 800 21px '+sans;c.fillText(game.alert,mid,h-102)
    }
    const drift=game.points
    if(drift.combo>=1){
      c.fillStyle=amber;c.font='italic 900 39px '+digits
      c.fillText(Math.floor(drift.combo).toLocaleString()+'   ×'+drift.chain,mid,76)
      c.font='italic 800 14px '+sans;c.fillStyle=white
      c.fillText('DRIFT     '+Math.round(Math.abs(player.slip)*57.295)+'°',mid,106)
      c.fillStyle=amber;c.fillRect(mid-72,123,144*clamp(drift.grace),3)
    }else if(drift.total>0&&!r){
      c.font='italic 900 20px '+digits;c.fillStyle=amber;c.fillText('DRIFT   '+drift.total.toLocaleString(),mid,65)
    }
    if(r){
      if(r.elapsed<.716){
        c.fillStyle=r.elapsed>0?amber:white;c.font='italic 1000 115px '+digits
        c.fillText(r.elapsed>=0?'GO':String(Math.min(3,Math.ceil(-r.elapsed))),mid,h*.335)
      }else if(r.wrongWay){
        c.fillStyle=amber;c.font='italic 900 26px '+digits;c.fillText(r.offRoute>.4?'RETURN TO THE ROUTE':'WRONG WAY',mid,h*.229)
      }
    }
    c.restore()
  }
}
