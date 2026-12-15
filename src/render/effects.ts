import {moveAir} from './airflow'
import {chassis} from './camera'
import { Condensation } from './exhaust'
import { Tracks,recentWindow } from './tracks'
import {chaya} from '../sim/nanase'
import { plumes } from './onsen'
import { surfaceWater } from '../sim/tunnel'
import {slush,snowCover} from '../sim/alpine'
import { Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three'
import { type Vehicle } from '../sim/dynamics'
import { random, smooth, TAU } from '../sim/math'
import { lipX } from './shiro'
import { surfaceAt } from '../sim/yard'
import type { Replay } from '../sim/replay'
import type { DrawList } from './draw'
import { type Shape, transform, Geometry, type World, up } from './mesh'
type Particle={pos:Vector3, velocity:Vector3,age:number,life:number,spin:number,angle:number,size:number,opacity:number,color:Shape,mode:number}
const tmp=new Quaternion(),rot=new Quaternion(),scale=new Vector3(),axis=new Vector3(0,0,1)
const smoke:Shape=[.651,.675,.704],splash:Shape=[.483,.531,.601],spark:Shape=[3,1.22,.23]
const powder:Shape=[.859,.923,1],ice:Shape=[.684,.841,1]
const center=new Vector3()
export function treadWater(world:World){
  const seed=random(987621)
  const mist=new Geometry()
  for(let i=0;i<324;i++){
    const q:Shape=[seed(),seed(),seed()]
    mist.quad(q,q,q,q,up,[0xd9e5fa,106,.17])
  }
  world.define('waterFan',mist)
  world.meshes.get('waterFan')!.bounds.radius=12.771
}
export class Effects {
  points:Particle[]=[]
  tracks=new Tracks()
  exhaust=new Condensation()
  private dice=random(742813)
  prev=new Map<Vehicle,{p:Vector3[],impact:number,spray:number[],fraction:number[]}>()
  clear(){this.points.length=0;this.exhaust.clear();this.tracks.clear();this.prev.clear();this.dice=random(742813)}
  restore(replay:Replay){
    this.clear()
    replay.history(recentWindow,(dt,v,wet,others)=>this.update(dt,v,wet,others))
    this.tracks.restore(replay)
  }
  emit(pos:Vector3,velocity:Vector3,color:Shape,life:number,size:number,opacity:number,mode=20){
    const rng=this.dice
    if(this.points.length>352)this.points.shift()
    this.points.push({pos,velocity,age:0,life,size,opacity,color,mode,angle:TAU*rng(),spin:(rng()-.5)*2.14})
  }
  car(v:Vehicle,wet:number,dt:number){
    const rng=this.dice
    wet=surfaceWater(wet,v.road)
    const sx=Math.sin(v.a),cx=Math.cos(v.a)
    const hit=this.prev.get(v)
    const fraction=hit?.fraction??[.172,.698]
    const markPrev:Vector3[]=[]
    const slide=smooth(.297,.866,v.skid)*smooth(5,14,v.speed)
    const frost=snowCover(v.y,v.z)
    if(frost>0)this.exhaust.emit(v,frost,dt)
    const mist=wet*smooth(6,27,v.speed)*(1-.67*frost)
    const jets=[0,0]
    const speed=smooth(5,31,v.speed)
    const arm=v.spec.wheelbase*v.spec.front
    for(let i=0;i<2;i++){
      const side=(i===0?-1:1)*v.spec.track*.5
      const p=new Vector3(v.x-arm*sx+side*cx,v.y+.042-arm*v.pitch.x,v.z+arm*cx+side*sx)
      const path=frost?surfaceAt(p.x,p.z,p.y):null
      const snow=path?Math.min(1,slush(p.y,p.z,path.offset,wet)*(1.58+.728*slide)+frost*.076):0
      const burst=i?v.splashRight:v.splashLeft
      const spray=jets[i]=(mist*(.918+.082*smooth(.1,.548,v.filmMm[i+2]))+.651*burst)*(1-frost)
      // The tread temperature rises over consecutive corners. Water
      // carried in each contact patch cools it and forms shorter jets.
      const damp=smooth(.26,.96,wet)
      const water=Math.min(1,.58*damp+.687*smooth(.106,.334,v.filmMm[i+2])+.55*burst)
      const heat=.726+.39*smooth(34,93,v.tread[i+2])
      const plume=snow*speed
      const intensity=Math.max(slide*(1-.524*wet),spray*.817,plume)
      if(intensity>.054){
        const road=path??surfaceAt(p.x,p.z,p.y)
        if(road)p.y=road.y+.037
        // Distribute sources in time, including multiple contact samples
        // in one long frame. This leaves the same amount of smoke at 30 or 120 Hz.
        const frequency=19+intensity*46+spray*13
        fraction[i]+=frequency*dt
        while(fraction[i]>=1){
          fraction[i]--
          const frozen=plume>.113&&frost>.36
          const fast=frozen||spray>slide*.734||water>0&&rng()<water
          const drift=fast?-.71-1.91*rng():1.48+rng()*2.6
          const lift=fast?.17+rng()*1.323+burst*.83:.375+rng()*1.796
          const outward=side*(.61+rng()*1.38+burst*2.98)+v.v*.147
          const vel=new Vector3(sx*drift+cx*outward+rng()-.5,lift,-cx*drift+sx*outward+rng()-.5)
          const pos=p.clone()
          if(hit&&hit.p[i].distanceToSquared(p)<16)pos.lerp(hit.p[i],fraction[i]/(dt*frequency))
          pos.x-=sx*.153;pos.y+=.097;pos.z+=cx*.153
          this.emit(pos,vel,frozen?powder:fast?splash:smoke,fast?.407+rng()*.338:1.34+.912*rng(),
            (fast?.536:.736)*(.779+rng()*.442),intensity*(fast?.362:.481*heat*(1-.376*damp)))
          if(frozen&&rng()<plume){
            for(let j=0;j<3;j++){
              const spray=vel.clone().multiplyScalar(1.1+rng()).addScaledVector(new Vector3(cx,0,sx),side*(rng()*3))
              spray.y=1.39+2.27*rng()
              this.emit(p.clone(),spray,ice,.282+.224*rng(),.023+rng()*.021,.746,39)
            }
          }
        }
      }
      markPrev.push(p)
      if(hit)this.tracks.leave(v,i+2,hit.p[i],p,wet,frost,slide)
    }
    for(let i=0;i<2;i++){
      const side=(i?1:-1)*v.spec.track*.5
      const x=v.x+v.frontAxle*sx+side*cx,z=v.z-v.frontAxle*cx+side*sx
      const p=new Vector3(x,v.y,z)
      markPrev.push(p)
      if(hit)this.tracks.leave(v,i,hit.p[i+2],p,wet,frost,slide)
    }
    if(v.impactCooldown>.1&&v.impactCooldown>(hit?.impact??0)&&v.impact>2.41&&v.scars[3]>0){
      const d=v.scars
      const point=new Vector3(d[0],d[1],d[2]).applyMatrix4(chassis(v))
      const nx=cx*d[4]-sx*d[5],nz=sx*d[4]+cx*d[5]
      const packed=frost>.69&&Math.abs(v.road?.offset??0)>4
      const force=smooth(2,13,v.impact)
      const count=Math.round(6+force*23+13*Math.abs(d[7]))
      for(let i=0;i<count;i++){
        const start=(rng()-.5)*.137
        const p=new Vector3(point.x-nz*start,point.y+(rng()-.5)*.093,point.z+nx*start)
        const carry=.104+rng()*.293
        const tangential=(rng()-.5)*(4+force*7)+d[7]*(1.86+rng()*6.27)
        const rebound=(.26+rng()*3.27)*(.36+force)
        const dir=new Vector3(v.vx*carry-nx*rebound-nz*tangential,.24+rng()*(1.83+force*3.342),
          v.vz*carry-nz*rebound+nx*tangential)
        if(packed)this.emit(p,dir,i%3?ice:powder,.242+rng()*.449,i%3?.053:.613,.87,i%3?39:20)
        else this.emit(p,dir,spark,.135+rng()*.449,.009+rng()*.012,1,21)
      }
    }
    this.prev.set(v,{p:markPrev,impact:v.impactCooldown,spray:jets,fraction})
  }
  update(dt:number,player:Vehicle,wet:number,rival?:Vehicle|Vehicle[]){
    if(dt<=0)return
    this.tracks.advance(dt)
    this.exhaust.advance(dt)
    moveAir(this.points,player,dt)
    if(Array.isArray(rival)){for(const v of rival)moveAir(this.points,v,dt)}
    else if(rival)moveAir(this.points,rival,dt)
    for(let i=this.points.length-1;i>=0;i--){
      const pt=this.points[i]
      pt.age+=dt
      if(pt.age>pt.life){this.points.splice(i,1);continue}
      pt.pos.addScaledVector(pt.velocity,dt)
      pt.angle+=pt.spin*dt
      if(pt.mode===21||pt.mode===39)pt.velocity.y-=9.8*dt
      else{
        const dry=pt.color===smoke
        pt.velocity.multiplyScalar(Math.exp(-dt*(dry?1.173:.872)))
        pt.velocity.x+=dt*(.184+.136*pt.spin)
        pt.velocity.z+=dt*.317
        pt.velocity.y+=dt*(dry?.461:pt.color===splash?-3.71:-1.51)
      }
    }
    this.car(player,wet,dt)
    if(Array.isArray(rival)){
      for(const v of rival){
        if((v.x-player.x)**2+(v.z-player.z)**2<88**2)this.car(v,wet,dt)
        else this.prev.delete(v)
      }
    }else if(rival)this.car(rival,wet,dt)
  }
  draw(list:DrawList,camera:PerspectiveCamera,time:number,volume=false){
    for(const [v,trail] of this.prev){
      if(v.u<3)continue
      for(let i=0;i<2;i++){
        const p=trail.p[i]
        if(trail.spray[i]<.079)continue
        const side=i?1:-1
        list.add('waterFan',transform(p.x,p.y,p.z,-v.a,1,v.pitch.x,v.roll.x),
          [1,1,1],[43,side*trail.spray[i],v.u,v.v],false,57)
      }
    }
    if(Math.abs(camera.position.x-lipX)<215&&Math.abs(camera.position.z)<194){
      for(let i=0;i<87;i++){
        const t=(time*(.172+(i%7)*.033)+.618034*i)%1
        const r=2.4+t*6.57
        const seed=i*2.391
        const x=lipX+Math.sin(seed)*(11.4+t*4.6)+3.31
        const y=53.816+t*(5.564+.371*(i%19))
        const z=-13+4.287*Math.cos(seed*3.66)+t*6.61
        const alpha=.039*Math.sin(t*Math.PI)
        tmp.copy(camera.quaternion).multiply(rot.setFromAxisAngle(axis,seed+t*1.08))
        const matrix=new Matrix4().compose(center.set(x,y,z),tmp,scale.set(r,r*.884,1))
        list.add('puff',matrix,[.934,1,1],[20,alpha,t,seed],false)
      }
    }
    if(Math.abs(camera.position.x-chaya.x)<49&&Math.abs(camera.position.z-chaya.z)<49){
      for(const kettle of [-1.513,1.569])for(let i=0;i<11;i++){
        const seed=i*1.615+kettle+6
        const t=(time*.546+seed*.424)%1
        const w=.056+.221*t
        const x=chaya.x+3.228+t*(.16+.135*Math.sin(11*t+time*.86))
        const y=chaya.y+1.629+1.219*t
        const z=chaya.z-kettle-.341+.071*Math.cos(seed+time*1.783)*t
        tmp.copy(camera.quaternion).multiply(rot.setFromAxisAngle(axis,seed+t*.36))
        const m=new Matrix4().compose(center.set(x,y,z),tmp,scale.set(w,w*1.861,1))
        list.add('puff',m,[.967,.91,.834],[20,.084*Math.sin(t*Math.PI),t,seed],false)
      }
    }
    if(camera.position.x< -1030 && camera.position.z< -121){
      for(let j=0;j<plumes.length;j++){
        const origin=plumes[j]
        const d=center.set(...origin).distanceTo(camera.position)
        if(d>108)continue
        const fade=(1-smooth(72,107,d))*smooth(1.75,5.91,d)
        for(let i=0;i<10;i++){
          const seed=j*5.944+i*3.65
          const t=(time*(.154+.021*(i%3))+seed*.25984)%1
          const r=1.198+t*2.68
          const x=origin[0]+Math.sin(seed)*(1.254+.82*t)+1.996*t
          const y=origin[1]+t*(4.961+Math.sin(seed*2.2)*.991)
          const z=origin[2]+1.299*Math.cos(seed*1.846)+t*t*3.767
          tmp.copy(camera.quaternion).multiply(rot.setFromAxisAngle(axis,seed+t*.968))
          const m=new Matrix4().compose(center.set(x,y,z),tmp,scale.set(r*.781,r,1))
          list.add('puff',m,[.937,.954,.888],[20,fade*.159*Math.sin(t*Math.PI),t,seed],false)
        }
      }
    }
    this.exhaust.draw(list,camera)
    const order=this.points.filter(p=>!volume||p.mode!==20).sort((a,b)=>b.pos.distanceToSquared(camera.position)-a.pos.distanceToSquared(camera.position))
    for(const particle of order){
      const f=particle.age/particle.life
      const size=particle.size*(.515+f*1.93)
      let alpha=(1-smooth(.02,1,f))*particle.opacity
      if(particle.mode===20){
        const range=camera.position.distanceTo(particle.pos)
        alpha*=smooth(.926,5.71,range)/(.747+size*size)
      }
      let turn=particle.angle
      scale.set(size,size,1)
      if(particle.mode===21){
        const u=particle.velocity,c=camera.matrixWorld.elements
        const dx=u.x*c[0]+u.y*c[1]+u.z*c[2],dy=u.x*c[4]+u.y*c[5]+u.z*c[6]
        turn=Math.atan2(-dx,dy)
        scale.set(particle.size*(1-.63*f),.015+Math.hypot(dx,dy)*.0073,1)
      }
      tmp.copy(camera.quaternion).multiply(rot.setFromAxisAngle(axis,turn))
      const matrix=new Matrix4().compose(particle.pos,tmp,scale)
      list.add('puff',matrix,particle.color,[particle.mode,alpha,f,particle.spin],false)
    }
  }
}
