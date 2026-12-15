import {Vehicle} from '../sim/dynamics'
import {cars} from '../sim/cars'
import {entrySpeed,lessons} from '../sim/school'
import {Forecast,forecasts} from '../sim/weather'
import {editions} from '../sim/candidate'
import {assists,type Session} from '../sim/session'
import {nameOfSetup,preset,presets} from '../sim/setup'
import {wrap} from '../sim/math'
import {icon} from './art'
import './handlingLab.css'

const speeds=[-15,-10,-5,0,5,10,15]
const entries=['Car','Hairpin','Entry speed','Weather','Steering assist','Gearbox','Test tune','B version','Compare with']
const references=[undefined,...editions]

// Changes stay local until Drive. Previewing a different car must not
// affect the open race, its pair of replays, or the garage settings.
export class HandlingLab {
  static count=entries.length
  car:number
  bend:number
  pace:number
  weather:number
  assist:number
  manual:boolean
  alternate:boolean
  tune:number
  version:number
  against:number
  preview:Vehicle
  sky=new Forecast()
  constructor(private session:Session,last:number){
    const p=session.settings
    this.car=p.car;this.bend=session.lesson?.lesson.id??last
    this.pace=speeds.indexOf(session.entryDelta)
    this.weather=p.forecast;this.assist=p.steering;this.manual=p.manual
    this.version=editions.indexOf(session.experiment)
    this.tune=session.testSetup
    this.against=references.indexOf(session.comparison?.baseline)
    this.alternate=session.player.handling!==session.comparison?.baseline
    this.preview=new Vehicle(cars[this.car])
    this.sky.start=p.dayStart
    this.place()
  }
  // A comparison link prepares a draft. Back cancels it before any
  // game or garage settings change. The last model is on the Drive button.
  fromLink(hash:string){
    const parts=/^#test=([A-Z0-9]+),([12]),(A|B\d\d),(A|B\d\d)$/.exec(hash)
    if(!parts)return false
    const [,chassis,weather,first,second]=parts
    const car=cars.findIndex(c=>c.chassis===chassis)
    const other=second==='A'?first:second
    const version=editions.findIndex(p=>p.name===other)
    const against=references.findIndex(p=>(p?.name??'A')===(second==='A'?'A':first))
    if(car<0||first===second||version<0||against<0)return false
    this.version=version;this.against=against;this.alternate=second!=='A'
    this.car=car;this.bend=0;this.pace=speeds.indexOf(0);this.weather=Number(weather)
    this.assist=2;this.manual=false
    this.tune=nameOfSetup(cars[car],this.session.settings.setups[car])===presets[0]?-1:0
    this.place()
    return true
  }
  private place(){
    const l=lessons[this.bend]
    this.sky.select(this.weather,true)
    const v=this.preview
    v.spec=cars[this.car]
    v.setup=this.tune<0?{...this.session.settings.setups[this.car]}:preset(v.spec,this.tune)
    v.place(l.spec.route.at(l.runIn+19.53,-l.bend.side*.77))
  }
  adjust(i:number,by:number){
    if(i===0)this.car=wrap(this.car+by,cars.length)
    if(i===1)this.bend=wrap(this.bend+by,lessons.length)
    if(i===2)this.pace=wrap(this.pace+by,speeds.length)
    if(i===3)this.weather=wrap(this.weather+by,forecasts.length)
    if(i===4)this.assist=wrap(this.assist+by,assists.length)
    if(i===5)this.manual=!this.manual
    if(i===6){
      // The garage selection can be custom. Skip any identical preset,
      // keeping a single way back to the driver's saved configuration.
      const saved=nameOfSetup(cars[this.car],this.session.settings.setups[this.car])
      do this.tune=wrap(this.tune+1+by,presets.length+1)-1
      while(presets[this.tune]===saved)
    }
    if(i===7){
      do this.version=wrap(this.version+by,editions.length)
      while(this.version+1===this.against)
    }
    if(i===8){
      do this.against=wrap(this.against+by,references.length)
      while(this.against===this.version+1)
    }
    if(i<4||i===6)this.place()
  }
  start(){
    const g=this.session,p=g.settings
    const same=g.lesson?.lesson.id===this.bend&&p.car===this.car&&g.entryDelta===speeds[this.pace]&&
      p.forecast===this.weather&&p.steering===this.assist&&p.manual===this.manual&&g.testSetup===this.tune
    if(!same&&g.race)g.quitRace()
    const baseline=references[this.against]
    g.experiment=editions[this.version]
    g.player.handling=this.alternate?g.experiment:baseline
    // A version change alone must not advance the start clock, tire
    // state, fuel or weather. Reuse the existing corner snapshot.
    if(same){g.startLesson(this.bend,true,true,0,-1,baseline??null);return}
    g.settings.manual=this.manual;g.settings.steering=this.assist
    g.changeCar(this.car)
    g.condition(this.weather,true)
    g.startLesson(this.bend,false,true,speeds[this.pace],this.tune,baseline??null)
  }
  html(index:number,pad:boolean){
    const v=this.preview,c=v.spec,l=lessons[this.bend],b=l.bend
    const delta=speeds[this.pace],entry=entrySpeed(l,v,this.sky.current.wet,delta)
    const version=editions[this.version].name
    const baseline=references[this.against]?.name
    const drive=this.alternate?version+' / Experimental':baseline?baseline+' / Reference':'A / Original'
    const rows=[c.make+' '+c.chassis,'0'+(this.bend+1)+' · '+l.spec.title,
      Math.round(entry*3.6)+' km/h'+(delta===0?' · Auto':''),forecasts[this.weather],assists[this.assist],this.manual?'Manual':'Automatic',
      this.tune<0?'Garage · '+nameOfSetup(c,v.setup):presets[this.tune]+' · Test only',version,baseline??'A · Original']
    return `<div class="shelf">
      <div class="eyebrow">Nanase Pass &nbsp; / &nbsp; ${baseline??'A'} vs ${version}</div>
      <h1>Handling test</h1>
      <div class="entries">${entries.map((label,i)=>`<button class="entry ${i===index?'current':''}" data-idx="${i}">
        ${label}<strong><i data-decrease>‹</i>${rows[i]}<i>›</i></strong>
      </button>`).join('')}</div>
      <button class="cta ${this.alternate?'alternate':''}" data-act="start">Drive ${drive} ${icon('arrow')}</button>
      <p>Both cars follow your inputs. Press <kbd>${pad?'Y':'V'}</kbd> on the road to restart with the other model or <kbd>${pad?'LS':'R'}</kbd> to retry.</p>
      </div><div class="location">${c.model}<i></i>${nameOfSetup(c,v.setup)}<i></i>${c.awd?'AWD':'RWD'}</div>
      <div class="lab-corner"><strong>${b.side===1?'Right':'Left'} hairpin</strong><span>${b.radius} m radius &nbsp; / &nbsp; ${Math.round(l.runIn)} m approach</span></div>`
  }
}
