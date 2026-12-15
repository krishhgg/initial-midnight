import {cars} from '../src/sim/cars'
import {pass} from '../src/sim/roads'
import {Vehicle, idle,stepTime} from '../src/sim/dynamics'
import {clamp} from '../src/sim/math'

export function countersteer(id:number,assist:number,wet:number,delay:number,trace=false){
 const v=new Vehicle(cars[id])
 v.assist=assist
 v.place(pass.at(22),19)
 let peak=0,sliding=0,rack=0,spun=false,first=Infinity
 let steer=1
 for(let n=0;n<600;n++){
   if(v.slip<-.09&&first===Infinity)first=n
   const recover=n>=first+delay
   if(recover&&n%4===0)steer=clamp((v.slip*1.18-v.yaw*.161)/v.spec.lock,-1,1)
   v.step({...idle,throttle:n<156?.24:.52,handbrake:n>=34&&n<74?1:0,steer},wet,stepTime,true)
   if(v.isDrifting)sliding+=stepTime
   rack=Math.max(rack,-v.steer)
   peak=Math.max(peak,Math.abs(v.slip))
   if(v.u<0)spun=true
   if(trace&&n%18===0)console.log(n,[v.u,v.v,v.slip*57.3,v.yaw,v.steer,steer].map(x=>+x.toFixed(2)))
 }
 return {id:v.spec.id,assist,wet,delay,spun,rack,sliding,peak,final:Math.abs(v.slip),speed:v.u}
}
if(process.argv[1]?.endsWith('/recovery.ts')){
 for(const assist of [0,.57,1])for(const delay of [0,6,12,18]){
   const results=[]
   for(const wet of [0,1])for(const i of cars.keys())results.push(countersteer(i,assist,wet,delay))
   console.log(assist, delay, results.map(r=>Math.round(r.peak*57.296)+(r.spun?'*':r.final>.05?'!':'')).join('/'),'speed',Math.round(Math.min(...results.map(r=>r.speed))*3.6))
 }
}
