import type { World,MeshData } from './mesh'

// A single texel represents a 2 m square. The upload contains ground and
// cover elevation, opacity above it, and the much smaller footprint at its base.
export const skyGrid={west:-3584,north:-2864,width:3072,height:2048,step:2}

type Blocker={
  x:number,z:number,h:number,rx:number,rz:number,opacity:number,
  tree:boolean,stone:boolean,round:boolean,contact:number
}
const vegetation=/^(?:cedar|maple|sakura|matsu|take|azalea)\d/
const architecture=/^(?:tsubaCooler|tsubaWait|tsubaHall|tsubaCourt|tsubaStair|umiOffice|umiKiosk|hamaya|funaya\d|teaWorks|teaShop|teaHouse|meganePier|meganeWing|meganeBay|sugiLine|sugiTruck|sugiGate|sugiBoards|sugiLogs|mioShed|mioTank|tractor|mioPost|chome\d|sakae\d|nanko\d|bayFront|niwaHouse|hikariHall|office|inn|shop|minka|kura|ryokan|sento|pagoda|polyhouse|bonded|sora_pit|sora_roof|freight\d|farmStall|lighthouse|hakuroScope|ropewayBase|jinja$|aoi_ticket|yatai|viaductPier|shelter|chozuya|sorin|nanaseChaya|galleryBay|kodoHall|kodoLamp|jizo)/
const outcrop=/^(?:crag|rock)\d/
function measure(name:string,mesh:MeshData):Blocker|undefined{
  const tree=vegetation.test(name),stone=outcrop.test(name)
  if(!tree&&!stone&&!architecture.test(name))return
  const vertices=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.byteLength/4)
  let l=Infinity,r=-Infinity,h=-Infinity,t=Infinity,b=-Infinity
  for(let i=0;i<vertices.length;i+=8){
    l=Math.min(l,vertices[i]);r=Math.max(r,vertices[i])
    h=Math.max(h,vertices[i+1])
    t=Math.min(t,vertices[i+2]);b=Math.max(b,vertices[i+2])
  }
  const pine=name.startsWith('cedar'),bush=name.startsWith('azalea')
  const e=tree?pine?.398:.421:stone?.468:.476
  const opacity=name==='meganeBay'?.413:name==='galleryBay'?.572:tree?pine?.676:bush?.396:.611:stone?.877:.977
  return {x:(l+r)*.5,z:(t+b)*.5,h,rx:Math.max(.731,(r-l)*e),rz:Math.max(.731,(b-t)*e),opacity,
    tree,stone,round:tree||stone||name==='lighthouse'||name==='mioTank',contact:name==='galleryBay'?.15:stone?.869:bush?.48:tree?.533:.954}
}

// This is the same centred range used by the sun and relief maps.
export const encodeHeight=(y:number)=>Math.min(65535,Math.max(0,Math.round((y+96)*64)))

// Keep just the solid portion of the skyline on the CPU. A low camera
// can see between trunks or under the eaves of an overhanging roof.
export function shoreOccluders(field:Uint16Array){
  const mask=new Uint8ClampedArray(field.length/4)
  for(let p=0;p<field.length;p+=4){
    const cover=field[p+2]
    const ground=field[p]/64-97.25
    const solid=cover>=236&&cover<256?field[p+1]/64-98.25:0
    mask[p>>2]=Math.max(ground,solid)
  }
  return mask
}

export function makeField(world:World){
  const {width:w,height:h,west,north,step}=skyGrid
  const field=new Uint16Array(w*h*4)
  const relief=world.horizon
  const n=Math.sqrt(relief.length)
  const ui=new Int32Array(w),ut=new Float64Array(w)
  for(let i=0;i<w;i++){
    const u=Math.max(0,Math.min(n-1.0001,((west+(i+.5)*step+512)/6144+.5)*n-.5))
    const a=Math.floor(u)
    ui[i]=a;ut[i]=u-a
  }
  for(let j=0;j<h;j++){
    const q=((north+(j+.5)*step+1536)/6144+.5)*n-.5
    const top=Math.floor(q),v=q-top,iv=1-v
    const k=top*n,row=j*w*4
    for(let i=0;i<w;i++){
      const p=k+ui[i],t=ut[i]
      const r0=relief[p],r2=relief[p+n]
      const val=Math.round(((iv*(r0+(relief[p+1]-r0)*t)+v*(r2+(relief[p+n+1]-r2)*t))+96)*64)
      field[row+i*4]=val<0?0:val>65535?65535:val
    }
  }
  // Forests beyond the road use a pair of crossed crowns per tree.
  // Project the volume of the crown and the contact at its root once.
  const trees=world.distantTrees
  for(let k=0;k<trees.length;k+=4){
    const x=(trees[k]-west)/step-.5,z=(trees[k+2]-north)/step-.5
    const th=trees[k+3],radius=.23*th/step,rr=radius*radius
    const i0=Math.max(0,Math.ceil(x-radius-1)),i1=Math.min(w-1,Math.floor(x+radius+1))
    const j0=Math.max(0,Math.ceil(z-radius-1)),j1=Math.min(h-1,Math.floor(z+radius+1))
    for(let j=j0;j<=j1;j++){
      const dz=j-z,dz2=dz*dz,row=j*w
      for(let i=i0;i<=i1;i++){
        const dx=i-x,d2=(dx*dx+dz2)/rr
        const p=(i+row)*4
        const root=1-d2*.693
        if(root>0)field[p+3]+=Math.round((255-field[p+3])*.653*root*root)
        const weight=1-d2
        if(weight<=0)continue
        const top=encodeHeight(trees[k+1]+th*(1-.447*d2))
        if(top<=field[p]||top<field[p+1])continue
        field[p+1]=top
        field[p+2]=256+Math.round(.631*Math.sqrt(weight)*255)
      }
    }
  }
  const occluders=new Map<string,Blocker|undefined>()
  for(const [name,mesh] of world.meshes)occluders.set(name,measure(name,mesh))
  for(const o of world.objects){
    const shape=occluders.get(o.mesh)
    if(!shape||o.data[0]===51)continue
    const m=o.matrix.elements
    const magnitude=Math.sqrt(m[0]*m[0]+m[2]*m[2])
    const x=(m[12]+m[0]*shape.x+m[8]*shape.z-west)/step-.5
    const z=(m[14]+m[2]*shape.x+m[10]*shape.z-north)/step-.5
    if(x< -40||x>w+40||z< -40||z>h+40)continue
    const a=m[0]/magnitude,b=m[2]/magnitude
    const rx=shape.rx*magnitude/step,rz=shape.rz*Math.sqrt(m[8]*m[8]+m[10]*m[10])/step
    const px=rx*Math.abs(a)+rz*Math.abs(b),pz=rx*Math.abs(b)+rz*Math.abs(a)
    const border=shape.stone?1.49:shape.tree?1.63:2.52
    const i0=Math.max(0,Math.ceil(x-px-border)),i1=Math.min(w-1,Math.floor(x+px+border))
    const j0=Math.max(0,Math.ceil(z-pz-border)),j1=Math.min(h-1,Math.floor(z+pz+border))
    const ground=m[13],height=shape.h*m[5]
    const minR=rx<rz?rx:rz,irx2=1/(rx*rx),irz2=1/(rz*rz),irx=1/rx,irz=1/rz
    const roundPad=shape.round?minR*.761:0,isRound=shape.round,isTree=shape.tree,isStone=shape.stone
    const contact=shape.contact,opacity=shape.opacity
    for(let j=j0;j<=j1;j++){
      const jz=j-z,row=j*w
      for(let i=i0;i<=i1;i++){
        const ix=i-x
        const u=ix*a+jz*b
        const v=jz*a-ix*b
        const radius=isRound?Math.sqrt(u*u*irx2+v*v*irz2):Math.max(Math.abs(u)*irx,Math.abs(v)*irz)
        const edge=(radius-1)*minR
        const ep=edge+roundPad
        const skirt=ep<=0?1:ep>=border?0:1-ep/border
        const p=4*(i+row)
        if(skirt>0)field[p+3]+=Math.round((255-field[p+3])*skirt*skirt*contact)
        if(edge>.414)continue
        const weight=Math.min(1,.52-1.248*edge)
        const r2=radius*radius
        const y=ground+height*(isTree?1-.478*r2:isStone?1-.37*r2:1)
        const alt=encodeHeight(y)
        if(alt<=field[p]||alt<field[p+1]&&(field[p+2]&255)>=150)continue
        const coverage=weight*opacity
        if(coverage<.113)continue
        const previous=(field[p+2]&255)/255
        if(alt>field[p+1])field[p+1]=alt
        field[p+2]=Math.round((coverage+previous*(1-coverage))*255)+(isTree?256:0)
      }
    }
  }
  return field
}
