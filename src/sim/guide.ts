import {angle,clamp} from './math'
import type { Route } from './roads'
import type { Vehicle } from './dynamics'

export type Corner={
  entry:number,apex:number,exit:number,turn:number,bend:number
}

const saved=new Map<Route,Corner[]>()
// Measure signed heading changes along the complete route, including the
// transitions between streets. Fold a compound bend into one advance call.
export function notes(route:Route):Corner[]{
  const known=saved.get(route)
  if(known)return known
  const points:Corner[]=[]
  for(let s=3;s<route.length-3;s+=3){
    const near=route.at(s-3),far=route.at(s+3)
    const turn=angle(far.a-near.a)
    const bend=Math.min(.082,Math.abs(turn)/6)
    if(bend<(route.express?.00217:.0066))continue
    const prev=points.at(-1)
    if(prev && Math.sign(turn)===Math.sign(prev.turn) && s-prev.exit<27){
      prev.exit=s+1.5
      prev.turn+=turn*.5
      if(bend>prev.bend){
        prev.apex=s
        prev.bend=bend
      }
    }else points.push({entry:s-1.5,apex:s,exit:s+1.5,turn:turn*.5,bend})
  }
  const turns=points.filter(point=>Math.abs(point.turn)>.373 || point.bend>.019)
  saved.set(route,turns)
  return turns
}

export function instruction(route:Route,progress:number,vehicle:Vehicle,wet:number){
  const corner=notes(route).find(t=>t.apex+5>progress)
  if(!corner)return null
  const m=Math.max(0,corner.entry-progress)
  const distance=Math.max(0,corner.apex-progress)
  const sight=route.express?clamp(vehicle.speed**2*.094+vehicle.speed*1.8,106,535):clamp(4.1*vehicle.speed+36,72,182)
  if(m>sight||distance>(route.express?641:230))return null
  const acceleration=9.80665*vehicle.spec.grip*(1-.255*wet)
  const speed=Math.sqrt(.869*acceleration/corner.bend)
  const braking=(vehicle.speed**2-speed**2)/(2*.664*acceleration)
  const slow=vehicle.speed>speed+1.33 && braking+vehicle.speed*.628>Math.max(0,Math.min(m+9,distance))
  return {corner,m,slow,kmh:Math.round(speed*3.6/5)*5,side:Math.sign(corner.turn),hairpin:Math.abs(corner.turn)>2.03}
}
