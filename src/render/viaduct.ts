import {coaches,railAt,trainAt,viaductLength} from '../sim/express'
import { elevation, nearest } from '../sim/roads'
import { distance, mix } from '../sim/math'
import { railHead } from '../sim/valley'
import { Geometry, transform, type Shape, type World, white } from './mesh'
import type { DrawList } from './draw'

// Place the T-columns outside both carriageways and verges. A longer steel
// span carries the line over the pass where the approaches cross obliquely.
export function piers(){
  const count=Math.round(viaductLength/32)
  const cost:number[][]=[]
  const prev:number[][]=[]
  const step=viaductLength/count
  const chain=(i:number,j:number)=>i*step+j-20
  for(let i=0;i<=count;i++){
    cost.push([]);prev.push([])
    for(let j=0;j<=40;j++){
      cost[i][j]=Infinity
      if(i===0||i===count){
        if(j!==20)continue
        if(!i){cost[0][j]=0;continue}
      }else{
        const p=railAt(chain(i,j))
        if((nearest(p.x,p.z)?.edge??100)<7.2)continue
      }
      for(let k=0;k<=40;k++){
        const span=step+j-k
        if(span<19||span>53)continue
        const loss=cost[i-1][k]+(span-32)**2+.081*(j-20)**2
        if(loss<cost[i][j]){prev[i][j]=k;cost[i][j]=loss}
      }
    }
  }
  if(!Number.isFinite(cost[count][20]))throw Error('No clear bearing positions on the Inaho line')
  const supports=[]
  for(let i=count,j=20;i>=0;j=prev[i--][j])supports.push(chain(i,j))
  return supports.reverse()
}

export function viaduct(world:World){
  const spans=piers()
  const point=(s:number,offset:number,h:number):Shape=>{
    const p=railAt(s,offset)
    return [p.x,p.y+h,p.z]
  }
  for(const left of [true,false]){
    const p=railAt(left?0:viaductLength)
    world.add('railMouth',transform(p.x,p.y,p.z,-p.a+(left?Math.PI:0)),1140)
    world.light([p.x,p.y+5,p.z],[1,.604,.327],8.1)
  }
  const detail=new Geometry()
  for(let i=1;i<spans.length;i++){
    const s=spans[i-1],end=spans[i]
    const p=railAt(s),q=railAt(end),middle=railAt((s+end)*.5)
    const angle=Math.atan2(q.x-p.x,p.z-q.z)
    const center:Shape=[(p.x+q.x)/2,p.y,(p.z+q.z)/2]
    const section=i>=4&&i<14||i>=18&&i<27||end-s>=36
    world.add(section?'railTruss':'railSpan',transform(...center,-angle,[1,1,distance(p,q)/32]),1320)
    if(i>1){
      const ground=elevation(p.x,p.z)
      const height=Math.max(.19,(railHead-ground-2+.613)/25)
      world.add('viaductPier',transform(p.x,p.y-2.01+.48*height,p.z,-p.a,[1,height,1]),1280)
    }
    if(!section){
      world.add('catenary',transform(middle.x,middle.y,middle.z,-middle.a),520)
    }
    const segments=Math.ceil((end-s)/3.3)
    const steel=new Geometry()
    for(let j=0;j<segments;j++){
      const a=mix(s,end,j/segments),b=mix(s,end,(j+1)/segments)
      const count=Math.round((b-a)/.631)
      for(let k=0;k<count;k++){
        const r=railAt(mix(a,b,k/count))
        steel.box([r.x,railHead-.283,r.z],2.394,.265,.226,[0x7d766d,11,.886],-r.a)
      }
      for(const side of [-1,1]){
        steel.tube(point(a,.553*side,-.093),point(b,.553*side,-.093),.097,[0x858084,19,.293,.714],6)
      }
      steel.tube(point(a,0,5.34),point(b,0,5.34),.027,[0x393735,19,.498,.536],5)
      if(!section){
        const h=(s0:number)=>6.366-.668*Math.abs(Math.sin(2*Math.PI*(s0-s)/(end-s)))
        steel.tube(point(a,0,h(a)),point(b,0,h(b)),.019,[0x29282a,19,.475,.521],5)
        steel.tube(point(a,0,5.345),point(a,0,h(a)),.012,[0x272829,19,.545,.487],4)
      }
    }
    world.register('trainTrack/'+i,steel,161,false,false)
    if(i%2===0)for(const side of [-1,1]){
      const p=railAt(s,side*2.99)
      detail.box([p.x,p.y+.865,p.z],.19,.19,.2,[0xe0421b,21,.355,.15,3.91])
    }
  }
  world.register('trainPilots',detail,1130,false)
}

export function express(list:DrawList,time:number,x:number,z:number){
  if(x> -406||z< -934||z>1286)return
  for(let i=0;i<coaches;i++){
    const p=trainAt(time,i)
    if(p.s< -13||p.s>viaductLength+13)continue
    const id=i===0?'expressLead':i===coaches-1?'expressBack':'expressCoach'
    list.add(id,transform(p.x,p.y,p.z,-p.a),white,[27,p.s,i,0],true,1180)
  }
}
