import {HandlingTrace} from './handlingTrace'
import {Vehicle,stepTime,type Input} from './dynamics'
import {distance,smooth} from './math'
import type {Handling} from './handling'
import {rollingStart,type Lesson} from './school'
import {Recording,Replay} from './replay'
import type {Race} from './race'
import type {Forecast} from './weather'
import type {Practice} from './cones'

const degrees=180/Math.PI
export const rollingDelay=.55
export const guides=['Other car','Instructor','Hidden']

class Stats {
  peak=0
  sideways=0
  yaw=0
  speed=0
  entry=0
  get retained(){return this.entry?100*this.speed/this.entry:0}
  contact=false
  constructor(readonly name:string){}
  observe(car:Vehicle){
    this.peak=Math.max(this.peak,Math.abs(car.slip)*degrees)
    if(car.isDrifting)this.sideways+=stepTime
    this.yaw=Math.max(this.yaw,Math.abs(car.yaw)*degrees)
    this.speed=car.kmh
    if(!this.entry)this.entry=car.kmh
  }
}

// Each side gets its own wheels, springs, wall solver and race bookkeeping.
// Only the driver's processed controls and the weather are shared. The
// second vehicle is never put in the player's collision list or saved.
export class Comparison {
  readonly car:Vehicle
  readonly race:Race
  readonly take:Recording
  readonly driving:Stats
  readonly other:Stats
  readonly trace:HandlingTrace
  readonly inputs:Input[]=[]
  elapsed=0
  opacity=0
  stopped=false
  constructor(lesson:Lesson,source:Vehicle,wet:number,other:Handling|undefined,delta=0,readonly baseline?:Handling){
    const v=this.car=new Vehicle(source.spec)
    v.handling=other
    const {setup,manual,launch,assist,oilC,waterC,odometer,fuel,windowTravel}=source
    Object.assign(v,{setup:{...setup},manual,launch,assist,oilC,waterC,odometer,fuel,windowTravel})
    this.race=rollingStart(lesson,v,wet,rollingDelay,delta)
    this.take=new Recording(this.race)
    this.driving=new Stats(source.handling?.name??'A')
    this.other=new Stats(other?.name??'A')
    this.trace=new HandlingTrace(lesson.id,this.driving.name,this.rows[1].name,source,baseline?.name)
  }
  get rows(){return this.driving.name===(this.baseline?.name??'A')?[this.driving,this.other]:[this.other,this.driving]}
  tick(r:Race,input:Input,weather:Forecast,clock:number,lights:number,practice:Practice){
    const v=this.car
    v.assist=r.car.assist;v.launch=r.car.launch;v.manual=r.car.manual
    v.windowTravel=r.car.windowTravel;v.windowRate=r.car.windowRate
    if(!this.race.outcome){
      this.race.tick(input,weather.current.wet)
      if(r.outcome)this.take.nextCut=true
      this.take.capture(weather,clock,lights,practice)
    }
    if(r.elapsed<0)return
    this.inputs.push({...input})
    if(!this.stopped){
      this.driving.contact=r.car.touchedWall||r.car.impact>0
      this.other.contact=v.touchedWall||v.impact>0
      // Exclude the wall impulse from the steering and yaw figures on
      // both sides. End the common interval on the last clean step.
      this.stopped=this.driving.contact||this.other.contact
      this.trace.capture(r.elapsed,weather.current.wet,input,r.car,v,!this.stopped)
      if(!this.stopped){
        this.elapsed=r.elapsed
        this.driving.observe(r.car);this.other.observe(v)
        this.stopped=!!(r.outcome||this.race.outcome)
      }
    }
    const gap=distance(v,r.car)
    this.opacity=this.race.outcome?0:.5*smooth(.52,2.67,gap)*(1-smooth(41,75,gap))
  }
  swapReplay(view:Replay,driven:Recording){
    const target=view.take===driven?this.take:driven
    if(!target.frames.length)return view
    const next=new Replay(target)
    next.view=view.view;next.rate=view.rate;next.hide=view.hide
    next.seek(view.time)
    next.paused=view.paused||next.ended
    return next
  }
  command(t:Replay){
    const i=Math.min(this.inputs.length-1,Math.max(0,Math.round(t.cursor/stepTime)))
    return this.inputs[i]
  }
}
