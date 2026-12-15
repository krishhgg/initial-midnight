import {Matrix4,PerspectiveCamera,WebGPUCoordinateSystem,type Camera} from 'three'

// Perspective depth approaches zero in the distance. Floating point has
// its finest spacing there, so thin details stay separate beyond the car.
export class DrivingCamera extends PerspectiveCamera {
  override get reversedDepth(){return true}
  constructor(fov:number,aspect:number,near:number,far:number){
    super(fov,aspect,near,far)
    this.coordinateSystem=WebGPUCoordinateSystem
    this.updateProjectionMatrix()
  }
}
// Keep the eye position separate. Subtracting it before multiplication
// avoids cancellation at the far corners of the world.
export function relativeProjection(camera:Camera,projection=camera.projectionMatrix){
  const view=camera.matrixWorldInverse.clone().setPosition(0,0,0)
  return new Matrix4().multiplyMatrices(projection,view)
}
