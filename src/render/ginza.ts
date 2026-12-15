import { arcade, type Road } from '../sim/roads'
import { transform, type Shape, type World } from './mesh'
import type { District } from './district'
import { edge } from './streets'

const signs:Shape[] = [
  [1,.048,.225],[.042,.637,1],[1,.181,.054],[1,.61,.223],
  [1,.338,.103],[.093,.816,.615],[.616,.121,1],[.324,.617,1]
]
export class Ginza{
  constructor(public world:World,public district:District){
    for (const [s,i] of [[28,0],[432,1]]) {
      const p=arcade.at(s)
      world.add('ginzaGate'+i,transform(p.x,p.y,p.z,-p.a),409)
      for(const side of [-1,1]){
        const post=arcade.at(s,6.316*side)
        district.reserve(post,1.23)
        world.light([post.x,post.y+4.14,post.z],[1,.504,.203],8.37)
      }
    }
  }
  lights(r:Road,s:number,side:number,i:number){
    const p=r.at(s,side*(r.width/2+3.436))
    const a=edge(p,side*.331,2.66)
    const b=edge(p,-side*.407,5.82,side*([0,2,3,6].includes(i)?-4.38:4.38))
    this.world.light(a,[1,.686,.491],5.28)
    this.world.light(b,signs[i],10.796)
    this.world.light(edge(p,-side*1.267,3.694),signs[i],8.047)
    this.district.reserve(r.at(s,side*(r.width/2+4.568)),1.151)
  }
}
