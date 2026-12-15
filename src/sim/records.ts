import { cars } from './cars'
import { stepTime,type Vehicle } from './dynamics'
import { clamp } from './math'
import { type Waypoint } from './navigation'
import { Drift } from './race'
import { pass,ridge,coast,karasu,iroha,docks,hakuro,tsukimi,unkai,kogane,momiji,gorge,yunoki,main,inaho,arcade,shiosai,nanko,kiri,Route,type Road } from './roads'

export type RecordKind='speed'|'pace'|'angle'
export type Mark={value:number,car:number}
export type Section={
  name:string
  road:Road
  lo:number, hi:number, run:number
  kind:RecordKind
  targets:[number,number,number]
}
const section=(kind:RecordKind,name:string,road:Road,lo:number,hi:number,run:number,...targets:Section['targets']):Section=>
  ({kind,name,road,lo,hi,run,targets})
export const sections=[
  section('speed','Unkai span',unkai,971,971,640,125,162,190),
  section('speed','Tunnel exit',karasu,754,754,374,101,129,151),
  section('speed','Ferry lights',coast,1009,1009,411,112,143,167),
  section('speed','Ginza signs',arcade,528,528,421,98,131,166),
  section('speed','Shiro rapids',gorge,216,216,184,79,103,128),
  section('speed','Snow corridor',tsukimi,1132,1132,612,107,139,164),
  section('speed','Harvest road',inaho,842,842,303,77,103,127),
  section('pace','West portal',karasu,2650,3635,188,50,66,82),
  section('pace','Freight line',docks,88,608,61,52,68,82),
  section('pace','Upper ridge',ridge,197,1435,156,60,78,93),
  section('pace','Karst bends',tsukimi,4645,5755,180,63,79,95),
  section('pace','Market dash',main,69,948,42,91,119,144),
  section('pace','Hakuro skyline',hakuro,338,1537,280,64,82,97),
  section('pace','Old cedar road',pass,1196,2296,135,51,65,81),
  section('angle','Kasane hairpins',pass,385,977,183,165,461,870),
  section('angle','Three turns',iroha,492,971,175,120,278,495),
  section('angle','Maple run',momiji,2415,3129,224,200,490,925),
  section('angle','Kogane turns',kogane,2490,3190,168,175,450,795),
  section('angle','Lantern road',yunoki,1624,2323,151,223,504,970),
  section('angle','Petal trail',ridge,1580,2081,115,110,275,473),
  section('angle','High meadows',hakuro,2781,3685,146,245,618,1080),
  section('speed','Twin pylons',shiosai,1928,1928,1076,151,195,221),
  section('pace','Nanko quay',nanko,573,1601,259,86,116,135),
  section('angle','Kiri bends',kiri,178,1209,125,215,428,667),
]
export const labels={speed:'Speed check',pace:'Average speed',angle:'Drift sector'}
export const units={speed:'km/h',pace:'km/h',angle:'pts'}
export const formatMark=(s:Section,value:number)=>s.kind==='angle'?Math.round(value).toLocaleString():value.toFixed(1)
export const grade=(s:Section,value:number)=>s.targets.reduce((n,goal)=>n+Number(value>=goal),0)
export const routeFor=(s:Section,sign=1)=>{
  const a=sign>0?s.lo:s.hi,b=sign>0?s.hi:s.lo
  return new Route([[s.road,clamp(a-sign*s.run,24,s.road.length-24),b]])
}
export const startFor=(s:Section,sign=1):Waypoint=>{
  const r=routeFor(s,sign).parts[0]
  return {name:s.name,road:s.road,s:r.from,offset:sign*-1.698,direction:sign}
}
const records=new Map<Road,Section[]>()
for(const s of sections)records.set(s.road,[...(records.get(s.road)??[]),s])
export function readMarks(data:unknown):Mark[]{
  return sections.map((_,i)=>{
    const mark=Array.isArray(data)?data[i]:null
    if(mark&&Number.isFinite(mark.value)&&mark.value>0&&mark.value<1_000_000&&Number.isInteger(mark.car)&&cars[mark.car]){
      return {value:mark.value,car:mark.car}
    }
    return {value:0,car:0}
  })
}
export function stars(marks:Mark[]){
  return sections.reduce((sum,s,i)=>sum+grade(s,marks[i].value),0)
}
export type Approach={section:Section,sign:number,meters:number}
export type Attempt={section:Section,sign:number,time:number,distance:number,drift:Drift,waiting:number}
export type Receipt={section:Section,value:number,best:boolean,stars:number,time:number,cancelled:boolean}

export class RoadBook{
  active?:Attempt
  approaching?:Approach
  result?:Receipt
  previous?:{road:Road,s:number,x:number,z:number}
  constructor(readonly marks:Mark[]){}
  clear(){
    this.previous=this.active=this.approaching=this.result=undefined
  }
  get current(){
    const a=this.active
    if(!a)return 0
    return a.section.kind==='pace'?a.distance*3.6/Math.max(stepTime,a.time):a.drift.total+Math.round(a.drift.combo)
  }
  post(s:Section,score:number,v:Vehicle,cancelled=false){
    const value=s.kind==='angle'?Math.round(score):Math.round(score*10)/10
    const i=sections.indexOf(s)
    const best=!cancelled&&value>this.marks[i].value
    if(best)this.marks[i]={value,car:cars.indexOf(v.spec)}
    this.result={section:s,value,best,stars:grade(s,value),time:cancelled?2.24:4.6,cancelled}
    this.active=this.approaching=undefined
    return best
  }
  step(v:Vehicle,dt=stepTime){
    if(this.result&&(this.result.time-=dt)<=0)this.result=undefined
    const p=v.road,previous=this.previous
    const moved=previous?Math.hypot(v.x-previous.x,v.z-previous.z):0
    this.previous=p?{road:p.road,s:p.s,x:v.x,z:v.z}:undefined
    this.approaching=undefined
    const a=this.active
    if(a){
      const s=a.section
      if(!p||moved>Math.max(3,v.speed*dt+1)||v.impact>2.1)return this.post(s,0,v,true)
      // A crossing can briefly make the intersecting road the nearest piece of asphalt.
      const contact=p.road===s.road?p:s.road.project(v.x,v.z)
      const limit=s.hi-s.lo
      const raw=a.sign>0?contact.s-s.lo:s.hi-contact.s
      if(contact.d>s.road.width*.5+1||raw<a.distance-7||raw>a.distance+moved*1.41+.84)return this.post(s,0,v,true)
      a.waiting=raw>a.distance+.001?0:a.waiting+dt
      if(a.waiting>7)return this.post(s,0,v,true)
      const fraction=raw>limit?clamp((limit-a.distance)/Math.max(.001,raw-a.distance)):1
      a.time+=dt*fraction
      if(s.kind==='angle')a.drift.step(v,dt*fraction,raw>a.distance&&v.u>0)
      a.distance=clamp(raw,a.distance,limit)
      if(raw>=limit)return this.post(s,this.current,v)
      return false
    }
    if(!p||!previous||p.road!==previous.road||moved>Math.max(3,v.speed*dt+1)||v.gear<0)return false
    const roadSections=records.get(p.road)
    if(!roadSections)return false
    const sign=Math.cos(v.a-p.a)<0?-1:1
    const travelled=(p.s-previous.s)*sign
    for(const s of roadSections){
      const gate=sign>0?s.lo:s.hi
      const left=(gate-p.s)*sign
      if(left>0&&left<Math.max(94,v.speed*5.41)&&v.speed>2.7){
        this.approaching={section:s,sign,meters:left}
      }
      if(left<=0&&left+travelled>0&&travelled>0&&v.u>1&&v.impact<=2.1&&Math.abs(p.offset)<p.road.width/2+.64){
        if(s.kind==='speed')return this.post(s,Math.max(0,v.kmh),v)
        const fraction=clamp(-left/travelled)
        this.active={section:s,sign,time:dt*fraction,distance:-left,drift:new Drift(),waiting:0}
        this.result=this.approaching=undefined
        break
      }
    }
    return false
  }
}
