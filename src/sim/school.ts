import {cars} from './cars'
import {Practice} from './cones'
import {Vehicle,stepTime,type Input} from './dynamics'
import {BendSheet,bendPoints,paceAt} from './hairpins'
import {clamp,distance,mix,smooth} from './math'
import {switchbacks} from './nanase'
import {Driver,Race,type EventSpec} from './race'
import {Recording,Replay} from './replay'
import {nanase,Route} from './roads'
import {preset,driftAssist} from './setup'
import {SlidePilot} from './slide'
import {Forecast} from './weather'

const titles=['Turn in','Change sides','Hold the slide','Look through','Tighten up','Long arc','Find the exit']
const hints=[
  'Let the car coast past the red bars. Turn in and tap the handbrake as the road bends.',
  'Start wide on the right. A short handbrake pull will bring the tail round to the right.',
  'Link short throttle inputs. Lift when the car runs wide and ease back on as it straightens.',
  'Look past the apex. Keep the front wheels pointed down the road as the rear slides.',
  'Use a shorter pull here. A long one will scrub off the speed you need on the way out.',
  'Keep some throttle through the long arc. Ease the steering as you cross the last lane marks.',
  'Unwind the wheel as the road opens. Leave the handbrake off and straighten up to bank the slide.'
]
export const lessons=switchbacks.map((bend,id)=>{
  const runIn=Math.min(46,Math.sqrt(bend.radius*9.4)*2.41)
  const from=bend.start-runIn,to=bend.end+27.31
  const route=new Route([[nanase,from,to]])
  const spec:EventSpec={mode:'drift',title:titles[id],detail:hints[id],lesson:id,route,target:bendPoints,opponent:5}
  return {id,bend,from,to,runIn,spec}
})
export type Lesson=typeof lessons[number]
export type SchoolMark={points:number,model:number,angle:number}
export function loadSchool(data:unknown):SchoolMark[]{
  return lessons.map(({id})=>{
    const v=Array.isArray(data)?data[id]:undefined
    if(!v||!Number.isInteger(v.points)||v.points<0||!cars[v.model]||!Number.isInteger(v.model)||!Number.isFinite(v.angle))return {points:0,angle:0,model:0}
    return {points:v.points,angle:clamp(v.angle,0,90),model:v.model}
  })
}

export function entrySpeed(lesson:Lesson,v:Vehicle,wet:number,delta=0){
  const {entry}=paceAt(lesson.bend,wet,v.spec.id==='s15')
  // Let the car coast down the run-in. The light 86 carries speed
  // downhill and the Silvia still has boost as the handbrake releases.
  const coast=v.spec.id==='ae86'?-.46:v.spec.id==='s15'?0:.22
  return entry+coast+delta/3.6
}

export function rollingStart(lesson:Lesson,v:Vehicle,wet:number,ready=1.91,delta=0){
  const {spec,bend}=lesson
  const r=new Race(spec,v)
  const speed=entrySpeed(lesson,v,wet,delta)
  v.place(spec.route.at(0,-bend.side*1.32),speed)
  // Initialise gear, wheel speeds and engine speed together. In particular
  // a manual car should not bounce off the limiter during the countdown.
  v.gear=2
  const rpm=speed*9.5493*v.setup.drive/v.spec.radius
  while(v.gear<v.spec.gears.length&&rpm*v.spec.gears[v.gear-1]>.788*v.spec.limit)v.gear++
  v.rpm=rpm*v.spec.gears[v.gear-1]
  v.boost=.36
  r.drift.bends=new BendSheet()
  r.elapsed=-ready
  return r
}

export type ControlSample={time:number,throttle:number,brake:number,steer:number,handbrake:number}
export function demonstration(lesson:Lesson,forecast:Forecast,start:number,lamps:number){
  const v=new Vehicle(cars[5])
  v.setup=preset(v.spec,1);v.assist=driftAssist
  const weather=Object.assign(new Forecast(),forecast)
  const r=rollingStart(lesson,v,weather.current.wet,0)
  const guide=new Driver(lesson.spec.route,v,.822)
  guide.specialist=new SlidePilot(v)
  const demo=new Recording(r)
  const cones=new Practice()
  const pedals:ControlSample[]=[]
  let impact=0,angle=0
  demo.capture(weather,start,lamps,cones)
  for(let i=0;i<120*26&&!r.outcome;i++){
    const wet=weather.current.wet
    const command=guide.think(wet)
    if(i%4===0)pedals.push({time:r.elapsed,...command})
    r.tick(command,wet)
    weather.step(stepTime)
    demo.capture(weather,start+r.elapsed,lamps,cones)
    impact=Math.max(impact,v.impact)
    angle=Math.max(angle,Math.abs(v.slip))
  }
  return {demo,pedals,angle,impact}
}

export type Demo=ReturnType<typeof demonstration>
export function lookAtDemo(ref:Demo,time:number){
  return ref.pedals[clamp(Math.round(time*30),0,ref.pedals.length-1)]
}
export function grade(points:number){
  return points>=1000?3:points>=400?2:points>=bendPoints?1:0
}

// AWD pulls the car back into line earlier. These times are coaching
// cues. Only the driver's controls apply and release the handbrake.
export const pullTime=(v:Vehicle)=>v.spec.awd?.45:.30

// Tie the guide to distance, a little way up the road. It can be followed
// even in a less powerful car and has no collision or aerodynamic effects.
export class Lead {
  line:Replay
  opacity=0
  get car(){return this.line.car}
  constructor(demo:Recording){this.line=new Replay(demo)}
  move(r:Race){
    const ahead=r.progress+clamp(r.car.speed*.637,7.9,11.8)
    const frames=this.line.take.frames
    let lo=0,hi=frames.length-1
    while(lo+1<hi){
      const k=(lo+hi)>>1
      if(frames[k].progress<ahead)lo=k
      else hi=k
    }
    const a=frames[lo],b=frames[hi]
    const t=clamp((ahead-a.progress)/Math.max(.001,b.progress-a.progress))
    this.line.seek(mix(a.time,b.time,t),false)
    this.opacity=.781*smooth(1.5,7.7,distance(r.car,this.car))*
      smooth(0,6,r.spec.route.length-ahead)*smooth(-1.79,-.539,r.elapsed)
  }
}
export class Attempt {
  guide:Lead
  peak=0
  duration=0
  firstPull=0
  pullAt?:number
  entry?:number
  off=0
  spin=0
  blocked=''
  lapse=0
  released=false
  afterPull=0
  constructor(readonly lesson:Lesson,ref:Recording){
    this.guide=new Lead(ref)
  }
  sample(r:Race,command:Input,wet:number){
    this.guide.move(r)
    if(r.elapsed<0)return
    const v=r.car
    const {bend,from}=this.lesson
    const lead=paceAt(bend,wet,v.spec.id==='s15').marker-r.progress-from
    const inside=r.progress+from>=bend.start-8&&r.progress+from<=bend.end+6
    if(command.handbrake>.3){
      if(this.pullAt===undefined)this.pullAt=lead
      if(!this.released)this.firstPull+=stepTime
    }else if(this.pullAt!==undefined)this.released=true
    if(this.released)this.afterPull+=stepTime
    if(lead<0&&this.entry===undefined)this.entry=v.kmh
    if(inside&&v.isDrifting){
      this.peak=Math.max(this.peak,Math.abs(v.slip)*180/Math.PI)
      this.duration+=stepTime
    }
    this.spin=Math.abs(v.slip)>1.19||v.u<-.25?this.spin+stepTime:0
    this.off=r.wrongWay||v.speed<1?this.off+stepTime:0
    if(!this.blocked){
      if(v.impact>2.1)this.blocked='Rail contact'
      else if(this.spin>.19||this.off>.81)this.blocked='Lost the line'
      else if(r.elapsed>32)this.blocked='Run stopped'
    }
    if(this.blocked){
      this.lapse+=stepTime
      if(this.lapse>.479||r.outcome)r.outcome='lost'
    }else if(r.outcome){
      r.drift.total=Math.round(r.drift.bends!.scores[this.lesson.id].score)
      r.outcome=r.drift.total>=bendPoints?'won':'lost'
    }
  }
  feedback(r:Race){
    const side=this.lesson.bend.side>0?'right':'left'
    if(this.blocked==='Rail contact'){
      if((this.pullAt??-8)<-6)return 'Try turning earlier. Pull the handbrake just past the last red bar.'
      return 'Try less throttle. Aim the front wheels down the exit before adding power.'
    }
    if(r.outcome==='won')return grade(r.drift.total)>=3?
      'Three stars. Try the same line in the full descent.':
      'You banked the slide. To score more, stay sideways longer before straightening the wheel.'
    if(this.firstPull>pullTime(r.car)+.172)return 'Release the handbrake sooner. A short tap lets the rear tires start rolling again.'
    if(this.blocked)return 'Ease off the throttle and steer against the slide before the car turns sideways.'
    if(this.pullAt!==undefined&&this.pullAt>8)return 'Wait for the road to bend. Pulling too early leaves less speed for the turn.'
    if(r.car.spec.awd&&this.firstPull<.356)return 'All-wheel drive brings the rear back into line quickly. Try holding the handbrake for just under half a second.'
    if(this.duration<.286)return 'Turn '+side+' and tap the handbrake. Release it as the rear starts to swing out.'
    return 'Hold a little throttle through the turn. Let go of the steering as the road straightens.'
  }
}
