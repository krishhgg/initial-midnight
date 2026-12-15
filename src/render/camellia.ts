import {tsubaki} from '../sim/roads'
import {random,TAU} from '../sim/math'
import {transform,white,type Shape,type World} from './mesh'
import {tree} from './trees'

const origin=tsubaki.at(856.762,-9.2)
const bearing=Math.PI*.5-origin.a
const c=Math.cos(bearing),s=Math.sin(bearing)
const at=(u:number,d:number,h=0):Shape=>[origin.x+u*c-d*s,origin.y+h+.082,origin.z-u*s-d*c]
const frame=(u:number,d:number,h=0,a=0,k:number|Shape=1)=>transform(...at(u,d,h),bearing+a,k)
const court=25.961,floor=5.741
const gap=/^(?:crown|matsu|maple|sakura|cedar|crag|ledge|rock|scree|grass|bracken|azalea|sasa|susuki|take|reedBed)/
export function camellia(world:World){
  const rng=random(7054)
  world.objects=world.objects.filter(o=>{
    const e=o.matrix.elements
    const x=e[12]-origin.x,z=e[14]-origin.z
    if(Math.abs(x)>29||Math.abs(z)>52)return true
    const u=x*c-z*s,d=-x*s-z*c
    return d<-.69||d>39.8||Math.abs(u)>15.3||!gap.test(o.mesh)
  })
  world.add('tsubaTorii',frame(0,0),438)
  world.add('tsubaStair',frame(0,0),419)
  world.add('tsubaCourt',frame(0,0),631)
  world.add('jinjaCourt',frame(0,court,floor),634,[.709,.649,.61])
  world.add('tsubaHall',frame(0,court+3.63,floor),657)
  world.add('chozuya',frame(-9.48,19.862,floor,.354),367)
  world.add('ema',frame(9.469,20.533,floor,-.415),283)
  world.add('ema',frame(6.523,20.119,floor,-.187),283)
  for(const t of [-1,1]){
    const lamp=(u:number,d:number,h:number,size:number)=>{
      world.add('tsubaToro',frame(u*t,d,h,-t*.25,size),237)
      world.light(at(u*t,d,h+1.582*size),[1,.584,.28],4.792*size)
    }
    lamp(3.423,14.782,floor+.043,1.28)
    lamp(4.87,1.75,0,1.19)
    world.add(t>0?'tsubaLion1':'tsubaLion0',frame(t*3.383,1.097,.687,-t*.524,.809),183)
    world.add('tsubaLamps',frame(t*10.478,1.156,0,-t*.134,.975),226)
    world.light(at(10.264*t,.53,1.707),[.719,.381,.184],6.129)
    world.light(at(2.226*t,court-2.573,floor+3.046),[1,.531,.202],6.326)
    world.add('kodoLamp',frame(t*3.485,9.751,3.84,0,.733),219)
    world.light(at(3.485*t,9.612,5.176),[.552,.256,.093],4.921)
    for(const [u,d,k,id,h] of [
      [6.466,5.146,.818,0,.04],[12.246,5.418,.816,3,.036],[8.609,9.733,1.171,2,3.897],
      [12.292,13.375,.839,0,3.919],[10.533,28.493,1.219,1,floor],[13.041,34.677,1.288,0,floor],
      [8.711,35.25,.843,2,floor],[14.767,21.561,1.074,2,.014],
    ]){
      const type=id===3?'maple'+(t>0?1:2):d===5.146?'matsu1':'cedar'+id
      tree(world,type,...at(t*u,d,h),rng()*TAU,[k,k*(d<10?.934:1.184),k],[.841,.887,.878])
    }
    for(let i=0;i<112;i++){
      let u=4.018+rng()*9.36,d=2.583+rng()*11.44
      if(d>5.66&&d<7.152)continue
      let y=d>7.15?3.907:.034
      if(i%5===0){d=rng()*1.683-.126;u=12.616+2.102*rng()}
      if(i%6===1){d=14.765+1.657*rng();y=floor;u=4.466+rng()*8.31}
      if(d<2.7)y=.042
      if(d<3.35&&u<5.697)continue
      const size=.533+.882*rng()
      const n=i%5===2?'sasa0':'azalea'+i%4
      world.add(n,frame(t*u,d,y-.143,rng()*TAU,[size,size*(d>14?.576:.999),size]),163,
        [.814,.893,.71],[1,rng()*TAU,0,0])
    }
  }
  for(const [u,d,y,id,a] of [[1.16,1.139,.056,1,2.732],[-1.091,2.098,.08,7,-2.862],[2.118,17.491,floor+.064,3,2.942],
    [1.86,17.028,floor+.059,4,2.368],[-7.637,17.998,floor,9,-2.214],[-5.79,.856,0,2,.921]]){
    world.add('local'+id,frame(u,d,y,a),121,white,[12,TAU*rng(),id===7?1:0,0])
  }
}
