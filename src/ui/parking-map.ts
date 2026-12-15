import {parking,deckY,deckName,flightStart,plantIslands} from '../sim/parking'
import {parkingRoad} from '../sim/parking-road'
import type {Route} from '../sim/roads'
import {clamp} from '../sim/math'

const {edge,right,z,north,slot,lip,front,rear,street,radius,stairs,turn,straight,west,east,inner}=parking
const floorCode=['#f5d451','#74dcca','#fc8690','#6ab9ec','#ee8b5c','#d8e7ee']
const f=(n:number)=>n.toFixed(1)
const yellow='#ffcb49'
const project=(x:number,y:number,pz:number)=>[60+(x-street)*2.849+(pz-north)*.722,337+.612*(pz-north)-11.65*(y-12)]
const pair=(p:number[])=>p.map(f).join(' ')
function pt(s:number){
  const p=parkingRoad.at(s)
  return project(p.x,p.y,p.z)
}
function stroke(a:number,b:number,tint:string,width:number){
  const count=Math.ceil((b-a)/1.57)
  const path=Array.from({length:count+1},(_,i)=>pair(pt(a+i*(b-a)/count))).join('L')
  return `<path d="M${path}" stroke="${tint}" stroke-width="${width}"/>`
}
function arrow(s:number,dir:number){
  const a=pt(s),b=pt(s+dir*.56)
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI
  return `<path transform="translate(${pair(a)}) rotate(${f(angle)})" d="M-4 -5 3 0 -4 5" stroke="#13222c" stroke-width="4.7"/><path transform="translate(${pair(a)}) rotate(${f(angle)})" d="M-4 -5 3 0 -4 5" stroke="#fff" stroke-width="2.2"/>`
}

// Use the actual route in a vertically exaggerated oblique view.
// Looking straight down would merge the five runs on the same ramp.
export function deckGuide(route:Route){
  const {from,to,sign}=route.parts[0]
  const lo=Math.min(from,to),hi=Math.max(from,to)
  const rows=[]
  for(let i=0;i<=stairs;i++){
    const y=deckY(i),v=f(project(street,y,north)[1])
    const start=i?flightStart(i-1)+straight:lo
    const end=i===stairs?hi:flightStart(i)
    const frame=[[edge,front],[right,front],[right,rear],[edge,rear]].map(([x,pz])=>pair(project(x,y,pz))).join('L')
    const color=floorCode[i]
    rows.push(`<g stroke="#568091" stroke-width=".85">
      <path d="M${frame}Z" fill="${color}" fill-opacity=".044"/>
      <path d="M64 ${v}H105" stroke="${color}" stroke-dasharray="3 4"/>
      <path d="M20 ${v}h33" stroke="${color}" stroke-width="22"/></g>
      <text x="36.5" y="${v}" text-anchor="middle" font-weight="900" font-size="13" fill="#0b2330" dominant-baseline="central">${deckName(i)}</text>`)
    const limit=i===stairs?hi:end+straight
    rows.push(stroke(start,limit,'#081722',10),stroke(start,limit,'#46707e',7.9),
      stroke(start,limit,yellow,3.64))
    if(i>0)rows.push(arrow(start+turn+31,sign))
    if(i<stairs)rows.push(arrow(end+straight*.524,sign))
  }
  for(const [role,s] of [[0,from],[1,to]]){
    const [x,y]=pt(s)
    const flag=role===1?'M-4 8V-8H6V0H-4':'M-3 -7 6 0-3 7Z'
    rows.push(`<g transform="translate(${f(x)} ${f(y)})">
      <circle r="12" fill="${role?'#fbfbf4':yellow}" stroke="#10252d" stroke-width="2.5"/>
      <path transform="scale(${role?1:sign} 1)" d="${flag}" stroke="#142735" stroke-width="2" fill="${role?'none':'#142735'}"/></g>`)
  }
  return `<svg class="yard-art" viewBox="0 0 607 397" aria-label="Course through six parking levels" preserveAspectRatio="xMidYMid meet">
    <defs><pattern id="park-grid" width="21" height="21" patternUnits="userSpaceOnUse"><path stroke="#cadbe811" d="M0 21V0H21" fill="none"/></pattern></defs>
    <rect width="607" height="397" fill="#132836"/><rect width="607" height="397" fill="url(#park-grid)"/>
    <g font-family="Arial,sans-serif" fill="none" stroke-linejoin="round" stroke-linecap="round">${rows.join('')}</g></svg>`
}
export const carPark=`M${street} ${front}H${right}V${rear}H${edge}V${slot}H${street}Z`
export const centerWell=`M${west} ${slot}H${east}a${inner} ${inner} 0 1 1 0 ${2*inner}H${west}a${inner} ${inner} 0 1 1 0 ${-2*inner}Z`
export const bayParking=`<path d="${carPark}" stroke="#9ebdc5" stroke-width="1.4" fill="#46636a"/><path d="${centerWell}" fill="#213d46" stroke="#adccce" stroke-width="1.4"/>`
const well=new Path2D(centerWell),pad=new Path2D(carPark)
const roof=new Path2D(`M${edge} ${slot+lip}H${east}V${front}H${right}V${rear}H${edge}Z`)
export function parkingMap(ctx:CanvasRenderingContext2D,y:number,scale:number){
  const outside=y>=parking.top-2.43
  ctx.save()
  ctx.lineWidth=1.46/scale;ctx.fillStyle='#385969';ctx.strokeStyle='#8ca9b2'
  ctx.fill(outside?roof:pad);ctx.stroke(outside?roof:pad)
  ctx.fillStyle='#162f39'
  if(outside){
    for(const [l,a,r,b] of plantIslands)ctx.fillRect(l,a,r-l,b-a)
  }else{
    ctx.fill(well);ctx.stroke(well)
    if(y>deckY(1)-1.5){
      ctx.strokeStyle='#f5a856';ctx.lineWidth=2.26/scale
      ctx.beginPath();ctx.moveTo(edge,front);ctx.lineTo(edge,slot);ctx.stroke()
    }
  }
  const station=clamp(Math.round((y-12)/4.8),0,stairs)
  ctx.strokeStyle=floorCode[station];ctx.lineWidth=1.32/scale
  ctx.beginPath();ctx.arc(east,z,radius+5.87,-Math.PI*.31,Math.PI*.31);ctx.stroke()
  ctx.restore()
}
