import type { Instance, MeshData, World } from './mesh'

// The car's cube map cannot describe what a window 150 metres above
// the car sees. Project nearby facades into azimuth sectors at load time.
// Use a different origin for every fragment when tracing the final ray.
export const sectors=32,reach=241
type Tier={x:number,z:number,rx:number,rz:number,base:number,top:number,floor:number}
type Building={obj:Instance,tiers:Tier[],x:number,z:number,rx:number,rz:number}

function glazing(mesh:MeshData){
  const bytes=mesh.vertices
  const v=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
  const pieces=new Map<string,number[]>()
  const ids=mesh.indices
  for(let j=0;j<ids.length;j+=3){
    const a=ids[j]*8,b=ids[j+1]*8,c=ids[j+2]*8
    if(bytes[a*4+19]!==110)continue
    const y=Math.min(v[a+1],v[b+1],v[c+1]),h=Math.max(v[a+1],v[b+1],v[c+1])
    if(h-y<.52)continue
    const key=y.toFixed(2)+'/'+h.toFixed(2)
    let bounds=pieces.get(key)
    if(!bounds){
      bounds=[Infinity,Infinity,-Infinity,-Infinity,y,h,Infinity,-Infinity]
      pieces.set(key,bounds)
    }
    for(const i of [a,b,c]){
      bounds[0]=Math.min(bounds[0],v[i]);bounds[2]=Math.max(bounds[2],v[i])
      bounds[1]=Math.min(bounds[1],v[i+2]);bounds[3]=Math.max(bounds[3],v[i+2])
      bounds[6]=Math.min(bounds[6],v[i+7]);bounds[7]=Math.max(bounds[7],v[i+7])
    }
  }
  // Combine adjacent slices of the same curved curtain wall. Preserve
  // step-backs, so a ray grazing the roof can still reach the sky.
  const tiers:Tier[]=[]
  const levels=Array.from(pieces.values()).sort((a,b)=>a[4]-b[4])
  for(const [l,b,r,f,base,top,v0,v1] of levels){
    const x=.5*(l+r),z=.5*(b+f),rx=.5*(r-l),rz=.5*(f-b)
    const floor=(top-base)/Math.max(1,v1-v0)
    if(rx<2||rz<2)continue
    const prev=tiers.at(-1)
    if(prev&&base-prev.top<1&&base>=prev.top-.1&&Math.abs(prev.rx-rx)+Math.abs(prev.rz-rz)<1.26&&
      Math.abs(prev.x-x)+Math.abs(prev.z-z)<.45){
      prev.top=top
    }else tiers.push({x,z,rx,rz,base,top,floor})
  }
  return tiers
}

export function skyline(world:World){
  const plots:Building[]=[]
  const library=new Map<string,Tier[]>()
  for(const obj of world.objects){
    if(obj.data[0]!==45||!(obj.mesh.startsWith('nanko')||obj.mesh.startsWith('chome')))continue
    if(!library.has(obj.mesh))library.set(obj.mesh,glazing(world.meshes.get(obj.mesh)!))
    const m=obj.matrix.elements
    const x=m[12],z=m[14]
    let rx=0,rz=0
    const tiers=library.get(obj.mesh)!.map(q=>{
      const u=q.x*m[0]+q.z*m[8],v=q.x*m[2]+q.z*m[10]
      const a=Math.abs(m[0])*q.rx+Math.abs(m[8])*q.rz
      const b=Math.abs(m[2])*q.rx+Math.abs(m[10])*q.rz
      rx=Math.max(rx,a+Math.abs(u));rz=Math.max(rz,b+Math.abs(v))
      return {x:x+u,z:z+v,rx:a,rz:b,base:m[13]+m[5]*q.base-.46,top:m[13]+m[5]*q.top+.62,floor:q.floor*m[5]}
    })
    if(!tiers.length)continue
    plots.push({obj,tiers,x,z,rx,rz})
  }
  // The first vector is a sentinel. Instance data points at the first of
  // 32 sector headers. The rest is a dense list of pairs of vec4 bounds.
  const headers=new Float32Array((1+sectors*plots.length)*4)
  const bounds:number[]=[]
  const spread=Math.tan(Math.PI/sectors)
  const dirs=Array.from({length:sectors},(_,i)=>{
    const a=(i+.5)*Math.PI*2/sectors-Math.PI
    return [Math.cos(a),Math.sin(a)]
  })
  for(const [k,p] of plots.entries()){
    const start=1+k*sectors
    p.obj.data[2]=start
    const near=plots.filter(q=>p!==q&&Math.hypot(q.x-p.x,q.z-p.z)<reach+Math.hypot(q.rx+p.rx,q.rz+p.rz))
    for(const [i,[u,v]] of dirs.entries()){
      const h=(start+i)*4
      headers[h]=headers.length/4+bounds.length/4
      for(const q of near)for(const b of q.tiers){
        const x=b.x-p.x,z=b.z-p.z
        const rx=b.rx+p.rx+.11,rz=b.rz+p.rz+.11
        const along=x*u+z*v+rx*Math.abs(u)+rz*Math.abs(v)
        const across=Math.abs(z*u-x*v)-rx*Math.abs(v)-rz*Math.abs(u)
        if(along<0||across>along*spread)continue
        bounds.push(b.x-b.rx,b.base,b.z-b.rz,b.floor,b.x+b.rx,b.top,b.z+b.rz,q.obj.data[1])
      }
      headers[h+1]=headers.length/4+bounds.length/4
    }
  }
  const data=new Float32Array(headers.length+bounds.length)
  data.set(headers);data.set(bounds,headers.length)
  return data
}

export function facadeBuffer(device:GPUDevice,world:World,values=skyline(world)){
  const buffer=device.createBuffer({label:'Glazed facades',size:values.byteLength,usage:GPUBufferUsage.STORAGE,mappedAtCreation:true})
  new Float32Array(buffer.getMappedRange()).set(values)
  buffer.unmap()
  return {buffer}
}
