import {railSound} from './galleries'
import {harborSound} from './inlet'
import {cruiseSound} from './cruise'
import {lookout,onLookout} from './lookout'
import {metroSound} from './metro'
import {evening} from './evening'
import { snowCover,slush,snowCut } from './alpine'
import { squall } from './weather'
import { trainAt,coaches,viaductLength } from './express'
import { cars } from './cars'
import {stripContact} from './rumble'
import { enclosure, surfaceWater } from './tunnel'
import {brookX,plunge} from './brook'
import { coveShore,riverX,shoreline } from './roads'
import { clamp, damp, smooth } from './math'
import type { Vehicle } from './dynamics'
import type { Session } from './session'

const voices=new Map(cars.map((c,i)=>[c.id,i]))
const pack=(v:Vehicle)=>({
  rpm:v.rpm,gas:v.throttle*(1-v.traction*.661)*(v.limiter>0?.06:v.shift>.04?.23:1),
  tone:voices.get(v.spec.id)??7,boost:v.spec.turbo?v.boost:0
})

type Position=Pick<Vehicle,'x'|'y'|'z'|'a'|'vx'|'vz'>
export type Listening=Omit<Position,'vx'|'vz'>&{mode:number,phase:number}

export function expressSound(v:Position,t:number){
  if(v.x> -748||v.z< -484)return null
  let volume=0,pan=0,radial=0,horn=0
  for(let i=0;i<coaches;i++){
    const p=trainAt(t,i)
    const range=Math.hypot(p.x-v.x,p.y-v.y,p.z-v.z)
    const level=smooth(0,11,Math.min(p.s,viaductLength-p.s))*(1-smooth(182,372,range))/(1+range*.034)
    if(!level)continue
    volume+=level
    pan+=level*((p.x-v.x)*Math.cos(v.a)+(p.z-v.z)*Math.sin(v.a))/range
    const speed=(i===coaches-1?-1:1)*Math.abs(p.speed)
    radial+=level*((p.x-v.x)*(speed*Math.sin(p.a)-v.vx)+(p.z-v.z)*(-speed*Math.cos(p.a)-v.vz))/range
    if(i===0){
      const travelled=p.speed>0?p.s:viaductLength-p.s
      horn=smooth(15,21,travelled)*(1-smooth(38,57,travelled))*level
    }
  }
  if(volume<.0001)return null
  const pitch=clamp(343/(343+radial/volume),.76,1.31)
  return {volume:volume*.159,pitch,pan:clamp(pan*.904/volume,-1,1),horn}
}

export function relativeSound(v:Position,other:Vehicle,racing:boolean){
  const dx=other.x-v.x,dz=other.z-v.z
  const range=Math.max(.01,Math.hypot(dx,dz,other.y-v.y))
  const rate=(dx*(other.vx-v.vx)+dz*(other.vz-v.vz))/range
  const pitch=clamp(343/(343+rate),.795,1.295)
  const lateral=dx*Math.cos(v.a)+dz*Math.sin(v.a)
  const pan=clamp(lateral/Math.max(4.8,range)*1.21,-1,1)
  const volume=(racing?.747:.426)*(1-smooth(36,103,range))/(1+.085*range)
  return {...pack(other),pitch,pan,range,volume,speed:other.speed,approach:Math.abs(rate)}
}

// Slip speed at both axles keeps the rear squeal alive while a driver
// countersteers back onto the front contact patches.
function tireNoise(v:Vehicle,front:boolean){
  const offset=front?0:2
  const axle=v.spec.wheelbase*((front?1:0)-v.spec.front)
  const steer=v.wheelSteer[offset]*.5+v.wheelSteer[offset+1]*.5
  const transverse=(v.v+v.yaw*axle)*Math.cos(steer)-v.u*Math.sin(steer)
  const slip=.5*(Math.abs(v.longitudinalSlip[offset])+Math.abs(v.longitudinalSlip[offset+1]))
  const longitudinal=Math.max(0,slip-.062)*Math.max(4,v.speed)
  return Math.hypot(transverse,longitudinal)
}

function bars(v:Vehicle){
  return clamp(stripContact(v)*63)*smooth(1,15,v.speed)
}

// Data for the audio thread is sampled once per rendered frame. Keep the
// nearest traffic voices in stable channels as two cars pass each other.
export class Mix {
  lastShift=0
  lastImpact=0
  previous: (Vehicle|undefined)[]=[]
  previewRPM=910
  previewCar=-1
  cut=0
  lastEye?:Listening
  sample(game:Session,dt:number,car=game.settings.car,rev=0,view?:Listening){
    const playback=game.replay
    const v=playback?.car??game.player,rival=playback?.partner??game.race?.driver?.vehicle
    const garage=game.screen==='garage'
    const w=playback?.forecast.current??game.forecast.current
    const main=pack(v)
    const mode=view?.mode??game.settings.camera
    const prior=this.lastEye
    this.lastEye=view
    const external=playback&&view&&mode<0
    let ear:Position={x:v.x,y:v.y,z:v.z,a:view?.a??v.a,vx:v.vx,vz:v.vz}
    if(external){
      const seconds=dt*playback.speed
      const continuous=prior?.mode===-1&&seconds>0&&Math.hypot(view.x-prior.x,view.z-prior.z)<seconds*112
      ear={...view,vx:continuous?(view.x-prior.x)/seconds:0,vz:continuous?(view.z-prior.z)/seconds:0}
    }
    const source=external?relativeSound(ear,v,true):null
    const range=source?.range??0
    const levelAtCar=1/(1+Math.max(0,range-6)*.057)
    const rear=(ear.x-v.x)*Math.sin(v.a)-(ear.z-v.z)*Math.cos(v.a)
    const front=mode===2?1:external?smooth(-3,5,rear):0
    if(garage){
      const spec=cars[car]
      if(this.previewCar!==car){
        this.previewCar=car;this.previewRPM=912;this.cut=0
      }
      this.cut=Math.max(0,this.cut-dt)
      if(this.previewRPM>=spec.limit)this.cut=.082
      main.gas=this.cut?0:rev
      this.previewRPM=damp(this.previewRPM,this.cut?spec.limit*.79:912+rev*(spec.limit-625),rev>.1?4.97:2.3,dt)
      main.rpm=this.previewRPM;main.tone=car;main.boost=spec.turbo?rev*.488:0
    }else this.previewCar=-1
    let lead=rival,second:Vehicle|undefined
    const group=playback?.opponents??game.race?.opponents
    if(group&&group.length>1){
      const distance=(u:Vehicle)=>(u.x-ear.x)**2+(u.z-ear.z)**2
      const close=group.slice().sort((x,y)=>distance(x)-distance(y))
      lead=close[0];second=close[1]
    }else if(game.playing&&!game.race){
      let closest=103*103,next=closest
      for(const m of game.traffic.cars){
        if(m.remote)continue
        const u=m.vehicle,d=(u.x-v.x)**2+(u.z-v.z)**2
        if(d<closest){second=lead;next=closest;lead=u;closest=d}
        else if(d<next){second=u;next=d}
      }
    }
    if(second&&this.previous[0]===second||lead&&this.previous[1]===lead){
      const temp=lead;lead=second;second=temp
    }
    this.previous[0]=lead;this.previous[1]=second
    const other=lead?relativeSound(ear,lead,!!rival):null
    const traffic=second?relativeSound(ear,second,!!rival):null
    const shift=v.shift>this.lastShift
    const impact=Math.max(v.impactCooldown>this.lastImpact?v.impact:0,game.practice.thump*.126)
    game.practice.thump=0
    this.lastShift=v.shift;this.lastImpact=v.impactCooldown
    const slip=Math.max(smooth(.243,.919,v.skid)*smooth(3,12,v.speed),v.spin*.504)
    const tunnel=enclosure(v.road)
    const height=(1-smooth(0,7,Math.max(0,v.speed-2)))*(1-.802*v.throttle)
    const quay=Math.max(1-smooth(12,81,Math.abs(v.x-2012)),.477*(1-smooth(0,102,Math.abs(v.x-2384))))*smooth(-1016,-826,v.z)*smooth(550,374,v.z)
    const west=ear.x< -794&&ear.x> -2220&&ear.z>613
    const shore=west?coveShore(ear.x):shoreline(ear.x)
    const waves=(1-smooth(8,75,Math.abs(ear.z-shore)))*smooth(635,765,ear.z)
    const coast=Math.max(quay,waves,west&&onLookout(ear.x,ear.z)?.862:0)
    const distantGulls=coast*(1-w.night)*(1-w.rain*.871)*(.146+.854*height)
    const falls=1-smooth(17,117,Math.hypot(v.x-plunge.x,v.z-plunge.z))
    const flow=v.z> -196&&v.z<268?.217*smooth(46,10,Math.abs(v.x-brookX(v.z))):0
    const cascade=Math.max(falls,flow,1-smooth(12,112,Math.hypot(v.x-riverX(-37),v.z+13)))
    const rural=1-Number(v.road?.road.urban??false)
    const fair=garage?null:evening(game.worldTime,ear,w.night)
    const thunder=squall(game.worldTime,w.rain)
    const peal=garage?0:thunder.peal*(1-.874*tunnel)
    const thunderPan=.467*Math.sin(thunder.bearing+ear.a)
    const level=game.settings.muted?0:game.settings.audio*.1
    const frost=garage?0:snowCover(v.y,v.z)
    const p=v.road,track=v.spec.track*.5
    const crunch=p&&frost?slush(p.y,p.z,p.offset-track,w.wet)+slush(p.y,p.z,p.offset+track,w.wet):0
    const bank=p&&frost?smooth(1.1,9.1,snowCut(p.road.id,p.s,-1)+snowCut(p.road.id,p.s,1)):0
    const scrub=garage?0:tireNoise(v,true),scrape=garage?0:tireNoise(v,false)
    const ship=garage?null:harborSound(ear,game.worldTime)??cruiseSound(ear,game.worldTime)
    const gallery=garage?null:railSound(ear,v,game.worldTime,!!(playback||game.race),slip)
    return {...main,gallery,ship,peal,thunderPan,fair:fair?.gain??0,fairPan:fair?.pan??0,train:garage?null:expressSound(ear,game.worldTime)??metroSound(ear,game.worldTime),rival:other,traffic,shift,impact,slip:garage?0:slip,speed:garage?0:v.speed,
      scrub,scrape,ribs:garage?0:bars(v),tilt:garage?0:clamp(v.ay*.089,-1,1),cabin:!garage&&mode===3?1:0,
      opening:garage?0:v.windowTravel,regulator:garage?0:v.windowRate,
      glass:garage?0:view?.phase??0,front:garage?0:front,pitch:source?.pitch??1,pan:source?.pan??0,levelAtCar,
      rolling:garage?0:Math.abs((v.wheelSpeed[2]+v.wheelSpeed[3])*.5),
      verge:p&&!garage&&p.road!==lookout&&!p.road.urban?smooth(-.81,.34,p.edge)*smooth(1,15,v.speed):0,
      rain:garage?0:w.rain*(1-tunnel)*(1-.907*frost),wet:garage?0:surfaceWater(w.wet,v.road)*(1-.588*frost),
      sprayL:garage?0:v.splashLeft,sprayR:garage?0:v.splashRight,
      snow:frost,crunch,tunnel:garage?.733:Math.max(p?.road.kind==='nanase'?tunnel*.537:tunnel,.178*bank),
      water:garage?0:cascade,coast:garage?0:coast,gulls:garage?0:distantGulls,night:w.night,
      forest:garage?0:rural*height*(1-tunnel)*(1-w.rain*.955)*(1-.924*frost),
      volume:level*(game.playing||game.screen==='replay'&&!playback?.paused ? .773 : garage ? .453 : 0)}
  }
}
