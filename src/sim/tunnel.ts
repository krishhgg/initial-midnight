import {flightStart,parking} from './parking'
import {archShade} from './megane'
import {millRoof,timber} from './timber'
import {overhead} from './canopies'
import {gallery} from './nanase'
import {boreLine} from './bay'
import { karasu, shiosai, main, type Contact, type Road } from './roads'
import { roofDepth } from './station'
import { smooth } from './math'

export const westBore = { road: karasu, start:448, end:728 }
export const minatoBore={road:shiosai,start:shiosai.project(boreLine.east,boreLine.z).s,end:shiosai.project(boreLine.west,boreLine.z).s}
function depth(road:Road,s:number){
  if(road.kind==='parking')return Math.min(s-12.5,flightStart(parking.stairs-1)+parking.canopyEnd-parking.west-s)
  if(road.kind==='nanase')return Math.min(s-gallery.start,gallery.end-s)
  const span=road===shiosai?minatoBore:westBore
  return road===span.road?Math.min(s-span.start,span.end-s):-Infinity
}
export function underCover(road:Road,s:number,extra=0){
  return depth(road,s)>=-extra
}
// A roof blocks falling rain before it noticeably affects the engine echo.
// Mist blows between the columns on the valley side. Each axle emerges
// from the dry line in turn at the end of a covered section.
export function galleryWater(wet:number,s:number,d:number){
  if(d< -10&&s>timber.s+40&&s<timber.s+82)return wet*(1-.871*millRoof(s-timber.s,-d))
  const inward=Math.min(s-gallery.start,gallery.end-s)
  const mist=.132+.546*smooth(-.839,-5.92,d)
  return wet*(1-(1-mist)*smooth(0,15.8,inward))
}
export function enclosure(p:Contact|null) {
  if(p?.road.kind==='parking')return .871*overhead(p.x+p.offset*Math.cos(p.a),p.y,p.z+p.offset*Math.sin(p.a))
  if(p?.road.kind==='katsura')return .39*archShade(p.x+p.offset*Math.cos(p.a),p.y,p.z+p.offset*Math.sin(p.a))
  if(p&&p.x>1151&&p.z> -796)return .479*overhead(p.x+p.offset*Math.cos(p.a),p.y,p.z+p.offset*Math.sin(p.a))
  if(p?.road.kind==='nanase'&&p.offset< -10&&p.s>timber.s+40)return .654*millRoof(p.s-timber.s,-p.offset)
  if(p?.road.kind==='nanase')return .971*smooth(-.67,4.36,depth(p.road,p.s))
  if(p?.road===main)return .923*roofDepth(p.x,p.z+p.offset)
  return p?smooth(-2.4,15,depth(p.road,p.s)):0
}
export function surfaceWater(wet:number,p:Contact|null){
  if(p?.road===main)return wet*(1-.85*roofDepth(p.x,p.z+p.offset))
  if(!p)return wet
  if(p.road.kind==='katsura')return wet*(1-archShade(p.x+p.offset*Math.cos(p.a),p.y,p.z+p.offset*Math.sin(p.a)))
  if(p.x>1151&&p.z> -796)return wet*(1-overhead(p.x+p.offset*Math.cos(p.a),p.y,p.z+p.offset*Math.sin(p.a)))
  if(p.road.kind==='nanase')return galleryWater(wet,p.s,p.offset)
  const inward=depth(p.road,p.s)
  return wet*(1-.946*smooth(0,27,inward))
}
// The renderer uses seven short line segments for portal lighting and wetness.
export const tunnelSamples=Array.from({length:8},(_,i)=>{
  const p=westBore.road.at(westBore.start+(westBore.end-westBore.start)*i/7)
  return [p.x,p.y,p.z,p.s]
}).flat()
