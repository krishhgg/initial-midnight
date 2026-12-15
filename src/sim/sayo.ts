import {clamp,mix,smooth} from './math'
import type {Contact,Road} from './roads'

// A succession of independently planted gardens. Across the road the
// rows run up the hillside. Along it they circle a spur or follow a contour.
type Block=[number,number,-1|1,number,boolean,number]
export const gardens:Block[]=[
  [6344,6416,1,48,true,0],
  [6422,6503,1,44,false,3],
  [6511,6605,1,75,false,2],
  [6611,6714,1,102,true,0],
  [6720,6853,1,117,false,1],
  [6859,6927,1,123,true,3],
  [6934,7026,1,97,false,0],
  [7031,7119,1,76,false,1],
  [7125,7230,1,72,true,2],
  [7236,7316,1,76,false,3],
  [7323,7410,1,114,false,1],
  [7416,7490,1,76,true,0],
  [7497,7594,1,48,false,2],
  [7641,7740,1,42,true,3],
  [7747,7868,1,68,false,2],
  [7875,7961,1,95,true,0],
  [6401,6520,-1,43,false,0],
  [6528,6604,-1,83,true,1],
  [6612,6674,-1,92,false,3],
  [6682,6808,-1,134,false,2],
  [6815,6910,-1,119,true,1],
  [6918,7034,-1,101,false,3],
  [7043,7168,-1,86,false,2],
  [7176,7230,-1,58,false,1],
  [7238,7357,-1,34,false,2],
  [7364,7442,-1,87,true,0],
  [7448,7530,-1,105,false,1],
  [7537,7641,-1,96,false,3],
  [7647,7733,-1,91,true,0],
  [7740,7810,-1,85,false,2],
  [7817,7904,-1,71,false,3],
  [7911,7984,-1,85,false,1],
]

export function teaZone(x:number,z:number){
  return x< -2169&&x> -3210&&z> -218&&z<772
}
export function sayoGround(x:number,z:number,h:number,p:Contact|null){
  const edge=smooth(-2169,-2313,x)*smooth(-3210,-3085,x)*smooth(-218,-116,z)*smooth(772,633,z)
  if(!edge)return h
  const hill=(a:number,b:number,w:number,d:number,skew:number)=>{
    const u=x-a,v=z-b
    return Math.exp(-((u/w)**2+((v+skew*u)/d)**2))
  }
  const high=44.1*hill(-2735,221,198,105,.07)+34*hill(-2421,282,149,192,.116)
  const north=51.1*hill(-2669,-109,248,94,.043)+19*hill(-2386,-31,106,71,.43)
  const outer=52.2*hill(-3093,156,116,226,.646)+22*hill(-2842,503,168,119,.18)
  const fold=2.742*Math.sin(.029*x+.0093*z)+1.964*Math.cos(.031*z-.005*x)
  const basic=63.6-.042*(z-28)+.012*(x+2690)
  const coast=-12.6*hill(-2527,643,174,86,.47)
  const y=basic+fold+north+outer+high+coast
  // A planted bank at the verge is below the machines' tracking limit.
  // Feather the transfer into the natural hill before leaving the road grid.
  const limit=p?.road.kind==='katsura'?smooth(49,17,p.edge):0
  const maxRise=(.336+.062*Math.cos(.018*x+.031*z))*Math.max(0,(p?.edge??0)-2.53)
  const grade=p?Math.max(p.y-maxRise,Math.min(y,p.y+maxRise)):y
  return mix(h,mix(y,grade,limit),edge)
}

export function teaMargin(s:number,side:number){
  const turn=smooth(7257,7491,s)*smooth(7610,7491,s)
  return 7.921+.67*Math.sin(.034*s+side)+.451*Math.cos(.069*s)+.957*turn
}

// Farm access tracks run between adjoining plots. The same displacement
// applies at the edge of both plots so the track keeps a consistent width.
export function gardenWarp(s:number,d:number){
  const t=d-8
  return s+t*(.098*Math.sin(.0108*s)+.084*Math.cos(.0185*s))+
    1.793*Math.sin(.061*t+.006*s)*smooth(0,32,t)
}

export function plantingLine(road:Road,s:number,d:number,side:number){
  const r=Math.max(0,d-teaMargin(s,side))
  const lateral=d+smooth(0,9,r)*(1.35*Math.sin(.032*s+.021*r)+.473*Math.cos(.064*s+side))
  return {p:road.at(gardenWarp(s,lateral),lateral*side),d:lateral}
}

export function gardenFootprint(road:string,s:number,d:number,extra=0){
  if(road!=='katsura'||s<6294||s>8017)return false
  const a=Math.abs(d)
  if(a<teaMargin(s,Math.sign(d))-1.568-extra)return false
  const q=s-(gardenWarp(s,a)-s)
  for(const [start,end,side,width] of gardens){
    if(d*side<=0||q<start-2.924-extra||q>end+2.924+extra)continue
    if(a<width+2.7+extra)return true
  }
  return false
}

export const gates=gardens.filter(p=>p[0]>6350).map(([s,,side])=>({s:s-3.191,side}))
gates.push({s:7625.3,side:1})
export function nearTeaGate(s:number,side:number,width:number){
  return s>6350&&gates.some(g=>g.side===side&&Math.abs(s-g.s)<width)
}

type Holding={x:number,z:number,y:number,c:number,t:number,yaw:number,s:number,d:number,kind:number,w:number,l:number}
export const teaLots:Holding[]=[]
type Point={x:number,z:number,y:number}
type Path={left:number,right:number,back:number,front:number,points:Point[],id:number}
export const farmLanes:Path[]=[]
function approach(road:Road,lot:Holding,id:number){
  const side=Math.sign(lot.d)
  const depth=Math.abs(lot.d)-9.61
  let best=Infinity,target:ReturnType<typeof plantingLine>['p']|undefined
  for(const [s,,sign,w] of gardens){
    if(s<6350||sign!==side||w<depth+2||Math.abs(s-lot.s)>109)continue
    const {p}=plantingLine(road,s-3.191,depth,sign)
    const d=Math.hypot(p.x-lot.x,p.z-lot.z)
    if(d<best){best=d;target=p}
  }
  if(!target)throw Error('A tea shed is missing its track')
  const u=(target.x-lot.x)*lot.c-(target.z-lot.z)*lot.t
  const v=(target.x-lot.x)*lot.t+(target.z-lot.z)*lot.c
  const dx=Math.abs(u)
  const n=6+Math.ceil(dx*.493)
  const drop=[0,-2.03,-3.23,.114,-5.018,-.173,-1.02,-4.22,-7.07,-6.55,-1.63,-4.639,.2][id]
  const fall=clamp(drop+.137,-.182*dx,.182*dx)
  const points:Point[]=[]
  // The tractor turns across the contour, then into the opening
  // between two railings. The last metre overlaps the concrete apron.
  for(let i=0;i<=n;i++){
    const t=i/n
    const k=Math.min(.42,3.48/(dx+1))
    const a=t<k?t*t/(2*k-k*k):(t-k*.5)/(1-k*.5)
    const b=1-(1-Math.min(1,t/(2.12*k)))**2
    const lat=u*a
    const along=mix(lot.l-.723,mix(8.894,v,a),b)
    const x=lot.x+lot.c*lat+lot.t*along,z=lot.z-lot.t*lat+lot.c*along
    const height=-.137+fall*a
    points.push({x,y:lot.y+height,z})
  }
  const xs=points.map(p=>p.x),zs=points.map(p=>p.z)
  farmLanes.push({points,id,left:Math.min(...xs)-6,right:Math.max(...xs)+6,back:Math.min(...zs)-6,front:Math.max(...zs)+6})
}
function pathCut(x:number,z:number){
  let d=36,y=0
  for(const path of farmLanes){
    if(x<path.left||x>path.right||z<path.back||z>path.front)continue
    const pts=path.points
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i]
      const u=x-a.x,v=z-a.z
      const dx=b.x-a.x,dz=b.z-a.z
      const t=clamp((u*dx+v*dz)/(dx*dx+dz*dz))
      const dist=(u-dx*t)**2+(v-dz*t)**2
      if(dist<d){d=dist;y=mix(a.y,b.y,t)}
    }
  }
  return {d:Math.sqrt(d),y}
}
export function stakeOut(road:Road){
  // Survey once in world space. The deck of the roadside co-operative
  // follows its own level, as do the tanks and sheds higher on the hill.
  for(const [s,d,rise,kind] of [
    [7617.5,17.64,-.069,3],
    [6451,-25,5,1],[6600,37.9,13.3,0],[6672,-37.6,6.61,2],
    [6838,32.2,9.195,2],[6925,-41.1,7.67,0],[7038,30.38,4.32,1],
    [7083,-48.2,15.7,0],[7155,48.21,24.84,2],[7381,-34,12.892,1],
    [7429,35.5,7.25,0],[7698,-39,5.66,0],[7899,29.42,-3.33,1],
  ]){
    const p=road.at(s,d)
    const yaw=-p.a-Math.sign(d)*Math.PI*.5
    const shop=kind===3
    teaLots.push({s,d,x:p.x,z:p.z,y:road.at(s).y+rise,kind,yaw,c:Math.cos(yaw),t:Math.sin(yaw),w:shop?18.745:5.866,l:shop?11.786:5.317})
  }
  for(const [id,lot] of teaLots.entries())if(lot.kind!==3)approach(road,lot,id)
}
export function teaClearance(x:number,z:number){
  if(!teaZone(x,z))return 99
  let d=99
  for(const lot of teaLots){
    const a=x-lot.x,b=z-lot.z
    if(Math.abs(a)>34||Math.abs(b)>34)continue
    d=Math.min(d,Math.max(Math.abs(a*lot.c-b*lot.t)-lot.w,Math.abs(b*lot.c+a*lot.t)-lot.l))
  }
  return Math.min(d,pathCut(x,z).d+.025)
}
export function padBanks(x:number,z:number,y:number,roadOffset:number){
  if(!teaZone(x,z)||roadOffset<.73)return y
  for(const lot of teaLots){
    const a=x-lot.x,b=z-lot.z
    if(Math.abs(a)>36||Math.abs(b)>36)continue
    const u=Math.abs(a*lot.c-b*lot.t)-lot.w
    const v=Math.abs(b*lot.c+a*lot.t)-lot.l
    const d=Math.max(u,v)
    const outer=lot.kind===3?12.11:8.78
    if(d>outer)continue
    const floor=lot.y-.173
    const weight=smooth(outer,1.931,d)*smooth(.73,2.613,roadOffset)
    y=mix(y,floor,weight)
    break
  }
  const p=pathCut(x,z)
  return mix(y,p.y,smooth(5.51,1.281,p.d)*smooth(2.73,5.613,roadOffset))
}
