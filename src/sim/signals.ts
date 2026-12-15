import {gulfIntersections} from './bay'
import {laneways,roads} from './roads'
import { wrap } from './math'

// An approach gets 13 seconds of green and 3 of amber. Both directions
// stay red for 2 seconds before the crossing street opens.
export const cycle=36
export const crossings=[540,720,900].flatMap((z,j)=>[-320,-90,145,400].map((x,i)=>({
  x,z,phase:wrap(-i*5.56+j*4.76,cycle),
  roads:roads.map(r=>r.project(x,z)).filter(p=>p.d<.5)
}))).concat([...gulfIntersections,...laneways.filter(p=>!gulfIntersections.some(q=>(p.x-q.x)**2+(p.z-q.z)**2<.25))].map(({x,z},i)=>({x,z,phase:wrap(6.1*i+4.8,cycle),roads:roads.map(r=>r.project(x,z)).filter(p=>p.d<.5)})))
export function offset(crossing:{phase:number},a:number){
  return crossing.phase+(Math.abs(Math.sin(a))<.707?18:0)
}
export function lamp(second:number,phase:number){
  const x=wrap(second+phase,cycle)
  return x<13?'green':x<16?'amber':'red'
}
