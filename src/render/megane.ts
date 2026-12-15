import {megane,railPoint,railClearing} from '../sim/megane'
import {random,TAU} from '../sim/math'
import {transform,type World,type Shape} from './mesh'

const trunks=/^(?:crown)?(?:cedar|matsu|maple|sakura|take)\d$/
export function railway(world:World){
  let count=0
  for(const object of world.objects){
    const m=object.matrix.elements
    if(railClearing(m[12],m[14])&&trunks.test(object.mesh))continue
    world.objects[count++]=object
  }
  world.objects.length=count
  const {step,c,t,y}=megane
  const yaw=-Math.atan2(t,c)
  function set(name:string,u:number,angle=yaw){
    const p=railPoint(u,0)
    world.add(name,transform(p.x,y,p.z,angle),637)
  }
  for(let i=-3;i<=3;i++)set('meganeBay',i*step)
  for(let i=-3.5;i<=3.5;i++){
    set('meganePier',i*step)
    if(Math.abs(i)<=1.5)for(const s of [-1,1])for(const q of [-1,1]){
      const p=railPoint(i*step+1.426*q,4.72*s)
      world.light([p.x,y+3.31,p.z],[1,.483,.258],6.78)
    }
  }
  for(const s of [-1,1])set('meganeWing',3.5*step*s,yaw+(s<0?Math.PI:0))
  const vines=random(663)
  for(const side of [-1,1]){
    const face=yaw+(side===1?0:Math.PI)
    const a=railPoint(0,3.841*side)
    world.add('meganePlate',transform(a.x,y+20.783,a.z,face),182)
    for(let i=-3;i<=3;i++)for(const dir of [-1,1]){
      const count=Math.floor(1+vines()*4)
      const q=i*step+dir*(7.38+vines()*3.564)
      for(let j=0;j<count;j++){
        const width=.633+1.24*vines(),dy=.581+.97*vines()
        const v=(3.613+.189*vines())*side
        const p=railPoint(q+dir*(j-.5*count)*1.197,v)
        const k=vines()
        const tint:Shape=k<.16?[1.61,.831,.64]:[.841+.28*k,.824+.183*k,.878]
        world.add('meganeIvy'+Math.floor(3*vines()),transform(p.x,y+21.583,p.z,face,[width,dy,1]),238,tint)
      }
    }
  }
  if(!world.ground)return
  // Coppiced azalea and dwarf bamboo grow along the embankment. Leave
  // a clear strip between the base of each pier and the first stems.
  const rng=random(478971)
  for(let i=0;i<412;i++){
    const u=(rng()<.5?-1:1)*(8.37+rng()*88.27)
    const v=(rng()<.5?-1:1)*(5.8+Math.pow(rng(),1.8)*44.41)
    const p=railPoint(u,v),h=world.ground(p.x,p.z)
    if(!h||Math.hypot(h.dx,h.dz)>1.13)continue
    const shrub=rng()<.39
    const type=(shrub?'azalea':rng()<.61?'sasa':'bracken')+Math.floor(rng()*2)
    if(!world.meshes.has(type))continue
    const size=.659+rng()*.74
    const tint:Shape=[.823+.317*rng(),.863+.216*rng(),.81+.239*rng()]
    world.add(type,transform(p.x,h.y-.11,p.z,rng()*TAU,[size,size*(.84+.29*rng()),size]),shrub?127:71,tint)
  }
}
