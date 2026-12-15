import {clamp,damp,mix,smooth} from './math'
import type {Vehicle} from './dynamics'

// A missing profile always selects the original force calculation.
export const pilot={
  name:'B01',rack:12.2,release:15.2,control:.43,catch:.88,powerSteer:.158,preview:.112,ceiling:.165,
  yawDrag:1.801,inertia:1.066,relax:.412,traction:.175,rearFalloff:.041,
  coastLock:.061,powerLock:.245,clampRate:171,loadTime:.054,brake:1.04,
}
export const development={
  ...pilot,name:'B02',rack:12.4,release:15.4,catch:1,preview:.087,control:.48,
  powerSteer:.134,ceiling:.187,yawDrag:2.37,relax:.346,traction:.155,
  clampRate:239,loadTime:.043,coastLock:.043,
  feedback:.034,cutoff:.32,counter:.21,unwind:3.1,gearHold:.37,vector:.84,
  rearStiffness:1.06,handGain:.94,handReturn:10.6,
  roadLock:.037,roadGain:1.36,roadDamping:.049,roadAlign:.29,
}
export type Handling=typeof pilot & Partial<typeof development>
export type Profile=typeof development

export class TireState {
  angle=[0,0,0,0]
  longitudinal=0
  lateral=0
  rack=0
  hold=0
}

export function shiftProtection(v:Vehicle,t:Profile,dt:number){
  // Loss of forward speed can be a change in velocity direction. A
  // downshift here can land the driven wheels straight on the limiter.
  const state=v.response
  if(v.hand>.12||Math.abs(v.slip)>.094||v.spin>.31&&Math.abs(v.yaw)>.33)
    state.hold=t.gearHold
  else state.hold=Math.max(0,state.hold-dt)
  return state.hold>0&&v.speed>7.6
}

function selfAlign(v:Vehicle,t:Profile,request:number,maxTurn:number,rack:number,dt:number,wet:number){
  const beta=v.slip,slide=Math.abs(beta),speed=smooth(3.5,9,v.u)
  const drift=smooth(.054,.245,slide)*speed
  const unwind=smooth(.014,.228,beta*request)
  const power=smooth(.05,1,v.throttle)*(1-v.hand)
  const base=request*maxTurn
  // Rate of change of the velocity direction in body coordinates.
  // Only the steering rack receives this correction. It vanishes in
  // direct steering mode, and never modifies the chassis heading.
  const betaRate=(v.ay*v.u-v.ax*v.v)/Math.max(36,v.speed*v.speed)-v.yaw
  const limit=mix(.59,rack,.43)
  const hold=t.powerSteer*power+.017*(1-unwind)
  const unwindPower=t.ceiling*smooth(t.cutoff*limit,.972*limit,slide)
  const reserve=-Math.tanh(beta*8)*(hold-unwindPower)
  const follow=t.catch*beta+t.preview*clamp(betaRate,-2,2)-t.feedback*v.yaw
  const balance=base*(t.control+t.counter*unwind)
  // Estimate how much rack a saturated corner can use. Preserve fine
  // stick inputs and release the limit when deliberately breaking grip.
  const grip=v.spec.grip*(1-.255*wet)
  const radius=Math.atan(9.80665*grip*v.spec.wheelbase/(v.u*v.u+14))
  const needed=radius*t.roadGain+t.roadLock*(1-.64*wet)
  const active=Math.max(v.hand,v.clutch,.38*smooth(.68,1,v.throttle))
  const factor=clamp((1-needed/maxTurn)*smooth(8,19,v.u))*(1-smooth(.015,.43,active))
  const room=1-factor
  const speedRack=maxTurn*room*Math.tanh(request/room)/Math.tanh(1/room)
  const road=speedRack+(t.roadAlign*beta-t.roadDamping*v.yaw)*speed
  const assisted=mix(road,follow+reserve+balance,drift)
  const direct=request*mix(maxTurn,rack,drift)
  const target=clamp(mix(direct,assisted,v.assist),-rack,rack)
  const reversing=target*v.steer<0||Math.abs(target)<Math.abs(v.steer)
  const rate=(reversing?t.release:t.rack)+drift*(3+3*unwind)
  const next=damp(v.steer,target,rate,dt)
  v.response.rack=clamp((next-v.steer)/dt,-4.42,4.42)
  return v.steer+dt*v.response.rack
}

export function steering(v:Vehicle,t:Handling,request:number,maxTurn:number,rack:number,dt:number,wet:number){
  if(t.gearHold!==undefined)return selfAlign(v,t as Profile,request,maxTurn,rack,dt,wet)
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
