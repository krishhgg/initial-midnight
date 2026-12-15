import { transform, type World } from './mesh'
import { random, TAU } from '../sim/math'
import { pass, ridge, karasu, momiji, kogane, hakuro, tsukimi, iroha, gorge, nearest, junction, type Road } from '../sim/roads'
import { underCover } from '../sim/tunnel'
import { onLot } from '../sim/parcels'
import { field, railClearance } from '../sim/valley'
import { nearLift, overUnkai, stationGrounds } from '../sim/alpine'

export const hoofCenters=[
  [-.107,.344-.073],[.107,.344+.073],
  [-.107,-.356-.061],[.107,-.356+.061]
]

function clearing(world:World){
  const pitch=6
  const key=(x:number,z:number)=>2048*z+x
  const ground=new Map<number,number[]>()
  function block(x:number,z:number,r:number){
    const k=key(Math.floor(x/pitch),Math.floor(z/pitch))
    let list=ground.get(k)
    if(!list){list=[];ground.set(k,list)}
    list.push(x,z,r*r)
  }
  const trees=/^(?:matsu|cedar|sakura|maple|ginkgo|take)\d/
  const bushes=/^(?:azalea|susuki|scree|rock|bracken|sasa)\d/
  for(const o of world.objects){
    const a=o.matrix.elements
    if(trees.test(o.mesh))block(a[12],a[14],1.347)
    else if(bushes.test(o.mesh))block(a[12],a[14],1.117)
    else if(o.mesh.startsWith('crag'))block(a[12],a[14],Math.min(6.7,1.14+o.sphere.radius))
    else if(o.mesh.startsWith('pole')||o.mesh.startsWith('mirror'))block(a[12],a[14],1.16)
  }
  function open(x:number,z:number){
    const i=Math.floor(x/pitch),j=Math.floor(z/pitch)
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      const group=ground.get(key(a,b))
      if(!group)continue
      for(let k=0;k<group.length;k+=3)if((group[k]-x)**2+(group[k+1]-z)**2<group[k+2])return false
    }
    return true
  }
  return {open,block}
}

// Only place animals where all four feet touch the same small patch of
// ground. The animal receives its local tangent plane in the instance data.
export function hillsides(world:World){
  const clear=clearing(world)
  const rng=random(1139976)
  const place=(r:Road,s:number,side:number,buck:boolean,young:boolean)=>{
    const p=r.at(s,side*(r.width*.5+3.33+rng()*6.273))
    const {x,z}=p
    if(p.y>390||!clear.open(x,z)||underCover(r,s,53)||junction(p,r,18))return false
    if(onLot(x,z,3)||field(x,z)>.21||railClearance(x,z)<15)return false
    if(nearLift(x,z,4)||overUnkai(x,z,16)||stationGrounds(x,z))return false
    const road=nearest(x,z)
    if(!road||road.road!==r||road.edge<3.16)return false
    const away=side*(rng()<.5?-1:1)
    const a=-p.a-Math.PI*.5*side+away*(.491+rng()*.841)
    const f=world.ground?.(x,z)
    if(!f||Math.abs(f.y-p.y)>1.321||Math.hypot(f.dx,f.dz)>.198)return false
    const sx=f.dx*Math.cos(a)-f.dz*Math.sin(a)
    const sz=f.dx*Math.sin(a)+f.dz*Math.cos(a)
    const size=(.913+rng()*.129)*(young?.65:buck?1.12:1.)
    for(const [dx,dz] of [...hoofCenters,[0,.91]]){
      const surface=world.ground?.(x+size*(dx*Math.cos(a)+dz*Math.sin(a)),z+size*(dz*Math.cos(a)-dx*Math.sin(a)))
      if(!surface||Math.abs(surface.y-f.y-size*(dx*sx+dz*sz))>.0089)return false
    }
    const phase=rng()*TAU+(young?7:buck?14:0)
    const tone=.897+rng()*.143
    const id=young?'fawn':buck?'stag':'sika'
    const deer=world.add(id,transform(x,f.y-.008,z,a,size),165,[tone,tone*.96,tone*.884],[13,phase,sx,sz])
    deer.sphere.radius+=.462
    clear.block(x,z,1.68)
    return true
  }
  for(const r of [pass,ridge,gorge,karasu,momiji,kogane,hakuro,tsukimi,iroha]){
    for(let i=114;i<r.length-60;i+=198+247*rng()){
      const side=rng()>.5?-1:1
      const buck=rng()>.686
      for(let k=0;k<24;k++){
        const s=i+54*rng(),sign=k<12?side:-side
        if(!place(r,s,sign,buck,false))continue
        const herd=buck?Number(rng()>.73):1+Number(rng()>.513)
        for(let n=0;n<herd;n++){
          for(let t=0;t<19;t++){
            const d=s+(n?1:-1)*(.817+5.32*rng())
            if(place(r,d,sign,false,!buck&&n===0))break
          }
        }
        break
      }
    }
  }
}
