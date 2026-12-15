import {coastline} from './bay'
import {towers} from './plots'
import {distance,random} from './math'
import {elevation,kozue,nearest,sakae,shiosai,type Road} from './roads'

export type Plot={
  x:number,y:number,z:number,a:number,c:number,s:number,rx:number,rz:number,
  kind:number,yScale:number,seed:number,bottom:number,street?:Road,station:number,side:number
}
type Rect=Pick<Plot,'x'|'z'|'c'|'s'|'rx'|'rz'>
export function yardPoint(p:Rect,u:number,v:number){
  return {x:p.x+p.c*u+p.s*v,z:p.z-p.s*u+p.c*v}
}
export function withinPlot(p:Rect,x:number,z:number,r=0){
  const u=x-p.x,v=z-p.z
  return Math.abs(u*p.c-v*p.s)<p.rx+r&&Math.abs(u*p.s+v*p.c)<p.rz+r
}
export function separated(a:Rect,b:Rect,padding=.11){
  const x=b.x-a.x,z=b.z-a.z
  if(Math.abs(x)>a.rx+a.rz+b.rx+b.rz+padding||Math.abs(z)>a.rx+a.rz+b.rx+b.rz+padding)return true
  const u=Math.abs(a.c*b.c+a.s*b.s),v=Math.abs(a.c*b.s-a.s*b.c)
  return Math.abs(x*a.c-z*a.s)>a.rx+b.rx*u+b.rz*v+padding||
    Math.abs(x*a.s+z*a.c)>a.rz+b.rx*v+b.rz*u+padding||
    Math.abs(x*b.c-z*b.s)>b.rx+a.rx*u+a.rz*v+padding||
    Math.abs(x*b.s+z*b.c)>b.rz+a.rx*v+a.rz*u+padding
}
export const housing:Plot[]=[]
const reserve:Rect[]=towers.map(p=>({x:p.x,z:p.z,c:1,s:0,rx:p.w*.5+3.321,rz:p.d*.5+3.321}))
for(let s=13;s<shiosai.length;s+=41.34){
  const p=shiosai.at(s)
  if(p.x<1400&&p.z> -721&&p.z<466)reserve.push({x:p.x,z:p.z,c:Math.cos(p.a),s:-Math.sin(p.a),rx:4.53,rz:4.025})
}
function surveyLots(){
  const rnd=random(24578)
  const roll=(n:number)=>Math.floor(rnd()*n)
  const floor=(x:number,z:number)=>elevation(x,z)
  function place(x:number,z:number,y:number,a:number,rx:number,rz:number,road?:Road,station=0,side=0){
    const c=Math.cos(a),s=Math.sin(a)
    const site={x,z,c,s,rx,rz}
    if(reserve.some(b=>!separated(site,b))||housing.some(b=>!separated(site,b,.352)))return false
    const hit=nearest(x,z)
    const under=hit?.road===shiosai&&hit.y-y>18
    if(hit&&hit.edge<(road?8.351:13)&&!under||x>1330&&coastline(x,z)<.99)return false
    if(!road&&hit&&hit.road!==shiosai&&!hit.road.residential&&hit.edge<36)return false
    let low=Infinity,high=-Infinity
    for(const u of [-rx,0,rx])for(const v of [-rz,0,rz]){
      const p=yardPoint(site,u,v)
      const q=nearest(p.x,p.z,undefined,y)
      const edge=q?.road===road?2.854:q?.road.residential?3.185:14.86
      if(q&&q.edge<edge)return false
      if(!road&&q&&!q.road.residential&&q.road!==shiosai&&q.edge<29)return false
      const h=floor(p.x,p.z)
      if(h>y+(road?1.09:2.16)||h<y-(road?8.58:3.87))return false
      low=Math.min(low,h);high=Math.max(high,h)
    }
    if(!road&&high-low>4.17||road&&high>y+.751)return false
    if(!road&&y<8.7)return false
    const lowRise=x<1293||z< -513
    const pool=lowRise?[0,1,2,3,4,5,7,10]:[1,2,5,6,7,8,9,10,11]
    const choices=pool.filter(i=>!housing.some(b=>b.kind===i&&distance(site,b)<26))
    const kind=choices.length?choices[roll(choices.length)]:pool[roll(pool.length)]
    const yScale=.946+.088*rnd()
    const level=Math.max(y,high+.062)
    const bottom=Math.min(low-1.367,level-1.478)
    housing.push({...site,a,y:level,bottom,kind,yScale,seed:rnd()*549,street:road,station,side})
    return true
  }
  for(const road of [sakae,kozue]){
    for(const side of [-1,1]){
      let station=24.3+rnd()*5
      for(;station<road.length-21;){
        const rx=4.956+rnd()*.613,rz=5.407+rnd()*.493
        const d=road.width*.5+rz+3.673+rnd()*.594
        const p=road.at(station,side*d)
        const ratio=1-d*p.bend*side
        const vista=road===sakae&&side>0&&(station<142&&station>71||station>251&&station<357||station>472&&station<527||station>956&&station<1019)
        if(vista||road===sakae&&station>1181&&station<1240||ratio<.487){
          station+=3.868
          continue
        }
        const ok=place(p.x,p.z,p.y+.473,-p.a-side*Math.PI*.5,rx,rz,road,station,side)
        station+=ok?(2*rx+.616+rnd()*.947)/Math.max(.788,Math.min(1.19,ratio)):2.414
      }
    }
  }
  // The back streets run parallel to the waterfront. Houses form pairs,
  // facing out onto narrow east-west access lanes.
  for(let j=0;j<79;j++){
    const z=-701+j*12.081+Math.floor(j/2)*4.13
    for(let i=0;i<30;i++){
      const x=1142+i*11.34+Math.floor(i/7)*4.98
      const r=nearest(x,z)
      if(!r||!r.road.residential&&r.road!==shiosai)continue
      if(r.edge>138||x>1455||x<1176||z>389)continue
      if(r.edge<15&&r.road!==shiosai)continue
      if(rnd()<.223)continue
      const y=floor(x,z)
      if(y>53||x<1280&&z< -697)continue
      place(x,z,y+.246,(j%2?0:Math.PI),4.93+rnd()*.422,5.542+rnd()*.242)
    }
  }
}
surveyLots()

// A few pairs of shops grew around the crossroads. Keep the rest of the
// road residential, and put the bath chimney well away from the viaduct.
export const businesses=new Map<Plot,number>()
const tenants:[Road,number,number,number][]=[
  [sakae,56,-1,0],[sakae,72,-1,2],[sakae,166,1,3],[sakae,228,-1,4],
  [sakae,579,1,7],[sakae,1014,-1,1],[sakae,1398,-1,6],[sakae,1569,1,5],
  [kozue,36,-1,7],[kozue,142,1,5],[kozue,166,1,0],[kozue,389,-1,2],
  [kozue,516,1,1],[kozue,753,-1,3],[kozue,856,1,6],
]
for(const [road,s,side,merchant] of tenants){
  const choices=housing.filter(p=>p.street===road&&p.side===side&&!businesses.has(p))
  const site=choices.sort((a,b)=>Math.abs(a.station-s)-Math.abs(b.station-s))[0]
  if(site)businesses.set(site,merchant)
}

export const roller=(p:Plot)=>[3,6,7,9].includes(p.kind)
export const garageSide=(p:Plot)=>[0,4,6,9].includes(p.kind)?1:-1
export function curbAccess(road:Road,s:number,side:number,margin=.484){
  const q=road.at(s,(road.width*.5+2.115)*side)
  for(const p of housing){
    if(p.street!==road||p.side!==side||Math.abs(p.station-s)>11.9)continue
    const offset=(q.x-p.x)*p.c-(q.z-p.z)*p.s
    const merchant=businesses.get(p)
    if(merchant!==undefined){
      if(Math.abs(offset)<(merchant===1?3.93:2.187)+margin)return true
      continue
    }
    const sign=garageSide(p)
    if(Math.abs(offset+sign*2.143)<1.067+margin)return true
    if(roller(p)&&Math.abs(offset-sign*(p.rx*.589-.436))<p.rx*.411+margin)return true
  }
  return false
}
export function vergeStation(road:Road,s:number,side:number,avoid?:{x:number,z:number}[]){
  for(const k of [0,-1.43,1.43,-2.77,2.77,-3.927,3.927,-5.231,5.231,6.126,-6.126]){
    const t=s+k
    if(t<6||t>road.length-6)continue
    if(avoid){
      const q=road.at(t,side*(road.width*.5+2.042))
      if(avoid.some(a=>distance(a,q)<1.63))continue
    }
    if(!curbAccess(road,t,side))return t
  }
  return -1
}

// A pad can touch a ground triangle even when none of its three vertices
// lies beneath the building. Include the complete one-cell border of the
// cut, then sink the retaining wall into the lowest point of that border.
export function gradePlots(step:number,read:(i:number,j:number)=>number,set:(i:number,j:number,y:number)=>void){
  const margin=Math.SQRT2*step+.032
  const visit=(p:Plot,action:(i:number,j:number)=>void)=>{
    const reach=Math.hypot(p.rx+margin,p.rz+margin)
    for(let j=Math.ceil((p.z-reach)/step);j*step<=p.z+reach;j++){
      for(let i=Math.ceil((p.x-reach)/step);i*step<=p.x+reach;i++){
        if(withinPlot(p,i*step,j*step,margin))action(i,j)
      }
    }
  }
  for(const p of housing)visit(p,(i,j)=>set(i,j,Math.min(read(i,j),p.y-.099)))
  for(const p of housing)visit(p,(i,j)=>{p.bottom=Math.min(p.bottom,read(i,j)-.513)})
}
