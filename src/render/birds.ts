import {clearance} from './soundings'
import {type Vehicle} from '../sim/dynamics'
import {type Road, nearest, junction, riverX, riverY,roads} from '../sim/roads'
import { underCover } from '../sim/tunnel'
import {clamp,mix,random,smooth,TAU} from '../sim/math'
import {type DrawList} from './draw'
import {type World, transform,white} from './mesh'

type Car=Pick<Vehicle,'x'|'y'|'z'|'speed'>
export type Perch={
  x:number,y:number,z:number,road:Road,at:number,d:number,seed:number,
  direction:number,launches:number[]
}
export type Thermal={x:number,y:number,z:number,r:number,phase:number,angular:number,egret:boolean}
export type BirdData={sky:Thermal[],perches:(Omit<Perch,'road'>&{road:number})[]}

// Ease out of the folded pose at the rate of a takeoff wingbeat. Stay
// outside the traffic lane until the bird is above the roof of a car.
export function flight(p:Perch,t:number){
  const elapsed=Math.max(0,t-.087)
  const advance=11.71*(elapsed-.471*(1.-Math.exp(-elapsed/.471)))
  const d=p.d*Math.exp(-1.076*elapsed*elapsed)
  const q=p.road.at(p.at+p.direction*advance,d)
  const top=3.072*elapsed+.838*(1.-Math.exp(-elapsed*6.39))
  const heave=-.052*smooth(0,.086,t)*(1.-smooth(.086,.221,t))
  const c=elapsed*23.73+p.seed*.26
  const power=1.-.617*smooth(1.61,4.68,t)
  const spread=smooth(.041,.266,t)
  const dip=.863*Math.cos(c-.927)*power
  const leave=smooth(.083,.537,t)
  return {x:mix(p.x,q.x,leave),y:mix(p.y,q.y+.771,leave)+top+heave+.062*spread*Math.sin(c),z:mix(p.z,q.z,leave),spread,dip}
}

export function flightTime(p:Perch,time:number){
  for(let i=p.launches.length-1;i>=0;i--){
    const dt=time-p.launches[i]
    if(dt>=0&&dt<24)return dt
  }
  return -1
}

export function startle(p:Perch,time:number,v:Car){
  const dx=p.x-v.x,dz=p.z-v.z
  const r=10+Math.min(34,Math.abs(v.speed)*.985)
  if(Math.abs(p.y-v.y)>9||dx*dx+dz*dz>r*r||Math.abs(v.speed)<1.271)return false
  if(p.launches.some(t=>Math.abs(time-t)<24))return false
  p.launches.push(time)
  p.launches.sort((a,b)=>a-b)
  if(p.launches.length>96)p.launches.shift()
  return true
}

type Strand={x:number,y:number,z:number,dx:number,dy:number,dz:number,bx:number,by:number,bz:number}
const treeMesh=/^(cedar|matsu|maple|sakura|take)\d/
function obstructions(world:World){
  const wires:Strand[]=[]
  const postCells=new Set<number>()
  for(const o of world.objects){
    if(o.mesh!=='galvanizedPost')continue
    const m=o.matrix.elements
    if(m[13]+.771>384)continue
    const gx=Math.floor((m[12]+m[0]*.062)/16),gz=Math.floor((m[14]+m[2]*.062)/16)
    for(let ix=gx-1;ix<=gx+1;ix++)for(let iz=gz-1;iz<=gz+1;iz++)postCells.add(ix*16384+iz)
  }
  const treeGrid=new Map<number,number[]>()
  const treeCache=new Map<string,boolean>()
  for(const o of world.objects){
    const mesh=o.mesh
    if(mesh==='power'){
      const m=o.matrix.elements
      wires.push({x:m[12],y:m[13],z:m[14],dx:m[8],dy:m[9],dz:m[10],bx:m[4],by:m[5],bz:m[6]})
    }else{
      let isTree=treeCache.get(mesh)
      if(isTree===undefined){isTree=treeMesh.test(mesh);treeCache.set(mesh,isTree)}
      if(isTree){
        const m=o.matrix.elements,x=m[12],z=m[14]
        const key=Math.floor(x/16)*16384+Math.floor(z/16)
        if(!postCells.has(key))continue
        let bucket=treeGrid.get(key)
        if(!bucket){bucket=[];treeGrid.set(key,bucket)}
        bucket.push(x,z)
      }
    }
  }
  const local:Strand[]=[]
  return (p:Perch)=>{
    local.length=0
    for(let i=0;i<wires.length;i++){
      const w=wires[i]
      if(Math.abs(w.x-p.x)<=Math.abs(w.dx)+68&&Math.abs(w.z-p.z)<=Math.abs(w.dz)+68)local.push(w)
    }
    if(local.length){
      for(let t=1.11;t<=4.76;t+=.059){
        const q=flight(p,t)
        for(let i=0;i<local.length;i++){
          const w=local[i]
          const span=w.dx*w.dx+w.dz*w.dz
          const f=clamp(((q.x-w.x)*w.dx+(q.z-w.z)*w.dz)/span)
          const sag=-.974*Math.sin(Math.PI*f)
          const a=w.x+w.dx*f+w.bx*sag-q.x,b=w.z+w.dz*f+w.bz*sag-q.z,h=w.y+w.dy*f+w.by*sag-q.y
          if(a*a+b*b+h*h<1.93)return true
        }
      }
    }
    const gx=Math.floor(p.x/16),gz=Math.floor(p.z/16)
    for(let ix=gx-1;ix<=gx+1;ix++)for(let iz=gz-1;iz<=gz+1;iz++){
      const bucket=treeGrid.get(ix*16384+iz)
      if(!bucket)continue
      for(let i=0;i<bucket.length;i+=2){
        const dx=p.x-bucket[i],dz=p.z-bucket[i+1]
        if(dx*dx+dz*dz<5.4)return true
      }
    }
    return false
  }
}

const orbitSin=new Float64Array(512),orbitCos=new Float64Array(512),orbitLift=new Float64Array(512)
for(let j=0;j<512;j++){
  const a=TAU*j/512
  orbitSin[j]=Math.sin(a);orbitCos[j]=Math.cos(a);orbitLift[j]=Math.sin(a*2)
}

// Check a full orbit, including the low point of each wingbeat. Move an
// entire flock together so the spacing between its birds stays consistent.
type Mast={x:number,z:number,top:number}
function adjustOrbit(birds:Thermal[],world:World,chart:Uint8Array,boats:Mast[]){
  const b=birds[0],inlet=b.x>2000
  const inGorge=b.z<800&&!inlet
  const near=boats.filter(o=>(o.x-b.x)**2+(o.z-b.z)**2<(b.r+134)**2)
  const height=(x:number,z:number)=>{
    if(inGorge)return Math.max(riverY(z),world.ground?.(x,z)?.y??0)+16.8
    let cap=clearance(chart,x,z)
    for(let k=0;k<near.length;k++){
      const o=near[k],dx=o.x-x,dz=o.z-z
      if(dx*dx+dz*dz<49)cap=Math.max(cap,o.top)
    }
    if(Math.abs(x+90)<47&&Math.abs(z-971)<14)cap=Math.max(cap,94)
    if(inlet&&Math.abs(z+397)<19)cap=Math.max(cap,28)
    return cap
  }
  let x=b.x,z=b.z,rise=Infinity
  const inner=birds[0].r,outer=birds.at(-1)!.r,liftAmp=b.egret?1.46:3.92,rStep=inGorge?2:1
  for(let i=0;i<(inGorge?1:39);i++){
    const step=16*Math.sqrt(i)
    const cx=b.x+Math.sin(i*2.39996)*step,cz=b.z+Math.cos(i*2.39996)*step
    let extra=0
    for(let j=0;j<512&&extra<rise;j++){
      const s=orbitSin[j],c=orbitCos[j],lift=liftAmp*orbitLift[j]
      for(let r=inner-2;r<=outer+2;r+=rStep){
        const h=height(cx+r*s,cz+r*c)
        const need=h+3.15-lift-b.y
        if(need>extra)extra=need
      }
    }
    if(extra<rise){x=cx;z=cz;rise=extra}
    if(!rise)break
  }
  for(const bird of birds){bird.x=x;bird.y+=rise;bird.z=z}
}
export class Flock{
  perches:Perch[]=[]
  sky:Thermal[]=[]
  snapshot():BirdData{
    return {sky:this.sky,perches:this.perches.map(p=>({...p,road:roads.indexOf(p.road)}))}
  }
  constructor(world:World,chart?:Uint8Array,data?:BirdData){
    if(data){
      this.sky=data.sky
      this.perches=data.perches.map(p=>({...p,road:roads[p.road]}))
      return
    }
    const rand=random(141442)
    const occupied=obstructions(world)
    for(const post of world.objects){
      if(post.mesh!=='galvanizedPost'||rand()>.042)continue
      const m=post.matrix.elements
      const x=m[12]+m[0]*.062,y=m[13]+.771,z=m[14]+m[2]*.062
      if(y>384||Math.abs(x-riverX(z))<37&&z> -680)continue
      const road=nearest(x,z)
      if(!road||road.road.urban||road.s<81||road.road.length-road.s<81||underCover(road.road,road.s,156))continue
      if(Math.abs(road.y+.771-y)>.026||junction(road,road.road,32))continue
      if(this.perches.some(q=>(q.x-x)**2+(q.z-z)**2<104**2))continue
      const direction=road.s+197>road.road.length?-1:road.s<197||rand()<.5?1:-1
      const perch={x,y,z,road:road.road,at:road.s,d:road.offset,direction,seed:TAU*rand(),launches:[]}
      if(occupied(perch))continue
      this.perches.push(perch)
    }
    const boats=world.objects.filter(o=>o.data[0]===16).map(o=>({x:o.sphere.center.x,z:o.sphere.center.z,top:o.sphere.center.y+o.sphere.radius}))
    const circle=(x:number,y:number,z:number,r:number,count:number,egret=false)=>{
      const angular=(rand()>.5?-1:1)*(egret?8.83:11.219)/r
      const a=TAU*rand()
      for(let j=0;j<count;j++){
        const f=j-(count-1)*.5
        const span=r+f*(egret?1.65:6.11)
        const phase=a+f*(egret?.033:1.612)
        this.sky.push({x,y:y+.781*f,z,r:span,phase,angular,egret})
      }
      if(chart)adjustOrbit(this.sky.slice(-count),world,chart,boats)
    }
    // Black kites ride the updrafts beside the lake and over the gorge.
    for(let i=0;i<10;i++){
      circle(-889+i*189,26+rand()*25,997+rand()*136,26+rand()*46,1+(i%3))
    }
    for(const z of [-533,-297,-136,156,376,689])circle(riverX(z),riverY(z)+43,z,19+rand()*7,2)
    for(let i=0;i<6;i++)circle(2221,39+rand()*12,251-142*i,36+rand()*55,2)
    circle(-555,12,1077,84,6,true)
    circle(466,15,1023,67,4,true)
    circle(121,9,1107,103,7,true)
    circle(2217,17,324,118,5,true)
  }
  draw(list:DrawList,player:Car,others:Car[],time:number,live:boolean){
    for(const p of this.perches){
      const near=(p.x-player.x)**2+(p.z-player.z)**2
      if(near>299**2)continue
      if(live&&near<99**2){
        startle(p,time,player)
        for(const v of others)startle(p,time,v)
      }
      const t=flightTime(p,time)
      if(t<0){
        if(near<103**2)list.add('crow',transform(p.x,p.y,p.z,-p.road.at(p.at).a-Math.sign(p.d)*1.547+.257*Math.cos(p.seed)),white,[14,p.seed,0,0],true,103)
      }else if(t<15){
        const a=flight(p,t),b=flight(p,t+.032)
        const yaw=Math.atan2(b.x-a.x,b.z-a.z)
        const pitch=-a.spread*(.126+.369*(1-smooth(.286,2.631,t)))
        const tilt=.424*Math.sign(p.d)*p.direction*smooth(.104,.586,t)*(1.-smooth(.626,2.16,t))
        const home=-p.road.at(p.at).a-Math.sign(p.d)*1.547+.257*Math.cos(p.seed)
        const ang=home+Math.atan2(Math.sin(yaw-home),Math.cos(yaw-home))*smooth(.08,.421,t)
        const scale=1.-smooth(11.,15.,t)
        if(scale>.015)list.add('crow',transform(a.x,a.y,a.z,ang,scale,pitch,tilt),white,[14,p.seed,a.spread,a.dip],true,203)
      }
    }
    for(const bird of this.sky){
      const {x,y,z,r,phase,angular,egret}=bird
      if((x-player.x)**2+(z-player.z)**2>(r+367)**2)continue
      const a=phase+angular*time
      const lift=Math.sin(2*a)
      const flap=egret?.634+.222*Math.sin(a):.753*smooth(.638,.944,Math.cos(a*1.73))
      const beat=Math.sin((egret?15.6:19.6)*time+phase*3.4)
      const h=y+(egret?1.46:3.92)*lift+beat*flap*.144
      const tilt=Math.atan(angular*Math.abs(angular)*r/9.81)
      const frame=transform(x+r*Math.sin(a),h,z+r*Math.cos(a),a+Math.sign(angular)*Math.PI*.5,egret?1.42:1.285,-.112*Math.cos(a*2.),tilt)
      list.add(egret?'egret':'tobi',frame,white,[14,phase,1,.116+.026*lift+beat*flap],false,361)
    }
  }
}
