import {Vector3} from 'three'
import {nanase} from '../sim/roads'
import {lookouts,type Lookout,shutterPhase} from '../sim/galleries'
import {random,TAU} from '../sim/math'
import {white,transform,type World} from './mesh'

export {lookouts}
export function frame({road,s,side}:Lookout){
  const p=road.at(s,side*9.83)
  return transform(p.x,p.y+.547,p.z,-p.a-Math.PI*.5*side)
}
const tall=/^(cedar|maple|matsu|sakura|crown|ginkgo|take)/
const growth=/^(rock|crag|basalt|scree|azalea|susuki|sasa|sedge|tuft|bracken|grass|windflower)/
const equipment=['Zoom','Video','2','7']
const guests=['1','4','5','6','8','9']
const fans=['Scarf','0','Applause','5','9','Video','1','Applause','6','8','4','0']
export function galleries(world:World){
  const locations=lookouts.map(site=>{
    const matrix=frame(site)
    return {site,matrix,inv:matrix.clone().invert().elements}
  })
  // Preserve overhanging foliage above the spectators. If low branches
  // reach a terrace, narrow just that tree, including its distant crown.
  const drop=new Set<object>()
  world.objects=world.objects.filter(o=>{
    const {matrix,mesh}=o
    const m=matrix.elements
    if(drop.has(matrix))return false
    if(mesh.startsWith('crown')){
      o.sphere.copy(world.meshes.get(mesh)!.bounds).applyMatrix4(matrix)
      return true
    }
    const crown=tall.test(mesh)
    if(!crown&&!growth.test(mesh))return true
    for(const {site,inv} of locations){
      const x=inv[0]*m[12]+inv[8]*m[14]+inv[12]-.46
      const gapX=Math.abs(x)-(site.press?3.345:5.87)
      if(gapX>8.4)continue
      const z=inv[2]*m[12]+inv[10]*m[14]+inv[14]
      const gapZ=Math.abs(z)-(site.press?1.19:2.02)
      if(gapZ>8.4)continue
      const skirt=crown?1.117:mesh.startsWith('crag')?2.34:.478
      if(Math.max(gapX,gapZ)<skirt){drop.add(matrix);return false}
      const {vertices, bounds}=world.meshes.get(mesh)!
      const p=new Float32Array(vertices.buffer,vertices.byteOffset,vertices.length/4)
      const high=(site.shade===undefined?3.853:4.38)-inv[13]-m[13]
      let wide=.001,deep=.001
      const sx=-Math.sign(x),sz=-Math.sign(z)
      for(let i=0;i<p.length;i+=8){
        if(m[5]*p[i+1]>high)continue
        const dx=m[0]*p[i]+m[8]*p[i+2],dz=m[2]*p[i]+m[10]*p[i+2]
        wide=Math.max(wide,sx*(dx*inv[0]+dz*inv[8]))
        deep=Math.max(deep,sz*(dx*inv[2]+dz*inv[10]))
      }
      const fit=Math.max(gapX/wide,gapZ/deep)
      if(fit>=1)continue
      if(fit<.48){drop.add(matrix);return false}
      for(let i=0;i<3;i++){m[i]*=fit;m[i+8]*=fit}
      o.sphere.copy(bounds).applyMatrix4(matrix)
    }
    return true
  })
  for(const [i,{site,matrix}] of locations.entries()){
    const {press,road,shade,crew}=site
    const rng=random(7682701+i*17431)
    const local=(x:number,y:number,z:number,a=0,k=1)=>matrix.clone().multiply(transform(x,y,z,a,k))
    const front=press?.968:1.77
    const left=press?-2.731:-5.31
    const club=road===nanase?0:1
    world.add(press?'standPress':'standDeck',matrix,257)
    const banner=(line:number,x:number,z:number)=>world.add('standSheet'+line,local(x,.939,z),224,white,[67,rng()*TAU,0,0])
    if(press)banner(3,0,front+.061)
    else{
      banner(i===2||i===4?2:club,-2.639,front+.062)
      banner(i===2||i===4?club:2,2.639,front+.062)
    }
    function nobori(x:number,z:number,y:number,n:number,a:number){
      world.add('standFlag'+n,local(x,y,z,a),231,white,[67,rng()*TAU,1,0])
    }
    nobori(left,front+.061,.115,press?3:club,i%2?.39:-.346)
    if(press)nobori(-left,-front+.052,.06,7,-.351)
    else{
      nobori(-left+.921,front+.062,.117,4+club,-.631)
      if(i===0||i===4)nobori(-left,-front,.79,2,.327)
    }
    if(shade!==undefined){
      world.add('standCanopy',local(shade,0,-.374),269)
      for(const side of [-1,1]){
        const p=new Vector3(shade+side*1.172,2.895,-.374).applyMatrix4(matrix)
        world.light([p.x,p.y,p.z],[.165,.147,.117],5.71,true)
      }
    }
    const cases=local(press?-1.972:3.96,0,press?-.585:1.409,.219)
    world.add('standCases',cases,115)
    // A clear strip on the right connects the landing to the top row.
    let casual=0,active=0
    for(const [j,k] of crew.entries()){
      const row=press?0:Math.floor(k/13)
      const x=(press?-2.18:-4.767)+(k%13)*(press?.771:.738)
      const z=(press?.233:1.124)-row*1.18
      let type:string
      let race=false
      if(j===0)type=i%2?'2':'Zoom'
      else if(j===1)type=i%2?'Zoom':'Video'
      else if(j===2){type='Marshal';race=true}
      else if(j===3&&press)type='Video'
      else if(j===3||!press&&j===8)type=guests[(casual++ + i)%guests.length]
      else if(!press&&j===7)type=equipment[(i+2)%equipment.length]
      else{type=fans[(active++ + i*3)%fans.length];race=true}
      const size=(type==='0'||type==='2'||type==='Zoom'?1:.935)+.084*rng()
      const angle=-.051*x+(rng()-.5)*.465
      const pose=local(x+(rng()-.5)*.081,.368*row,z+(rng()-.5)*.184,angle,size)
      const filming=type==='Zoom'||type==='Video'||type==='2'
      const phase=rng()*TAU
      const actor=world.add('local'+type,pose,147,white,[12,type==='Zoom'?shutterPhase(i):phase,type==='7'?1:0,filming?type==='Video'?5:4:type==='Marshal'?2:6])
      actor.event=race
    }
  }
}
