import {fleet,westRuns,Lane, Motorist} from '../src/sim/traffic'
import {wrap,distance,angle} from '../src/sim/math'
import {Vehicle,stepTime} from '../src/sim/dynamics'
import {cars} from '../src/sim/cars'

export function approach(lane:Lane,j:number,spec=fleet[5],wet=.8){
  const cross=lane.stops[j]
  const player=new Vehicle(cars[0])
  const start=wrap(cross.s-75,lane.length)
  player.place(lane.at(cross.s+183))
  const van=new Motorist(lane,start,spec,'#ffffee',14.77)
  van.remote=false
  let impacts=0,maxDeviation=0,peakHeading=0,curve=0,edge=-100
  for(let k=0;k<2400;k++){
    const v=van.vehicle
    const prev=v.impactCooldown
    van.tick(wet,player,[van],stepTime)
    if(v.impactCooldown>prev)impacts++
    const p=lane.at(van.s)
    curve=Math.max(curve,Math.abs(p.bend))
    maxDeviation=Math.max(distance(p,v),maxDeviation)
    edge=Math.max(v.road?.edge??Infinity,edge)
    peakHeading=Math.max(Math.abs(angle(v.a-p.a)),peakHeading)
    if(wrap(van.s-start,lane.length)>138)break
  }
  return {x:Math.round(cross.crossing.x),z:Math.round(cross.crossing.z),side:cross.turn,curve,maxDeviation,peakHeading,edge,impacts,dist:wrap(van.s-start,lane.length)}
}
if(process.argv[1]?.endsWith('turnouts.ts')){
  for(const r of westRuns)for(const d of [-1,1]){
    const l=new Lane(r,d)
    for(let i=0;i<l.stops.length;i++)console.log(d,...Object.values(approach(l,i)).map(a=>Math.round(a*100)/100))
  }
}
