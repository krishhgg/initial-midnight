import {Quaternion,Triangle,Vector3} from 'three'
import {restingArm,poseArms,steeringRotation} from '../src/render/articulation'
import {Vehicle} from '../src/sim/dynamics'
import {seat} from '../src/sim/seat'
import {cars,type Car} from '../src/sim/cars'
import config from '../src/sim/arms.json'
import type {MeshData} from '../src/render/mesh'

export function rangeOfMotion(){
  const u=new Float32Array(48)
  const q=new Quaternion(),move=new Vector3(),forward=new Vector3(0,0,1)
  function bone(point:Vector3,j:number){
    q.fromArray(u,j)
    move.fromArray(u,j+4)
    return point.clone().applyQuaternion(q).add(move)
  }
  let gap=0,frames=0,grip=0,minY=1,clearance=1,shift=0
  const arms=[restingArm(-1),restingArm(1)]
  for(const spec of cars){
    const v=new Vehicle(spec)
    const p=seat(spec)
    for(let i=-17;i<=17;i++)for(let k=0;k<=10;k++)for(const x of [-.034,0,.034])for(const z of [-.037,.037]){
      v.steer=spec.lock*i/17
      v.reach=k/10
      v.leverX=x;v.leverZ=z
      poseArms(u,0,v,p)
      frames++
      for(const arm of arms){
        const j=arm.side<0?0:24
        const palm=bone(arm.palm,j)
        const elbow=bone(arm.elbow,j+8)
        gap=Math.max(gap,elbow.distanceTo(bone(arm.elbow,j+16)),
          bone(arm.wrist,j).distanceTo(bone(arm.wrist,j+8)),
          arm.shoulder.distanceTo(bone(arm.shoulder,j+16)))
        const driverSide=arm.side*p.x>0
        if(k===0||driverSide){
          grip=Math.max(grip,palm.distanceTo(arm.palm.clone().applyAxisAngle(forward,steeringRotation(v.steer))))
        }else if(k===10){
          shift=Math.max(shift,Math.abs(palm.x-(x-p.x+arm.side*.016)))
        }
        minY=Math.min(minY,elbow.y)
        clearance=Math.min(clearance,spec.width*.4-Math.abs(elbow.x+p.x)-.068)
      }
    }
  }
  return {frames,gap,grip,shift,minY,clearance}
}

export function doorMargin(mesh:MeshData,spec:Car){
  const u=new Float32Array(48)
  const driver=new Vehicle(spec),eyes=seat(spec),s=Math.sign(eyes.x)
  const j=s<0?8:32,rest=restingArm(s)
  const axis=new Vector3(1,0,0)
  const pivot=new Vector3(eyes.x,eyes.y+.013-config.drop,eyes.z-config.forward)
  const poses=[]
  for(let k=-32;k<=32;k++){
    driver.steer=spec.lock*k/32
    poseArms(u,0,driver,eyes)
    const q=new Quaternion().fromArray(u,j)
    const shift=new Vector3().fromArray(u,j+4)
    const inCar=(p:Vector3)=>p.clone().applyQuaternion(q).add(shift).applyAxisAngle(axis,-config.tilt).add(pivot)
    const wrist=inCar(rest.wrist),elbow=inCar(rest.elbow)
    for(const t of [0,.06,.121,.182,.26,.314,.41,.54,.66,.78,.88,.97,1]){
      poses.push({elbow,wrist,at:wrist.clone().lerp(elbow,t),radius:t>.348?.075:t>.169?.064:.056,k,t})
    }
  }
  const f=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.byteLength/4)
  const tri=new Triangle(),near=new Vector3()
  const read=(p:Vector3,id:number)=>p.fromArray(f,id*8)
  let margin=1,nearest:number[]=[],count=0
  for(let i=0;i<mesh.indices.length;i+=3){
    const a=mesh.indices[i]
    const kind=mesh.vertices[a*32+19]
    if(kind!==228)continue
    read(tri.a,a);read(tri.b,mesh.indices[i+1]);read(tri.c,mesh.indices[i+2])
    if(tri.a.x*s<.39||Math.min(tri.a.z,tri.b.z,tri.c.z)>.18)continue
    count++
    for(const p of poses){
      tri.closestPointToPoint(p.at,near)
      const clearance=near.distanceTo(p.at)-p.radius
      if(clearance<margin){
        margin=clearance
        nearest=[p.k,p.t,...p.at.toArray(),...near.toArray()].map(n=>Math.round(n*10000)*.0001)
      }
    }
  }
  return {margin,nearest,count}
}
