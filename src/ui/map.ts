import {deckGuide,bayParking,parkingMap} from './parking-map'
import {onBlock} from '../sim/parking'
import {parkingRoad} from '../sim/parking-road'
import {atlas, Chart} from "./chart"
import { Circuit } from '../sim/circuit'
import {railAt,viaductLength} from '../sim/express'
import {bottomDock,topDock,observatory} from '../sim/alpine'
import {landscaping,plaza} from '../sim/meet'
import { roads, helix, shiosai,nanase, type Route } from '../sim/roads'
import { gallery } from '../sim/nanase'
import { westBore,minatoBore } from '../sim/tunnel'
import {beam,coachAt,stationS,shuttle,trackLength} from '../sim/metro'
import {maruZ,nearLanding,sail} from '../sim/inlet'
import {inMill,timber,timberSite,loadBeds,shed} from '../sim/timber'
import { figureEight,millRun, yard } from '../sim/yard'
import {serviceIsles,station} from '../sim/station'
import {overlook,lookoutIsles} from '../sim/lookout'
import type { Vehicle } from '../sim/dynamics'
import type { Traffic } from '../sim/traffic'
import { TAU, clamp, type Point } from '../sim/math'
import { spawnSites } from '../sim/session'
import { sections } from '../sim/records'
import relief from '../render/bakes/relief.webp'

const cream='#fffdf4',gold='#ffca46'
const sheet=new Image()
sheet.src=relief
const coords=(p:Point)=>p.x.toFixed(1)+','+p.z.toFixed(1)
const base=roads.filter(r=>r.kind!=='apron').map(r=>'<path d="M'+r.points.filter((_,i)=>i%2===0||i===r.points.length-1).map(coords).join(' L')+'"/>').join('')
const bore=[westBore,minatoBore,{...gallery,road:nanase}].map(t=>t.road.points.filter(p=>p.s>=t.start&&p.s<=t.end).map(coords).join(' L')).join(' M')
const tunnels=new Path2D('M'+bore)
const nagi=Array.from({length:81},(_,i)=>coords(beam(i*trackLength/80))).join(' L')
const monorail=new Path2D('M'+nagi)
const footbridge=stationS.map(s=>beam(s))
const berth=new Path2D(`M${nearLanding} ${maruZ} H2885`)
const flyovers=[shiosai.project(1251,302).s,shiosai.project(1278,-447).s]
const elevated=(road:typeof helix,centers:number[])=>centers.map(s=>'M'+Array.from({length:19},(_,i)=>coords(road.at(s+(i-9)*5))).join(' L')).join(' ')
const viaduct=elevated(shiosai,flyovers)+' '+elevated(helix,[665,937,1407,1626])
const spiral=elevated(helix,[706])
const upperSpan=new Path2D(spiral)
const raised=new Path2D(viaduct)
const parkland='M1739 -115H1801V-122H1883V-115H1967V-33H1883V-26H1801V-33H1739Z'
const grounds=new Path2D(parkland)
const railway=Array.from({length:151},(_,i)=>coords(railAt(viaductLength*i/150))).join(' L')
const iron=new Path2D('M'+railway)
const timers=sections.flatMap(s=>(s.lo===s.hi?[s.lo]:[s.lo,s.hi]).map(d=>({...s.road.at(d),kind:s.kind})))
const rope='M'+coords(topDock)+' L'+coords(bottomDock)
const cable=new Path2D(rope)
const labels=[
  [-3086,-2477,'AZAMI'],[-2719,-1398,'KATSURA'],[-2671,251,'SAYO'],[-1420,1027,'TSUBAKI'],
  [-2100,-1175,'KOGANE'],[-1689,368,'INAHO'],[-1485,-785,'YUNOKI'],
  [-950,-978,'KARASU'],[-521,-784,'KASANE'],[176,-777,'HIBARI'],[959,-749,'MOMIJI'],
  [-692,316,'SHIRO'],[-16,636,'MIZUNO'],[-118,1030,'LAKE AOI'],[-1734,-1957,'TSUKIMI'],[-101,-2623,'HAKURO'],[-542,-1850,'UNKAI'],[-1064,-1487,'IROHA'],
  [1777,1073,'MIO'],[1032,-261,'SAKAE'],[1027,-1305,'KIRI'],[1740,-1840,'MINATO'],[1825,-785,'NANKO'],[2222,-1030,'SHIOSAI']
] as const

const outline='M 867 747 H978 V720 H1014 V747 H1125 V909 H867Z'
const platform=new Path2D(outline)
const park=new Path2D('M-100 911H-80V930H-36V998H-144V930H-100Z')
const lumberOutline=`M${timber.west} ${-timber.front}H${-timber.gate}V-4.7H${timber.gate}V${-timber.front}H${timber.east}V${-timber.north}H${timber.west}Z`
const lumberPad=new Path2D(lumberOutline)
const lumberStack=loadBeds.map(([l,b,r,t])=>`<rect x="${l}" width="${r-l}" y="${-t}" height="${t-b}" rx=".36" fill="#a28058" stroke="#e3c38c" stroke-width=".47"/>`).join('')
const lumberFloor=`<path d="${lumberOutline}" fill="#344a54" stroke="#94b7b0" stroke-width=".85"/>
  <rect x="${shed.west}" y="${-shed.back}" width="${shed.east-shed.west}" height="${shed.back-shed.front}" fill="#689e9e" opacity=".53"/>${lumberStack}`
function millGuide(){
  const line=[]
  for(let d=0;d<=260;d++){
    const p=millRun.at(Math.min(millRun.length*.5,d))
    const {u,v}=timberSite(p.x,p.z)
    line.push(u.toFixed(2)+','+(-v).toFixed(2))
  }
  const cues=[24,59,95,143,182,220].map(d=>{
    const p=millRun.at(d),q=timberSite(p.x,p.z)
    return `<path transform="translate(${q.u} ${-q.v}) rotate(${(p.a-.067)*180/Math.PI})" d="M0 -3.83 3.117 2.52 0 1.38 -3.117 2.52Z" fill="#1c2b37" stroke="${gold}" stroke-width=".71"/>`
  }).join('')
  return `<svg class="yard-art" viewBox="-62 -92 154 108" preserveAspectRatio="xMidYMid meet">
    <defs><pattern id="mill-grid" width="8" height="8" patternUnits="userSpaceOnUse"><path stroke="#ffffff0c" stroke-width=".24" d="M0 8V0H8" fill="none"/></pattern></defs>
    <rect x="-62" y="-92" width="154" height="108" fill="#122732"/>
    <rect x="-62" y="-92" width="154" height="108" fill="url(#mill-grid)"/>
    <path d="M-62 0H92" stroke="#314651" stroke-width="9.56"/>
    <path d="M-62 0H92" stroke="#dae3d8" stroke-width=".35" stroke-dasharray="3 1.6"/>
    ${lumberFloor}
    <g fill="none" stroke-linejoin="round"><path stroke="#182731" stroke-width="3.85" d="M${line.join('L')}"/>
    <path d="M${line.join('L')}" stroke="${gold}" stroke-width="1.93"/></g>
    ${cues}
    <g font-family="Arial,sans-serif" text-anchor="middle" font-weight="800">
      <text x="-25" y="-37.28" fill="#141d24" font-size="4.81">02</text>
      <text x="27" y="-37.28" fill="#141d24" font-size="4.81">01</text>
      <path d="M53 -69V-74" stroke="#b9d6d6" stroke-width=".46"/>
      <text x="53" y="-77" font-size="3.71" fill="#e3f6eb">DRYING SHED</text>
      <text x="-24" y="-77" font-size="3.71" fill="#e3f6eb">TIMBER STACKS</text>
      <path d="M-24 -69V-74" stroke="#b9d6d6" stroke-width=".46"/>
      <path d="M21 -17V-27" stroke="${cream}" stroke-width=".95"/>
      <circle cx="21" cy="-22" r="2.243" fill="${gold}" stroke="#212d37" stroke-width=".72"/>
      <text x="21" y="-8.33" font-size="3.26" fill="${gold}">START / FINISH</text>
      <text x="15" y="11" font-size="3.34" fill="${cream}" letter-spacing="1.28">NANASE PASS</text>
    </g>
  </svg>`
}
function yardGuide(){
  const route=figureEight.parts[0].road.points.map(coords).join(' L')
  const arrows=[126,210,294,461,545,629].map(s=>{
    const p=figureEight.at(s)
    return `<path transform="translate(${coords(p)}) rotate(${p.a*180/Math.PI})" fill="#18262b" stroke="#ffca46" stroke-width="1.5" d="M0-7 7 5 0 2-7 5Z"/>`
  }).join('')
  const pads=[943,1049].map((x,i)=>`<g transform="translate(${x},828)">
    <circle r="33" stroke="#677980" fill="none" stroke-dasharray="3 1"/>
    <text y="-1" font-weight="900" font-style="italic" font-size="22" fill="${gold}">0${i+1}</text>
    <text y="12" font-weight="700" font-size="8.5" letter-spacing="1.4" fill="${cream}">${i?'RIGHT':'LEFT'}</text></g>`).join('')
  return `<svg class="yard-art" viewBox="834 673 324 292" preserveAspectRatio="xMidYMid meet">
    <defs><pattern width="12" height="12" id="paving" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#273b44" stroke="#304850" stroke-width=".4"/></pattern></defs>
    <rect x="834" y="673" width="324" height="292" fill="#123035"/><path d="M834 931H1158V965H834Z" fill="#1b4b5c"/>
    <g transform="rotate(180 996 822)" font-family="Arial,sans-serif" text-anchor="middle">
      <path d="M834 720H1158" stroke="#304850" stroke-width="16"/>
      <path d="M834 720H1158" stroke="#e6e8e7" stroke-dasharray="5 4" stroke-width="1.1"/>
      <path d="${outline}" fill="url(#paving)" stroke="#9eb6bd" stroke-width="1.2"/>
      <path d="M${route}" stroke="#0c1922" stroke-width="9.6" fill="none"/>
      <path d="M${route}" stroke="${gold}" stroke-width="5" fill="none"/>${arrows}
      <g transform="rotate(180 996 828)">${pads}</g>
      <g transform="translate(996 759)"><circle r="9" fill="${gold}"/><path fill="#132127" d="M0 6 6-5H-6Z"/></g>
      <g transform="translate(996 889)"><circle r="9" fill="${cream}"/><path stroke="#152630" fill="none" stroke-width="1.8" d="M4 -5V5H-4V0H4"/></g>
    </g>
    <text x="996" y="698" fill="#84c6dc" text-anchor="middle" letter-spacing="3" font-size="8" font-weight="700">LAKE AOI</text>
    <text x="996" y="947" fill="#d9e5df" text-anchor="middle" letter-spacing="2" font-size="7" font-weight="700">DOCK ROAD</text>
  </svg>`
}
const points=[
  [36,649,'MIZUNO',0],[26,511,'Market Street',0],[32,695,'Ginza Arcade',0],[228,933,'Lakeshore',0],
  [-320,813,'West Gate',-90],[-90,636,'Park Street',-90],[145,807,'Nishiki',-90],[400,636,'East Gate',-90],
  [-90,1016,'Lakeside Park',0],[996,691,'East Docks',0],[996,860,'Drift Yard',0],
  [-573,-1128,'Karasu Tunnel',0],[-614,11,'Shiro Bridge',0],
  [-344,-2553,'Hakuro Observatory',0],[-858,-1268,'Gondola Station',0],
  [-590,-1796,'Unkai Bridge',0],[-645,-1524,'Hakuro Ropeway',-68],
  [1734,-1781,'Minato Tunnel',0],[2384,-520,'Shiosai Bridge',-90],[2157,-422,'Koyo ferry',0],
  [1433,673,'Mio car meet',0],[1650,909,'Mio junction',-25],[1204,-337,'Sakae hill',0],[1413,-177,'Kozue street',-87],
  [1607,-734,'Umekita Station',0],[1490,-286,'Umekita',-90],[1724,-336,'Nanko',-90],
  [1842,-20,'Hikari Tower',0],[1835,33,'Minato Street',0],[1599,-212,'Seaside Avenue',0],
  [1836,281,'Harumi Boulevard',0],[1805,327,'Harumi',0],[2039,171,'Nagi Line',-90],
  [-2928,-644,'Katsura Railway',-83],[-3190,-1987,'Azami skyline',0],[-1450,815,'Funaya Street',0],
  [2077,8,'Minato Station',0],[2057,-336,'Seaside Park',0],[2131,586,'Bayshore',-17],
] as const
const lookoutPath=`M${overlook.gateL} 1V${overlook.front}H${overlook.west}V${overlook.rear}H${overlook.east}V${overlook.front}H${overlook.gateR}V1Z`
const landingPad=new Path2D(lookoutPath)
const harbor=`<g transform="translate(${overlook.x} ${overlook.z}) rotate(${-overlook.a*180/Math.PI})">
  <path d="${lookoutPath}" fill="#425e67" stroke="#9dafb5" stroke-width="1.6"/>
  ${lookoutIsles.map(([x,z,w,h])=>`<rect x="${x}" y="${z}" width="${w-x}" height="${h-z}" fill="#98b19c"/>`).join('')}</g>
  <g transform="translate(${timber.x} ${timber.z}) rotate(${.067*180/Math.PI})">${lumberFloor}</g><path d="M1384 700H1508.25V797H1384Z" fill="#405962" stroke="#92a4a5" stroke-width="1.8"/>
  ${landscaping.map(([x,z,w,h])=>`<rect x="${x}" y="${z}" width="${w-x}" height="${h-z}" fill="#90b3b0"/>`).join('')}
  <path d="${parkland}" stroke="#729e8e" stroke-width="2.1" fill="#264c43"/>
  <path d="M1823 -93H1861V-55H1823Z M1823 -93l38 38m0-38-38 38" fill="#4a6669" stroke="#d9d2bf" stroke-width="2.4"/>
  <circle cx="1946" cy="-74" r="7" fill="#527594" stroke="#d0e6e1" stroke-width="1.7"/>
  <path d="M2019 -407H2092V-387H2019Z" fill="#4b6269" stroke="#a4c0c3" stroke-width="2"/>
  <g fill="none" stroke="#92c7d9"><path d="M${nearLanding} ${maruZ}H2885" class="rail-trace" stroke-dasharray="3 19"/>
  <path d="M${nagi}" stroke="#82d3de" class="rail-trace" stroke-dasharray="24 9"/>
  ${footbridge.map(p=>`<circle cx="${p.x}" cy="${p.z}" r="9" stroke-width="3" fill="#223e56"/>`).join('')}</g>`
const detail=points.map(([x,z,label,a],i)=>`<g transform="translate(${x-(a===-90?18:0)} ${z}) rotate(${a})"><text class="${i?'street':'district'}">${label}</text></g>`).join('')
const town=`<path d="M-100 911H-80V930H-36V998H-144V930H-100Z" fill="#365261" stroke="#94aeb5" stroke-width="2"/>
  <circle cx="-90" cy="966" r="20" fill="none" stroke="#b9d7df" stroke-width="1.65"/>
  <path d="M-90 946v40m-20-20h40m-34-14 28 28m0-28-28 28" fill="none" stroke="#b9d7df" stroke-width="1.65"/>
  <path d="M221 545H305V592H221Z" fill="#477076" stroke="#92b8b8" stroke-width="1.5"/>
  ${serviceIsles.map(([x,z,w,h])=>`<rect x="${x}" y="${z}" width="${w-x}" height="${h-z}" fill="#b2dccc"/>`).join('')}
  <path d="${outline}" fill="#45595e" stroke="#92a4a5" stroke-width="3"/><g stroke="#89a4ad" fill="none" stroke-dasharray="3,3" stroke-width="1.5"><circle cx="943" cy="828" r="53"/><circle cx="1049" cy="828" r="53"/></g>`

export function overview(route:Route,selected=-1,player?:Vehicle,view=new Chart().fit(route),controller=false,vehicles:Point[]=[]){
  if(route===figureEight)return yardGuide()
  if(route===millRun)return millGuide()
  if(!player&&route.parts[0].road===parkingRoad)return deckGuide(route)
  const trace=Array.from({length:Math.ceil(route.length/5)+1},(_,i)=>coords(route.at(Math.min(i*5,route.length)))).join(' L')
  const ribbon=route.length<2?'':`<path d="M${trace}" stroke="#151d22" class="route-edge"/><path d="M${trace}" stroke="${gold}" class="ribbon"/>`
  const start=route.at(0),end=route.at(route.length)
  let markers=''
  if(player){
    for(const [i,site] of spawnSites.entries()){
      const p=site.road.at(site.s,site.offset),sel=selected===i
      const near=Math.hypot(p.x-player.x,p.z-player.z)<92&&Math.abs(player.y-p.y)<2.7
      const label=`<g transform="translate(${coords(p)})" data-site="${i}" role="button" aria-label="${site.name}">
        <g class="point"><line x2="0" y2="0" stroke="${near?'#8eeadc':cream}" stroke-width="9"/>
        <g class="marker ${near?'occupied':''}">
        <circle r="${sel?91:77}" fill="${sel?gold:'#1c3037'}" stroke="${sel?'#1c3037':cream}" stroke-width="${sel?12:8}"/>
        <text text-anchor="middle" dominant-baseline="central" fill="${sel?'#19252c':cream}" font-weight="900" font-size="${i+1>9?78:88}">${i+1}</text>
        <text class="site-caption" y="-116" text-anchor="middle">${site.name}</text></g></g></g>`
      markers=sel?markers+label:label+markers
    }
  }else{
    const paired=Math.hypot(start.x-end.x,start.z-end.z)*view.zoom<122
    markers=[start,end].map((p,i)=>{
      const offset=paired?(i?76:-76)/view.zoom:0
      return `<g transform="translate(${p.x+offset},${p.z})"><g class="point"><circle r="59" fill="${i?cream:gold}" stroke="#142327" stroke-width="10"/><path stroke="#182027" stroke-width="12" fill="none" d="${i?'M-15 25V-23h33V1h-33':'M-14-22 17 0-14 22'}"/></g></g>`
    }).join('')
  }
  const flow=[]
  const circuitLength=route instanceof Circuit?route.lapLength:route.length
  for(let s=198/view.zoom;s<circuitLength-139/view.zoom;s+=422/view.zoom){
    const p=route.at(s)
    flow.push(`<g transform="translate(${coords(p)}) rotate(${p.a*180/Math.PI})"><g class="point"><path d="M-20 8 0-13 20 8" fill="none" stroke="#261900" stroke-width="13"/><path d="M-20 8 0-13 20 8" fill="none" stroke="#fffaf0" stroke-width="8"/></g></g>`)
  }
  const pin=player&&selected===-1?`<g transform="translate(${coords(end)})"><g class="point"><path d="M0 0Q-66-78-66-114A66 66 0 0 1 66-114Q66-78 0 0" stroke="#142327" stroke-width="10" fill="${gold}"/><circle cy="-112" r="26" fill="#142327"/></g></g>`:''
  const playerMark=player?`<g style="pointer-events:none" transform="translate(${coords(player)}) rotate(${player.a*180/Math.PI})">
    <g class="point"><path d="M0-67 43 42 0 21-43 42Z" fill="#75fadd" stroke="#132228" stroke-width="10"/></g></g>`:''
  const traffic=vehicles.map(v=>`<g transform="translate(${coords(v)})"><g class="point"><circle r="19" fill="#9ad4f0" stroke="#111c26" stroke-width="8"/></g></g>`).join('')
  const zoom=player?`<div class="zoom-controls">
    <button data-zoom="1" aria-label="Zoom in" title="Zoom in (+)">+</button>
    <button data-zoom="-1" aria-label="Zoom out" title="Zoom out (−)">−</button>
    <button data-zoom="0" aria-label="Show whole map" title="Show whole map (R)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4 10V4H10M14 4H20V10M4 14V20H10M14 20H20V14"/></svg></button></div>`:''
  return `<div class="chart">
    <svg class="route-art" role="img" aria-label="${player?'Road map':'Course route'}" viewBox="${view.view}" style="${view.style}" data-detail="${view.detail}" preserveAspectRatio="none">
    ${town}${harbor}${bayParking}
    <g stroke-linejoin="round" stroke-linecap="round" fill="none">
    <path d="M${railway}" stroke="#7d9fa3" class="rail-trace" stroke-dasharray="19 19"/>
    <path d="${rope}" stroke="#81bdbf" class="rail-trace" stroke-dasharray="4 24"/>
    <g stroke="#a0c9d1" fill="#375061" stroke-width="3">
      <circle cx="${observatory.x-12}" cy="${observatory.z-5}" r="15"/>
      ${[topDock,bottomDock].map(p=>`<circle cx="${p.x}" cy="${p.z}" r="9"/>`).join('')}
    </g>
    <g stroke="#0a171e" class="road-edge">${base}</g>
    <g stroke="#eaf1ec" class="roads">${base}</g>
    <path d="${viaduct}" stroke="#0a171e" class="road-edge" stroke-linecap="butt"/>
    <path d="${viaduct}" stroke="#eaf1ec" class="roads"/>
    <path d="${spiral}" stroke="#0a171e" class="road-edge" stroke-linecap="butt"/>
    <path d="${spiral}" stroke="#eaf1ec" class="roads"/>${ribbon}
    <path d="M${bore}" stroke="#14202a" class="bore" stroke-dasharray="19,23"/>
    ${flow.join('')}</g>
    <g class="place-names" text-anchor="middle" fill="#d9f2f0" opacity=".875" stroke="#112129" stroke-width="9" paint-order="stroke">
      ${labels.filter(([, ,title])=>title!=='MIZUNO').map(([x,z,label])=>`<g transform="translate(${x} ${z})"><text class="district">${label}</text></g>`).join('')}
      ${detail}</g>
    <g class="traffic">${traffic}</g>${markers}${pin}${playerMark}</svg>
    <div class="compass">N<svg viewBox="0 0 22 31"><path d="M11 0 22 31 11 24 0 31Z" fill="currentColor"/><path d="M11 0 11 24 0 31Z" fill="#8faeb6"/></svg></div>
    <div class="measure" style="width:${view.measure/view.width*100}%">${view.measure} m</div>
    ${zoom}${player&&controller?'<i class="reticle" hidden></i>':''}
    </div>`
}
const mapPaths=roads.map(road=>{
  const path=new Path2D()
  road.points.forEach(({x,z},i)=>i?path.lineTo(x,z):path.moveTo(x,z))
  return path
})
export class Radar{
  route?:Route
  path=new Path2D()
  routeFrom=-1
  draw(ctx:CanvasRenderingContext2D,v:Vehicle,r:number,route?:Route,rivals?:Vehicle[],traffic?:Traffic,progress=0,ghost?:Vehicle,seconds=0){
    const inside=v.road?.road===parkingRoad
    if(this.route!==route||Math.abs(progress-this.routeFrom)>8){
      this.path=new Path2D()
      this.routeFrom=progress
      if(route){
        const limit=inside?Math.min(route.length,progress+124):route===millRun?Math.min(route.length,progress+59):route instanceof Circuit?Math.min(progress+route.lapLength,route.length):route.length
        for(let s=progress;s<limit;s+=4){
          const p=route.at(s)
          if(s===progress)this.path.moveTo(p.x,p.z)
          else this.path.lineTo(p.x,p.z)
        }
        const end=route.at(limit)
        this.path.lineTo(end.x,end.z)
      }
      this.route=route
    }
    const yardView=route===millRun||inMill(v.x,v.z,1.5)
    const scale=(inside?1.607:yardView?1.532:clamp(.716-v.speed*.0064,.413,.724))*(r/100)
    ctx.save()
    const disc=ctx.createLinearGradient(0,-r,0,r)
    disc.addColorStop(0,'rgba(13,27,34,.76)');disc.addColorStop(1,'rgba(11,21,26,.57)')
    ctx.fillStyle=disc
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill()
    ctx.strokeStyle='rgba(245,248,239,.68)';ctx.lineWidth=1.5;ctx.stroke()
    ctx.clip()
    ctx.save()
    ctx.translate(0,r*.266);ctx.scale(scale,scale);ctx.rotate(-v.a);ctx.translate(-v.x,-v.z)
    if(sheet.complete&&sheet.naturalWidth){
      ctx.globalAlpha=.705
      ctx.drawImage(sheet,atlas.x,atlas.z,atlas.w,atlas.h)
      ctx.globalAlpha=1
    }
    ctx.lineJoin='round'
    ctx.lineCap='round'
    if(v.x< -920){
      ctx.strokeStyle='#6d96a0'
      ctx.lineWidth=1.7/scale
      ctx.setLineDash([6,8])
      ctx.stroke(iron)
      ctx.setLineDash([])
    }
    if(v.x>1130&&v.z> -1147){
      ctx.fillStyle='#28534b'
      ctx.fill(grounds)
      ctx.strokeStyle='#82c1cf'
      ctx.lineWidth=1.38/scale
      ctx.setLineDash([9,7])
      ctx.stroke(monorail)
      ctx.setLineDash([3,11])
      ctx.stroke(berth)
      ctx.setLineDash([])
      ctx.fillStyle='#4a686b'
      ctx.fillRect(2019,maruZ-11,nearLanding-2019,22)
      ctx.fillStyle='#223d46'
      for(const p of footbridge){
        ctx.beginPath();ctx.arc(p.x,p.z,7.1,0,TAU);ctx.fill();ctx.stroke()
      }
      ctx.strokeStyle='#80d1e9';ctx.lineWidth=3.7/scale
      for(const side of [-1,1]){
        const trip=shuttle(seconds,side)
        ctx.beginPath()
        for(let i=0;i<4;i++){
          const q=coachAt(trip.s,side,i)
          if(i===0)ctx.moveTo(q.x,q.z)
          else ctx.lineTo(q.x,q.z)
        }
        ctx.stroke()
      }
      const ship=sail(seconds)
      ctx.beginPath();ctx.moveTo(ship.x-28,ship.z);ctx.lineTo(ship.x+28,ship.z);ctx.stroke()
    }
    if(v.z< -887&&v.x> -1186&&v.x<155){
      ctx.strokeStyle='#79bdbb'
      ctx.lineWidth=1.5/scale
      ctx.setLineDash([2,8])
      ctx.stroke(cable)
      ctx.setLineDash([])
    }
    if(v.x> -388&&v.x<362&&v.z> -376&&v.z<276){
      ctx.save();ctx.translate(timber.x,timber.z);ctx.rotate(.067)
      ctx.fillStyle='#344b58';ctx.strokeStyle='#a1bec1';ctx.lineWidth=1.21/scale
      ctx.fill(lumberPad);ctx.stroke(lumberPad)
      ctx.fillStyle='#4b7982'
      ctx.fillRect(shed.west,-shed.back,shed.east-shed.west,shed.back-shed.front)
      ctx.fillStyle='#dca565'
      for(const [l,b,r,t] of loadBeds)ctx.fillRect(l,-t,r-l,t-b)
      ctx.restore()
    }
    if(onBlock(v.x,v.z,292))parkingMap(ctx,v.y,scale)
    if(Math.abs(v.x-overlook.x)<321&&Math.abs(v.z-overlook.z)<319){
      ctx.save();ctx.translate(overlook.x,overlook.z);ctx.rotate(-overlook.a)
      ctx.fillStyle='#344b58';ctx.strokeStyle='#a1bec1';ctx.lineWidth=1.22/scale
      ctx.fill(landingPad);ctx.stroke(landingPad)
      ctx.fillStyle='#dca565'
      for(const [l,b,r,t] of lookoutIsles)ctx.fillRect(l,b,r-l,t-b)
      ctx.restore()
    }
    if(Math.abs(v.x-station.x)<341&&Math.abs(v.z-station.z)<319){
      ctx.fillStyle='#38525b';ctx.strokeStyle='#abc2c5';ctx.lineWidth=1.35/scale
      ctx.fillRect(station.left,station.front,station.right-station.left,station.back-station.front)
      ctx.strokeRect(station.left,station.front,station.right-station.left,station.back-station.front)
      ctx.fillStyle=gold
      for(const [x,z,x1,z1] of serviceIsles)ctx.fillRect(x,z,x1-x,z1-z)
    }
    if(v.z>517&&Math.abs(v.x+90)<473){
      ctx.fillStyle='#364658';ctx.strokeStyle='#718b9e';ctx.lineWidth=1.1/scale
      ctx.fill(park);ctx.stroke(park)
      ctx.beginPath();ctx.arc(-90,965,21,0,TAU)
      ctx.moveTo(-111,965);ctx.lineTo(-69,965)
      ctx.moveTo(-90,944);ctx.lineTo(-90,986)
      ctx.stroke()
    }
    if(v.x>552&&v.z>389){
      ctx.fillStyle='#2c4148';ctx.strokeStyle='#b7cbce';ctx.lineWidth=1.6/scale
      ctx.fill(platform);ctx.stroke(platform)
      ctx.fillStyle='#405962'
      ctx.fillRect(plaza[0],plaza[1],plaza[2]-plaza[0],plaza[3]-plaza[1])
      ctx.fillStyle='#8ab9b6'
      for(const [x,z,x1,z1] of landscaping)ctx.fillRect(x,z,x1-x,z1-z)
      for(const x of [yard.center-53,yard.center+53]){
        ctx.strokeStyle='#6f868f';ctx.lineWidth=1.4/scale;ctx.beginPath();ctx.arc(x,828,53,0,TAU);ctx.stroke()
      }
    }
    for(let i=0;i<2;i++){
      ctx.lineWidth=(i===0?8.1:4.42)/scale
      ctx.strokeStyle=i===0?'#0b161b':cream
      for(let j=0;j<roads.length;j++){
        const road=roads[j]
        if(road.kind==='apron')continue
        const active=road.points.some((p,k)=>k%42===0&&Math.abs(p.x-v.x)<440&&Math.abs(p.z-v.z)<440)
        if(active)ctx.stroke(mapPaths[j])
      }
    }
    if(v.x>856&&v.x<2189&&v.z> -892&&v.z<1203)for(const path of [raised,upperSpan]){
      ctx.lineCap='butt'
      ctx.strokeStyle='#0b161b';ctx.lineWidth=8.1/scale;ctx.stroke(path)
      ctx.lineCap='round'
      ctx.strokeStyle=cream;ctx.lineWidth=4.42/scale;ctx.stroke(path)
    }
    if(route){
      ctx.lineWidth=4.25/scale;ctx.strokeStyle=gold;ctx.stroke(this.path)
      const dest=route.at(route.length)
      ctx.fillStyle=gold;ctx.strokeStyle='#142533';ctx.lineWidth=2/scale
      if(inside?route.length-progress<123:route!==millRun||route.length-progress<68){
        ctx.beginPath();ctx.arc(dest.x,dest.z,7/scale,0,TAU);ctx.fill();ctx.stroke()
      }
    }
    if(v.z< -617){
      ctx.strokeStyle='#14212a'
      ctx.lineWidth=1.93/scale
      ctx.setLineDash([7/scale,6/scale])
      ctx.stroke(tunnels)
      ctx.setLineDash([])
    }
    if(traffic){
      const size=5.46/scale
      ctx.strokeStyle='#092133';ctx.lineWidth=2/scale
      for(const m of timers){
        if(Math.abs(m.x-v.x)>420||Math.abs(m.z-v.z)>420)continue
        ctx.fillStyle=m.kind==='speed'?'#68efdf':m.kind==='pace'?'#a5c8ff':'#ffbf36'
        ctx.beginPath();ctx.moveTo(m.x,m.z-size);ctx.lineTo(m.x+size,m.z)
        ctx.lineTo(m.x,m.z+size);ctx.lineTo(m.x-size,m.z);ctx.closePath()
        ctx.fill();ctx.stroke()
      }
      ctx.strokeStyle='#142533';ctx.fillStyle='#b1d6ef';ctx.lineWidth=1.35/scale
      for(const npc of traffic.cars)if(!npc.remote&&(!inside||Math.abs(npc.vehicle.y-v.y)<2.55)){
        ctx.beginPath();ctx.arc(npc.vehicle.x,npc.vehicle.z,3.05/scale,0,TAU);ctx.fill();ctx.stroke()
      }
    }
    if(ghost&&(!inside||Math.abs(ghost.y-v.y)<2.55)){
      ctx.strokeStyle='#75edfa';ctx.lineWidth=2.1/scale
      ctx.beginPath();ctx.arc(ghost.x,ghost.z,5.6/scale,0,TAU);ctx.stroke()
    }
    if(rivals)for(const rival of rivals){
      if(inside&&Math.abs(rival.y-v.y)>2.61)continue
      ctx.fillStyle='#ff514b';ctx.strokeStyle='#13202a';ctx.lineWidth=2/scale
      ctx.beginPath();ctx.arc(rival.x,rival.z,5.8/scale,0,TAU);ctx.fill();ctx.stroke()
    }
    ctx.restore()
    ctx.save()
    ctx.translate(0,r*.266);ctx.scale(r/96,r/96)
    ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(10,10);ctx.lineTo(0,5);ctx.lineTo(-10,10);ctx.closePath()
    ctx.fillStyle='#80f6e2';ctx.strokeStyle='#0e1d25';ctx.lineWidth=2.5;ctx.fill();ctx.stroke()
    ctx.restore()
    ctx.restore()
    ctx.save()
    ctx.translate(-Math.sin(v.a)*r,-Math.cos(v.a)*r)
    ctx.fillStyle='#f8f7f0';ctx.beginPath();ctx.arc(0,0,9,0,TAU);ctx.fill()
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#11212b';ctx.font='800 11px Arial';ctx.fillText('N',0,.6)
    ctx.restore()
  }
}
