import {bottomDock,footpath,liftBearing,liftLength,observatory,topDock} from '../sim/alpine'
import {elevation} from '../sim/roads'
import {stanchions,cabinAt,cabins,haulRadius,sheave,wireAt} from '../sim/ropeway'
import { smooth } from '../sim/math'
import {Geometry,transform,white,type Shape,type Surface,type World} from './mesh'
import type { DrawList } from './draw'

const column:Surface=[0x839196,19,.397,.6]
const wire:Surface=[0x252727,19,.376,.64]
const bolt:Surface=[0x494b49,19,.417,.577]
const base:Surface=[0x878782,41,.734]
const lamp:Surface=[0xff9752,21,.23,.211,2.35]
const red:Surface=[0xae3123,19,.341,.346]

function summitStairs(world:World,o:Geometry){
  const {x,bottom,top,high,low}=footpath
  const safety:Surface=[0xe79826,19,.527,.149]
  const steps=36,landing=1.68
  const run=(bottom-top-landing)/steps,rise=(high-low)/steps
  const pos=(j:number)=>top+run*j+(j>steps/2?landing:0)
  const mid=pos(steps/2)
  o.box([x,high-.32,(top-2494)*.5],7.516,.64,top+2494+.068,base)
  o.box([x,(high+low)*.5-.986,mid+landing*.5],6.285,1.972,landing+.044,base)
  o.box([x,low-.418,bottom+1.087],7.997,.836,2.193,base)
  for(let i=0;i<steps;i++){
    const z=pos(i)+(i===steps/2?landing:0),y=high-rise*i
    o.box([x,y-1.094,z+run*.5],6.284,2.188,run+.008,base)
    o.box([x,y+.006,z+run-.039],6.246,.023,.051,safety)
  }
  for(const side of [-1,1]){
    const u=x+side*2.958
    for(const floor of [0,1]){
      const index=floor*steps/2
      const rim=(i:number,h:number):Shape=>[u,high-(index+i)*rise+h,pos(index+i)+(i===0&&floor?landing:0)]
      for(let i=0;i<=18;i+=3)o.tube(rim(i,-.113),rim(i,1.035),.047,column,8)
      for(const h of [.541,1.018]){
        o.tube(rim(0,h),rim(18,h),.057,bolt,9)
        if(!floor)o.tube(rim(18,h),[u,rim(18,h)[1],mid+landing],.057,bolt,9)
      }
    }
    for(const [z,y] of [[bottom+.524,low],[mid+.84,(high+low)*.5],[top-.461,high]]){
      o.tube([u,y-.227,z],[u,y+1.349,z],.123,column,8)
      o.tube([u,y+1.106,z],[u,y+1.269,z],.129,lamp,8)
      world.light([u,y+1.18,z],[1,.553,.272],4.13)
    }
    const pole=x+side*4.623
    const sign=bottom-1.512
    o.tube([pole,low-1.627,sign],[pole,low+3.987,sign],.125,bolt,9)
    o.box([pole,low+3.307,sign],.195,1.536,3.107,bolt)
    o.box([pole,low+4.079,sign],.309,.088,3.139,[0xe6edf2,95,.793])
    const corner=(a:number,b:number):Shape=>[pole+.11*side,low+3.307+b*.712,sign-1.481*a*side]
    o.label(corner(-1,1),corner(1,1),corner(1,-1),corner(-1,-1),[side,0,0],365,.421)
    const inside=(a:number,b:number):Shape=>[pole-.11*side,low+3.307+b*.712,sign+1.481*a*side]
    o.label(inside(-1,1),inside(1,1),inside(1,-1),inside(-1,-1),[-side,0,0],365,.421)
  }
}

export function mountainStation(world:World){
  const detail=new Geometry()
  const {x,y,z}=observatory
  summitStairs(world,detail)
  world.add('hakuroLab',transform(x-12,y,z-5),1627)
  world.add('hakuroScope',transform(x-12,y+12.6,z-5),2031,white,[38,0,0,0])
  for(const [dx,dz,a,size] of [[-36,12,1.553,.872],[9,-17,-.624,.724]]){
    world.add('hakuroDish',transform(x+dx,y,z+dz,a,size),1190)
  }
  detail.box([x-12,y-.314,z+23],12.346,.711,9.857,base)
  for(const dx of [-20,-4]){
    for(let i=0;i<4;i++){
      const spot:Shape=[x+dx,y,z+15+4.863*i]
      detail.tube(spot,[spot[0],y+.837,spot[2]],.114,bolt,8)
      detail.tube([spot[0],y+.837,spot[2]],[spot[0],y+1.027,spot[2]],.099,lamp,8)
      world.light([spot[0],y+1.029,spot[2]],[1,.468,.161],4.625)
    }
  }
  for(const side of [-1,1]){
    world.light([x-12+side*4.73,y+5.855,z+18],[1,.581,.293],12.621)
    world.light([x-12+side*16.22,y+9.235,z+4.671],[.329,.557,1],16.91)
    world.light([x-12+side*11.79,y+16.316,z+12.961],[.711,.443,.218],15.822)
  }
  world.register('summit/access',detail,376)
  for(const [i,p] of [topDock,bottomDock].entries()){
    const a=liftBearing+i*Math.PI
    world.add('ropewayBase',transform(p.x,p.y,p.z,a),1236)
    for(const s of [-1,1]){
      const dx=s*4.744*Math.cos(a),dz=-s*4.744*Math.sin(a)
      world.light([p.x+dx+Math.sin(a)*14,p.y+11.52,p.z+dz+Math.cos(a)*14],[1,.571,.344],10.895)
      world.light([p.x+dx+Math.sin(a)*16,p.y+4.573,p.z+dz+Math.cos(a)*16],[.539,.71,1],9.65)
    }
  }
  const lines=new Geometry()
  for(let i=1;i<stanchions.length;i++){
    const from=stanchions[i-1][0],to=stanchions[i][0]
    const count=Math.ceil((to-from)*liftLength/7.5)
    const bevel=2.748/liftLength
    const knots=[from,from+bevel*.3333,from+bevel*.6667,from+bevel]
    for(let j=1;j<count;j++)knots.push(from+bevel+(to-from-bevel*2)*j/count)
    knots.push(to-bevel,to-bevel*.6667,to-bevel*.3333,to)
    for(const side of [-1,1]){
      const at=(j:number)=>{
        const p=wireAt(knots[j],haulRadius*side)
        return [p.x,p.y,p.z] as Shape
      }
      for(let j=0;j<knots.length-1;j++)lines.tube(at(j),at(j+1),.051,wire,5)
    }
    if(i<=1||i>=stanchions.length-2)continue
    const p=sheave(i)
    const support=new Geometry()
    const floor=elevation(p.x,p.z)
    support.tube([p.x,floor-4,p.z],[p.x,floor+1.221,p.z],2.13,base,12,1.718)
    support.tube([p.x,floor+.953,p.z],[p.x,p.y-.61,p.z],.937,column,16,.439)
    for(let h=floor+1.235;h<p.y-.73;h+=6.182){
      const width=1.027-.476*(h-floor)/(p.y-floor)
      support.tube([p.x,h,p.z],[p.x,h+.128,p.z],width,bolt,14)
      support.tube([p.x,h+.125,p.z],[p.x,h+.44,p.z],width-.078,red,14)
    }
    const top=wireAt(to-.0001),bottom=wireAt(to+.0001)
    world.add('ropewayHead',transform(p.x,p.y,p.z,liftBearing,1,-(top.pitch+bottom.pitch)*.5),994)
    world.register('pylon/'+i,support,1264)
  }
  world.register('ropeway/lines',lines,1518)
}

export function gondolas(list:DrawList,time:number,x:number,z:number){
  if(z> -305||x>744||x< -2040)return
  for(let i=0;i<cabins;i++){
    const p=cabinAt(time,i)
    const range=(x-p.x)**2+(z-p.z)**2
    if(range>1140**2)continue
    const roll=p.sway*(.015*Math.sin(time*1.675+4.746*i)+.012*Math.sin(time*2.233+i))
    const tilt=p.sway*.024*Math.sin(time*.8+i*3.18)*smooth(245,426,p.y)
    list.add('ropeCabin'+i%3,transform(p.x,p.y,p.z,p.a,1,tilt,roll),white,undefined,true,1140)
    if(range<314**2)list.add('ropewayGrip',transform(p.x,p.y,p.z,p.a,1,-p.pitch),white,undefined,false,314)
  }
}
