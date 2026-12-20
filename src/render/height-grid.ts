const step=3,block=48,nx=19*block,nz=11*block,north=25*block,west=28*block,W=nx+west+1
// Widen the grid outside the road network without a seam between levels.
const calcAxis=(i:number,start=i<0?19:9)=>i*step+Math.sign(i)*Math.max(0,Math.abs(i)-start*block)**2*(start===19?.0202:.0672)
const axisPad=4
const axisTable=new Float64Array(nz+north+1+axisPad*2)
for(let j=-north-axisPad;j<=nz+axisPad;j++)axisTable[j+north+axisPad]=calcAxis(j)
const eastTable=new Float64Array(nx+west+1+axisPad*2)
for(let i=-west-axisPad;i<=nx+axisPad;i++)eastTable[i+west+axisPad]=calcAxis(i,i<0?25:17)
const axis=(i:number,start?:number)=>start===undefined&&i>=-north-axisPad&&i<=nz+axisPad?axisTable[i+north+axisPad]:calcAxis(i,start)
const east=(i:number)=>i>=-west-axisPad&&i<=nx+axisPad?eastTable[i+west+axisPad]:calcAxis(i,i<0?25:17)
const index=(x:number,z:number)=>x+west+(z+north)*W
const xMinBound=eastTable[axisPad],xMaxBound=eastTable[nx+west+axisPad]
const zMinBound=axisTable[axisPad],zMaxBound=axisTable[nz+north+axisPad]

export const grid={step,block,nx,nz,north,west,W,axis,east,index,axisTable,eastTable,axisPad}

export function elevationGrid(h:Float32Array){
  const height=(i:number,j:number)=>h[(i<-west?-west:i>nx?nx:i)+west+((j<-north?-north:j>nz?nz:j)+north)*W]
  // Sample exactly the same diagonal as the two triangles below. Roots
  // ground themselves here even where the coarser relief map rounds a ridge.
  const sample=(x:number,z:number)=>{
    if(x<xMinBound||x>=xMaxBound||z<zMinBound||z>=zMaxBound)return
    let i=Math.floor(x/step)
    if(i<-west)i=-west;else if(i>nx-1)i=nx-1
    let j=Math.floor(z/step)
    if(j<-north)j=-north;else if(j>nz-1)j=nz-1
    const eo=west+axisPad,ao=north+axisPad
    while(eastTable[i+eo]>x)i--
    while(eastTable[i+1+eo]<=x)i++
    while(axisTable[j+ao]>z)j--
    while(axisTable[j+1+ao]<=z)j++
    const xi=eastTable[i+eo],zj=axisTable[j+ao]
    const w=eastTable[i+1+eo]-xi,d=axisTable[j+1+ao]-zj
    const u=(x-xi)/w,v=(z-zj)/d
    const k=i+west+(j+north)*W
    const a=h[k],b=h[k+1],c=h[k+W],e=h[k+W+1]
    const dx=u>=v?b-a:e-c,dz=u>=v?e-b:c-a
    return {y:a+u*dx+v*dz,dx:dx/w,dz:dz/d}
  }
  return {height,sample}
}
