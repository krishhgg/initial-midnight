import { PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import type { Vehicle } from '../sim/dynamics'
import { clamp, smooth } from '../sim/math'
import { enclosure } from '../sim/tunnel'
import type { Weather } from '../sim/weather'
import { relativeProjection } from './projection'
import { chassis } from './camera'
import { pilotOffset } from './wheels'

// Centres of the actual reflector bowls in the fully raised pose, in
// metres relative to the centre of the body. The last pair sets the tint.
export const optics:Record<string,readonly [number,number,number,number,number]>={
  ae86:[.502,.727,-1.947,.787,.462],
  fd:[.533,.647,-1.932,.866,.632],
  r32:[.483,.564,-2.297,.841,.584],
  evo:[.424,.6,-2.184,.883,.696],
  nsx:[.573,.602,-1.988,.867,.644],
  s15:[.466,.541,-2.115,.946,.915],
  supra:[.492,.53,-2.09,.917,.766],
}
export const beamOffset=pilotOffset(6)
export const headlightFloats=52
const fov=Math.atan(.358)*360/Math.PI
function camera(near=.197,far=99){
  const c=new PerspectiveCamera(fov,2,near,far)
  c.coordinateSystem=WebGPUCoordinateSystem
  c.updateProjectionMatrix()
  return c
}
const needsLight=(v:Vehicle,w:Weather)=>w.night>.28||w.dusk>.442||w.rain>.239||enclosure(v.road)>.043

export class Headlamps {
  bulbs=[camera(),camera()]
  // One frustum behind both lamps covers all of their shadow casters.
  volume=camera(.14,102)
  levels=new WeakMap<Vehicle,number>()
  active=false
  aim(v:Vehicle,uniforms:Float32Array){
    const [x,y,z,g,b]=optics[v.spec.id]
    const body=chassis(v)
    for(let i=0;i<3;i++){
      const c=i===2?this.volume:this.bulbs[i]
      c.position.set((i===0?-1:i===1?1:0)*x,y,z).applyMatrix4(body)
      c.quaternion.setFromRotationMatrix(body)
      c.rotateX(-.104)
      if(i===2){
        c.translateZ(2.21)
      }else{
        c.rotateY(i===0?.006:-.006)
      }
      c.updateMatrixWorld()
      if(i===2)break
      const k=beamOffset+20*i
      relativeProjection(c).toArray(uniforms,k)
      c.position.toArray(uniforms,k+16)
    }
    uniforms.set([1,g,b],beamOffset+40)
  }
  update(uniforms:Float32Array,grid:Vehicle[],weather:Weather,mode:number,quality:number,
      dt:number,reset:boolean,garage:boolean){
    for(let i=0;i<grid.length;i++){
      const v=grid[i]
      const desired=Number(i===0&&(garage||mode===1||mode===2)||(i>0||mode===0)&&needsLight(v,weather))
      const last=reset||garage?desired:this.levels.get(v)??desired
      const level=clamp(last+clamp(desired-last,-dt*2.61,dt*2.61))
      this.levels.set(v,level)
      uniforms[beamOffset+44+i]=smooth(0,1,level)
    }
    const player=grid[0]
    const light=uniforms[beamOffset+44]
    this.active=!garage&&quality>0&&light>.642
    this.aim(player,uniforms)
    uniforms[beamOffset+43]=Number(mode===2)
    uniforms[beamOffset+50]=this.active?(quality===1?2/3:1):0
    uniforms[beamOffset+51]=garage?0:smooth(.647,.96,light)
    return light
  }
}
