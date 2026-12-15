import {clamp,mix,smooth} from './math'
import type {Contact,Road} from './roads'

// Rising ground on the outside of the third turn. The line follows the
// surveyed left shoulder, including the grade and crossfall at each post.
export const batter={first:646,columns:104,step:2.064,row:1.578,toe:1.264,span:13}
const {first,columns,step,row,toe,span}=batter
export const slopeEnd=first+columns*step
export const ribs=columns/span

function layers(s:number){
  const distance=s-first
  const rise=4.18+4.33*smooth(0,61,distance)-4.82*smooth(42,89,distance)
    +6.22*smooth(94,137,distance)-2.81*smooth(137,167,distance)
    +1.45*smooth(173,185,distance)+.648*Math.sin(distance*.124)+.312*Math.cos(distance*.286)
  return 1.95+rise*smooth(-8,26,distance)*smooth(slopeEnd+1,slopeEnd-23,s)
}
export function columnRows(i:number){
  return Math.floor(layers(first+(i+.5)*step))
}

export function terrainBank(hit:Contact,h:number){
  const s=hit.s,d=-hit.offset
  if(s<first-18||s>slopeEnd+18||d<9.02||d>31.1)return h
  // Keep the triangles of the coarser underlying ground behind the
  // dressed face. The dense mesh meets it several metres past the crest.
  const foundation=hit.y-.24
  const cut=foundation+Math.min(1.193*(d-9.02),toe+row*layers(s)+.26)
  const t=smooth(first-18,first+2,s)*smooth(slopeEnd+18,slopeEnd-2,s)
  return mix(h,Math.max(h,cut),smooth(9.02,11.2,d)*smooth(31.1,23.8,d)*t)
}

// Blender interpolates the survey by column number. Unit vectors stay
// continuous when the road bearing wraps through south.
export function slopeSurvey(road:Road){
  const subdivisions=4
  const line=Array.from({length:columns*subdivisions+1},(_,i)=>{
    const u=i/subdivisions,s=first+u*step
    const p=road.at(s)
    const high=Math.max(columnRows(clamp(Math.floor(u),0,columns-1)),columnRows(clamp(Math.ceil(u)-1,0,columns-1)))
    const crest=Math.max(high+.34,layers(s)+.072)
    return [p.x,p.y-p.bank*5.783,p.z,Math.cos(p.a),Math.sin(p.a),crest]
  })
  return {line,subdivisions,...batter,rows:Array.from({length:columns},(_,i)=>columnRows(i))}
}
