import {clamp,damp,mix,smooth} from './math'
import type {Vehicle} from './dynamics'
import second from './B02.json'
import third from './B03.json'
import fifth from './B05.json'
import sixth from './B06.json'
import eighth from './B08.json'
import ninth from './B09.json'
import eleventh from './B11.json'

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
export const refinement={
  ...second,name:'B03',inertia:1.118,yawDrag:2.66,powerSteer:.178,ceiling:.123,
  preload:.047,progression:.287,follow:.712,saturation:.243,fadeAngle:.46,
  unsprung:.208,balance:12.8,lockTime:.032,roadShape:.31,releaseGain:.92,
  reserve:.023,opposition:.34,powerRack:.154,angleBlend:.256,forceFeedback:.62,
}
export const evolution={
  ...third,name:'B04',highLock:.52,brakeTurn:.014,throttleBand:.23,
  opening:7.5,closing:11.6,spread:.26,frontReturn:.18,transition:.37,build:.21,
}
export const modulation={
  ...fifth,name:'B06',initialCatch:.136,fade:3.2,loadAngle:.574,gasLimit:.75,
  coupling:.665,freewheel:.87,driveOn:-.008,lowGas:.008,lateralDelay:.096,
}
export type Modulated=typeof modulation
export function modulated(t:Handling|undefined):t is Modulated{
  return t?.initialCatch!==undefined
}
export const contact={
  ...sixth,name:'B07',patch:.564,adhesion:.62,engine:.218,bite:.035,center:.118,
  releaseSpeed:24,returnDrag:.62,driveLean:.041,spinClamp:.24,slideFriction:.084,
  overspeed:.43,slipCut:.54,wheelResponse:27,
}
export type ContactProfile=typeof contact
export function loaded(t:Handling|undefined):t is ContactProfile{
  return t?.patch!==undefined
}
export const roadFeel={
  ...eighth,name:'B09',curveLimit:.85,curveDamping:.154,loadBudget:.25,angleReserve:.078,
  powerRelease:.933,roadSpeed:26.4,roadStart:7.1,travelLimit:.46,
  roadAttack:.089,roadDrain:.32,axleCut:.94,windUp:.127,
  slipSpeed:.146,roadBeta:.059,alignLimit:.51,
  cornerDrive:.405,driveFade:.086,steerLoad:.36,axleRate:.867,
  reach:.47,casterLoad:.343,releaseTime:.88,
}
export type RoadProfile=typeof roadFeel
export function roadProfile(t:Handling|undefined):t is RoadProfile{
  return t?.curveLimit!==undefined
}
// The rear tires share longitudinal and lateral capacity while the
// driver stays on the throttle. Change the balance with slip velocity,
// rather than assigning a target heading or a path to the body.
export const sustained={
  ...ninth,name:'B10',clampRate:218,powerLock:.272,patch:.818,slideFriction:.322,traction:.125,rearFalloff:.036,
  overspeed:.273,slipCut:.585,vector:.82,carryGrip:.141,carryStart:.401,
  carryRange:.207,carryVector:.24,carrySpeed:.116,driveReturn:.28,forwardShare:.362,
}
export type Sustained=typeof sustained
export function supported(t:Handling|undefined):t is Sustained{
  return t?.carryGrip!==undefined
}
export const longSlide={
  ...eleventh,name:'B12',holdWeight:.62,slipDecay:.058,contactTime:1.87,spinLoss:.041,
  unwindRate:5.1,slowRoll:.032,turnRelief:.018,
}
export type LongSlide=typeof longSlide
export function continuous(t:Handling|undefined):t is LongSlide{
  return t?.holdWeight!==undefined
}
export const correction={...longSlide,powerCaster:.69}
export type Correction=typeof correction
type Assisted=Correction & {supportGain?:number}
export type Handling=typeof pilot & Partial<Assisted>
function correcting(t:Handling):t is Assisted{
  return t.powerCaster!==undefined
}
export type Evolved=typeof evolution
export function evolved(t:Handling|undefined):t is Evolved{
  return t?.highLock!==undefined
}
export type Profile=typeof development
export type Refined=typeof refinement

export function refined(t:Handling|undefined):t is Refined{
  return t?.progression!==undefined
}

export class TireState {
  angle=[0,0,0,0]
  longitudinal=0
  lateral=0
  rack=0
  hold=0
  split=-1
  onset=0
  rearSlide=0
  gas=0
  coast=0
  center=0
  initiate=0
  scrub=0
  regulate=0
  reserve=0
  flex=0
  lock=0
  brakeDive=0
  roll=0
  pitchRate=0
  rollRate=0
  ax=0
  ay=0
}

function rolling(v:Vehicle,t:RoadProfile){
  // Use true speed to keep the steering budget stable if the nose
  // rotates under power. Reverse and parking maneuvers use full lock.
  return mix(t.reach,1,smooth(t.roadStart,t.roadSpeed,v.speed))*smooth(2,9,v.u)*
    (1-Math.max(v.hand,v.clutch,v.response.initiate))**2
}

export function cornerPower(v:Vehicle,t:RoadProfile,force:number,bias:number,wet:number,dt:number){
  const s=v.response
  const mu=v.spec.grip*(1-.255*wet)
  const lateral=Math.max(Math.abs(v.yaw)*v.speed,Math.abs(v.ay))/Math.max(1,mu*9.80665)
  const ask=Math.abs(v.steer)*(v.speed*v.speed+24)/(v.spec.wheelbase*mu*9.80665)
  const turning=smooth(.08,t.axleRate,Math.max(lateral,ask*t.steerLoad))
  const load=v.loads[2]+v.loads[3]
  const allowed=load*mu*t.cornerDrive
  const engine=force*v.throttle*(1-bias)
  const cut=clamp(1-allowed/Math.max(500,engine),0,.8)
  const demand=load>0?rolling(v,t)*turning*cut:0
  // Reserve lateral tire force by easing engine torque as the axle
  // loads up. Gradually hand it back when the driver straightens.
  s.reserve=damp(s.reserve,demand,demand>s.reserve?24:1/t.driveFade,dt)
  return v.assist*s.reserve
}

export function driveSlip(v:Vehicle,t:ContactProfile,dt:number){
  const s=v.response
  // Smooth power at the driven axle. Use both wheel speeds so an
  // unloaded inside tire alone cannot cut the driver's torque.
  const [,,left,right]=v.longitudinalSlip
  const roll=roadProfile(t)?rolling(v,t):0
  const loaded=smooth(.024,.118,Math.abs(v.slip))
  const rotation=mix(smooth(.034,.225,Math.abs(v.slip)),loaded,roll)*smooth(4,12,v.u)
  const weighted=Math.min(left,right)*.63+Math.max(left,right)*.37
  const drifting=supported(t)?smooth(t.carryStart,t.carryStart+t.carryRange,Math.abs(v.slip)):0
  // Both rears can keep spinning well after the handbrake is released.
  // Ease the allowed slip as the tire has to sustain lateral force. Let
  // the driver use more axle torque at low speed to counter tire scrub.
  const steady=continuous(t)?t:undefined
  const reduction=steady?(steady.slipDecay+steady.spinLoss*drifting)*s.scrub*s.scrub:0
  const relief=steady?steady.slowRoll*(1-smooth(9,18,v.speed))*s.scrub:0
  const allowance=t.overspeed+smooth(42,53,v.setup.lock)*.144+(supported(t)?t.carrySpeed*drifting:0)
  const allowed=roadProfile(t)?mix(Math.max(.085,allowance-reduction+relief),t.windUp,roll*t.axleCut):allowance
  const excess=smooth(allowed*.67,allowed*1.37,weighted)
  const demand=t.slipCut*rotation*excess*(1-v.hand)*(1-v.clutch)
  s.regulate=damp(s.regulate,demand,t.wheelResponse,dt)
  return v.assist*s.regulate
}

export function splitTorque(v:Vehicle,t:Evolved,nominal:number,dt:number){
  const s=v.response
  if(s.split<0)s.split=nominal
  // Separate the axles while the handbrake is applied. The nominal
  // front share sets how much torque returns and how quickly it builds.
  const release=1-smooth(.07,.66,v.hand)
  const rearBias=1-smooth(.29,.47,v.spec.awd)
  const bend=smooth(.045,.33,Math.abs(v.slip))*smooth(4,10,v.u)
  const rearward=modulated(t)?mix(t.coupling,1,rearBias):.42+.58*rearBias
  const share=nominal*(1-t.spread*bend*rearward)*release
  const opening=share<s.split
  const close=modulated(t)?mix(t.freewheel,1,rearBias):.6+.4*rearBias
  const rate=opening?32:1/(t.frontReturn*close)
  return s.split=damp(s.split,share,rate,dt)
}

export function axleTransfer(v:Vehicle,t:Refined,frequency:number,damping:number,dt:number){
  // A fraction of the load acts directly through the wheel assemblies.
  // The sprung mass lags, and the dampers carry some load during roll-in.
  const s=v.response
  const roll=t.balance*frequency*v.spec.stiffness,dive=t.balance*frequency*1.17
  const zeta=2*damping
  s.pitchRate+=dt*dive*((s.ax-s.brakeDive)*dive-zeta*s.pitchRate)
  s.brakeDive+=s.pitchRate*dt
  s.rollRate+=dt*roll*((s.ay-s.roll)*roll-zeta*s.rollRate)
  s.roll+=s.rollRate*dt
  s.longitudinal=mix(s.brakeDive+zeta*s.pitchRate/dive,s.ax,t.unsprung)
  s.lateral=mix(s.roll+zeta*s.rollRate/roll,s.ay,t.unsprung)
}

// A quadratic shoulder joins the elastic region to the sliding limit
// continuously in value and slope. The wheel solver still conserves the
// force impulse as the patch begins to slide.
export function progressive(available:number,force:number,softness:number){
  const width=available*softness,x=Math.abs(force)-available
  if(x>=width)return Math.sign(force)*available
  if(x<=-width)return force
  return Math.sign(force)*(available-(width-x)**2/(4*width))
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
  const roadTune=roadProfile(t)?t:undefined
  if(roadTune){
    // Deliberate rotation can continue through a linked turn. A small
    // disturbance at speed should keep the available tire reserve.
    const s=v.response
    const kick=Math.max(v.hand,smooth(.4,2.4,v.clutchImpulse))
    const rotating=Math.max(smooth(.034,.158,slide),smooth(.46,1,Math.abs(v.yaw)))
    let retention=0
    if(continuous(roadTune)){
      const rear=Math.min(v.longitudinalSlip[2],v.longitudinalSlip[3])
      const steering=smooth(.015,.16,-beta*request)
      const loaded=smooth(.036,.183,rear)*smooth(.116,.31,slide)
      const pushing=steering*loaded*smooth(.48,.92,v.throttle)*(1-v.hand)
      s.scrub=damp(s.scrub,pushing,pushing>s.scrub?1/roadTune.contactTime:roadTune.unwindRate,dt)
      // Maintain driver access to the rack while the driver and both
      // rear tires are still asking for a drift. No target slip angle.
      retention=roadTune.holdWeight*pushing
    }
    const rate=kick>s.initiate?29:mix(5.8,.11*(1-retention),rotating)/roadTune.releaseTime
    s.initiate=damp(s.initiate,kick,rate,dt)
  }
  const locked=roadTune?rolling(v,roadTune):0
  const reserveAngle=roadTune?roadTune.angleReserve*locked:0
  const drift=smooth(.054+reserveAngle,(refined(t)?t.angleBlend:.245)+reserveAngle,slide)*speed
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
  const extra=refined(t)?t.reserve*smooth(.22,.81,v.ay*request/(9.81*grip))*(1-smooth(17,29,v.speed)):0
  const fast=evolved(t)?t.highLock*smooth(26,48,v.speed):0
  const braking=evolved(t)?t.brakeTurn*v.braking:0
  const needed=radius*t.roadGain+t.roadLock*(1-.64*wet)*(1-fast*(1-.59*wet))+extra+braking
  const powerRoom=roadTune?1-roadTune.powerRelease*locked:1
  const active=Math.max(v.hand,v.clutch,(refined(t)?t.powerRack:.38)*smooth(.68,1,v.throttle)*powerRoom)
  const factor=clamp((1-needed/maxTurn)*smooth(8,19,v.u))*(1-smooth(.015,.43,active))
  const room=1-factor
  const shape=refined(t)?1-t.roadShape*room:1
  const speedRack=maxTurn*room*Math.tanh(request*shape/room)/Math.tanh(shape/room)
  let road=speedRack+(t.roadAlign*beta-t.roadDamping*v.yaw)*speed
  if(roadTune&&locked>0){
    // Estimate the cornering force left after asking the driven tires to
    // accelerate. Trim excess rack travel as yaw approaches that budget.
    // Handbrake, clutch and established slides retain the extra lock.
    const fx=Math.abs(v.tireFx[2]+v.tireFx[3])
    const demand=clamp(fx/Math.max(500,grip*(v.loads[2]+v.loads[3])))
    const available=grip*9.80665*(1-roadTune.loadBudget*demand*demand)
    const limit=roadTune.curveLimit*available/Math.max(3,v.u)
    const extra=Math.max(0,Math.abs(v.yaw)-limit)
    const trim=roadTune.curveDamping*extra
    const power=.41+.59*smooth(.21,.86,v.throttle)
    road-=Math.sign(v.yaw)*locked*power*Math.min(maxTurn*roadTune.travelLimit,trim)
    const local=Math.atan2(v.v+v.frontAxle*v.yaw,Math.max(2,v.u))
    const attack=roadTune.roadAttack*(1-roadTune.roadDrain*demand)/v.spec.stiffness
    const turning=smooth(0,.18,Math.abs(request))
    const approach=clamp(road,local-attack,local+attack)
    road=mix(road,approach,locked*power*turning)
    const rate=(v.response.ay*v.u-v.response.ax*v.v)/Math.max(25,v.speed*v.speed)-v.yaw
    const alignment=rate*roadTune.slipSpeed+Math.sign(beta)*Math.max(0,slide-roadTune.roadBeta)*roadTune.alignLimit
    road+=locked*power*clamp(alignment,-.086,.086)*smooth(.011,roadTune.roadBeta,slide)
  }
  let sliding=follow+reserve+balance
  let gain=v.assist
  if(refined(t)){
    // Caster aligns the fronts with local travel. Feed back the *measured*
    // lateral demand on the rear axle as the available grip changes.
    const rear=(v.tireFy[2]+v.tireFy[3])/Math.max(500,v.loads[2]+v.loads[3])
    const lateral=Math.atan2(v.v+v.frontAxle*v.yaw,Math.max(2,v.u))
    const demand=clamp(-Math.sign(beta)*rear/Math.max(.45,grip),0,.983)
    const attack=Math.tan(Math.asin(demand)/1.5)/(10.3*v.spec.stiffness)
    const caster=t.catch*beta+t.follow*(lateral-beta)+t.preview*clamp(betaRate,-2,2)-t.feedback*v.yaw
    const powerBias=(1-v.hand)*(1-t.opposition*unwind)
    const gas=v.throttle
    const band=evolved(t)?4*gas*(1-gas)*(.68-gas)*t.throttleBand:0
    let torque=t.preload+t.powerSteer*(gas+band)*powerBias-t.progression*slide
    if(modulated(t)){
      // Meet a gradual power oversteer with some caster before feeding
      // steering back into it. A handbrake pull or a clutch kick already
      // loads the rear tires, even before the body has turned appreciably.
      const s=v.response
      const impulse=Math.max(v.hand,smooth(.4,2.4,v.clutchImpulse))
      const falling=smooth(.043,t.loadAngle,slide)
      const broken=Math.max(impulse,falling)
      const fade=mix(11,1/t.fade,smooth(.02,.144,slide+impulse*.72+Math.max(0,Math.abs(v.yaw)-.6)*.38))
      s.onset=damp(s.onset,broken,broken>s.onset?28:fade,dt)
      // Measure sustained drive slip at both rears. A single spinning
      // inside tire cannot be used to infer the angle of the whole axle.
      const over=Math.min(v.longitudinalSlip[2],v.longitudinalSlip[3])
      const demand=smooth(.056,.245,over)
      s.rearSlide=damp(s.rearSlide,demand,1/t.lateralDelay,dt)
      const start=(1-s.onset)**2*(1-smooth(t.gasLimit,1,gas))
      const spinning=s.rearSlide*(1-smooth(.53,.98,gas))
      torque-=powerBias*(t.initialCatch*start+t.driveOn*spinning)
      torque-=t.lowGas*4*gas*(1-gas)*(1-s.onset)
      if(loaded(t)){
        const into=-request*Math.tanh(beta*13)
        const straight=1-smooth(-.18,.19,into)
        s.center=damp(s.center,straight,straight>s.center?8:19,dt)
        // Let the driver shorten the arc by unwinding even with a key held.
        // Use the rack and the loads, never rotate or slow the body directly.
        torque-=t.center*s.center*gas*(1-v.hand)
        torque-=t.bite*s.coast*(1-smooth(.035,.263,into))
        torque-=t.driveLean*smooth(.45,.95,gas)*smooth(.16,.46,slide)
      }
    }
    if(roadTune){
      // As the front tires align with their direction of travel there
      // is less force available for additional turn-in under power.
      torque-=roadTune.casterLoad*locked*smooth(.062,.355,slide)*gas
      if(continuous(roadTune))torque-=roadTune.turnRelief*v.response.scrub*smooth(.193,.49,slide)
    }
    const protection=t.ceiling*smooth(.56*limit,.98*limit,slide)
    const counter=balance*(1-t.releaseGain*.25*unwind)
    const axle=mix(.068,attack,t.forceFeedback)
    const viscous=evolved(t)?t.transition*unwind*smooth(0,.84,betaRate*Math.sign(beta)):0
    sliding=caster-Math.tanh(beta*9)*(axle+torque-protection)+counter*(1+viscous)
    if(evolved(t)){
      // Self-aligning force builds over a finite distance. A short, light
      // steer at speed should not instantly request full opposite lock.
      const loaded=smooth(.032,.23,slide)
      v.response.flex=damp(v.response.flex,loaded,v.speed/Math.max(.1,t.build*5),dt)
      sliding+=Math.tanh(beta*9)*.067*(1-v.response.flex)*(1-v.hand)
    }
    if(correcting(t)){
      // At high power an opposite input and the front tires' aligning
      // torque both catch the slide. Retain some caster on the loaded
      // axle so a short tap can trim the angle without ending the turn.
      const catching=smooth(.021,.198,beta*request)*smooth(.39,.94,gas)
      const s=v.response
      const rearSlip=Math.max(s.rearSlide,s.flex*smooth(.12,.35,slide))
      const loaded=rearSlip*(1-v.hand)*(1-v.clutch)*(1-smooth(.72,.982,s.center))
      const align=caster-Math.tanh(beta*9)*axle
      sliding=mix(sliding,align,t.powerCaster*catching*loaded)
    }
    // Partial assistance leaves more direct steering in the driver's
    // hands. Feed in extra alignment as the front tires load up, with
    // zero contribution at both ends of the assistance range.
    const extra=correcting(t)&&t.supportGain?(1-gain)*t.supportGain*v.response.flex:0
    gain+=gain*(1-gain)*(t.releaseGain+extra)*drift
  }
  const assisted=mix(road,sliding,drift)
  const direct=request*mix(maxTurn,rack,drift)
  const target=clamp(mix(direct,assisted,gain),-rack,rack)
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
