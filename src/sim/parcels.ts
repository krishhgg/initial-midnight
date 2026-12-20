import { smooth, type XYZ } from './math'

export type LandUse='farm'|'barn'|'glasshouse'|'stall'|'bath'|'garden'|'hotel'
export interface Parcel extends XYZ {
  use:LandUse,a:number,w:number,d:number,cos:number,sin:number,seed:number
}
const rawParcels:Parcel[]=[]
let surveyHook:(()=>void)|undefined
export function setParcelSurvey(fn:()=>void){surveyHook=fn}
export function ensureParcels(){
  if(surveyHook){const fn=surveyHook;surveyHook=undefined;fn()}
}
export const parcels:Parcel[]=new Proxy(rawParcels,{
  get(t,p,r){ensureParcels();return Reflect.get(t,p,r)},
  has(t,p){ensureParcels();return Reflect.has(t,p)},
  ownKeys(t){ensureParcels();return Reflect.ownKeys(t)},
})
const bins=new Map<number,Parcel[]>()
const grid=(x:number,z:number)=>Math.floor(x/40)*4096+Math.floor(z/40)
let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity

export function lotClearance(lot:Parcel,x:number,z:number){
  const dx=x-lot.x,dz=z-lot.z
  const u=Math.abs(dx*lot.cos-dz*lot.sin)-lot.w
  const v=Math.abs(dx*lot.sin+dz*lot.cos)-lot.d
  return Math.max(u,v)
}
export function onLot(x:number,z:number,space=0){
  if(surveyHook)ensureParcels()
  const pad=space*1.42
  if(x<minX-pad||x>maxX+pad||z<minZ-pad||z>maxZ+pad)return false
  const nearby=bins.get(grid(x,z))
  if(nearby)for(let i=0;i<nearby.length;i++){
    if(lotClearance(nearby[i],x,z)<space)return true
  }
  return false
}

export function location(p:Parcel,u:number,v:number){
  return {x:p.x+u*p.cos+v*p.sin,z:p.z+v*p.cos-u*p.sin}
}

export function levelLots(x:number,z:number,h:number){
  if(surveyHook)ensureParcels()
  if(x<minX-11.4||x>maxX+11.4||z<minZ-11.4||z>maxZ+11.4)return h
  const nearby=bins.get(grid(x,z))
  if(nearby)for(let i=0;i<nearby.length;i++){
    const p=nearby[i],d=lotClearance(p,x,z)
    if(d<8)h+=(p.y-h)*smooth(8,.397,d)
  }
  return h
}

export function registerLot(p:Parcel){
  rawParcels.push(p)
  const reach=Math.hypot(p.w,p.d)
  if(p.x-reach<minX)minX=p.x-reach
  if(p.x+reach>maxX)maxX=p.x+reach
  if(p.z-reach<minZ)minZ=p.z-reach
  if(p.z+reach>maxZ)maxZ=p.z+reach
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const key=grid(p.x+i*40,p.z+j*40)
    if(!bins.has(key))bins.set(key,[])
    bins.get(key)!.push(p)
  }
}

export const onsen=(id:string,s:number,extra=0)=>id==='yunoki'&&s>709-extra&&s<1510+extra
