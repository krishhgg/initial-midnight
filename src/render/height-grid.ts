import {clamp} from '../sim/math'

const step=3,block=48,nx=19*block,nz=11*block,north=25*block,west=28*block,W=nx+west+1
// Widen the grid outside the road network without a seam between levels.
const axis=(i:number,start=i<0?19:9)=>i*step+Math.sign(i)*Math.max(0,Math.abs(i)-start*block)**2*(start===19?.0202:.0672)
const east=(i:number)=>axis(i,i<0?25:17)
const index=(x:number,z:number)=>x+west+(z+north)*W

export const grid={step,block,nx,nz,north,west,W,axis,east,index}

export function elevationGrid(h:Float32Array){
  const height=(i:number,j:number)=>h[index(clamp(i,-west,nx),clamp(j,-north,nz))]
  // Sample exactly the same diagonal as the two triangles below. Roots
  // ground themselves here even where the coarser relief map rounds a ridge.
  const sample=(x:number,z:number)=>{
    if(x<east(-west)||x>=east(nx)||z<axis(-north)||z>=axis(nz))return
    let i=clamp(Math.floor(x/step),-west,nx-1)
    let j=clamp(Math.floor(z/step),-north,nz-1)
    while(east(i)>x)i--
    while(east(i+1)<=x)i++
    while(axis(j)>z)j--
    while(axis(j+1)<=z)j++
    const w=east(i+1)-east(i),d=axis(j+1)-axis(j)
    const u=(x-east(i))/w,v=(z-axis(j))/d
    const a=height(i,j),b=height(i+1,j),c=height(i,j+1),e=height(i+1,j+1)
    const dx=u>=v?b-a:e-c,dz=u>=v?e-b:c-a
    return {y:a+u*dx+v*dz,dx:dx/w,dz:dz/d}
  }
  return {height,sample}
}
