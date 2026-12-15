import type {Vehicle} from '../src/sim/dynamics'
import {bruise} from '../src/sim/impact'

// Populate all five stamped areas without letting an artificial collision
// change the route, inputs or vehicle motion used for timing comparisons.
export function markPanels(car:Vehicle){
  const f=Math.sin(car.a),r=Math.cos(car.a),c=car.spec
  for(const [side,end,nx,nz] of [[1,-.22,1,0],[-1,.21,-1,0],[.37,1,0,1],[-.41,-1,0,-1],[-.84,1,0,1]]){
    const sx=side*c.width*.5,sz=end*c.length*.5-car.center
    bruise(car,13,{x:car.x+sx*r-sz*f,z:car.z+sx*f+sz*r,
      nx:nx*r-nz*f,nz:nx*f+nz*r,slip:12,wall:true})
  }
}
