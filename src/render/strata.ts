import {inMill} from '../sim/timber'
import {streamClearing} from '../sim/brook'
import {stairFoot} from '../sim/nanase'
import {batter,columnRows,ribs,slopeEnd} from '../sim/rockface'
import {nearest} from '../sim/roads'
import {noise,random,TAU} from '../sim/math'
import {transform,type World,type Shape,type MeshData} from './mesh'
import {tree} from './trees'

const {first,step,columns}=batter
function within(s:number,d:number,space=0){
  if(s<first-space||s>slopeEnd+space||d<6.01||d>26+space)return false
  const i=Math.max(0,Math.min(columns-1,Math.floor((s-first)/step)))
  return d<12.86+1.08*columnRows(i)+space
}
export function clearBank(s:number,offset:number){
  return offset<0&&within(s,-offset,1.23)
}
const shrub=/^(?:rock\d|scree\d|crag\d|ledge\d|crown|cedar|maple|matsu|sakura|sasa|bracken|azalea|susuki|take)/
function removeRoots(world:World){
  let count=0
  for(const obj of world.objects){
    const m=obj.matrix.elements,x=m[12],z=m[14]
    if((inMill(x,z,2.372+Math.min(7,obj.sphere.radius*.531))||stairFoot(x,z,1.172)||streamClearing(x,z,Math.min(obj.sphere.radius*.357,5)))&&shrub.test(obj.mesh))continue
    if(x>11&&x<246&&z< -254&&z> -463&&shrub.test(obj.mesh)){
      const q=nearest(x,z)
      const span=Math.min(5,obj.sphere.radius*.482)
      if(q?.road.kind==='nanase'&&within(q.s,-q.offset,1.22+span))continue
    }
    world.objects[count++]=obj
  }
  world.objects.length=count
}

// Choose roots on the actual stone surface. The Blender UV coordinates
// identify each cell between the horizontal and vertical ribs.
function regrowth(world:World,mesh:MeshData,index:number){
  const rng=random(index*3731+77431)
  const verts=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.length/4)
  const roots=new Map<number,number>()
  const brow=new Map<number,number>()
  for(let i=0;i<verts.length;i+=8){
    if(mesh.vertices[i*4+19]!==161)continue
    const u=verts[i+6],v=verts[i+7]
    if(u<(index+1)*batter.span){
      const j=brow.get(u)
      if(j===undefined||verts[j+1]<verts[i+1])brow.set(u,i)
    }
    if(v<.18||v%1<.21||v%1>.82||u%1<.19||u%1>.799||u<0||u>=columns)continue
    const col=Math.floor(u),row=Math.floor(v),key=col*32+row
    if(row>columnRows(col)||roots.has(key)&&rng()>.19)continue
    roots.set(key,i)
  }
  for(const [key,i] of roots){
    const u=Math.floor(key/32),v=key%32
    const top=v===columnRows(u)
    const patch=noise(u*.173+13.7,v*.394+1.347)
    if(!top&&rng()>.054+patch**2*.649)continue
    const x=verts[i],y=verts[i+1],z=verts[i+2]
    const tone=.583+.369*rng(),size=top?.742+.578*rng():.451+.359*rng()+.478*patch
    const color:Shape=[tone,tone,tone*.714]
    if(top&&rng()<.494){
      const h=size*(.621+rng()*.674)
      world.add('azalea'+Math.floor(rng()*3),transform(x,y-.148,z,rng()*TAU,[size,h,size]),192,color,[1,rng()*TAU,0,0])
    }else{
      const plant=rng()>.614?'bracken':'sasa'
      const tilt=nearest(x,z)!.a
      world.add(plant+Math.floor(rng()*2),transform(x,y-.062,z,Math.PI/2-tilt+(rng()-.5)*1.4,size,.397),
        121,color,[42,rng()*TAU,121,size],false,0,false)
    }
  }
  for(const [u,i] of brow){
    const edge=Math.min(u,columns-u)
    const fir=noise(u*.084+.052,42.7)
    const x=verts[i],y=verts[i+1],z=verts[i+2]
    const tone=.677+.242*rng()
    const color:Shape=[tone,tone,tone*.917]
    if((edge<1||u%2.5===0)&&rng()<.16+fir*.839){
      const size=.611+fir*.362+.113*rng()
      const species=rng()<.39?('matsu'+Math.floor(rng()*2)):'cedar'+Math.floor(rng()*3)
      tree(world,species,x,y-.21,z,rng()*TAU,[size,size*(.72+.436*rng()),size],color)
    }else if(rng()<.236+.545*fir){
      const size=.776+1.336*rng()
      world.add('azalea'+Math.floor(rng()*4),transform(x,y-.197,z,rng()*TAU,[size,.73*size,size]),266,color,[1,rng()*TAU,0,0])
    }
  }
}
export function cutSlope(world:World){
  removeRoots(world)
  for(let j=0;j<ribs;j++){
    const name='rockface'+j
    world.add(name,transform(0,0,0),438)
    regrowth(world,world.meshes.get(name)!,j)
  }
}
