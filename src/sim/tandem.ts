import {clamp,mix,smooth} from './math'
import {courses} from './hairpins'
import type {Switchback} from './nanase'
import type {Input,Vehicle} from './dynamics'

export type Pairing=keyof typeof courses
export const passMark=[.18,.385,.67]
export const formation=13.25
const spacing=.25
const stride=4

// Store a spatial trace, not a time-delayed pose. A driver five metres
// behind at the apex may have had a completely different entry speed.
export class LeadLine {
  private points:Float32Array
  private written=0
  private lastS=-Infinity
  private lastAngle=0
  private lastOffset=0
  private lastSpeed=0
  private lastTime=0
  constructor(length:number){
    this.points=new Float32Array(stride*(Math.ceil(length/spacing)+2))
  }
  record(s:number,offset:number,angle:number,speed:number,time:number){
    if(s<=this.lastS)return
    if(this.lastS===-Infinity){
      this.written=Math.max(0,Math.floor(s/spacing))
      this.points.fill(NaN,0,this.written*stride)
    }
    const first=!Number.isFinite(this.lastS)
    while(this.written*spacing<=s&&this.written*stride<this.points.length){
      const t=first?1:clamp((this.written*spacing-this.lastS)/(s-this.lastS))
      const n=this.written++*stride
      this.points[n]=mix(this.lastOffset,offset,t)
      this.points[n+1]=mix(this.lastAngle,angle,t)
      this.points[n+2]=mix(this.lastSpeed,speed,t)
      this.points[n+3]=mix(this.lastTime,time,t)
    }
    this.lastOffset=offset;this.lastAngle=angle
    this.lastTime=time;this.lastSpeed=speed;this.lastS=s
  }
  at(s:number){
    const x=s/spacing,i=Math.floor(x),u=x-i,k=i*stride
    if(i<0||i+1>=this.written||!Number.isFinite(this.points[k]))return
    const p=this.points
    return {offset:mix(p[k],p[k+stride],u),angle:mix(p[k+1],p[k+stride+1],u),
      speed:mix(p[k+2],p[k+stride+2],u),time:mix(p[k+3],p[k+stride+3],u)}
  }
}
type Reference=NonNullable<ReturnType<LeadLine['at']>>
export type Bearing={slip:number,isDrifting:boolean,speed:number,offset:number}
export class PairTurn {
  earned=0
  length=0
  distance=0
  contact=false
  passed=false
  complete=false
  peak=0
  error=0
  clearance=0
  constructor(readonly entry:Switchback){}
  get score(){
    if(this.contact||this.passed)return 0
    const length=this.entry.end-this.entry.start
    return Math.round(100*clamp(this.earned/Math.max(Math.min(16,length*.2),this.length*.946)))
  }
  add(ds:number,target:Reference,v:Bearing,gap:number,legal:boolean){
    const leadAngle=-target.angle*this.entry.side
    if(leadAngle<.142||leadAngle>1.31||target.speed<5.4)return 0
    this.length+=ds
    if(!legal||this.contact||this.passed||!v.isDrifting||-v.slip*this.entry.side<.145||gap<-.34||gap>32)return 0
    const angle=Math.abs(v.slip-target.angle),offset=Math.abs(v.offset-target.offset)
    const near=1-smooth(3.4,32,gap)
    const line=1-smooth(.238,4.72,offset)
    const rotation=1-smooth(.097,.731,angle)
    const form=1-smooth(3.7,13.4,Math.abs(v.speed-target.speed))
    const value=near*(.316+.684*line)*(.285+.715*rotation)*(.473+.527*form)
    if(value>.045){
      this.peak=Math.max(this.peak,Math.abs(v.slip))
      this.distance+=ds
      this.error+=ds*angle
      this.clearance+=ds*gap
    }
    this.earned+=ds*value
    return value
  }
}
function reach(v:Vehicle,front:boolean){
  const heading=v.road?v.a-v.road.a:0
  const half=v.spec.length*.5+(front?1:-1)*v.center
  return half*Math.abs(Math.cos(heading))+v.spec.width*.5*Math.abs(Math.sin(heading))
}

export class Tandem {
  readonly line:LeadLine
  readonly turns:PairTurn[]
  index=0
  gap=0
  delta=0
  quality=0
  total=0
  reference?:Reference
  crossing=0
  last=-1
  incidents=0
  private touched=false
  private farthest=0
  constructor(readonly kind:Pairing,first:number,length:number){
    this.line=new LeadLine(length+60)
    this.turns=courses[kind].map(b=>new PairTurn({...b,start:b.start-first,end:b.end-first}))
  }
  get current(){return this.turns[this.index] as PairTurn|undefined}
  get score(){return this.total+(this.current?.score??0)}
  // On a long straight the leader eases off to let a slower car rejoin.
  // Stay on the intended entry speed once the slide has begun.
  pace(progress:number,lead:number,level:number){
    const nominal=[.543,.629,.761][level]
    const away=lead-progress
    const reserve=1-smooth(16,50,away)
    return mix(.51,nominal,reserve)
  }
  // Match speed on the approach while there is still room to accelerate.
  // A late start or a recovery shouldn't cost every following hairpin.
  formUp(cmd:Input,progress:number,player:Vehicle,s:number,lead:Vehicle){
    const away=s-progress
    if(away<10.4||lead.gear<0)return cmd
    const turn=this.turns.find(t=>t.entry.end+6>s)
    if(!turn||turn.entry.start-s<32)return cmd
    const top=Math.max(0,player.u+1.04*(15.55-away))
    const diff=top-lead.speed
    if(diff>3.4)return cmd
    if(top<1&&lead.speed<1.86)return {...cmd,throttle:0,brake:.17,handbrake:1}
    return {...cmd,throttle:Math.min(cmd.throttle,clamp(.193+diff*.42)),
      brake:Math.max(cmd.brake,clamp(-diff*.173))}
  }
  foul(s:number){
    const turn=this.current
    if(turn&&s>turn.entry.start-9&&s<turn.entry.end+7)turn.contact=true
  }
  update(v:Vehicle,lead:Vehicle,s:number,ahead:number,elapsed:number,collision:boolean,legal:boolean){
    this.line.record(ahead,lead.road?.offset??0,lead.slip,lead.speed,elapsed)
    this.gap=ahead-s-reach(v,true)-reach(lead,false)
    this.reference=this.line.at(s)
    this.delta=this.reference?elapsed-this.reference.time:0
    this.quality=0
    if(collision&&!this.touched)this.incidents++
    this.touched=collision
    if(collision||v.impact>2.1)this.foul(s)
    const turn=this.current,from=this.farthest
    this.farthest=Math.max(from,s)
    if(!turn)return
    const {start,end}=turn.entry
    if(s<=start||s<=from)return
    if(s>ahead)turn.passed=true
    const ds=Math.max(0,Math.min(s,end+6)-Math.max(from,start))
    if(ds>0&&this.reference){
      const bearing={slip:v.slip,speed:v.speed,isDrifting:v.isDrifting,offset:v.road?.offset??0}
      this.quality=turn.add(ds,this.reference,bearing,this.gap,legal&&v.road?.road.kind===this.kind)
    }
    if(s>end+6){
      turn.complete=true
      this.total+=turn.score
      this.last=this.index++
      this.crossing=elapsed
    }
  }
}
