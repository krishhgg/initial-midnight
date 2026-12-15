import {clamp,smooth} from './math'
import type {XYZ} from './math'
export const duration=27
// The animation, reflected light and delayed sound all share a world clock.
export const program=[
  [-192,127,1243,2.6,.85,0],[5,98,1286,3.12,.65,2],[-128,94,1212,3.74,.61,1],
  [143,117,1249,9.74,.946,1],[188,146,1281,10.56,1.117,0],
  [-357,132,1297,14.662,1.13,2],[-323,123,1242,14.977,.773,3],
  [-189,114,1189,20.797,.756,1],[-90,188,1347,21.242,1.143,0],
  [35,125,1214,21.513,.935,3],[83,106,1201,21.831,.697,2]
]
export const colors=[[1,.523,.129],[1,.058,.021],[.172,.678,1],[.857,.113,.714]] as const
export function evening(time:number,viewer:XYZ&{a:number},night:number) {
  let light=0,color=colors[0] as (typeof colors)[number],pan=0,gain=0
  if(night>.39&&Math.abs(viewer.x)<1158&&viewer.z>131){
    const brightness=smooth(.39,.895,night)
    for(const [x,y,z,start,size,palette] of program){
      const dx=x-viewer.x,dz=z-viewer.z
      const d=Math.hypot(dx,y-viewer.y,dz)
      const t=(time-start+duration)%duration
      if(t>6.5)continue
      const attenuation=brightness*size*(1-smooth(166,874,d))
      const pulse=smooth(.02,.165,t)*(1-smooth(.19,1.476,t))*attenuation
      if(pulse>light){light=pulse;color=colors[palette]}
      const lag=t-d/343
      if(lag<0||lag>1.9)continue
      const wave=attenuation*(.858*Math.exp(-lag*9.941)+.156*Math.exp(-lag*2.576))
      if(wave>gain){gain=wave;pan=(dx*Math.cos(viewer.a)+dz*Math.sin(viewer.a))/d}
    }
  }
  return {light,color,gain:clamp(gain),pan}
}
