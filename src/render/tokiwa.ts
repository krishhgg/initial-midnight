import {gorge} from '../sim/roads'
import {riverSpan} from '../sim/tokiwa'
import {transform,white,type World} from './mesh'

export function tokiwaBridge(world:World){
  const {start,length,bay,seat,roof,panels}=riverSpan(gorge)
  const center=(j:number)=>start+seat+j*bay
  for(const name of ['tokiwaDeck','tokiwaSteel','tokiwaWalk'])world.add(name,transform(0,0,0),647)
  for(const sign of [-1,1]){
    for(const s of [start,start+length]){
      const p=gorge.at(s,sign*5.841)
      world.light([p.x,p.y+1.782,p.z],[.551,.891,1],4.95)
    }
    for(const j of [1,4,8,11]){
      const p=gorge.at(center(j),sign*7.942)
      world.light([p.x,p.y+4.233,p.z],[1,.546,.195],9.2)
    }
    for(let j=1;j<panels;j+=2){
      const p=gorge.at(center(j),sign*5.374)
      world.light([p.x,p.y+2.529,p.z],[1,.684,.336],8.816,true)
    }
  }
  for(let j=2;j<panels;j+=2){
    const p=gorge.at(center(j))
    world.light([p.x,p.y+roof[j]-.351,p.z],[1,.735,.428],16.723,true)
  }
  // Keep the walking cycle on the raised footways, outside the diagonals.
  for(const [id,side,j,phase] of [[2,-1,2.4,2.83],[8,1,4.2,1.338],[4,1,7.24,4.98],[1,-1,9.61,.573]]){
    const p=gorge.at(center(j),side*7.058)
    world.add('local'+id,transform(p.x,p.y+.13,p.z,-p.a+(side>0?Math.PI:0),.968),131,white,[11,phase,0,0])
  }
}
