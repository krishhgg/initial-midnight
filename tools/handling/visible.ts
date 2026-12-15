import {Vector3} from 'three'
import {Camera,chassis} from '../../src/render/camera'
import type {Vehicle} from '../../src/sim/dynamics'
import {manualLink} from './manual'
import {slide,type Model} from './probes'

// The reference plate movement is camera-relative. Measure the matching
// point on the S15 mesh (vehicles.py and bodywork.py) through the actual
// chase camera. A wide open site avoids obstruction tests at the road edge.
export function visibleSwing(m:Model,direct=false,near=false){
  const follow=new Camera()
  follow.mode=near?1:0
  const frames:{time:number,x:number,angle:number,yaw:number,speed:number}[]=[]
  const sample=(k:number,v:Vehicle)=>{
    if(k%2===0)return
    const proxy=Object.create(v) as Vehicle
    proxy.x=v.x+24000;proxy.z=v.z+24000
    follow.chase(proxy,1/60,false,k===1)
    if(k%4!==3)return
    const p=new Vector3(0,.325,v.spec.length*.5-.009).applyMatrix4(chassis(proxy)).project(follow.camera)
    frames.push({time:(k+1)/120,x:p.x*640,angle:-v.slip*180/Math.PI,yaw:v.yaw*180/Math.PI,speed:v.kmh})
  }
  const t={car:5,speed:18,wet:0,setup:1}
  const motion=direct?manualLink(t,m,sample):slide(t,m,.91,.36,'link',sample)
  const change=direct?2.1:2.7
  const run=frames.filter(f=>f.time>=change-.61&&f.time<=change+1.48)
  const cross=run.findIndex(f=>f.x>=0&&f.time>=change-.09)
  const left=run.slice(0,cross).reverse().find(f=>f.x<=-110)
  const right=run.slice(cross).find(f=>f.x>=110)
  const low=Math.min(...run.map(r=>r.x)),high=Math.max(...run.map(r=>r.x))
  return {left,right,low,high,seconds:cross>0&&left&&right?right.time-left.time:null,
    linked:motion.linked,transition:motion.transition,zero:cross>0?run[cross].time-change:null}
}
