import test from 'node:test'
import {strict as assert} from 'node:assert'
import {PerspectiveCamera,Vector3} from 'three'
import {Lens,aperture,circleOfConfusion,photoRays} from '../src/render/lens'
import {Camera} from '../src/render/camera'
import {cars} from '../src/sim/cars'
import {Vehicle} from '../src/sim/dynamics'
import {pass} from '../src/sim/roads'

test('the aperture shifts distant highlights, preserving the point of focus',()=>{
  const sharp=new Vector3(.8,-.3,-5)
  const far=new Vector3(.8,-.3,-315)
  const base=new PerspectiveCamera(0,16/9,.112,5000)
  base.fov=360/Math.PI*Math.atan(18/85/base.aspect)
  base.updateProjectionMatrix()
  const p=sharp.clone().project(base)
  const b=far.clone().project(base)
  const theoretical=circleOfConfusion(base,5,1.4)
  assert.ok(theoretical>.014)
  let moved=0
  for(let i=0;i<photoRays;i++){
    const c=base.clone()
    aperture(c,5,85,1.4,i)
    c.updateMatrixWorld()
    assert.ok(sharp.clone().project(c).distanceTo(p)<.000001)
    moved=Math.max(moved,Math.abs(far.clone().project(c).x-b.x)/2)
  }
  assert.ok(moved/theoretical>.84&&moved/theoretical<=1)
})
test('still exposures start over when framing or lens settings change',()=>{
  const v=new Vehicle(cars[0])
  v.place(pass.at(272))
  const camera=new Camera()
  const lens=new Lens()
  for(let i=0;i<37;i++){
    camera.display(v,0)
    lens.apply(camera.camera,v,1)
    assert.equal(lens.count,i+1)
  }
  for(const key of [0,1,2,3,4,5,6,7]){
    lens.selected=key
    lens.adjust(1)
    camera.display(v,0)
    lens.apply(camera.camera,v,1)
    assert.equal(lens.count,1)
    assert.ok(camera.camera.projectionMatrix.elements.every(Number.isFinite))
  }
  camera.orbit+=.3;camera.display(v,0);lens.apply(camera.camera,v,1)
  assert.equal(lens.count,1)
})
