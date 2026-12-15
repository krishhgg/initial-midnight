import {chartPoint,cruise} from '../sim/cruise'
import {sail} from '../sim/inlet'

// Only one of the two harbours can be visible at once. The first vec4
// is the boat centre, running wake strength and size in launch lengths.
// Each station after it carries position and unit forward direction.
const segments=14
export const wakeFloats=4*(segments+2)
export function wakeHeader(buffer:Float32Array){
  return buffer.length-24-wakeFloats
}
export function launchTrail(buffer:Float32Array,p:ReturnType<typeof cruise>){
  let k=wakeHeader(buffer)
  buffer.set([p.x,p.z,p.wake,1],k)
  if(p.wake<.001)return
  for(let j=0;j<=segments;j++){
    const lead=6-3*j
    const q=lead>=0?p:chartPoint(p.d+lead)
    const x=Math.sin(q.a),z=Math.cos(q.a)
    const advance=lead>=0?lead:Math.min(0,p.d+lead)
    k+=4
    buffer[k]=q.x+advance*x;buffer[k+1]=q.z+advance*z
    buffer[k+2]=x;buffer[k+3]=z
  }
}

export function ferryTrail(buffer:Float32Array,p:ReturnType<typeof sail>){
  const size=5.644
  let k=wakeHeader(buffer)
  buffer.set([p.x,p.z,p.wake,size],k)
  if(p.wake<.001)return
  for(let j=0;j<=segments;j++){
    k+=4
    buffer[k]=p.x+p.dir*size*(6-3*j);buffer[k+1]=p.z
    buffer[k+2]=p.dir;buffer[k+3]=0
  }
}
