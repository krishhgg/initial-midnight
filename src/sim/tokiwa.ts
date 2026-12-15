import type {Road} from './roads'

// The deck ends on existing road section boundaries. Every chord, joint,
// railing and light uses this same chainage and crossfall.
export const tokiwa={first:440,last:473,panels:12,seat:1.671,rib:5.917}
export function nearTokiwa(road:Road,s:number,margin=0){
  return road.kind==='gorge'&&s>=road.points[tokiwa.first].s-margin&&s<=road.points[tokiwa.last].s+margin
}
export function riverSpan(gorge:Road) {
  const {first,last,seat,panels,rib}=tokiwa
  const start=gorge.points[first].s,end=gorge.points[last].s,length=end-start
  const bay=(length-2*seat)/panels
  const roof=[.971,7.543,8.686,9.52,10.136,10.491,10.61,10.491,10.136,9.52,8.686,7.543,.971]
  return {start,end,half:gorge.width/2,length,seat,bay,panels,rib,roof}
}

export function tokiwaSurvey(gorge:Road){
  const span=riverSpan(gorge)
  const nodes=Array.from({length:385},(_,i)=>{
    const {x,y,z,a,bank}=gorge.at(span.start+span.length*i/384)
    return [x,y,z,Math.cos(a),Math.sin(a),bank]
  })
  return {...span,nodes}
}
