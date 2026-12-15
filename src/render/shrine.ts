import { pass } from '../sim/roads'
import { Geometry, transform, white, type Shape, type World } from './mesh'
import { edge, strip } from './streets'
import { tree } from './trees'

function shrineWalk(world:World){
  // Individual footings stay level. The adjoining flags follow the six
  // percent descent to the opening in the roadside rail.
  const end=pass.points.find(p=>p.s>=52)!.s
  const path=new Geometry()
  for(let i=0;i<21;i++){
    const distance=end-(21-i)*.736
    const a=pass.at(distance),b=pass.at(distance+.736)
    const near=pass.at(distance+.006),far=pass.at(distance+.731)
    const h=.074+.019*Math.min(1,i/20)
    strip(path,a,b,-7.523,-.46,-7.523,h-.023,[0x6e6c67,17,.83],-1)
    strip(path,a,b,-7.523,h-.023,-6.012,h-.023,[0x5e5c53,17,.81])
    strip(path,a,b,-6.012,h-.023,-6.012,-.429,[0x888579,17,.82],1)
    for(let j=0;j<2;j++){
      const d=6.017+.754*j
      const value=[0x979489,0xa0998f,0x969385,0x9e9b92,0x94928e][(i*7+j*4+i*i)%5]
      strip(path,near,far,-d,h,-d-.744,h,[value,11,.759])
      for(const n of [-1,1])strip(path,near,far,-d-.372+n*.372,h,-d-.372+n*.372,h-.024,[0x6e6b63,11,.8],n)
    }
    if(i%2===0){
      const p=pass.at(distance+.294,-8.932)
      world.add('azalea'+(i*3+Math.floor(i/4))%4,transform(p.x,p.y-.247,p.z,i*2.401,.79+.179*Math.cos(i)),91)
    }
  }
  const p=pass.at(45.455,-7.975),a=-p.a+Math.PI*.5
  path.box([p.x,p.y-.089,p.z],.81,.43,1.011,[0x9f9a96,17,.778],a)
  world.add('shizukuBin',transform(p.x,p.y+.126,p.z,a-.103),97)
  world.register('shrineWalk',path,268)
  for(const s of [41.8,43.05,44.29]){
    const q=pass.at(s,-8),a=-q.a+Math.PI*.5
    world.add('shizukuBase',transform(q.x,q.y+.147,q.z,a),143)
    world.add('drink',transform(q.x,q.y+.147,q.z,a),210)
  }
}

export function shrine(world:World){
  const gate=pass.at(89)
  world.add('torii',transform(gate.x,gate.y-.161,gate.z,-gate.a,[1.46,1.046,1.14]),600)
  world.add('shimenawa',transform(...edge(gate,0,4.797,-.206),-gate.a),172)
  for(const d of [-1,1])world.light(edge(gate,d*4.738,4.36),[1,.32,.085],6.35)
  const p=pass.at(57,-21.943)
  const angle=-p.a+Math.PI/2
  const floor=p.y+1.556
  const at=(x:number,z:number,h=0):Shape=>[p.x+x*Math.cos(angle)+z*Math.sin(angle),floor+h,p.z+z*Math.cos(angle)-x*Math.sin(angle)]
  const prop=(id:string,x:number,z:number,h=0,a=0,dist=229)=>{
    world.add(id,transform(...at(x,z,h),angle+a),dist)
  }
  prop('jinjaCourt',0,0,0,0,612)
  prop('jinja',0,-3.66,-.034,0,652)
  prop('chozuya',9.804,7.339,0,-.171,337)
  prop('ema',-5.421,5.86,0,.391)
  prop('ema',-8.836,5.14,0,-.013)
  prop('lanternRack',5.401,4.426,0,-.463,267)
  prop('lanternRack',-9.921,10.87,0,.177,267)
  for(const side of [-1,1]){
    prop('kitsune',side*3.652,10.52,.02,-.244*side)
    for(const z of [2.231,7.72]){
      prop('toro',side*3.23,z,.01)
      world.light(at(side*3.23,z,1.477),[1,.442,.138],4.84)
    }
    world.light(at(side*1.408,1.563,3.49),[1,.32,.083],5.708)
    tree(world,side===1?'maple3':'matsu1',...at(side*10.36,-4.693),side*.662,[1.426,1.466,1.426])
    for(let i=0;i<13;i++){
      const x=side*(5.78+i*.586)
      prop('azalea'+i%4,x,10.019+.922*Math.sin(i*2.37),-.041,i*2.398,107)
    }
  }
  for(const [x,z] of [[5.617,5.08],[-9.79,11.35],[9.054,8.701]]){
    world.light(at(x,z,1.746),[1,.529,.247],6.77)
  }
  for(const [i,[x,z]] of [[1.57,4.89],[-4.961,7.116],[-5.767,7.24],[7.403,8.1]].entries()){
    world.add('local'+i,transform(...at(x,z,.064),angle+Math.PI+.488*i),111,white,[i===0?10:12,1.844*i,0,0])
  }
  shrineWalk(world)
  for(const [s,d,id] of [[84,-7,'mirror'],[97,7,'toro'],[97,-7,'toro']] as const){
    const q=pass.at(s,d)
    world.add(id,transform(q.x,q.y-.112,q.z,-q.a+Math.PI*.5),210)
  }
  for(const s of [36.8,46.8,52.36,62.14,67.86,73.58,79.31]){
    const q=pass.at(s,s>=39&&s<54?-7.951:-6.986)
    world.add('toro',transform(q.x,q.y-.153,q.z,-q.a,.951),218)
    world.light([q.x,q.y+1.43,q.z],[1,.423,.114],5.5)
  }
}

import { momiji, elevation } from '../sim/roads'
import { random, TAU } from '../sim/math'

export function pagoda(world:World){
  const site=momiji.at(1907,-27.5)
  const yaw=-site.a+Math.PI/2
  const sn=Math.sin(yaw),cs=Math.cos(yaw)
  const floor=site.y+3.417
  const at=(x:number,z:number,h=0):Shape=>[site.x+cs*x+sn*z,floor+h,site.z+cs*z-sn*x]
  // Preserve the view of the eaves from the two approach bends. Retain
  // their low understory and a few foreground trees as a frame.
  const vistas=[-107,94,-77,67].map(d=>momiji.at(1907+d))
  const nearTemple=(x:number,z:number,tree:boolean)=>{
    const u=x-site.x,v=z-site.z
    if(Math.abs(u)>142||Math.abs(v)>142)return false
    const localX=cs*u-sn*v,localZ=sn*u+cs*v
    if(Math.abs(localX)<17.3&&localZ>-17.74&&localZ<17.642||Math.abs(localX)<4&&localZ>9&&localZ<23)return true
    if(!tree)return false
    for(const q of vistas){
      const x=q.x-site.x,z=q.z-site.z
      const t=(u*x+v*z)/(x*x+z*z)
      if(t>0&&t<.985&&(u-x*t)**2+(v-z*t)**2<(12.842-t*8.89)**2)return true
    }
    return false
  }
  world.objects=world.objects.filter(o=>{
    const m=o.matrix.elements
    if(Math.abs(m[12]-site.x)>148||Math.abs(m[14]-site.z)>148)return true
    const high=/^(crown|matsu|maple|cedar|rock|take)/.test(o.mesh)
    if(!high&&!/^(grass|azalea|susuki)/.test(o.mesh))return true
    return !nearTemple(m[12],m[14],high)
  })
  const rng=random(41977)
  world.add('daiza',transform(...at(0,0),yaw),605)
  let base=1.143
  for(let j=0;j<5;j++){
    const t=1-.065*j
    const m=transform(...at(0,0,base),yaw,[t,t,t])
    world.add('pagoda',m,967)
    world.add('pagodaRafters',m,138,white,undefined,false,0,false)
    for(const d of [-1,1]){
      world.light(at(d*3.317*t,4.78*t,base+2.684*t),[1,.324,.088],4.66*t)
    }
    if(j<4)base+=5.852*t
    else base+=(3.657+3.358)*t
  }
  world.add('sorin',transform(...at(0,0,base),yaw),920)
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const p=at((i*.049+3.076)*s,6.886+i*1.47)
      world.add('toro',transform(...p,yaw,.918),216)
      if(i%2===0)world.light([p[0],p[1]+1.33,p[2]],[1,.56,.164],5.08)
    }
    for(const z of [-10,10.34]){
      const p=at(s*12.246,z)
      tree(world,s*z>0?'maple1':'matsu0',...p,s*1.665,[.711,.775,.711])
    }
    for(let j=0;j<18;j++){
      const p=at(s*(3.337+j*.671),14.19-rng()*1.338)
      world.add('azalea'+j%4,transform(...p,TAU*rng(),.683+rng()*.298),146)
    }
    for(let i=0;i<24;i++){
      const q=momiji.at(1907+s*(11.9+i*1.421),-7.582)
      const y=elevation(q.x,q.z)
      if(i%4===0){
        world.add('toro',transform(q.x,y-.095,q.z,-q.a,1.076),214)
        world.light([q.x,y+1.247,q.z],[1,.41,.118],5.712)
      }else world.add('azalea'+i%4,transform(q.x,y-.141,q.z,rng()*TAU,1.38),158)
    }
  }
  for(const [x,z,i] of [[1.53,10.41,0],[-1.63,13.2,2],[-2.347,13.269,3],[6.312,9.417,1]]){
    world.add('local'+i,transform(...at(x,z,.11),yaw+Math.PI+i*.824),128,white,[i===0?10:12,rng()*TAU,0,0])
  }
}
