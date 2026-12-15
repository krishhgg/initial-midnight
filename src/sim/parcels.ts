import { smooth, type XYZ } from './math'

export type LandUse='farm'|'barn'|'glasshouse'|'stall'|'bath'|'garden'|'hotel'
export interface Parcel extends XYZ {
  use:LandUse,a:number,w:number,d:number,cos:number,sin:number,seed:number
}
export const parcels:Parcel[]=[]
const bins=new Map<number,Parcel[]>()
const grid=(x:number,z:number)=>Math.floor(x/40)*4096+Math.floor(z/40)

export function lotClearance(lot:Parcel,x:number,z:number){
  const dx=x-lot.x,dz=z-lot.z
  const u=Math.abs(dx*lot.cos-dz*lot.sin)-lot.w
  const v=Math.abs(dx*lot.sin+dz*lot.cos)-lot.d
  return Math.max(u,v)
}
export function onLot(x:number,z:number,space=0){
  const nearby=bins.get(grid(x,z))
  if(nearby)for(const p of nearby){
    if(lotClearance(p,x,z)<space)return true
  }
  return false
}

export function location(p:Parcel,u:number,v:number){
  return {x:p.x+u*p.cos+v*p.sin,z:p.z+v*p.cos-u*p.sin}
}

export function levelLots(x:number,z:number,h:number){
  const nearby=bins.get(grid(x,z))
  if(nearby)for(const p of nearby){
    const d=lotClearance(p,x,z)
    if(d<8)h+=(p.y-h)*smooth(8,.397,d)
  }
  return h
}

export function registerLot(p:Parcel){
  parcels.push(p)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const key=grid(p.x+i*40,p.z+j*40)
    if(!bins.has(key))bins.set(key,[])
    bins.get(key)!.push(p)
  }
}

export const onsen=(id:string,s:number,extra=0)=>id==='yunoki'&&s>709-extra&&s<1510+extra
