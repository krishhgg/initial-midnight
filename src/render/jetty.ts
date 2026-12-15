import {launchTrail} from './shipwater'
import type {DrawList} from './draw'
import {cruise,pier} from '../sim/cruise'
import {tsubaki,waterLine} from '../sim/roads'
import {villageLimits} from '../sim/cove'
import {TAU,random} from '../sim/math'
import {white,transform,type World} from './mesh'
import {pavement} from './quayside'

export function landing(world:World){
  const station=villageLimits.pier
  const origin=pavement(station,0)
  const rng=random(54719)
  world.add('umiPier',origin,685)
  world.add('umiKiosk',origin,772)
  for(const [u,d,h,r] of [
    [-10.4,9.39,2.531,6.288],[-3.18,9.166,3.487,6.254],[3.16,9.166,3.487,6.233],
    [9.74,7.814,2.145,6.521],[-11.436,32.424,1.448,8.528],[11.436,32.424,1.448,8.528],
  ]){
    const p=tsubaki.at(station+u,d)
    world.light([p.x,p.y+.082+h,p.z],d>18?[.875,.813,.631]:[1,.639,.324],r)
  }
  for(const [u,d,h,a,id,s,roof] of [
    [9.735,9.326,.257,3.289,6,.969,1],[9.421,7.234,0,.089,4,1,0],
    [10.552,6.912,0,-.55,5,1.071,0],[-13.22,8.694,0,-2.071,7,.929,1],
    [-12.183,8.866,0,-1.938,3,1.02,1],[-.896,17.312,-.764,.1,8,.931,0],
    [-3.243,31.608,-2.302,.931,0,.968,0],[-2.334,31.222,-2.302,-.376,3,1.047,0],
    [4.745,30.848,-2.302,-.578,9,.944,0],
    [-9.716,10.046,-.002,3.091,8,1.015,3],[-8.921,10.052,-.006,3.217,4,1.032,3],
  ])world.add('local'+id,pavement(station+u,d,h,a,s),152,white,[12,TAU*rng(),id===7?1:0,roof])
  for(const [u,d,size,j] of [[-14.936,8.571,1.322,0],[-6.124,8.792,.923,3],[6.238,8.039,.741,2],
    [13.397,8.212,1.091,1],[14.048,8.643,.849,0],[13.986,11.153,1.361,3]]){
    world.add('tsubaFlora'+j,pavement(station+u,d,0,rng()*TAU,size),147,white,[57,TAU*rng(),0,0])
  }
  for(let j=0;j<3;j++)world.add('bicycle',pavement(station-17.123-j*.917,10.483,0,.121-.472*rng()),131)
}

const seats=[
  [.457,.474,1.756,.009,6,1.016],
  [-1.377,.493,-4.822,-.294,2,.992],[-.694,.486,-4.826,.135,8,1.014],
  [1.366,.461,-4.842,.274,4,1.053],[-1.367,.487,-3.481,-.189,3,1.012],
  [1.355,.497,-3.482,.189,1,.986],[.674,.472,-3.481,-.291,7,1.024],
  [-1.36,.479,-2.13,-.22,9,1.02],[1.36,.482,-2.121,.297,0,.997],
].map(([x,y,z,yaw,id,size],i)=>({name:i?'local'+id:'localSkipper',m:transform(x,y,z,yaw,size),phase:i*1.73+.971}))

export function cruiseLaunch(list:DrawList,seconds:number,x:number,z:number,view:Float32Array){
  if(Math.abs(x-pier.x)>984||Math.abs(z-pier.z)>938)return
  const p=cruise(seconds)
  const hull=transform(p.x,waterLine+p.heave,p.z,p.a,1,p.pitch,p.list)
  list.add('umiTour',hull,white,[48,1,0,p.speed],true,798)
  const y=pier.y+.082-2.302+.101
  const resting=waterLine+.979+p.heave+1.676*p.list+.032
  const angle=(1-p.boarding)*-1.488+p.boarding*Math.atan2(y-resting,1.051)
  list.add('umiFootbridge',transform(pier.x,y,pier.z+33.539,0,1,angle),white,[48,0,0,0],true,284)
  if((x-p.x)**2+(z-p.z)**2<209**2){
    if(p.boarding<.997){
      const chain=transform(1.948,1.438-.373*p.boarding,.906*p.boarding,0,[1,1,1-p.boarding])
      list.add('umiChain',chain.premultiply(hull),white,[48,0,0,0],true,137)
    }
    for(let i=0;i<seats.length;i++){
      const {name,m,phase}=seats[i]
      list.add(name,m.clone().premultiply(hull),white,[12,phase,name==='local7'?1:0,i===0?1:3],true,147)
    }
  }
  launchTrail(view,p)
}
