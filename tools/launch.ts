import {cars} from '../src/sim/cars'
import {Vehicle,idle,stepTime} from '../src/sim/dynamics'
import {pass} from '../src/sim/roads'
const speeds=[0,20,40,60,80,100]
for(const wet of [0,1]){
  console.log(wet?'Wet':'Dry')
  for(const car of cars){
    const results=[]
    for(const launch of [false,true]){
      const v=new Vehicle(car)
      v.place(pass.at(38))
      v.launch=launch
      const times=[]
      const samples=[]
      let over=0,spin=0,rate=0,spinTime=0
      for(let k=1;k<=2640;k++){
        v.step({...idle,throttle:1},wet,stepTime,true)
        if(v.kmh>=speeds[times.length])times.push(k*stepTime)
        if(v.limiter>0)over+=stepTime
        if(Math.abs(v.longitudinalSlip[3])>.208)spinTime+=stepTime
        if(k>12)spin=Math.max(spin,v.longitudinalSlip[3])
        rate=Math.max(rate,v.traction||0)
        if(k%60===0&&k<=600)samples.push((v.rpm/1000).toFixed(1)+'-'+Math.round(100*(v.traction||0)))
        if(times.length===speeds.length)break
      }
      results.push([times.at(-1)!.toFixed(2),over.toFixed(2),spinTime.toFixed(2),spin.toFixed(2),rate.toFixed(2)].join(' ')+' '+(launch?samples.join(' '):''))
    }
    console.log(car.id,results.join(' / '))
  }
}
