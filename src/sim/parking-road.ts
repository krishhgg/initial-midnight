import {clamp} from './math'
import {Road,Route,type Sample,type Contact} from './roads'
import {deckY,flightStart,levelAt,onBlock,parking,parkingBoundary,rampGrade,rise} from './parking'

const {street,gate,west,east,north,south,z,base,slot,lip,half,lead,straight,loop,length,turn,radius,stairs,top,storey}=parking
const eastbound=Math.PI*.5

// Use the circle and its tangents directly on the tight return bends.
// The regular samples are for the route projection and map polyline.
export function parkingLine(s:number,offset=0):Sample{
  s=clamp(s,0,length)
  if(s<lead)return {x:street+s,y:base,z:north+offset,a:eastbound,s,slope:0,bank:0,bend:0}
  const floor=Math.floor((s-lead)/loop)
  const station=s-flightStart(floor)
  if(station<straight){
    const x=west+station
    return {x,y:deckY(floor)+rise(x),z:north+offset,a:eastbound,s,slope:rampGrade(x),bank:0,bend:0}
  }
  const y=deckY(floor+1)
  if(station>=straight+turn&&station<loop-turn+.00001)
    return {x:east-(station-straight-turn),y,z:south-offset,a:-eastbound,s,slope:0,bank:0,bend:0}
  const end=station<straight+turn
  const u=(station-(end?straight:loop-turn))/radius
  const r=(radius-offset)*(end?1:-1)
  return {x:(end?east:west)+r*Math.sin(u),y,z:z-r*Math.cos(u),
    a:u+(end?eastbound:-eastbound),s,slope:0,bank:0,bend:1/radius}
}

const spans=Math.ceil(length/1.95)
class ParkingRoad extends Road {
  constructor(){
    super('nankoParking','parking',half*2,[[street,north,base],[west,north,base]])
    this.length=length
    this.points=Array.from({length:spans+1},(_,i)=>parkingLine(length*i/spans))
    this.syncSegments()
  }
  override at(s:number,d=0){return parkingLine(s,d)}
}
export const parkingRoad=new ParkingRoad()
export const skyDeck=new Route([[parkingRoad,22,length-4]])
export const downRamp=new Route([[parkingRoad,length-5,23]])
export const rooftopPoint=length-27

export function inGarage(x:number,pz:number){
  return onBlock(x,pz)||x>=gate&&x<=west&&Math.abs(pz-north)<=half
}

// The same (x,z) occurs on five different levels. Infer the flight
// from the suspension height, then recover the distance on that flight.
export function parkingContact(x:number,pz:number,h=base):Contact|null{
  const hit=parkingBoundary(x,pz,h)
  if(!hit||x<gate-.088)return null
  let s:number
  const floor=levelAt(x,h,pz)
  if(x<west&&h<base+storey*.5){
    s=x-street
  }else if(x>=east){
    const u=Math.atan2(x-east,z-pz)
    s=flightStart(Math.max(0,floor-1))+straight+radius*u
  }else if(x<west&&floor<stairs){
    const u=Math.atan2(west-x,pz-z)
    s=flightStart(floor)-turn+u*radius
  }else if(pz<=slot+lip*.5&&x>=west&&floor<stairs){
    s=flightStart(floor)+x-west
  }else {
    s=flightStart(Math.max(0,floor-1))+straight+turn+east-Math.max(west,x)
  }
  const p=parkingLine(s)
  if(Math.abs(p.y-h)>storey*.5+.022||p.y>top+.1)return null
  const dx=x-p.x,dz=pz-p.z
  const offset=dx*Math.cos(p.a)+dz*Math.sin(p.a)
  return {...p,road:parkingRoad,d:Math.hypot(dx,dz),offset,edge:1.5-hit.clearance,
    i:clamp(Math.floor(s/length*spans),0,spans-1)}
}
