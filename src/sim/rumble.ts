import {katsuraRibs} from './katsura'
import {rumble} from './nanase'
import type {Vehicle} from './dynamics'
import type {Street} from './roads'

export function stripHeight(kind:Street|undefined,s:number,d:number){
  return kind==='nanase'?rumble(s,d):kind==='katsura'?katsuraRibs(s,d):0
}

// Project each wheel separately so countersteer and travel in the reverse
// direction put the controller pulse on the same strip as the spring input.
export function stripContact(v:Vehicle){
  const p=v.road
  if(!p||p.road.kind!=='nanase'&&p.road.kind!=='katsura')return 0
  const c=Math.cos(v.a-p.a),s=Math.sin(v.a-p.a)
  let level=0
  for(let j=0;j<4;j++){
    const axle=v.spec.wheelbase*((j<2?1:0)-v.spec.front)
    const side=v.spec.track*(j%2-.5)
    level+=stripHeight(p.road.kind,p.s+axle*c-side*s,p.offset+axle*s+side*c)
  }
  return level
}
