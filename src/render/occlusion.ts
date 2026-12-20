import type {Sphere,Vector3} from 'three'
import type {World} from './mesh'

const bins=1024,mask=bins-1,scale=bins/(Math.PI*2)
const ranges=[34,78,173,326]
type Block={x:number,z:number,top:number,x0:number,z0:number,x1:number,z1:number,radius:number}

// Mizuno's glazed shops have occupied ground floors. Only use the
// service rooms behind them, which stay solid through to the main roof.
function blockInterior(name:string):[number,number,number,number]|undefined {
  if(name.startsWith('shopMizu')){
    const trade=Number(name.slice(8))
    if(trade===10)return [5.07,.56,-4.331,5.289]
    return [5.067,2.473,-2.423,3.62+3.115*[1,3,1,1,2,1,3,4,1,4,0,2,2,5,2,1][trade]]
  }
  const i=Number(name.at(-1))
  if(/^shopGinza[0-7]$/.test(name))
    return [5.12,2.69,-2.174,3.911+3.293*[5,6,2,4,2,3,5,3][i]]
  if(/^shop[0-5]$/.test(name))return [4.78,2.51,-1.61,.28+3*[3,4,3,2,5,2][i]]
  if(/^inn[0-4]$/.test(name))return [4.59,4.04,0,5.95]
  if(/^office[0-3]$/.test(name))return [[17,16,13,19][i]*.5-.15,[12,14,12,15][i]*.5-.15,0,3.013*[7,12,9,6][i]]
}

// All three LODs of the tall buildings have an opaque service area
// behind the glazing. Ignore awnings and balcony overhangs.
function solids(world:World){
  const bounds:Block[]=[]
  const heights=new Map<string,number>()
  for(const obj of world.objects){
    const name=obj.mesh
    const m=obj.matrix.elements
    let dimensions:[number,number,number,number]|undefined
    if(obj.data[0]===45){
      const east=name.startsWith('shopEast'),lane=name.startsWith('shopShin')
      if(!east&&!lane&&!name.startsWith('chome'))continue
      if(!heights.has(name)){
        const bytes=world.meshes.get(name)!.vertices
        const vertex=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
        let roof=0
        for(let i=0;i<bytes.length;i+=32)
          if(bytes[i+19]===110)roof=Math.max(roof,vertex[(i>>2)+1])
        heights.set(name,roof)
      }
      dimensions=[east?5.19:lane?3.55:6.361,east?2.57:lane?2.032:4.27,east?-2.84:lane?-2.451:-.114,heights.get(name)!]
    }else if(name.startsWith('hamaya')){
      dimensions=name.startsWith('hamayaShop')?[4.264,3.622,-1.189,5.241]:[4.246,4.85,-.118,5.254]
    }else{
      if(m[12]< -707||m[12]>789||m[14]<443||m[14]>975||m[13]<11.99||m[13]>12.04)continue
      dimensions=blockInterior(name)
      if(!dimensions)continue
    }
    const [w,d,rear,h]=dimensions
    const x=m[12]+m[8]*rear,z=m[14]+m[10]*rear
    const top=m[13]+h*m[5]-.42
    const ux=m[0]*w,uz=m[2]*w,vx=m[8]*d,vz=m[10]*d
    bounds.push({x,z,top,x0:ux+vx,z0:uz+vz,x1:ux-vx,z1:uz-vz,
      radius:Math.hypot(ux,uz,vx,vz)})
  }
  return bounds
}

// A horizontal slice of a building casts a continuous interval of angles
// about the eye. Store the smallest elevation each interval fully covers.
// A partially covered boundary bin stays open.
export class StreetOcclusion {
  readonly blocks:Block[]
  slopes=new Float32Array(ranges.length*bins)
  x=0;y=0;z=0
  constructor(world:World,blocks?:Block[]){this.blocks=blocks??solids(world)}
  project(eye:Vector3,range:number){
    const village=eye.x> -1935&&eye.x< -1007&&eye.z>686&&eye.z<1027
    if(eye.y>83||eye.y<(village?7.717:12.12))return false
    const harbor=eye.x>=1050&&eye.x<=2260&&eye.z>= -868&&eye.z<=722
    const market=eye.x>= -734&&eye.x<=824&&eye.z>=412&&eye.z<=1049
    if(!market&&!harbor&&!village)return false
    this.x=eye.x;this.y=eye.y;this.z=eye.z
    const slopes=this.slopes
    slopes.fill(0)
    let any=false
    for(const b of this.blocks){
      const dx=b.x-eye.x,dz=b.z-eye.z
      if(b.top<eye.y+.71||Math.abs(dx)>range||Math.abs(dz)>range)continue
      const d2=dx*dx+dz*dz
      if(d2>(326+b.radius)**2||d2<(b.radius+3.5)**2)continue
      const far=Math.sqrt(d2)+b.radius
      if(far>range)continue
      const height=(b.top-eye.y)/far
      const a=Math.atan2(dz+b.z0,dx+b.x0)*scale
      let u=Math.atan2(dz-b.z0,dx-b.x0)*scale
      let v=Math.atan2(dz+b.z1,dx+b.x1)*scale
      let w=Math.atan2(dz-b.z1,dx-b.x1)*scale
      u+=Math.round((a-u)/bins)*bins
      v+=Math.round((a-v)/bins)*bins
      w+=Math.round((a-w)/bins)*bins
      const first=Math.ceil(Math.min(a,u,v,w)),end=Math.floor(Math.max(a,u,v,w))
      for(let i=0;i<ranges.length;i++){
        if(far>ranges[i])continue
        for(let j=first;j<end;j++){
          const p=i*bins+(j&mask)
          if(height>slopes[p])slopes[p]=height
        }
      }
      any=true
    }
    return any
  }
  hidden(s:Sphere){
    const dx=s.center.x-this.x,dz=s.center.z-this.z
    const radius=s.radius+.17
    const d2=dx*dx+dz*dz
    if(d2<(ranges[0]+radius)**2)return false
    const d=Math.sqrt(d2)
    const nearest=d-radius
    const row=nearest>ranges[3]?bins*3:nearest>ranges[2]?bins*2:nearest>ranges[1]?bins:0
    const rise=Math.max(0,s.center.y+radius-this.y)
    const slope=rise/nearest+.001
    // A ray that goes below the base of a shop first crosses the
    // continuous pavement around it. Do not cull the terrain itself.
    const center=Math.atan2(dz,dx)*scale
    const extent=Math.asin(radius/d)*scale
    const end=Math.floor(center+extent)
    for(let i=Math.floor(center-extent);i<=end;i++)
      if(this.slopes[row+(i&mask)]<=slope)return false
    return true
  }
}

// At each rounded grid vertex take the lowest corner of the four adjacent
// terrain quads. Every point within one grid spacing is at least this high,
// including both halves of the diagonal used for the rendered triangles.
export type Relief={floor?:Float32Array,raw?:Float32Array,stride:number,x0:number,z0:number,step:number}
export function rawRelief(raw:Float32Array,stride:number,x0:number,z0:number,step:number):Relief{
  return {raw,stride,x0,z0,step}
}
export function lowerBound(h:Float32Array,stride:number,x0:number,z0:number,step:number):Relief&{floor:Float32Array}{
  const floor=new Float32Array(h.length).fill(-2000)
  for(let i=stride+1;i<h.length-stride-1;i++){
    const t=i-stride,b=i+stride
    floor[i]=Math.min(h[t-1],h[t],h[t+1],h[i-1],h[i],h[i+1],h[b-1],h[b],h[b+1])
  }
  return {floor,stride,x0,z0,step}
}

const sectors=512,angleScale=sectors/(Math.PI*2)
const stops=[11,22,46,91,153,224]
const sampleRadii=[4.41,7.26,10.97,14.32,18.19,21.99,26.57,33.74,39.06,45.99,58.3,72.88,90.99,109,132,152.99,187,223.99]
const stepX=Float32Array.from({length:sectors},(_,i)=>Math.cos((i+.5)/angleScale))
const stepZ=Float32Array.from({length:sectors},(_,i)=>Math.sin((i+.5)/angleScale))
export class TerrainOcclusion {
  private x=Infinity
  private y=Infinity
  private z=Infinity
  private tangent=new Float32Array(sectors*stops.length)
  constructor(private grid?:Relief){}
  project(eye:Vector3){
    // Restrict the test to the interior where the grid pitch is constant.
    if(!this.grid||eye.x< -3368||eye.x>2216||eye.z< -2504||eye.z>1064||eye.y>594||eye.y<6)return false
    const {floor,raw,stride,step,x0,z0}=this.grid
    if(step<2.98||(!floor&&!raw))return false
    if(eye.x===this.x&&eye.y===this.y&&eye.z===this.z)return true
    const u=eye.x/step-x0+.5,v=eye.z/step-z0+.5
    const sampleRaw=(idx:number)=>{
      const h=raw!
      if(idx<stride+1||idx>=h.length-stride-1)return -2000
      const t=idx-stride,b=idx+stride
      let m=h[t-1]
      if(h[t]<m)m=h[t];if(h[t+1]<m)m=h[t+1]
      if(h[idx-1]<m)m=h[idx-1];if(h[idx]<m)m=h[idx];if(h[idx+1]<m)m=h[idx+1]
      if(h[b-1]<m)m=h[b-1];if(h[b]<m)m=h[b];if(h[b+1]<m)m=h[b+1]
      return m
    }
    const atEye=floor?floor[(u|0)+stride*(v|0)]:sampleRaw((u|0)+stride*(v|0))
    if(atEye>eye.y-.08)return false
    this.x=eye.x;this.y=eye.y;this.z=eye.z
    // Half a sector at 224 m is 1.38 m. Even at the farthest sample
    // each ray within the sector stays inside the surrounding four quads.
    if(floor){
      for(let i=0;i<sectors;i++){
        let h=-1000,j=0
        const a=stepX[i]/step,b=stepZ[i]/step
        for(let k=0;k<stops.length;k++){
          while(sampleRadii[j]<stops[k]){
            const d=sampleRadii[j++]
            const x=(u+a*d)|0,z=(v+b*d)|0
            h=Math.max(h,(floor[x+z*stride]-eye.y-.138)/d)
          }
          this.tangent[k*sectors+i]=h
        }
      }
    }else{
      for(let i=0;i<sectors;i++){
        let h=-1000,j=0
        const a=stepX[i]/step,b=stepZ[i]/step
        for(let k=0;k<stops.length;k++){
          while(sampleRadii[j]<stops[k]){
            const d=sampleRadii[j++]
            const x=(u+a*d)|0,z=(v+b*d)|0
            h=Math.max(h,(sampleRaw(x+z*stride)-eye.y-.138)/d)
          }
          this.tangent[k*sectors+i]=h
        }
      }
    }
    return true
  }
  hidden(s:Sphere){
    const dx=s.center.x-this.x,dz=s.center.z-this.z
    const d2=dx*dx+dz*dz,r=s.radius+.313
    if(d2<(r+11)**2)return false
    const d=Math.sqrt(d2),close=d-r
    const rise=s.center.y+r-this.y
    const tilt=rise/(rise>0?close:d+r)+.001
    const band=close>224?5:close>153?4:close>91?3:close>46?2:close>22?1:0
    const k=band*sectors
    const center=Math.atan2(dz,dx)*angleScale
    if(this.tangent[k+(Math.floor(center)&511)]<=tilt)return false
    const half=Math.asin(r/d)*angleScale
    const end=Math.floor(center+half)
    for(let i=Math.floor(center-half);i<=end;i++){
      if(this.tangent[k+(i&511)]<=tilt)return false
    }
    return true
  }
}
