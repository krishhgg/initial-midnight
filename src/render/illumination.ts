import type { World } from './mesh'

// Forward lighting in a world-space grid. Each cell holds a compact run of
// lamps whose spheres intersect it, then an extension for long-range specular
// highlights. Camera motion never changes the set at a fixed surface point.
export const tilePitch=6
export const glossScale=1/Math.sqrt(.14)

// A second grid follows the player. Each 32-bit word holds the light
// masks of three adjacent cells. A separate overflow mask keeps the
// lights on distant cars visible as they leave the local grid.
export function movingLights(view:Float32Array){
  const mask=new Uint32Array(view.buffer,view.byteOffset+192*4,161)
  mask.fill(0)
  const cx=view[80],cz=view[82],pitch=3
  const radius=Math.SQRT1_2*pitch+.001
  for(let i=0;i<view[87];i++){
    const index=112+i*8
    const other=112+(i^1)*8
    const reach=1/Math.sqrt(view[index+3])+.001
    const deltaX=view[index]-view[other],deltaZ=view[index+2]-view[other+2]
    const length=Math.hypot(deltaX,deltaZ)||1
    const nx=deltaX/length,nz=deltaZ/length
    view[356+i*2]=nx
    view[357+i*2]=nz
    const x=view[index]-cx,z=view[index+2]-cz
    if(Math.abs(x)+reach>=36||Math.abs(z)+reach>=30)mask[160]|=1<<i
    const lowX=Math.max(0,Math.floor((x-reach)/pitch)+12)
    const highX=Math.min(23,Math.floor((x+reach)/pitch)+12)
    const lowZ=Math.max(0,Math.floor((z-reach)/pitch)+10)
    const highZ=Math.min(19,Math.floor((z+reach)/pitch)+10)
    const cosine=(i&1)?.19:.477
    for(let row=lowZ;row<=highZ;row++)for(let col=lowX;col<=highX;col++){
      const dx=(col-11.5)*pitch-x,dz=(row-9.5)*pitch-z
      const distance=Math.sqrt(dx*dx+dz*dz)
      // The maximum axial reach over the cell and its minimum radius
      // bound the cone test even when the beam slices through a corner.
      if(distance>reach+radius||dx*nx+dz*nz+radius<(distance-radius)*cosine)continue
      const tile=row*24+col
      mask[Math.floor(tile/3)]|=1<<(i+(tile%3)*10)
    }
  }
}

export function localLights(lights:World['lights']){
  const bound=Math.ceil(Math.max(1,...lights.map(l=>l.range))*glossScale/tilePitch)+1
  const cell=(x:number)=>Math.floor(x/tilePitch)
  const west=Math.min(0,...lights.map(l=>cell(l.pos[0])))-bound
  const north=Math.min(0,...lights.map(l=>cell(l.pos[2])))-bound
  const width=Math.max(0,...lights.map(l=>cell(l.pos[0])))+bound-west+1
  const rows=Math.max(0,...lights.map(l=>cell(l.pos[2])))+bound-north+1
  const offsets=width*rows*2
  const table=new Uint32Array(offsets+1)
  const radiance=new Float32Array(Math.max(1,lights.length)*8)
  const half=tilePitch*.5
  const visit=(write:boolean,indices?:Uint32Array)=>{
    for(let i=0;i<lights.length;i++){
      const {pos,color,range,down}=lights[i]
      const [x,y,z]=pos
      const limit=range*glossScale
      const strength=range*2.98
      if(!write)radiance.set([x,y,z,1/(range*range),strength*color[0],strength*color[1],strength*color[2],down?2:1],i*8)
      for(let j=cell(z-limit);j<=cell(z+limit);j++){
        const dz=Math.max(0,Math.abs(j*tilePitch+half-z)-half)
        for(let k=cell(x-limit);k<=cell(x+limit);k++){
          const dx=Math.max(0,Math.abs(k*tilePitch+half-x)-half)
          const dist2=dx*dx+dz*dz
          if(dist2>limit*limit)continue
          const slot=2*((j-north)*width+k-west)+(dist2>range*range?1:0)
          if(write)indices![4+table[slot]++]=i
          else table[slot]++
        }
      }
    }
  }
  visit(false)
  let start=offsets+1
  for(let i=0;i<table.length;i++){
    const count=table[i]
    table[i]=start
    start+=count
  }
  const grid=new Uint32Array(4+start)
  grid.set([west,north,width,rows])
  grid.set(table,4)
  visit(true,grid)
  return {grid,radiance}
}

export function lightStorage(device:GPUDevice,world:World){
  const {grid,radiance}=localLights(world.lights)
  return [grid,radiance].map((source,index)=>{
    const buffer=device.createBuffer({
      label:index?'Point lights':'Light grid',size:source.byteLength,usage:GPUBufferUsage.STORAGE,mappedAtCreation:true
    })
    new Uint8Array(buffer.getMappedRange()).set(new Uint8Array(source.buffer))
    buffer.unmap()
    return {buffer}
  })
}
