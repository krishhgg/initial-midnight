import type {Knot} from './roads'
import {mix, smooth, clamp} from './math'

export interface Switchback {
  start:number
  end:number
  radius:number
  side:number
  angle:number
}

// Horizontal alignment of the old forestry road. At each tangent point the
// steering curvature rises linearly through a clothoid into a circular arc.
// The elevation budget is shared between the turns and the steeper straights.
function survey(){
  let x=12,z=-645,a=Math.PI/2,s=0,fall=0
  const bends:Switchback[]=[]
  const line:Knot[]=[[x,z,fall]]
  function append(nx:number,nz:number,rate:number){
    const step=Math.hypot(nx-x,nz-z)
    x=nx;z=nz
    s+=step
    fall+=step*rate*(1+.068*Math.cos(s*.0137))
    line.push([x,z,fall])
  }
  function advance(ds:number,heading:number,rate:number){
    append(x+Math.cos(heading)*ds,z+Math.sin(heading)*ds,rate)
  }
  function straight(length:number){
    const n=Math.ceil(length/5)
    for(let j=0;j<n;j++)advance(length/n,a,1)
  }
  function arc(exit:number,radius:number,ramp:number,hairpin=true){
    const turn=exit-a,side=Math.sign(turn)
    const start=s
    const length=radius*Math.abs(turn)+ramp
    const n=Math.ceil(length/3.45),ds=length/n
    const tangent=(t:number)=>a+side/radius*(t<ramp?.5*t*t/ramp:
      t>length-ramp?length-ramp-.5*(length-t)**2/ramp:t-.5*ramp)
    for(let i=0;i<n;i++){
      const t=(i+.5)*ds
      const flat=smooth(0,ramp*1.4,Math.min(t,length-t))
      advance(ds,tangent(t),mix(1,hairpin?.604:.851,flat))
    }
    if(hairpin)bends.push({start,end:s,radius,side,angle:turn})
    a=exit
  }
  straight(35)
  arc(.079,43,14,false)
  for(const [east,radius,rate,ramp] of [
    [155,33,.146,15],[-18,24,.127,14],[148,37,.055,19],
    [-109,29,.198,13],[89,22.5,.149,12],[-73,40,.067,21],[102,28,.22,15],
  ]){
    straight((east-x)/Math.cos(a))
    arc(a<1?Math.PI-rate:rate,radius,ramp)
  }
  // Leave the last bend on a rising sightline towards the lower junction.
  const sx=x,sz=z,tx=-255,tz=181
  const bx=x+Math.cos(a)*131,bz=z+Math.sin(a)*131
  const cx=tx+126,cz=tz-6
  for(let i=1;i<=80;i++){
    const u=i/80,v=1-u
    append(sx*v*v*v+3*bx*v*v*u+3*cx*v*u*u+tx*u*u*u,
           sz*v*v*v+3*bz*v*v*u+3*cz*v*u*u+tz*u*u*u,1.084)
  }
  for(const k of line)k[2]=mix(163,39,k[2]!/fall)
  return {line,bends}
}
const alignment=survey()
export const nanaseKnots=alignment.line
export const switchbacks=alignment.bends

// Tapered bars are mirrored for the uphill carriageway. Share station
// distances with the renderer so the axles cross each strip in sequence.
export const warningBars=Array.from({length:10},(_,j)=>({
  ahead:38.2-4.35*j+.069*j*j,
  length:.821+.031*j,
  height:.0045+.00035*j
}))
export function stripProfile(turns:Switchback[],bars:typeof warningBars,inset:number,verge:number){
  const grid=new Map<number,{outer:number,length:number,height:number}>()
  for(const q of turns)for(const dir of [-1,1]){
    const s=dir===1?q.start:q.end
    for(const bar of bars){
      const outer=s-dir*bar.ahead,inner=outer+bar.length*dir
      const patch={outer,length:bar.length,height:bar.height}
      for(let k=Math.floor(Math.min(outer,inner));k<=Math.max(outer,inner);k++)grid.set(k*dir,patch)
    }
  }
  return (s:number,offset:number)=>{
    const x=Math.abs(offset)
    if(x<inset||x>verge)return 0
    const dir=offset<0?1:-1
    const bar=grid.get(dir*Math.floor(s))
    if(!bar)return 0
    const p=(s-bar.outer)*dir
    return p>0&&p<bar.length?bar.height*smooth(0,.16,p)*smooth(bar.length,bar.length-.16,p):0
  }
}
export const rumble=stripProfile(switchbacks,warningBars,.216,4.352)

// The deck faces east. Its finished floor meets the bank at the pedestrian
// opening instead of following the elevation of the hillside underneath it.
export const chaya={x:-61.817,y:136.734,z:-432.646}
export function onTerrace(x:number,z:number,gap=0){
  return Math.abs(x-chaya.x-1.24)<9.561+gap&&Math.abs(z-chaya.z)<10.906+gap
}
// Foot of the stone steps at the outer apex of turn four. Local +Z
// faces the pass. Use one frame for the survey and the Blender buildings.
export const pathGate={s:1179.337,d:6.08,x:-148.843002,y:105.836972,z:-269.82094,c:.997266412,b:.073889809}
export function stairSite(x:number,z:number){
  const g=pathGate,dx=x-g.x,dz=z-g.z
  return {u:dx*g.b-dz*g.c,d:-dx*g.c-dz*g.b}
}
export function stairFoot(x:number,z:number,pad=0){
  if(x> -139||x< -182||z< -288||z> -251)return false
  const {u,d}=stairSite(x,z)
  return d> -1-pad&&d<24.2+pad&&Math.abs(u)<(d<4.72?8.434:d>14.1?5.9:3.77)+pad
}
export function templeBank(x:number,z:number,h:number){
  const {u,d}=stairSite(x,z),w=Math.abs(u)
  if(d<2.63||d>45||w>23)return h
  const mask=smooth(2.63,5,d)*smooth(45,24,d)*smooth(23,6,w)
  const climb=5.335*clamp((d-4.833)/11.62)
  const grade=pathGate.y-.306+climb+.85*smooth(3.791,9,w)*smooth(4.5,9,d)
  return mix(h,grade,mask)
}
export function openSky(x:number,z:number,y:number){
  if(stairFoot(x,z,2.332))return true
  if(onTerrace(x,z,2.34)||galleryClearing(x,z,y))return true
  // The first bend looks across the ravine to Hibari ridge. Keep the tree
  // canopy below the sightline while retaining fern and brush at the edge.
  const east=x-193,down=z+519
  return east>2&&east<172&&down> -26-east*.421&&down<30+east*1.145&&y>125-east*.117
}

// The cut under the third switchback runs due west with a small southerly
// bearing. The column line sits on the downhill (negative) shoulder.
export const gallery={start:938,end:1058,bay:7.5,center:998,x:23.81415,z:-304.09639,y:114.34212,slope:-.056034148,bend:.00002304085,
  dx:-Math.cos(.055),dz:Math.sin(.055)}
export function gallerySite(x:number,z:number){
  const g=gallery
  const a=x-g.x,b=z-g.z
  return {u:a*g.dx+b*g.dz,v:-a*g.dz+b*g.dx}
}
// Fourth-order fit for the shader's roof and seepage boundary. Maximum
// vertical error below 0.1 mm through the entrances and along the tangent.
export function galleryHeight(u:number){
  return gallery.y+u*(gallery.slope+u*(gallery.bend+u*(4.624456e-8-u*3.474428e-10)))
}
export function galleryCut(x:number,z:number,h:number,texture:number){
  if(x< -104||x>151||z< -379||z> -292)return h
  const {u,v}=gallerySite(x,z)
  if(v<8.85||v>63)return h
  const chisel=1-smooth(59.5,111,Math.abs(u))
  if(chisel<=0)return h
  const fatigue=smooth(8.85,19,v)
  const bench=galleryHeight(u)
  const rock=9.732*smooth(8.85,16.91,v)+smooth(13.23,31,v)*(9.411+2.04*Math.cos(u*.0734))
  const ridge=bench-.366+rock+fatigue*((texture-.432)*17.59+Math.sin(.451*v+u*.114)*2.163)
  return mix(h,Math.max(h,ridge),chisel*smooth(63,29,v)*smooth(8.83,10.394,v))
}
export function galleryClearing(x:number,z:number,y:number){
  if(x< -77||x>127||z< -343||z> -212)return false
  const {u,v}=gallerySite(x,z)
  if(Math.abs(u)>66.41)return false
  if(v>0)return v<13.32
  return v> -14||v> -63&&y>100-.052*u
}
