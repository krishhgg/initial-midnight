import {cars} from '../../src/sim/cars'
import {idle,stepTime,Vehicle,type Input} from '../../src/sim/dynamics'
import {angle} from '../../src/sim/math'
import {lessons,rollingStart} from '../../src/sim/school'
import {preset} from '../../src/sim/setup'
import {filter,type Model,type Trace} from './probes'
import type {Line} from './drivers'

const deg=180/Math.PI
export interface Tap extends Line{
  tap?:number
  throttleIn?:number
  gas?:number
  raw?:number
  duration?:number
  adjust?:number
  at?:number
  release?:number
  manual?:boolean
}

// The driver coasts past the bars, taps the handbrake, then holds the
// throttle and steering. No look-ahead, feedback or model-specific timing.
export function heldRun(t:Tap,m:Model,record=false,trace?:Trace){
  const l=lessons[t.bend],b=l.bend,d=b.side
  const v=new Vehicle(cars[t.car])
  v.handling=m
  v.setup=preset(v.spec,t.setup??0)
  v.assist=t.assist??1
  v.manual=!!t.manual
  const r=rollingStart(l,v,t.wet,0,t.delta)
  const tap=Math.round((t.tap??.29)/stepTime)
  const length=Math.round((t.duration??3.5)/stepTime)
  const adjust=Math.round((t.at??1.8)/stepTime)
  const back=adjust+Math.round((t.release??.28)/stepTime)
  const trial={...t,keys:t.keys??true,speed:v.speed}
  const input={...idle},inputs:Input[]=[]
  let brush=false,firstTouch=Infinity,firstOffset=0
  let start=-1,n=0,velocity=0,peak=0,entry=0,impact=0,rail=false
  let outside=0,inside=0,heading=0,aim=0,drift=0,lateral=0,spread=0,force=0
  let finish=0,peakYaw=0,sideways=0,offset=0,spin=0,rear=0,range=0,wallTime=Infinity
  for(let k=0;k<1800&&!r.outcome;k++){
    const road=v.road!
    if(start<0&&road.s>=b.start+(t.late??1)){start=k;entry=v.kmh}
    const j=start<0?-1:k-start
    if(j>=length)break
    const hand=j>=0&&j<tap
    const steer=j<0?0:j>=adjust&&j<back?t.adjust??t.raw??1:t.raw??1
    input.steer=filter(trial,input.steer,d*steer)
    input.handbrake=+hand
    input.throttle=j<0?0:hand?t.throttleIn??0:t.gas??1
    if(record)inputs.push({...input})
    const dir=Math.atan2(v.vx,-v.vz)
    r.tick(input,t.wet)
    trace?.(j,v,input)
    if(v.touchedWall&&!brush){
      brush=true;firstTouch=(j+1)*stepTime;firstOffset=v.road!.offset*d
    }
    impact=Math.max(impact,v.impact)
    if(v.impact>0){
      rail=v.impact>2.1
      wallTime=(j+1)*stepTime
      break
    }
    if(j<0)continue
    const beta=-d*v.slip*deg
    const after=Math.atan2(v.vx,-v.vz)
    const turn=angle(after-dir)*d
    offset=v.road!.offset*d
    inside=Math.max(inside,offset)
    outside=Math.max(outside,-offset)
    peak=Math.max(peak,beta)
    peakYaw=Math.max(peakYaw,d*v.yaw*deg)
    heading+=turn*deg
    aim=d*angle(after-v.road!.a)*deg
    drift+=+v.isDrifting*stepTime
    sideways+=Math.abs(v.v)*stepTime
    velocity=v.kmh
    finish=beta
    range=v.road!.s-b.start
    if(j>=145){
      n++
      force+=turn*v.speed/stepTime/9.80665
      lateral+=beta
      spread+=beta*beta
      spin+=Math.abs(v.longitudinalSlip[2]+v.longitudinalSlip[3])*.5
      rear+=d*(v.tireFy[2]+v.tireFy[3])/Math.max(1,v.loads[2]+v.loads[3])
    }
    if(range>b.end-b.start)break
  }
  const samples=Math.max(1,n)
  const mean=lateral/samples
  return {start,entry,inputs,impact,rail,wallTime,brush,firstTouch,firstOffset,inside,outside,peak,peakYaw,offset,velocity,aim,
    heading,drift,mean,range,sideways,finish,force:force/samples,rear:rear/samples,spin:spin/samples,
    sd:Math.sqrt(Math.max(0,spread/samples-mean*mean)),retained:velocity/Math.max(1,entry)}
}
