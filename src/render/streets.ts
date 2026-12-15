import {inVillage} from '../sim/cove'
import {nearTokiwa,tokiwa} from '../sim/tokiwa'
import {tokiwaBridge} from './tokiwa'
import {rampStation} from '../sim/lookout'
import {gates,nearTeaGate} from '../sim/sayo'
import {katsuraMarkings} from './azami'
import {timber} from '../sim/timber'
import {spans,onSpan} from '../sim/brook'
import {onMeetKerb} from '../sim/meet'
import {flyover,span} from './mio'
import {curbAccess,vergeStation} from '../sim/houses'
import {pathGate} from '../sim/nanase'
import { nanasePass } from './nanase'
import {baySection,bayStructures} from './bayshore'
import { overUnkai,footGate,snowCut } from '../sim/alpine'
import {coverage} from './blossoms'
import {onsen} from '../sim/parcels'
import {inStation} from '../sim/station'
import { underCover } from '../sim/tunnel'
import { crossings, offset } from '../sim/signals'
import { angle, clamp, mix, random, smooth } from '../sim/math'
import { bayGate,bridge, elevation, gorge, junction, main, nearest, pass, ridge, roads, wearingCourse, type Road, type Sample } from '../sim/roads'
import { Geometry, transform, type Shape, type Surface, up, type World } from './mesh'
// Store the sign and strength of the bend in the unused emission byte.
const braking=(p:Sample)=>2.55*(1+Math.tanh(p.bend*22))
function asphalt(r:Road,p:Sample):Surface{
  // Asphalt is a dielectric. Its unused metal channel blends litter across
  // the beginning and end of each cherry grove.
  return [0x4f4e4c,6,.791,coverage(r,p.s),braking(p)]
}
const fogLine:Surface=[0xe9e5d5,29,.676]
const yellow:Surface=[0xf5a429,29,.58]
const red:Surface=[0x972e1b,29,.78]
const gravel:Surface=[0x93867a,11,.89]
const concrete:Surface=[0x85847f,11,.85]
const curb:Surface=[0xc3beb0,11,.78]
const metal:Surface=[0x757774,19,.57,.66]
const reflector:Surface=[0xffb245,4,.25,.34,.44]
const black:Surface=[0x222329,0,.48,.22]
const bridgeRed:Surface=[0xa93b27,19,.4,.48]
export function edge(p:Sample,d:number,h:number,forward=0):Shape{
  const s=Math.sin(p.a),c=Math.cos(p.a)
  return [p.x+c*d+s*forward,p.y+h+forward*p.slope+d*p.bank,p.z+s*d-c*forward]
}
// Fit the road and its paint between surveyed stations using the two
// known tangents. Keep the vertical grade and bank interpolation shared
// with Road.at. The signed interval also handles uphill warning stripes.
export function intermediate(p:Sample,q:Sample,t:number):Sample{
  if(t<=0)return p
  if(t>=1)return q
  const d=q.s-p.s,c=t*t*(3-2*t)
  const a=t*(1-t)*(1-t)*d,b=t*t*(t-1)*d
  return {x:mix(p.x,q.x,c)+Math.sin(p.a)*a+Math.sin(q.a)*b,
    z:mix(p.z,q.z,c)-Math.cos(p.a)*a-Math.cos(q.a)*b,
    s:mix(p.s,q.s,t),a:p.a+t*angle(q.a-p.a),y:mix(p.y,q.y,t),
    bank:mix(p.bank,q.bank,t),bend:mix(p.bend,q.bend,t),slope:mix(p.slope,q.slope,t)}
}
export function divisions(p:Sample,q:Sample){
  return Math.min(7,Math.max(1,Math.ceil(Math.abs(angle(q.a-p.a))/.0266)))
}
function ribbon(o:Geometry,p:Sample,q:Sample,x1:number,y1:number,x2:number,y2:number,material:Surface|Road){
  const count=divisions(p,q)
  let previous=0
  for(let j=0;j<=count;j++){
    const u=intermediate(p,q,j/count),sin=Math.sin(u.a),cos=Math.cos(u.a)
    const m:Surface=Array.isArray(material)?[material[0],29,material[2],0,braking(u)]:asphalt(material,u)
    const n:Shape=[-sin*u.slope-cos*u.bank,1,cos*u.slope-sin*u.bank]
    const left=o.vertex(edge(u,x1,y1),n,m,x1,u.s)
    const right=o.vertex(edge(u,x2,y2),n,m,x2,u.s)
    if(j)o.face(previous,previous+1,right,left)
    previous=left
  }
}

export function strip(o:Geometry,p:Sample,q:Sample,x1:number,y1:number,x2:number,y2:number,m:Surface,vertical=0){
  const n:Shape=vertical?[Math.cos(p.a)*vertical,0,Math.sin(p.a)*vertical]:up
  if(m[1]===29&&!vertical)return ribbon(o,p,q,x1,y1,x2,y2,m)
  o.quad(edge(p,x1,y1),edge(p,x2,y2),edge(q,x2,y2),edge(q,x1,y1),n,m,x1,p.s,x2,q.s)
}
function barriers(road:Road){
  const n=road.points.length
  const grade=road.points.map(p=>{
    if(road.urban||road.kind==='katsura'&&p.s>6286||overUnkai(p.x,p.z,12)||bridge(p.x,p.z)||road===pass&&p.s<155||underCover(road,p.s,10))return [0,0]
    const rise=[-1,1].map(d=>{
      const [x,,z]=edge(p,26*d,0)
      return elevation(x,z,null)-p.y
    })
    const fade=smooth(16,58,Math.min(p.s,road.length-p.s))
    return rise.map((h,i)=>{
      // Put the wall on the uphill side. A small bias favours the inside of a cut.
      const bank=(i?1:-1)*p.bend*104
      const cut=h+.367*bank
      const slope=h-rise[1-i]+bank
      const shelter=smooth(.63,5.22,slope)
      return smooth(1.97,9.11,cut)*shelter*fade*(1.39+1.63*smooth(6.5,22.7,h))
    })
  })
  return grade.map((_,i)=>[0,1].map(side=>{
    let h=0
    for(let k=-4;k<=4;k++)h+=grade[clamp(i+k,0,n-1)][side]*(5-Math.abs(k))
    const drift=snowCut(road.id,road.points[i].s,side*2-1)
    return Math.max(0,h/25-.12)*(1-smooth(.17,.81,drift))
  }))
}
function retaining(o:Geometry,p:Sample,q:Sample,d:number,half:number,h:number,k:number){
  const x=d*(half+1.067)
  const x1=x+d*h*.181,x2=x+d*k*.181
  const n:Shape=[-.9837*d*Math.cos(p.a),.178,-.9837*d*Math.sin(p.a)]
  // Preserve the wall's local height for soot, drain stains and damp moss at its foot.
  const m:Surface=[0x8c8a7f,30,.86]
  o.face(o.vertex(edge(p,x,-.19),n,m,-.19,p.s),o.vertex(edge(q,x,-.19),n,m,-.19,q.s),
    o.vertex(edge(q,x2,k),n,m,k,q.s),o.vertex(edge(p,x1,h),n,m,h,p.s))
  o.quad(edge(p,x1,h),edge(q,x2,k),edge(q,x2+d*.452,k),edge(p,x1+d*.452,h),up,curb)
  o.quad(edge(p,x1,h),edge(q,x2,k),edge(q,x2-d*.059,k-.093),edge(p,x1-d*.059,h-.093),n,concrete)
  o.quad(edge(p,x1+d*.452,h),edge(q,x2+d*.452,k),edge(q,x+d*3.81,-.47),edge(p,x+d*3.81,-.47),up,[0x4e6239,7,.924])
}
function rail(o:Geometry,p:Sample,q:Sample,side:number,half:number,overRiver:boolean,station:number){
  const x=side*(half+.98)
  if(overRiver){
    for(let j=0;j<3;j++){
      const y=.312+j*.347
      strip(o,p,q,x,y,x,y+.087,bridgeRed,-side)
      strip(o,p,q,x,y+.087,x+side*.139,y+.087,bridgeRed)
      strip(o,p,q,x+side*.139,y+.087,x+side*.139,y,bridgeRed,side)
    }
    for(const y of [-1.649,-.178]){
      strip(o,p,q,x,y,x+side*.307,y,bridgeRed)
      strip(o,p,q,x+side*.307,y,x+side*.307,y-.083,bridgeRed,side)
    }
    strip(o,p,q,x,.98,x+side*.23,.98,bridgeRed)
    strip(o,p,q,x,-.021,x,-1.7,bridgeRed,side)
    return
  }
  const profile=[[.017,.384],[-.038,.398],[-.091,.459],[-.091,.491],[-.025,.549],[-.025,.571],[-.091,.633],[-.091,.679],[-.044,.735],[.031,.757]]
  const count=Math.ceil(divisions(p,q)/2)
  const material:Surface=[0xdaddd7,43,.381,.211]
  // Retain a crease at each fold in the sheet steel. Between the posts
  // the normals turn continuously so the highlight follows the bend.
  for(let i=0;i<=count;i++){
    const point=intermediate(p,q,i/count)
    const c=Math.cos(point.a),s=Math.sin(point.a)
    for(let j=0;j<profile.length-1;j++){
      const a=profile[j],b=profile[j+1],dy=b[1]-a[1],dx=b[0]-a[0]
      const norm=1/Math.hypot(dx,dy)
      const rise=point.slope*dx,vertical=dy+dx*point.bank*side
      const n:Shape=[(-c*side*vertical-s*rise)*norm,dx*norm,(-s*side*vertical+c*rise)*norm]
      const k=o.vertex(edge(point,x+side*a[0],a[1]),n,material,station+i/count,a[1])
      o.vertex(edge(point,x+side*b[0],b[1]),n,material,station+i/count,b[1])
      if(i){
        const prev=k-2*(profile.length-1)
        o.face(prev,k,k+1,prev+1)
      }
    }
  }
}
function roadside(world:World,r:Road){
  const half=r.width/2
  const streets=r.urban
  const ramp=r.kind==='helix'
  const rapid=r.kind==='express'||ramp
  const rng=random(1444+Math.round(r.length))
  const walls=barriers(r)
  const railRuns=[new Uint8Array(r.points.length),new Uint8Array(r.points.length)]
  for(let i=0;i<r.points.length-1;i+=32){
    const o=new Geometry(6000)
    const end=Math.min(i+32,r.points.length-1)
    const height=wearingCourse(r)
    for(let j=i;j<end;j++){
      const p=r.points[j],q=r.points[j+1]
      const fishing=r.kind==='tsubaki'&&inVillage(p.s)
      const cross=junction(p,r,1)
      const overLake=overUnkai(p.x,p.z,1.64)
      const overRiver=bridge(p.x,p.z)
      const arch=r.kind==='nanase'&&spans.some(k=>j>=k.first&&j<k.last)||
        r===gorge&&j>=tokiwa.first&&j<tokiwa.last
      if(overRiver&&!arch){
        world.add('crossbeam',transform(p.x,p.y,p.z,-p.a,1,Math.atan(p.slope),Math.atan(p.bank)),252)
        if(j%9===0)world.add('pierColumn',transform(p.x,p.y,p.z,-p.a),432)
        strip(o,p,q,-half-1.031,-1.563,half+1.031,-1.563,concrete)
      }
      const aw=half+(streets?1.48:.112)
      ribbon(o,p,q,-aw,height,aw,height,r)
      if(streets){
        strip(o,p,q,-half-6.8,-.027,half+6.8,-.027,gravel)
      }else {
        strip(o,p,q,-half-1.135,-.024,half+1.135,-.024,arch?concrete:gravel)
      }
      if(ramp){span(o,p,q,j,cross);continue}
      if(rapid)baySection(world,o,p,q,j,cross)
      if(!fishing&&!cross && r.kind!=='lane'&&!rapid){
        if(!streets||Math.floor(p.s/5)%2===0)strip(o,p,q,-.067,height+.013,.067,height+.013,streets?fogLine:yellow)
      }
      for(let l=0;l<2;l++){
        const s=l===0?-1:1
        if(r===bayGate&&s>0&&j>=23&&j<29)continue
        if(r===main&&s>0&&inStation((p.x+q.x)/2,p.z+7.3,1.1))continue
        const margin=half-(fishing?.416:.228)
        if(!cross&&!(fishing&&s>0&&rampStation(j)))strip(o,p,q,s*margin,height+.014,s*(margin-.14),height+.014,fogLine)
        if(rapid||fishing)continue
        if(s<0&&r.kind==='nanase'&&j>=timber.first&&j<timber.last)continue
        const mid=edge(p,s*(half+.982),0)
        if((r.kind==='court'||r.kind==='quay')&&onMeetKerb(mid[0],mid[2]))continue
        if((nearest(mid[0],mid[2],r,mid[1])?.edge??100)<(streets?2.48:1.94))continue
        if(onsen(r.id,p.s)){
          const x=s*(half+.907)
          strip(o,p,q,x,-.017,x,.154,curb,-s)
          strip(o,p,q,x,.154,x+s*.245,.154,curb)
          strip(o,p,q,x+s*.227,.139,x+s*4.588,.139,[0x978d7b,31,.827])
          strip(o,p,q,x+s*4.574,.139,x+s*4.574,-1.675,concrete,s)
          strip(o,p,q,x-s*.042,.009,x-s*.273,.009,[0x716e67,11,.891])
          if(j%5===2)world.add('trenchDrain',transform(...edge(p,s*(half+.47),.012),-p.a,1,p.slope,p.bank),49)
          continue
        }
        if(r.residential){
          const h=curbAccess(r,p.s,s,.68)?.054:.145
          const h2=curbAccess(r,q.s,s,.68)?.054:.145
          const back=s*(half+4.187)
          const x=s*(half+1.274)
          const rim=x+s*.216
          o.quad(edge(p,x,.005),edge(p,x,h),edge(q,x,h2),edge(q,x,.005),[-s*Math.cos(p.a),0,-s*Math.sin(p.a)],curb)
          o.quad(edge(p,x,h),edge(p,rim,h),edge(q,rim,h2),edge(q,x,h2),up,curb)
          o.quad(edge(p,rim,h),edge(p,x+s*.816,.141),edge(q,x+s*.816,.141),edge(q,rim,h2),up,[0xb2afa8,11,.844])
          strip(o,p,q,x+s*.816,.141,back,.141,[0x9c9891,11,.794])
          strip(o,p,q,back,.141,back,-1.388,concrete,s)
          if(j%4===0)world.add('trenchDrain',transform(...edge(p,s*(half+1.044),.03),-p.a,1,p.slope),58)
          continue
        }
        if(streets){
          const x=s*(half+1.29)
          strip(o,p,q,x,0,x,.152,curb,-s)
          strip(o,p,q,x,.152,x+s*.226,.152,curb)
          strip(o,p,q,x+s*.226,.142,s*(half+(r.kind==='shin'?5.117:5.878)),.142,[0xa7a293,31,.82])
          strip(o,p,q,x-s*.074,.006,x-s*.402,.008,[0x79797a,11,.79])
          if(j%6===0)strip(o,r.at(p.s+.08),r.at(p.s+.58),x-s*.074,.023,x-s*.396,.023,[0x474745,32,.51,.7])
        }else{
          strip(o,p,q,s*(half+.21),.003,s*(half+.698),.002,concrete)
          strip(o,p,q,s*(half+.695),-.018,s*(half+.762),.013,black)
          if(overLake||arch||underCover(r,(p.s+q.s)*.5,r.kind==='nanase'?-.46:.29))continue
          if(!overRiver){
            strip(o,p,q,s*(half+1.03),-.028,s*(half+1.378),-.278,gravel)
            strip(o,p,q,s*(half+1.378),-.278,s*(half+2.95),-.43,[0x596135,7,.96])
          }
          if(r===pass&&s<0&&p.s>=52&&p.s<61.9||r.id==='tsukimi'&&s>0&&footGate(mid[0],mid[2])){
            // A pedestrian opening and stone landing connect the verge to the shrine stairs.
            const a=s*(half+.846)
            strip(o,p,q,a,-.12,a,.134,curb,1)
            strip(o,p,q,a,.134,s*(half+2.478),.08,concrete)
            o.tube(edge(p,a,.018),edge(p,a,.813),.082,metal,9)
            o.tube(edge(p,a,.652),edge(p,a,.73),.086,reflector,9)
            continue
          }
          if(r.kind==='nanase'&&s===1&&p.s<=pathGate.s&&pathGate.s<q.s){railRuns[l][j]=2;continue}
          if(r.kind==='nanase'&&s===1&&p.s>536.9&&p.s<541)continue
          if(r.kind==='katsura'&&p.s>6340){
            const gate=gates.find(g=>g.side===s&&g.s>=p.s-2.27&&g.s<=q.s+2.27)
            if(gate){
              railRuns[l][j]=2
              const from=Math.max(p.s,gate.s-2.264),to=Math.min(q.s,gate.s+2.264)
              const a=r.at(from),b=r.at(to)
              if(from>p.s+.006){
                rail(o,p,a,s,half,false,j)
                world.add('terminal',transform(...edge(a,s*(half+.956),0),-a.a),147)
              }
              if(to<q.s-.006){
                rail(o,b,q,s,half,false,j)
                world.add('terminal',transform(...edge(b,s*(half+.956),0),-b.a+Math.PI),147)
              }
              strip(o,a,b,s*(half+.43),.012,s*(half+2.569),-.183,concrete)
              if(gate.s>=p.s&&gate.s<q.s){
                const center=r.at(gate.s,s*(half+1.26))
                world.add('teaGate',transform(center.x,center.y-.073,center.z,-center.a-s*Math.PI*.5,1,0,center.slope*s),142)
              }
              continue
            }
          }
          const h=walls[j][l],k=walls[j+1][l]
          if(!overRiver&&Math.max(h,k)>.018)retaining(o,p,q,s,half,h,k)
          const beam=overRiver||Math.min(h,k)<.81
          if(beam)rail(o,p,q,s,half,overRiver,j)
          if(!overRiver&&beam){
            const frame=transform(...mid,-p.a+(s<0?Math.PI:0))
            railRuns[l][j]=1
            if(railRuns[l][j-1])world.add('galvanizedPost',frame,188)
            if(j%9===2&&snowCut(r.id,p.s,s)<.32&&!(r===pass&&s<0&&p.s<83)){
              const base=edge(p,s*(half+1.367),0)
              world.add('catseye',transform(...base,-p.a),204)
            }
          }
          if(!overRiver&&j%5===0){
            world.add('trenchDrain',transform(...edge(p,s*(half+.442),.006),-p.a,1,p.slope,p.bank),45)
          }
          if(r.kind!=='nanase' && !(r.kind==='katsura'&&p.s>2630&&p.s<3560) && j%4===0 && Math.abs(p.bend)>.018 && p.bend*s<0){
            world.add(p.bend<0?'chevronL':'chevronR',transform(...edge(p,s*(half+(h>0?.822:1.307)),0),-p.a-.35*s),228)
          }
        }
      }
      if(!fishing&&!streets&&!rapid && j%19===0 && !cross){
        const cx=half-.733
        for(const s of [-1,1])o.box(edge(p,s*cx,.018),.075,.034,.126,reflector,-p.a)
      }
    }
    const section=world.register('pavement/'+r.id+'/'+i,o,ramp?1686:705)
    if(section)section.data=[0,roads.indexOf(r),0,0]
  }
  // Cap exposed ends where the beam stops at a footpath, side road or
  // retaining wall. The old stair, tea gardens and quays fit their own ends.
  for(let l=0;l<2;l++){
    const run=railRuns[l],side=l===0?-1:1
    for(let j=0;j<run.length;j++){
      const before=run[j-1]??0,after=run[j]
      if(before+after!==1)continue
      const tip=r.points[j]
      if(r.kind==='tsubaki'&&inVillage(tip.s,3))continue
      world.add('terminal',transform(...edge(tip,side*(half+.956),0),-tip.a+(after?Math.PI:0)),147)
    }
  }
  const lines=new Geometry()
  const warnings:number[]=[]
  if(r.kind==='nanase')nanasePass(world)
  if(r===gorge)tokiwaBridge(world)
  else if(!streets&&!rapid){
    if(r.kind==='katsura')katsuraMarkings(world)
    for(const p of r.points){
      if(r.kind==='katsura'&&p.s>2630&&p.s<3560)continue
      if(Math.abs(p.bend)>.018 && p.s>92 && p.s-(warnings.at(-1)??0)>115){
        const start=p.s-81
        warnings.push(p.s)
        for(let j=0;j<13;j++){
          const a=start+j*2.44
          const left=mix(half-.57,.68,j/13)
          strip(lines,r.at(a),r.at(a+.403),-half+.482,.023,-left,.023,yellow)
        }
        for(let j=0;j<9;j++){
          const k=p.s-26+j*3.03
          strip(lines,r.at(k),r.at(k+1.247),-half+.41,.016,-.198,.016,red)
        }
        const sign=r.at(start-4,-half-.793)
        if(!junction(sign,r,7))world.add(p.bend<0?'slow':'bend',transform(sign.x,sign.y,sign.z,-sign.a),192)
      }
    }
    for(let d=115;d<r.length;d+=312){
      if(r.kind==='katsura'&&d>2548&&d<3599||r.kind==='tsubaki'&&d>626&&d<1356)continue
      const p=r.at(d,-half-.79)
      if(overUnkai(p.x,p.z,40)||underCover(r,d,32)||junction(p,r,8))continue
      world.add(d===115?'limit':'mirror',transform(p.x,p.y,p.z,-p.a+(d===115?0:.473)),185)
      const q=r.at(d+29),a=r.at(d+23)
      lines.label(edge(q,-half+.74,.039),edge(q,-.76,.039),edge(a,-.76,.039),edge(a,-half+.74,.039),up,64)
    }
  }
  for(const crossing of crossings){
    const leg=crossing.roads.find(hit=>hit.road===r)
    if(!leg)continue
    for(const travel of [-1,1]){
      const k=leg.s-travel*11.92
      if(k<3||k>r.length-3)continue
      for(let j=-half+.42;j<half-.58;j+=.858)
        strip(lines,r.at(k),r.at(k+travel*3.34),j,.034,j+.476,.034,fogLine)
      const stop=k-1.44*travel
      strip(lines,r.at(stop),r.at(stop+travel*.436),(-half+.38)*travel,.035,-.03*travel,.035,fogLine)
      const p=r.at(k-1.476*travel,(-half-1.17)*travel)
      const a=p.a+(travel<0?Math.PI:0)
      world.add(r.kind==='shin'?'signalShort':'signal',transform(p.x,p.y,p.z,-a+Math.PI*.5),251,[1,1,1],[23,offset(crossing,a),0,0])
    }
  }
  for(let d=streets?19:46;!rapid&&d<r.length;d+=streets?36:82){
    const s=rng()<.5?-1:1
    if(r.kind==='nanase'&&(Math.abs(d-539.723)<15||onSpan(d,6)||Math.abs(d-timber.s)<14))continue
    if(nearTokiwa(r,d,7))continue
    if(r===bayGate&&s>0&&Math.abs(d-67.167)<10.895)continue
    if(r.kind==='tsubaki'&&inVillage(d,8))continue
    if(r.kind==='katsura'&&nearTeaGate(d,s,4.8))continue
    const pos=r.residential?vergeStation(r,d,s):r===pass&&s<0&&d===46?38.618:d
    if(pos<0)continue
    const p=r.at(pos,s*(half+(streets?2.27:1.346)))
    if(r.kind==='court'&&d>139||r.kind==='quay'&&p.x>=1373&&p.x<1519&&s<0)continue
    if(overUnkai(p.x,p.z,15)||onsen(r.id,d,1)||underCover(r,d,6)||junction(p,r,4)||inStation(p.x,p.z,1.4))continue
    world.add('lamp',transform(p.x,p.y,p.z,-p.a-s*Math.PI*.5),340)
    world.light(edge(p,-s*2.13,7.324),streets?[1,.709,.447]:[1,.546,.238],15.37)
  }
  world.register('paint/'+r.id,lines,5500,false,false)
}
export function streets(world:World){
  bayStructures(world)
  flyover(world)
  for(const road of roads)if(road.kind!=='apron'&&road.kind!=='meet')roadside(world,road)
  for(const [r,s,i] of [[pass,158,0],[pass,2788,1],[gorge,91,1],[ridge,162,2],[main,442,3],[ridge,3413,0]] as const){
    const p=r.at(s,-r.width/2-(r.urban?1.96:.806))
    world.add('directions'+i,transform(p.x,p.y,p.z,-p.a),356)
  }
}
