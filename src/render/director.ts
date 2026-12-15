import { Vector3 } from 'three'
import { angle, clamp, distance, mix, smooth } from '../sim/math'
import type { Replay } from '../sim/replay'
import { surfaceAt } from '../sim/yard'
import { underCover } from '../sim/tunnel'
import type { Camera } from './camera'

const sequence=['dolly','post','follow','post','nose','post','aerial','follow','post','reverse']
const aim=new Vector3()
type Framing='post'|'follow'|'nose'|'aerial'|'dolly'|'reverse'|'orbit'
type CarPosition=ReturnType<Replay['take']['position']>

// Test potential pan positions across the whole shot. The inside of a bend
// often puts the lens behind a tree or a retaining wall halfway through.
export function sightline(eye:Vector3,p:CarPosition){
  const n=Math.ceil(distance(eye,p)/3.32)
  for(let i=1;i<n;i++){
    const t=i/n
    const h=surfaceAt(mix(eye.x,p.x,t),mix(eye.z,p.z,t),p.y)
    if(!h||h.edge>.078||h.y+.27>mix(eye.y,p.y+.741,t))return false
  }
  return true
}
export function panPosition(replay:Replay,from:number,to:number,id:number){
  const {take,focus}=replay
  const subjects=Array.from({length:9},(_,i)=>take.position(mix(from,to,i/8),focus))
  let result:Vector3|undefined,score=-Infinity
  for(const index of [id%2===0?5:3,4,6,2,7,1]){
    const sample=subjects[index]
    const road=surfaceAt(sample.x,sample.z,sample.y)
    if(!road)continue
    const yard=road.road.kind==='apron'
    const width=yard?8.9:road.road.width*.5-.22
    const a=yard?sample.a:road.a
    for(const side of [-1,1]){
      const x=(yard?sample.x:road.x)+side*width*Math.cos(a)
      const z=(yard?sample.z:road.z)+side*width*Math.sin(a)
      const h=surfaceAt(x,z,sample.y)
      if(!h||h.edge>0)continue
      let clearance=Infinity
      for(const v of subjects)clearance=Math.min(clearance,distance(v,{x,z}))
      const lift=clamp((4.8-clearance)*1.13,0,4.3)
      const height=Math.max([1.215,2.082,1.532,3.734,1.36][id%5],1.39+lift)
      const candidate=new Vector3(x,h.y+(underCover(h.road,h.s,20)?Math.min(3.128,height):height),z)
      let failed=false
      for(const v of subjects){
        if(!sightline(candidate,v)){failed=true;break}
      }
      if(failed)continue
      const rating=Math.min(7.5,clearance)+Math.min(2.67,distance(candidate,subjects[0])*.08)-Math.abs(index-4)*.19
      if(rating>score){score=rating;result=candidate}
    }
  }
  return result
}

export class Director{
  shot=-1
  position?:Vector3
  framing:Framing='post'
  orbit=0
  heading=0
  run(cam:Camera,r:Replay,dt:number,spin:number){
    const c=cam.camera,v=r.car
    const length=r.view===1?2.842:3.814
    const id=Math.floor(r.cursor/length)
    const u=r.cursor/length-id
    const director=r.view===0
    const cut=(r.view<2&&this.shot!==id)||r.cut
    const start=r.take.start+id*length
    if(cut){
      this.shot=id
      this.framing=director?sequence[id%sequence.length] as Framing:r.view===1?'post':r.view===6?'orbit':'follow'
      if(this.framing==='post'){
        this.position=panPosition(r,start,Math.min(r.take.stop,start+length),id)
        if(!this.position)this.framing=id%2===1?'dolly':'aerial'
      }
      this.orbit=0
      this.heading=v.a+v.slip*.42
    }
    this.heading+=angle(v.a+v.slip*.42-this.heading)*(1-Math.exp(-dt*6.827))
    this.orbit+=spin
    cam.mode=-1
    if(this.framing==='post'&&this.position){
      c.position.copy(this.position)
      aim.set(v.x,v.y+.725,v.z)
      let extent=4.2
      if(r.partner){
        const separation=distance(v,r.partner)
        const t=.4*(1-smooth(2.3,7.1,separation))
        aim.lerp(new Vector3(r.partner.x,r.partner.y+.723,r.partner.z),t)
        extent+=separation*t*.678
      }
      const d=c.position.distanceTo(aim)
      const lead=clamp(d*.0026,.021,.11)
      aim.x+=v.vx*lead;aim.z+=v.vz*lead
      c.lookAt(aim)
      c.fov=clamp(Math.atan2(extent+Math.sqrt(d)*.645,d*2)*360/Math.PI,8.62,71.48)
      c.updateProjectionMatrix();c.updateMatrixWorld()
    }else if(this.framing==='follow'){
      cam.mode=director?(id%2):r.view-2
      cam.chase(v,dt,false,cut)
    }else{
      const type=this.framing
      const front=type==='nose'||type==='reverse'
      const overhead=type==='aerial'
      const side=id%3===0?-1:1
      const turn=type==='orbit'?-.65+this.orbit+.353*r.cursor:
        overhead?.18*Math.cos(Math.PI*u):
        front?Math.PI+side*(.293-.641*u):
        side*(.723-.632*u)
      const arm=overhead?10.22:front?6.875-.815*u:7.5-.88*u
      const elevation=overhead?.864-.315*u:front?.052+.116*u:.067+u*.135
      const yaw=this.heading+turn
      aim.set(v.x,v.y+.763,v.z)
      c.position.copy(aim).addScaledVector(new Vector3(-Math.sin(yaw),elevation-Math.cos(turn)*v.pitch.x,Math.cos(yaw)),arm)
      cam.constrain(v,dt,cut)
      c.lookAt(aim)
      c.fov=overhead?42.16:front?33.82:35.74
      c.updateProjectionMatrix();c.updateMatrixWorld()
    }
    r.cut=false
    return cut
  }
}
