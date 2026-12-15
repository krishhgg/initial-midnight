import { clamp,mix,noise,smooth } from './math'
import type {Contact,Road} from './roads'

// The upper and lower decks span the same stream. End stations use
// road samples so the shoulders and abutments share exact seam vertices.
export const spans=[
  {name:'akane',first:746,last:764},
  {name:'futaba',first:804,last:820},
]
export const onSpan=(s:number,pad=0)=>s>=1935.792-pad&&s<=1982.505+pad||s>=2086.319-pad&&s<=2127.853+pad

export function bridgeSurvey(road:Road){
  return spans.map(({name,first,last})=>{
    const start=road.points[first].s,length=road.points[last].s-start
    const nodes=Array.from({length:257},(_,i)=>{
      const {x,y,z,a,bank}=road.at(start+length*i/256)
      return [x,y,z,Math.cos(a),Math.sin(a),bank]
    })
    return {name,half:road.width/2,length,nodes}
  })
}

// Cross sections are specified by southing, easting, half width and
// downstream tangent. Cubic Hermite interpolation keeps the bends smooth.
const sections=[
  [-222,147,7,-.28],[-203,140.7,12.1,-.44],[-186,135.2,9.3,-.135],[-152,138.1,6.29,.12],
  [-131,136,8.23,-.36],[-110,122,6.912,-.94],[-79,91.61,8.78,-.773],[-52,81.854,6.2,-.23],
  [-33,79.39,7.46,-.03],[-11,75.173,6.33,-.156],[10,73.435,9.452,.104],[34.8,77.213,7.659,.177],
  [63,92.442,6.19,.25],[88,87.953,7.731,-.728],[109,75.51,6.47,-.211],[132,81.827,7.032,.635],
  [158,97.692,6.07,.823],[187,117.321,5.782,.213],[209,110.443,7.06,-.71],[244,95.178,12.311,-.06],
  [263,98.43,10.77,.316],[285,109.374,5.973,.539],
]
function section(z:number){
  let a=0,b=sections.length-1
  while(b>a+1){
    const c=(a+b)>>1
    if(z>=sections[c][0])a=c;else b=c
  }
  return a
}
export function brookX(z:number){
  const i=section(z),a=sections[i],b=sections[i+1],h=b[0]-a[0]
  const t=clamp((z-a[0])/h)
  return mix(a[1],b[1],t*t*(3-2*t))+h*t*(1-t)*((1-t)*a[3]-t*b[3])
}
export function halfStream(z:number){
  const i=section(z),a=sections[i],b=sections[i+1]
  return mix(a[2],b[2],smooth(a[0],b[0],z))+.49*Math.sin(.31*z+1.37)+.417*Math.sin(.711*z)
}
export const reaches=[
  {lo:-222,hi:-164,y:86.58,slope:0},
  {lo:-164,hi:-60,y:86.58,slope:.241},
  {lo:-60,hi:77,y:61.516,slope:.089},
  {lo:77,hi:221,y:49.323,slope:.162},
  {lo:221,hi:285,y:25.995,slope:0},
]
export function brookY(z:number){
  const r=reaches[z< -164?0:z< -60?1:z<77?2:z<221?3:4]
  return r.y-(z-r.lo)*r.slope
}
export const plunge={x:140,z:-197.5,y:86.58,dx:.8351646544,dz:-.55}
export function fallPoint(u:number,w:number){
  const {x,z,dx,dz}=plunge
  return {x:x+dx*u-dz*w,z:z+dz*u+dx*w}
}
export function streamClearing(x:number,z:number,pad=0){
  if(x<31||x>221||z< -273||z>305)return false
  if(z> -244&&z< -161&&x>104&&x<192&&Math.abs((x-140)*.55+(z+197.5)*.835)<25+pad)return true
  if(z> -221&&z< -164&&x>81&&x<138)return true
  if(z> -49&&z<55&&x>55&&x<128&&Math.abs(z)<38)return true
  return Math.abs(x-brookX(z))<halfStream(z)+2.59+pad
}
export function ravineCut(x:number,z:number,land:number,hit:Contact|null){
  const edge=hit?.edge??100
  const deck=hit?.road.kind==='nanase'&&onSpan(hit.s,-.3)
  const weight=deck?1:smooth(1.38,6.56,edge)
  if(weight<=0)return land
  let surface=land
  const u=(x-140)*plunge.dx+(z+197.5)*plunge.dz
  const w=(x-140)*.55+(z+197.5)*plunge.dx
  if(u>1&&u<99&&Math.abs(w)<58){
    const rough=noise(x*.097,z*.082)*5.3
    const steps=smooth(2,17,u)*15.4+smooth(18,39,u)*24.59+smooth(4,29,Math.abs(w))*9.7
    const rock=87.87+steps+rough
    surface=mix(surface,rock,smooth(57,27,Math.abs(w))*smooth(1,12,u)*smooth(99,45,u))
  }
  const fade=smooth(-222,-205,z)*smooth(285,267,z)
  if(fade>0){
    const dx=x-brookX(z),width=halfStream(z),distance=Math.abs(dx)
    const bank=distance-width
    if(bank<19.93){
      const floor=brookY(z)
      const riffle=noise(.258*x,.257*z)+noise(x*.58,z*.433)*.36
      const depth=mix(2.22,3.292,smooth(7.39,10.5,width))
      const bed=floor-Math.min(depth,Math.max(0,-bank)*.672)+riffle*.493
      const walls=bed+Math.max(-.5,bank)*.65
      const crest=Math.max(surface,floor+1.7)
      const side=mix(walls,crest,smooth(.73,13.61,bank))
      surface=mix(surface,side,fade*smooth(19.93,12.823,bank))
    }
  }
  return mix(land,surface,weight)
}
