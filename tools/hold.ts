import {cars} from '../src/sim/cars'
import {pass} from '../src/sim/roads'
import {baseline,keyboard} from '../src/sim/calibration'
import {preset,driftAssist} from '../src/sim/setup'
import {Vehicle,stepTime} from '../src/sim/dynamics'

// Feed button states, including steering ramp, through the same physics
// clock as the live game. Use a level surface so every car has room to turn.
export function hold(id:number,wet:number,hand:number,setup=0,side=1,turn=1.25,kph=64,delay=.14){
  const car=new Vehicle(cars[id])
  car.assist=setup===1?driftAssist:1
  car.setup=preset(car.spec,setup)
  car.place(pass.at(12),kph/3.6)
  car.gear=2
  let steer=0,peak=0,drift=0,last=0,grip=0
  for(let i=0;i<552;i++){
    const t=i*stepTime
    if(i%2===0)steer=keyboard(steer,t<turn?side:0,baseline.turn,stepTime*2)
    const on=t>=delay&&t<delay+hand
    const gas=t<turn+.087&&!on?1:0
    car.step({throttle:gas,brake:0,steer,handbrake:on?1:0},wet,stepTime,true)
    peak=Math.max(peak,Math.abs(car.slip)*180/Math.PI)
    if(car.isDrifting){drift+=stepTime;last=t}
    if(t>=turn&&Math.abs(car.slip)<.045&&!grip)grip=t-turn
  }
  return {peak,drift,last,grip,end:Math.abs(car.slip)*180/Math.PI,kph:car.kmh}
}
if(process.argv[1]?.endsWith('hold.ts')){
  for(const id of cars.keys())for(const tune of [0,1])console.log(cars[id].id,tune,...[0,1].flatMap(wet=>[.14,.27,.42].map(pulse=>{
    const s=hold(id,wet,pulse,tune)
    return [Math.round(s.peak),s.drift.toFixed(1),s.grip.toFixed(1),Math.round(s.kph)].join('/')
  })))
}
