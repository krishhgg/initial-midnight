import {idle,stepTime as dt,Vehicle} from '../src/sim/dynamics'
import {cars} from '../src/sim/cars'
import {pass} from '../src/sim/roads'
import {preset,presets} from '../src/sim/setup'
import {tirePressure} from '../src/sim/thermal'

export function sweep(car:number,mode:number,wet=0,time=9){
  const v=new Vehicle(cars[car])
  v.setup=preset(v.spec,mode)
  v.place(pass.at(0))
  let n=0
  while(v.kmh<100&&n<2400){v.step({...idle,throttle:1},wet,dt,true);n++}
  const start=v.distance
  while(v.kmh>1&&v.distance-start<180)v.step({...idle,brake:1},wet,dt,true)
  const brake=v.distance-start
  v.place(pass.at(0),17.4)
  let drift=0,slip=0,peak=0,skid=0
  const initial=tirePressure(v,2)
  for(let j=0;j<time/dt;j++){
    v.step({...idle,throttle:j<80?.23:1,steer:1,handbrake:j>=30&&j<75?1:0},wet,dt,true)
    if(v.isDrifting&&j>134){
      drift+=dt;slip+=Math.abs(v.slip)*dt
    }
    peak=Math.max(peak,...v.tread)
    skid+=v.skid*dt
  }
  const twod=(x:number)=>+x.toFixed(2)
  return {id:v.spec.id,preset:presets[mode],wet,zeroTo100:twod(n*dt),brake:twod(brake),drift:twod(drift),
    angle:Math.round(slip*180/Math.PI/Math.max(drift,dt)),exit:Math.round(v.kmh),skid:twod(skid),
    peak:Math.round(peak),carcass:v.carcass.map(Math.round),tread:v.tread.map(Math.round),rise:twod(tirePressure(v,2)-initial)}
}
if(import.meta.main){
  for(const i of cars.keys())for(const mode of presets.keys())for(const wet of [0,1]){
    console.log(JSON.stringify(sweep(i,mode,wet)))
  }
}
