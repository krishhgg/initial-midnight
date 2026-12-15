import {clamp,damp,mix,smooth} from './math'
import type {Vehicle} from './dynamics'

// A missing profile always selects the original force calculation.
export const pilot={
  name:'B01',rack:12.2,release:15.2,control:.43,catch:.88,powerSteer:.158,preview:.112,ceiling:.165,
  yawDrag:1.801,inertia:1.066,relax:.412,traction:.175,rearFalloff:.041,
  coastLock:.061,powerLock:.245,clampRate:171,loadTime:.054,brake:1.04,
}
export type Handling=typeof pilot

export class TireState {
  angle=[0,0,0,0]
  longitudinal=0
  lateral=0
  rack=0
}

export function steering(v:Vehicle,t:Handling,request:number,maxTurn:number,rack:number,dt:number){
  const state=v.response,beta=v.slip,slide=Math.abs(beta)
  const moving=smooth(3,9,v.u)
  const lateral=Math.atan2(v.v+v.frontAxle*v.yaw,Math.max(2,v.u))
  const drift=smooth(.048,.272,slide)*moving
  const steerInto=smooth(.008,.147,-beta*request)
  const unwind=smooth(.007,.178,beta*request)
  const power=smooth(.14,.92,v.throttle)
  // Point the front tyres towards their velocity first. A small angle of
  // attack then supplies the lateral force needed to carry the turn.
  const feed=power*(1-v.hand)*smooth(.033,.198,slide)
  const trail=clamp(.16*(lateral-beta),-.043,.043)
  const follow=t.catch*beta-t.preview*v.yaw+trail
  const bias=-Math.tanh(beta*8.1)*(t.powerSteer*feed+.021*(1-unwind)-t.ceiling*smooth(.349,.692,slide))
  const base=maxTurn*request
  const balance=base*(t.control+.218*steerInto+.271*unwind)
  const catchAngle=follow+bias+balance
  const road=base+(.32*beta-.029*v.yaw)*moving
  const assisted=mix(road,catchAngle,drift)
  const manual=request*mix(maxTurn,rack,drift)
  const target=clamp(mix(manual,assisted,v.assist),-rack,rack)
  const changing=target*v.steer<0||Math.abs(target)<Math.abs(v.steer)
  const rate=(changing?t.release:t.rack)+drift*(2.4+unwind*3.6)
  const next=damp(v.steer,target,rate,dt)
  state.rack=clamp((next-v.steer)/dt,-4.42,4.42)
  return v.steer+dt*state.rack
}

export function tireAngle(v:Vehicle,t:Handling,i:number,current:number,velocity:number,dt:number){
  const state=v.response
  // Build lateral force over contact travel rather than a frame count.
  const rate=clamp(Math.abs(velocity)/t.relax,18.5,95)
  return state.angle[i]=damp(state.angle[i],current,rate,dt)
}
