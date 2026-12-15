import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Frustum,Vector3,Matrix4,WebGPUCoordinateSystem} from 'three'
import {DrivingCamera,relativeProjection} from '../src/render/projection'

test('Decals keep separate 32-bit depth at the cockpit, gantries and distant skyline',()=>{
  for(const camera of [new DrivingCamera(54,1.778,.117,14300),new DrivingCamera(20.6,3.64,.172,12600),new DrivingCamera(90,1,.43,12740)]){
    const {near:a,far:b}=camera
    const depth=(d:number)=>Math.fround(new Vector3(0,0,-d).project(camera).z)
    assert.equal(depth(a),1)
    assert.ok(Math.abs(depth(b))<1e-10)
    for(const d of [.61,6,45,112,232,447,2890,8310]){
      const z=depth(d)
      const gap=d<2000?.002:.016
      assert.ok(depth(d-gap)>z&&depth(d+gap)<z)
      const recovered=a*b/(a+z*(b-a))
      assert.ok(Math.abs(recovered-d)<.0005)
    }
  }
})
test('Camera-relative vertices, culling and depth reconstruction agree across the map',()=>{
  const cam=new DrivingCamera(73,1.775,.117,14300)
  const clip=new Matrix4(),frustum=new Frustum()
  for(const [x,y,z] of [[-2139,228,-1712],[2380,39.864,-721],[148,516,-2312],[0,13,546]]){
    cam.position.set(x,y,z)
    cam.lookAt(x+1.728,y-.153,z+2.74)
    cam.updateMatrixWorld()
    clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    frustum.setFromProjectionMatrix(clip,WebGPUCoordinateSystem,cam.reversedDepth)
    const rel=relativeProjection(cam)
    for(const distance of [-10,.05,.78,12.23,1852,11730,15000]){
      const input=new Vector3(-.33*distance,.212*distance,-distance).applyMatrix4(cam.matrixWorld)
      assert.equal(frustum.containsPoint(input),distance>=cam.near&&distance<=cam.far)
      const a=input.clone().sub(cam.position).applyMatrix4(rel)
      const b=input.clone().project(cam)
      assert.ok(a.distanceTo(b)<1e-9)
      const again=a.applyMatrix4(rel.clone().invert()).add(cam.position)
      assert.ok(again.distanceTo(input)<1e-8)
    }
  }
})
