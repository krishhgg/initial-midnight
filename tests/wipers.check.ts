import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { library, bladeData, type MeshData } from '../src/render/mesh'
import { cars } from '../src/sim/cars'
import { Vehicle } from '../src/sim/dynamics'
import { windowPlane } from '../src/render/glass-field'
import { seat } from '../src/sim/seat'
import { Cabin } from '../src/render/cabin'

function floats(mesh:MeshData) {
  return new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.length/4)
}

function glass(mesh:MeshData) {
  const f=floats(mesh),ids=mesh.indices
  const faces:Record<string,number>[]=[]
  for(let i=0;i<ids.length;i+=3){
    const a=ids[i]*8,b=ids[i+1]*8,c=ids[i+2]*8
    if(mesh.vertices[a*4+19]!==2||f[a+2]>-.05||f[a+7]>1||f[a+7]+f[b+7]+f[c+7]===0)continue
    const x=f[a],z=f[a+2],ux=f[b]-x,uz=f[b+2]-z,vx=f[c]-x,vz=f[c+2]-z
    const det=ux*vz-uz*vx
    if(Math.abs(det)<1e-9)continue
    const dx=((f[b+1]-f[a+1])*vz-(f[c+1]-f[a+1])*uz)/det
    const dz=((f[c+1]-f[a+1])*ux-(f[b+1]-f[a+1])*vx)/det
    faces.push({x,z,y:f[a+1],ux,uz,vx,vz,det,dx,dz,ny:1/Math.hypot(1,dx,dz),
      min:Math.min(x,x+ux,x+vx),max:Math.max(x,x+ux,x+vx)})
  }
  assert.ok(faces.length>1400)
  return (x:number,y:number,z:number)=>{
    for(const a of faces) {
      if(x<a.min||x>a.max)continue
      const u=((x-a.x)*a.vz-(z-a.z)*a.vx)/a.det
      if(u<0||u>1)continue
      const v=((z-a.z)*a.ux-(x-a.x)*a.uz)/a.det
      if(v>=0&&u+v<=1)return (y-a.y-(x-a.x)*a.dx-(z-a.z)*a.dz)*a.ny
    }
    return null
  }
}

test('rubber lips follow each curved windshield through all keys and interpolated poses',async()=>{
  Object.assign(globalThis,{window:{KASANE_MESH:readFileSync('./public/kasane.mesh').toString('base64')}})
  const meshes=await library()
  Reflect.deleteProperty(globalThis,'window')
  const buffer=bladeData(meshes)
  const data=new Int16Array(buffer.buffer,buffer.byteOffset,buffer.byteLength/2)
  for(const spec of cars){
    const sidePanel=meshes.get(spec.id+'_dash')!
    const [base,taper]=windowPlane(sidePanel)
    const dx=seat(spec).x
    const xyz=floats(sidePanel)
    const sides=[0,0]
    for(let offset=0;offset<xyz.length;offset+=8)if(sidePanel.vertices[offset*4+19]===121){
      const x=xyz[offset]+dx,y=xyz[offset+1],z=xyz[offset+2]
      assert.ok(Math.abs(Math.abs(x)-(base+taper*y))<.011,spec.id+' side plane')
      assert.ok(y>=-.24&&y<=.209&&z+.821>-.359&&z+.821<1.497)
      sides[x<0?0:1]++
    }
    assert.ok(sides.every(n=>n>=6))
    const arms=meshes.get(spec.id+'_arms')!
    const pos=floats(arms)
    const distance=glass(meshes.get(spec.id)!)
    let min=Infinity,max=-Infinity,inside=0,total=0
    const offsets=new Set<number>()
    for(let i=0;i<pos.length;i+=8){
      const color=i*4+16
      assert.equal(arms.vertices[color+3],107)
      const base=pos[i+6]
      assert.equal(pos[i+7],17)
      for(let j=0;j<3;j++)assert.ok(Math.abs(data[base*4+j]/8192-pos[i+j])<.000065)
      if(arms.vertices[color]===17&&arms.vertices[color+1]===16)offsets.add(base)
    }
    assert.equal(offsets.size,264)
    for(const offset of offsets){
      for(let f=0;f<=32;f++){
        const a=4*(offset+Math.floor(f/2)),b=4*(offset+Math.ceil(f/2))
        const p=(k:number)=>(data[a+k]+data[b+k])/16384
        const gap=distance(p(0),p(1),p(2))
        total++
        if(gap===null)continue
        min=Math.min(min,gap)
        max=Math.max(max,gap)
        inside++
      }
    }
    if(process.env.MEASURE)console.log(spec.id,min,max,inside/total)
    {
      assert.ok(inside/total>.997,spec.id+' blade leaves the glass')
      assert.ok(min>=0&&min<.001&&max<=.009,spec.id+' clearance '+min+' to '+max)
    }
  }
})

test('the wiper motor stops at park and holds its angle in a still frame',()=>{
  const cabin=new Cabin()
  const v=new Vehicle(cars[1])
  cabin.wash(v,.93,.183,false)
  const initial=cabin.phase
  assert.ok(initial>.18)
  cabin.wash(v,0,.34,true)
  assert.equal(cabin.phase,initial)
  cabin.wash(v,0,.14,false)
  assert.ok(cabin.phase>initial)
  for(let i=0;i<150;i++)cabin.wash(v,0,1/60,false)
  assert.equal(cabin.phase,0)
})
