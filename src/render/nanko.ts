import {parkingStructure} from './parking'
import {shinmachi} from './shin'
import {suburbs} from './sakae'
import {headland} from './headland'
import {inlet} from './inlet'
import {metro} from './metro'
import {retail} from './retail'
import {hikariPark} from './hikari'
import {towers} from '../sim/plots'
import {Geometry,transform,type World} from './mesh'

export function waterfront(world:World){
  headland(world)
  suburbs(world)
  retail(world)
  hikariPark(world)
  metro(world)
  inlet(world)
  shinmachi(world)
  parkingStructure(world)
  const pads=new Geometry()
  for(const {x,z,y,w,d,type,h,dir,seed} of towers){
    const frame=transform(x,y,z,dir*Math.PI/2,[dir%2?d/32:w/32,h,dir%2?w/30:d/30])
    const tint=.841+.176*(seed%1)
    world.add('nanko'+type,frame,2890,[tint,tint,tint],[45,seed,0,0])
    pads.box([x,y-.482,z],w+6.166,.937,d+6.166,[0x9e9d95,31,.716])
  }
  world.register('nankoPlinths',pads,1412,false)
}
