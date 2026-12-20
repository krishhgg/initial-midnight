import { fbm, mix, noise, smooth } from './math'

// Long inclined ridges around the bowl above Hakuro. The main divide and
// its northern neighbour share a fold direction. Tributary gullies widen
// towards the bottom and cut through the two crests at different angles.
function spine(x:number,z:number,fall:number){
  if(fall< -611||fall>489)return 0
  const seam=fbm(x*.0043,z*.00196)-.5
  const escarpment=fall+71*seam
  if(escarpment>=453)return 0
  const crest=noise(.00279*x+.31,.00061*z+6)
  const reach=mix(365,575,crest)
  const ramp=smooth(-reach,21,escarpment)*smooth(453,-16,escarpment)
  if(!ramp)return 0
  const rib=Math.abs(fbm(x*.0121,z*.0047)-.493)
  const grooves=1-smooth(.018,.241,rib)
  const shatter=fbm(x*.043,z*.024)-.5
  const height=91+168*crest+100*seam
  return (height-27*grooves+shatter*18)*ramp
}

export function cirque(x:number,z:number,base:number){
  const fall=-z-2360
  if(fall<=0)return base
  base-=smooth(1480,2330,fall)*(Math.max(0,base-673)+.361*Math.max(0,fall-2220))
  if(fall>2160||x< -2860||x>1482)return base
  const weight=smooth(0,158,fall)*smooth(2160,1810,fall)*smooth(-2860,-1916,x)*smooth(1482,802,x)
  const wind=fbm(x*.00179+11,z*.0018-5)-.497
  const wall=noise(x*.0023,z*.0026)-.5
  const gullies=fbm(x*.013,z*.0083)-.5
  const u=x+.13*fall+wind*105+wall*48+gullies*23
  const v=z+wall*99+wind*49
  const valley=(noise(u*.00285,v*.0013)-.5)*81
  const floor=482+Math.min(0,(x+477)*.046)+.113*fall+wind*68+wall*26
  const bench=floor+smooth(-194,456,fall)*(valley+gullies*22)
  const diagonal=fall-857+Math.sin(x*.00343)*73+Math.cos(x*.0021)*123
  const frontW=smooth(247,609,fall)
  const front=frontW?spine(u,v,diagonal)*frontW:0
  const rear=fall>648?spine(-u+457+.099*fall,v*.794,fall-1412+171*wall):0
  return mix(base,bench+Math.max(front,rear*1.41)+Math.min(front,rear*.84)*.41,weight)
}
