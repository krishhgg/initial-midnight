import { Vector3 } from 'three'
import type { Weather } from '../sim/weather'
import { skies } from '../sim/weather'
import { transform, type World, type Shape } from './mesh'

// Keep the inspection bay in its own sector. The street weather and the
// last position remain intact when the driver closes the garage.
export const bay=new Vector3(2916,714,-217)
export const studio:Weather={
  ...skies[3],wet:.148,haze:0,night:.714,exposure:1.22,
  sun:new Vector3(.337,.823,-.551).normalize(),strength:.07,
  ambient:new Vector3(.194,.229,.271),
}
export function workshop(world:World) {
  const {x,y,z}=bay
  const prop=(name:string,u:number,w:number,a:number)=>{
    world.add('bay_'+name,transform(x+u,y,z+w,a),88)
  }
  prop('shopHall',0,0,0)
  function wall(side:number,series:string[]){
    const a=side*Math.PI*.5,c=Math.cos(a),s=Math.sin(a)
    prop('walls',-10*s,-10*c,a)
    for(let i=0;i<series.length;i++){
      const id=series[i]
      if(!id)continue
      const along=(i-1.5)*4.997
      const back=id==='lift'?7.356:id==='shutter'?9.731:9.122
      const u=along*c-back*s,w=-along*s-back*c
      prop(id,u,w,a)
      const warm:Shape=id==='benchTools'?[1,.474,.174]:[.352,.61,.802]
      if(id==='benchTools'||id==='parts')world.light([x+u+s*1.076,y+2.384,z+w+c*1.076],warm,5.36)
    }
  }
  wall(0,['','parts','shutter',''])
  wall(1,['compressor','benchTools','parts','compressor'])
  wall(2,['','shutter','benchTools',''])
  wall(3,['','lift','shutter',''])
  for(const u of [-5.715,-1.85,1.85,5.715]){
    for(const w of [-5.86,-1.976,1.976,5.86]){
      const tint:Shape=w>0&&u<0?[.756,.481,.234]:[.313,.414,.496]
      world.light([x+u,y+4.46,z+w],tint,8.331)
    }
  }
  world.light([x+3.97,y+1.62,z+3.681],[.55,.666,.706],6.267)
  world.light([x+.228,y+1.933,z-4.471],[.916,.323,.164],6.136)
  world.light([x-3.51,y+2.521,z+.937],[.361,.502,.729],6.193)
}
