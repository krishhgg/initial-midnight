import candidate from './candidate'
import {markCorner} from './marker'
import {Comparison,guides,rollingDelay} from './comparison'
import {TireState,type Handling} from './handling'
import {washPanels} from './deposits'
import { Traffic } from './traffic'
import {Attempt,demonstration,lessons,loadSchool,rollingStart,type Demo,type SchoolMark} from './school'
import {RoadBook,readMarks,type Mark} from './records'
import { Recording, Replay } from './replay'
import { Ghost } from './ghost'
import { Practice } from './cones'
import { surfaceAt } from './yard'
import { inStation,station,underCanopy } from './station'
import { Navigation, type Waypoint } from './navigation'
import { cars } from './cars'
import {calibration,type Calibration} from './calibration'
import {factory,driftAssist,validSetup,preset,type Setup} from './setup'
import { type Input, Vehicle, stepTime } from './dynamics'
import {inMill,timber} from './timber'
import {parkingRoad,rooftopPoint} from './parking-road'
import {floorSign} from './parking'
import {lookout,onLookout} from './lookout'
import {shoppingStreets} from './shin'
import { exhibit,members } from './meet'
import { clubRace,events, Drift, Race, resolveWalls, eventAtLevel, rivalPaces } from './race'
import { arcade, streets, coast, gorge, main, pass, ridge, karasu, momiji, apron, kogane, inaho, yunoki, hakuro, tsukimi, unkai, iroha,shiosai,kiri,harumi,nanko,umekita,minato,nanase,sakae,kozue,aisles,helix,shin,azami,katsura,tsubaki } from './roads'
import { Forecast, forecasts } from './weather'
import { startMinute, dayLength, averageWetness } from './day'
import { clamp, wrap } from './math'
import {windowStops,windGlass} from './windows'
export type Screen='lab'|'home'|'drive'|'pause'|'garage'|'events'|'map'|'settings'|'controls'|'results'|'photo'|'replay'|'records'|'school'
export const spawnSites: (Waypoint&{kanji:string})[]=[
  {name:'Summit shrine',kanji:'重峠',road:pass,s:54},
  {name:'Cedar hairpins',kanji:'杉林',road:pass,s:778},
  {name:'Shiro falls',kanji:'白滝',road:gorge,s:128},
  {name:'Market street',kanji:'水野町',road:main,s:243},
  {name:'Lake Aoi',kanji:'青湖',road:coast,s:568},
  {name:'Hibari ridge',kanji:'雲雀尾根',road:ridge,s:810},
  {name:'Karasu pass',kanji:'烏峠',road:karasu,s:342},
  {name:'Momiji pagoda',kanji:'五重塔',road:momiji,s:1808},
  {name:'Drift yard',kanji:'練習場',road:apron,s:53},
  {name:'Kogane pass',kanji:'黄金峠',road:kogane,s:786},
  {name:'Inaho terraces',kanji:'稲穂棚田',road:inaho,s:719},
  {name:'Yunoki onsen',kanji:'湯ノ木温泉',road:yunoki,s:1063},
  {name:'Sora Motors',kanji:'空給油所',road:main,s:station.s,offset:station.z-540},
  {name:'Mizuno Ginza',kanji:'水野銀座',road:arcade,s:17},
  {name:'Aoi Lakeside Park',kanji:'青湖遊園地',road:streets[1],s:214},
  {name:'Cherry bends',kanji:'桜坂',road:ridge,s:1436},
  {name:'Hakuro observatory',kanji:'白鷺天文台',road:hakuro,s:hakuro.length-36},
  {name:'Tsukimi pass',kanji:'月見峠',road:tsukimi,s:1575},
  {name:'Unkai bridge',kanji:'雲海大橋',road:unkai,s:437},
  {name:'Iroha switchbacks',kanji:'いろは坂',road:iroha,s:641},
  {name:'Hakuro skyline',kanji:'白鷺山',road:hakuro,s:3920},
  {name:'Shiosai bridge',kanji:'潮騒大橋',road:shiosai,s:shiosai.project(2384,225).s,offset:-5.694},
  {name:'Minato tunnel',kanji:'みなとトンネル',road:shiosai,s:shiosai.project(2031,-1743).s,offset:-2.27},
  {name:'Kiri pass',kanji:'霧峠',road:kiri,s:295},
  {name:'Harumi Boulevard',kanji:'晴海通り',road:harumi,s:148},
  {name:'Nanko quay',kanji:'南港埠頭',road:nanko,s:1636},
  {name:'Umekita',kanji:'梅北',road:umekita,s:119},
  {name:'Hikari Park',kanji:'光公園',road:nanko,s:nanko.project(1724,-44).s},
  {name:'Minato street',kanji:'みなと通り',road:minato[0],s:82},
  {name:'Nanase pass',kanji:'七瀬峠',road:nanase,s:32},
  {name:'Sakae hill',kanji:'栄坂',road:sakae,s:261},
  {name:'Kozue street',kanji:'梢通り',road:kozue,s:173},
  {name:'Mio car meet',kanji:'澪駐車場',road:aisles[4],s:38,offset:0},
  {name:'Mio junction',kanji:'澪ジャンクション',road:helix,s:641,offset:-2.697},
  ...[7,4,3,2].map((i,j)=>({...shoppingStreets[i],road:shin[i],s:[62,41,162,321][j],offset:-1.643})),
  {name:'Hoshino Timber',kanji:'星野製材所',road:nanase,s:timber.s,offset:-22.19},
  {name:'Azami skyline',kanji:'薊山',road:azami,s:51},
  {name:'Katsura summit',kanji:'桂峠',road:katsura,s:32},
  {name:'Four hairpins',kanji:'四連カーブ',road:katsura,s:2572},
  {name:'Sayo tea fields',kanji:'佐用茶畑',road:katsura,s:6992},
  {name:'Tsubaki cove',kanji:'椿浦',road:tsubaki,s:865},
  {name:'Tsubaki lookout',kanji:'椿浦展望台',road:lookout,s:43,offset:0,direction:-1},
  {name:'Nanko rooftop',kanji:'南港屋上',road:parkingRoad,s:rooftopPoint,offset:0,direction:-1},
]
export function landmark(v:Vehicle){
  const hit=v.road
  if(inStation(v.x,v.z))return spawnSites[12]
  if(inMill(v.x,v.z))return spawnSites[38]
  if(onLookout(v.x,v.z))return spawnSites[44]
  if(!hit)return
  const {road,s}=hit
  if(road===parkingRoad)return {...spawnSites[45],name:'Nanko parking   /   '+floorSign(s),kanji:'南港立体駐車場'}
  if(road===streets[1]&&s>199||road===coast&&Math.abs(s-1120)<94)return spawnSites[14]
  if(road===shiosai&&hit.x>2311&&hit.z<233&&hit.z> -1060)return spawnSites[21]
  if(road===shiosai&&hit.z< -1722&&hit.x<2021&&hit.x>1430)return spawnSites[22]
  if(road===nanko&&Math.abs(hit.x-1724)<15&&Math.abs(hit.z+74)<116)return spawnSites[27]
  if(road===minato[0]||road===minato[1])return spawnSites[28]
  if(road===nanase)return spawnSites[29]
  if(road===azami)return spawnSites[39]
  if(road===katsura)return s<332?spawnSites[40]:s>2512&&s<3612?spawnSites[41]:s>6384?spawnSites[42]:undefined
  if(road===tsubaki)return spawnSites[43]
  if(road.kind==='meet')return spawnSites[32]
  if(road===helix)return spawnSites[33]
  if(road.kind==='shin')return shoppingStreets[shin.indexOf(road)]
  if(road===sakae)return spawnSites[30]
  if(road===kozue)return spawnSites[31]
  if(road===harumi)return spawnSites[24]
  if(road===umekita)return spawnSites[26]
  if(road===nanko)return spawnSites[25]
  if(road===kiri)return spawnSites[23]
  if(road===main)return spawnSites[3]
  if(road===arcade&&s<453||road===streets[1]&&s<=199)return spawnSites[13]
  if(road===ridge&&s>1366&&s<1818)return spawnSites[15]
  if(road===hakuro&&s>hakuro.length-128||road===tsukimi&&s<156)return spawnSites[16]
  if(road===iroha&&s>433&&s<1177)return spawnSites[19]
}
export const paintOptions=['#f4f2ee','#e33128','#fac82c','#2560a1','#275449','#373946','#b6b9bd','#a8653d']
const shades=cars.map(car=>[car.paint,...paintOptions])
const customs=shades.map((s,i)=>[...s,members[i].paint])
export function palette(car:number,p:Settings){
  return p.victories[clubRace(car)]?customs[car]:shades[car]
}
export const difficulty=['Club','Sport','Expert']
export const detail=['Performance','Balanced','High']
export const assists=['Off','Sport','Full','Drift']
export interface Settings {
  school:SchoolMark[],teacher:boolean
  windows:number,input:Calibration,marks:Mark[],odometer:number[],tank:number[],setups:Setup[],
  car:number,colors:number[],audio:number,graphics:number,steering:number,difficulty:number,camera:number,
  forecast:number,dayStart:number,traffic:number,records:number[],victories:boolean[],bestDrift:number,muted:boolean,manual:boolean,launch:boolean,ghost:boolean,telemetry:boolean,
}
const storage='kasane.handling.1'
export function prefs():Settings{
  const p:Settings={school:loadSchool([]),teacher:true,windows:0,input:calibration(),marks:readMarks(null),setups:cars.map(factory),odometer:cars.map(()=>0),tank:cars.map(()=>1),car:0,colors:cars.map(()=>0),audio:6,graphics:1,steering:2,difficulty:0,camera:0,forecast:0,dayStart:startMinute,traffic:1,records:[],victories:[],bestDrift:0,muted:false,manual:false,launch:true,ghost:true,telemetry:false}
  try{
    const data=JSON.parse(localStorage.getItem(storage)||'{}')
    for(const k of ['car','audio','graphics','steering','difficulty','camera','forecast','dayStart','traffic','windows','bestDrift'] as const){
      if(Number.isInteger(data[k])&&data[k]>=0)p[k]=data[k]
    }
    p.dayStart%=dayLength
    p.windows%=windowStops.length
    p.traffic%=3;p.car%=cars.length;p.forecast%=forecasts.length;p.camera%=4;p.graphics%=3;p.steering%=assists.length;p.difficulty%=3;p.audio=clamp(p.audio,0,10)
    p.muted=data.muted===true
    p.manual=data.manual===true
    p.launch=data.launch!==false
    p.ghost=data.ghost!==false
    p.telemetry=data.telemetry===true
    p.input=calibration(data.input)
    p.setups=cars.map((c,i)=>validSetup(c,data.setups?.[i]))
    p.records=events.map((_,i)=>Number.isFinite(data.records?.[i])?data.records[i]:0)
    p.victories=events.map((_,i)=>data.victories?.[i]===true)
    p.colors=p.colors.map((_,i)=>Number.isInteger(data.colors?.[i])?wrap(data.colors[i],palette(i,p).length):0)
    p.marks=readMarks(data.marks)
    p.school=loadSchool(data.school)
    p.teacher=data.teacher!==false
    p.odometer=p.odometer.map((_,i)=>Number.isFinite(data.odometer?.[i])?clamp(data.odometer[i],0,1e11):0)
    p.tank=p.tank.map((_,i)=>Number.isFinite(data.tank?.[i])?clamp(data.tank[i],.048,1):1)
  }catch{}
  return p
}
export class Session {
  settings=prefs()
  book=new RoadBook(this.settings.marks)
  screen:Screen='home'
  parent:Screen='home'
  location=0
  lastPin?:Waypoint
  event=0
  player=new Vehicle(cars[this.settings.car])
  forecast=new Forecast()
  traffic=new Traffic()
  practice=new Practice()
  navigation?:Navigation
  drift=new Drift()
  race?:Race
  recording?:Recording
  replay?:Replay
  ghost?:Ghost
  lesson?:Attempt
  demo?:Demo
  comparison?:Comparison
  experiment=candidate
  // Set by a #lab or #test link. Normal play hides the handling test tools.
  lab=false
  marker?:ReturnType<typeof markCorner>
  guideMode=1
  get reference(){
    if(!this.lesson)return this.settings.ghost?this.ghost:undefined
    return this.guideMode===0?this.comparison:this.guideMode===1&&this.settings.teacher?this.lesson.guide:undefined
  }
  cycleReference(){
    this.guideMode=wrap(this.guideMode+1,guides.length)
    if(this.guideMode===1&&!this.settings.teacher)this.guideMode=2
  }
  shift(delta:number){
    this.comparison?.car.changeGear(delta)
    return this.player.changeGear(delta)
  }
  get entryDelta(){return this.lesson?this.seed?.delta??0:0}
  get testSetup(){return this.lesson?this.seed?.preset??-1:-1}
  private seed?:{id:number,delta:number,preset:number,weather:Forecast,headlights:number,oilC:number,waterC:number,fuel:number,odometer:number,worldTime:number}
  get model(){return this.player.handling?.name??'A'}
  get modelName(){
    if(!this.player.handling)return 'Original'
    return this.player.handling===this.comparison?.baseline?'Reference':'Experimental'
  }
  get swapTarget(){
    return this.comparison?this.comparison.car.handling:this.player.handling?undefined:this.experiment
  }
  get lessonTime(){return this.lesson&&this.race&&this.seed?this.seed.worldTime+this.race.elapsed+rollingDelay:undefined}
  worldTime=0
  time=0
  newBest=false
  headlights=0
  alert=''
  toastTime=0
  resetCamera=true
  private lastSave=0
  constructor(){
    this.restoreInstruments()
    this.warp(0)
    this.forecast.start=this.settings.dayStart
    this.forecast.select(this.settings.forecast,true)
    this.tune()
  }
  tune(test=this.testSetup){
    this.marker=undefined
    this.player.setup=test<0?this.settings.setups[this.settings.car]:preset(this.player.spec,test)
    this.player.assist=[0,.57,1,driftAssist][this.settings.steering]
    this.player.manual=this.settings.manual
    this.player.launch=this.settings.launch&&this.settings.steering!==3
  }
  private restoreInstruments(){
    const {car,odometer,tank}=this.settings
    this.player.windowTravel=windowStops[this.settings.windows].drop
    this.player.windowRate=0
    this.player.odometer=odometer[car]
    this.player.fuel=tank[car]
    this.player.deposits.fill(0)
    this.player.waterC=76;this.player.oilC=71
  }
  private updateInstruments(){
    const {car,odometer,tank}=this.settings
    odometer[car]=this.player.odometer
    tank[car]=this.player.fuel
  }
  save(){
    this.updateInstruments()
    this.lastSave=this.time
    try{localStorage.setItem(storage,JSON.stringify(this.settings))}catch{}
  }
  get points(){return this.race?.drift??this.drift}
  get playing(){return this.screen==='drive'}
  get color(){return this.paint(this.settings.car)}
  paint(car:number){return palette(car,this.settings)[this.settings.colors[car]]??cars[car].paint}
  get challenger(){
    const {x,z,y,speed}=this.player
    if(!this.race&&speed<3.5)return exhibit(x,z,y)
  }
  toast(message:string,seconds=2){this.alert=message;this.toastTime=seconds}
  warp(id:number,dest:Waypoint=spawnSites[id]){
    this.marker=undefined
    this.leaveLesson()
    this.book.clear()
    this.ghost=this.recording=this.replay=undefined
    this.practice.reset()
    this.race=undefined;this.navigation=undefined;this.drift=new Drift();this.location=id
    this.lastPin=dest===spawnSites[id]?undefined:dest
    const pos=dest.road.at(dest.s,dest.offset??-1.67)
    if(dest.direction===-1){
      pos.a=pos.a<0?pos.a+Math.PI:pos.a-Math.PI
      pos.slope*=-1;pos.bend*=-1;pos.bank*=-1
    }
    this.player.place(pos)
    this.traffic.reset(this.player,this.settings.traffic)
    this.resetCamera=true
  }
  navigate(target:Waypoint){
    this.marker=undefined
    const nav=new Navigation(target,this.player)
    if(nav.remaining<14){
      this.navigation=undefined
      this.toast('You are at '+target.name)
      return
    }
    this.navigation=nav
    this.toast('Route to '+target.name)
  }
  changeCar(id:number){
    this.marker=undefined
    this.updateInstruments()
    const changed=id!==this.settings.car
    this.settings.car=id
    this.player.spec=cars[id]
    if(changed)this.restoreInstruments()
    this.reset()
    this.tune();this.save()
  }
  toggleMarker(axis=0){
    if(!this.playing||this.race)return
    this.marker=this.marker?undefined:markCorner(this,axis)
    this.toast(this.marker?'Corner saved at '+this.marker.speed+' km/h':'Corner cleared')
  }
  reset(){
    if(this.marker){
      this.marker.restore()
      this.updateInstruments()
      this.toast(this.model+'   /   Same corner',.89)
      return
    }
    if(this.lesson){
      this.startLesson(this.lesson.lesson.id,true)
      return
    }
    this.book.clear()
    this.practice.reset()
    if(this.recording)this.recording.nextCut=true
    if(this.race)this.race.restore()
    else{
      const pos=surfaceAt(this.player.x,this.player.z,this.player.y)
      if(inStation(this.player.x,this.player.z)){
        this.player.place(main.at(station.s,station.z-540))
      }else if(inMill(this.player.x,this.player.z)){
        this.player.place(nanase.at(timber.s,-22.19))
      }else if(pos?.road===lookout){
        const q=lookout.at(35)
        q.a+=Math.PI
        this.player.place(q)
      }else if(pos?.road===apron){
        this.player.place(apron.at(51,-1.67))
      }else if(pos){
        const sign=Math.cos(pos.a-this.player.a)<0?-1:1
        const p=pos.road.at(pos.s,-1.42*sign)
        if(sign<0){p.a+=Math.PI;p.slope*=-1;p.bank*=-1}
        this.player.place(p)
      }else this.warp(this.location,this.lastPin)
      this.drift.step(this.player,0,false)
      this.traffic.reset(this.player,this.settings.traffic)
    }
    this.resetCamera=true
  }
  eventSpec(id:number){
    const f=this.forecast,l=this.settings.difficulty
    if(f.orbit&&events[id].mode==='clock'){
      const seconds=eventAtLevel(id,l,0).target
      return eventAtLevel(id,l,averageWetness(f.minutes,seconds))
    }
    return eventAtLevel(id,l,f.index===4?.45:f.current.wet)
  }
  begin(id:number){
    this.marker=undefined
    this.leaveLesson()
    this.book.clear()
    this.replay=undefined
    this.practice.reset()
    this.navigation=undefined
    this.event=id
    this.player.deposits.fill(0)
    this.race=new Race(this.eventSpec(id),this.player,rivalPaces[this.settings.difficulty])
    this.recording=new Recording(this.race)
    this.ghost=this.race.spec.mode==='clock'?Ghost.load(id,this.settings.records[id]):undefined
    this.resetCamera=true;this.screen='drive';this.newBest=false;this.toastTime=0
  }
  previewLesson(id:number,renew=false){
    if(renew||this.demo?.demo.race.spec.lesson!==id){
      this.demo=demonstration(lessons[id],this.forecast,this.worldTime,this.headlights)
    }
    if(!renew&&this.replay&&this.replay.take===this.demo.demo&&this.screen==='school')return
    const clip=this.replay=new Replay(this.demo.demo)
    clip.rate=0
    clip.seek(Math.min(clip.duration*.47,4.571))
    this.resetCamera=true
  }
  showLesson(id:number){
    this.previewLesson(id)
    this.replay=new Replay(this.demo!.demo)
    this.replay.view=2
    this.replay.rate=1
    this.resetCamera=true
    this.screen='replay'
  }
  switchModel(){
    const v=this.player
    v.handling=this.swapTarget
    if(this.lesson||this.marker)this.reset()
    else{
      v.response=Object.assign(new TireState(),{ax:v.ax,ay:v.ay,roll:v.ay,brakeDive:v.ax,
        longitudinal:v.ax,lateral:v.ay})
      this.toast(this.model+'   /   '+this.modelName+' handling')
    }
  }
  private leaveLesson(){
    // A two-edition comparison is local to this test. In free roam,
    // return to comparing the car that left the hairpin with A.
    if(this.comparison?.baseline&&this.player.handling)this.experiment=this.player.handling
    if(this.testSetup>=0)this.player.setup=this.settings.setups[this.settings.car]
    this.comparison=this.lesson=this.demo=undefined
    this.seed=undefined
  }
  startLesson(id:number,quick=false,test=false,delta=0,setup=-1,base:Handling|null=this.comparison?.baseline??null){
    const lesson=lessons[id],v=this.player
    const repeat=quick&&this.lesson?.lesson===lesson&&this.seed?.id===id
    if(!repeat){
      this.guideMode=test?0:this.settings.teacher?1:2
      this.seed={id,delta,preset:setup,weather:Object.assign(new Forecast(),this.forecast),headlights:this.headlights,
        fuel:v.fuel,odometer:v.odometer,oilC:v.oilC,waterC:v.waterC,worldTime:this.worldTime}
    }
    const seed=this.seed!
    Object.assign(this.forecast,seed.weather)
    this.headlights=seed.headlights
    this.worldTime=seed.worldTime
    v.oilC=seed.oilC;v.waterC=seed.waterC;v.fuel=seed.fuel;v.odometer=seed.odometer
    v.deposits.fill(0);v.windowRate=0;v.windowTravel=windowStops[this.settings.windows].drop
    this.tune(seed.preset)
    const example=this.demo?.demo.race.spec.lesson===id?this.demo.demo:
      repeat?
        this.lesson!.guide.line.take:demonstration(lesson,this.forecast,this.worldTime,this.headlights).demo
    this.book.clear()
    this.demo=this.replay=this.ghost=this.navigation=undefined
    this.practice.reset()
    this.race=rollingStart(lesson,this.player,this.forecast.current.wet,rollingDelay,seed.delta)
    const baseline=base??undefined
    const other=v.handling===baseline?this.experiment:baseline
    const paired=test||this.lab||(repeat&&!!this.comparison)
    this.comparison=paired?new Comparison(lesson,v,this.forecast.current.wet,other,seed.delta,baseline):undefined
    this.lesson=new Attempt(lesson,example)
    this.recording=new Recording(this.race)
    this.resetCamera=true;this.screen='drive';this.newBest=false;this.toastTime=0
  }
  quitRace(){
    this.leaveLesson()
    this.ghost=this.recording=this.replay=undefined
    this.race=undefined;this.drift=new Drift();this.screen='drive'
    this.reset()
  }
  localTime(direction:number){
    const f=this.forecast
    if(!f.orbit||this.race||this.demo)return
    this.settings.dayStart=wrap(Math.round(f.minutes/15)*15+direction*15,dayLength)
    this.condition(f.index,true)
  }
  condition(i:number,instant=false){
    this.marker=undefined
    if(!this.playing)this.toastTime=0
    this.forecast.start=this.settings.dayStart
    this.forecast.select(i,instant)
    this.settings.forecast=this.forecast.index
    this.save()
  }
  tick(input:Input){
    if(!this.playing)return
    this.time+=stepTime
    this.toastTime=Math.max(0,this.toastTime-stepTime)
    windGlass(this.player,this.settings.windows,stepTime)
    this.forecast.step(stepTime)
    const wet=this.forecast.current.wet
    const r=this.race
    if(r){
      r.tick(input,wet)
      this.ghost?.advance(r)
      const attempt=this.lesson
      attempt?.sample(r,input,wet)
      this.comparison?.tick(r,input,this.forecast,this.lessonTime??this.worldTime,this.headlights,this.practice)
      if(r.outcome&&attempt){
        const id=attempt.lesson.id
        if(r.outcome==='won'&&r.drift.total>this.settings.school[id].points){
          this.newBest=true
          this.settings.school[id]={points:r.drift.total,angle:attempt.peak,model:this.settings.car}
        }
        this.screen='results';this.resetCamera=true;this.save()
      }else if(r.outcome){
        const old=this.settings.records[this.event]
        const drift=r.spec.mode==='drift'||!!r.tandem
        const score=r.tandem?.total??(drift?r.drift.total:r.elapsed)
        const finished=r.progress>=r.spec.route.length-1
        if(finished&&(!old|| (drift?score>old:score<old))){
          this.newBest=true
          this.settings.records[this.event]=score
        }
        if(r.outcome==='won')this.settings.victories[this.event]=true
        this.screen='results'
        this.resetCamera=true
        this.save()
      }
    }else{
      this.player.step(input,wet)
      resolveWalls(this.player)
      if(this.traffic.level!==this.settings.traffic){
        this.marker=undefined
        this.traffic.reset(this.player,this.settings.traffic)
      }
      this.traffic.tick(this.player,wet)
      if(this.navigation?.step(this.player,stepTime)){
        this.toast('Arrived at '+this.navigation.target.name,3)
        this.navigation=undefined
      }
      this.drift.step(this.player,stepTime)
      if(this.book.step(this.player))this.save()
      if(this.drift.total>this.settings.bestDrift){
        this.settings.bestDrift=this.drift.total
        if(this.time-this.lastSave>.5)this.save()
      }
      if(this.player.speed<.12&&underCanopy(this.player.x,this.player.z)){
        this.player.fuel=Math.min(1,this.player.fuel+stepTime*.149)
        washPanels(this.player.deposits,stepTime)
      }
    }
    this.updateInstruments()
    if(this.time-this.lastSave>=12)this.save()
    this.practice.step(this.player,stepTime)
    this.recording?.capture(this.forecast,this.lessonTime??this.worldTime,this.headlights,this.practice)
    if(this.newBest&&this.recording&&r?.outcome&&r.spec.mode==='clock')Ghost.save(this.event,this.recording)
  }
}
export const formatTime=(t:number)=>{
  const cs=Math.max(0,Math.round(t*100))
  return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0')
}
