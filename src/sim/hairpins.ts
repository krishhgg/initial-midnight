import type {Vehicle} from './dynamics'
import {switchbacks,type Switchback} from './nanase'
import {linkedTurns} from './katsura'
import {parking,flightStart} from './parking'
import {smooth} from './math'

export const bendPoints=100
export const bendGoals=[2,4,7]
export const stageGoals=[1000,2400,4000]
export const westBends=[1,2,4]
export const westGoals=[500,1150,1850]
export const parkingGoals=[850,1850,3050]
export const parkingBends=[2,5,8]
const garageTurns=Array.from({length:2*parking.stairs-1},(_,i)=>{
  const {straight,turn,radius}=parking
  const start=flightStart(Math.floor(i*.5))+straight+i%2*(straight+turn)
  return {start,end:start+turn,side:1,radius,angle:Math.PI}
})
export const courses={nanase:switchbacks,katsura:linkedTurns,parking:garageTurns}

export function paceAt(b:Switchback,wet:number,silvia:boolean){
  const target=Math.sqrt(b.radius*9.39*(1-wet*.262))
  const entry=target+1.91-(silvia?.45:.314)*smooth(27,40,b.radius)
  const marker=b.start+3.52-1.83*smooth(30,40,b.radius)
  return {target,entry,marker}
}

function result(){return {score:0,angle:0,seconds:0}}

// The hairpins score independently. Hold a provisional row until the
// regular drift chain is banked. Recovering or hitting a wall discards it.
export class BendSheet {
  readonly turns:Switchback[]
  scores
  pending
  lost
  constructor(readonly kind:keyof typeof courses='nanase'){
    this.turns=courses[kind]
    this.scores=this.turns.map(result)
    this.pending=this.turns.map(result)
    this.lost=this.turns.map(()=>false)
  }
  get count(){return this.scores.reduce((n,b)=>n+Number(Math.round(b.score)>=bendPoints),0)}
  record(v:Vehicle,points:number,dt:number){
    const contact=v.road
    if(contact?.road.kind!==this.kind)return
    const s=contact.s
    const id=this.turns.findIndex(b=>s>b.start-9&&s<b.end+6)
    if(id<0)return
    const row=this.pending[id]
    row.score+=points;row.angle=Math.max(row.angle,Math.abs(v.slip)*180/Math.PI);row.seconds+=dt
  }
  close(clean:boolean){
    for(let i=0;i<this.pending.length;i++){
      const row=this.pending[i]
      if(row.score===0)continue
      if(clean){
        const final=this.scores[i]
        final.score+=row.score;final.angle=Math.max(final.angle,row.angle);final.seconds+=row.seconds
      }else this.lost[i]=true
      row.score=row.angle=row.seconds=0
    }
  }
}

// Use the same wet line and entry speed that the downhill rival aims for.
// Leave time for the driver's reaction as the car crosses the warning bars.
export function hairpinCue(v:Vehicle,wet:number,sheet:BendSheet,pad:boolean){
  const road=v.road
  if(road?.road.kind!==sheet.kind)return
  const turns=sheet.turns
  const s=road.s
  const index=turns.findIndex(b=>b.end+16>s)
  if(index===-1)return
  const bend=turns[index],previous=index>0?turns[index-1]:undefined
  if(sheet.kind==='parking'&&index<turns.length-1)wet=0
  const {entry,marker}=paceAt(bend,wet,v.spec.id==='s15')
  const speed=Math.round(entry*3.6)
  // Short ramps and tight turns call for an earlier initiation. The
  // handbrake cue leaves about a third of a second for the driver to react.
  const distance=marker-s-(sheet.kind==='parking'?(v.spec.awd?7.44:7.06):0)
  const remaining=bend.end-s
  const side=bend.side===1?'RIGHT':'LEFT'
  const approach=Math.max(0,distance-12)
  const brakingDistance=(v.speed*v.speed-entry*entry)/(10.1*(1-.265*wet))
  const feedback=previous&&s<previous.end+62&&v.speed>2.6
  const points=index>0?Math.round(sheet.scores[index-1].score):0
  const brake=distance>4&&v.speed>entry+1.91&&brakingDistance+.39*v.speed>approach
  const row=sheet.pending[index]
  const kmh=speed+' KM/H'
  const throttle=pad?'RT':'W'
  const handbrake=pad?'X':'SPACE'
  const lock=pad?side:bend.side===1?'D':'A'
  let tip='AIM FOR '+kmh
  if(distance>26&&feedback){
    tip=points>=bendPoints?points.toLocaleString()+' PTS BANKED':sheet.lost[index-1]?'CONTACT   /   RETRY NEXT':'NEXT ENTRY   '+kmh
  }else if(brake)tip='BRAKE TO '+kmh
  else if(distance>26&&distance<84&&road.offset*bend.side>-.37)tip='SET UP ON THE '+(bend.side===1?'LEFT':'RIGHT')
  else if(distance>6&&distance<=26)tip='GET READY   '+lock+' + '+handbrake
  else if(distance<=6&&distance> -10&&v.hand<.37&&row.score<15)tip=lock+' + TAP '+handbrake
  else if(distance<=6){
    if(v.hand>.31)tip=distance< -4?'RELEASE '+handbrake+'   /   '+throttle:'TURN '+side
    else if(remaining<v.speed*.73)tip='STRAIGHTEN TO BANK'
    else if(Math.abs(v.slip)>.744)tip='COUNTERSTEER'
    else if(v.isDrifting)tip='BALANCE THE THROTTLE'
    else if(row.score>0)tip='HOLD A CLEAN LINE'
    else if(v.speed<9.2)tip='BUILD SPEED'
    else tip='TURN + TAP '+handbrake
  }
  return {index,side,tip,brake,distance:Math.round(Math.max(0,distance))}
}
