import {teaLots} from '../sim/sayo'
import {katsura} from '../sim/roads'
import {mix,random,TAU} from '../sim/math'
import {tree} from './trees'
import {Geometry,transform,up,white,type World,type Shape,type Surface} from './mesh'

const edge:Surface=[0xa2a194,108,.864]
const apron:Surface=[0x888784,11,.864]
const iron:Surface=[0x646963,166,.474,.561]
const chalk:Surface=[0xf8f1dd,29,.593]
const lamplight:Shape=[1,.614,.273]

export function ochaya(world:World){
  const rng=random(61668)
  for(const [idx,lot] of teaLots.entries()){
    const {c,t,x,y,z,yaw,w,l,kind}=lot
    const point=(u:number,v:number,h=0):Shape=>[x+c*u+t*v,y+h,z-t*u+c*v]
    const at=(u:number,v:number,h=0,a=0,scale=1)=>transform(...point(u,v,h),yaw+a,scale)
    function load(u:number,v:number,angle:number,color:Shape){
      const truck=at(u,v,.014,angle)
      world.add('keitoras',truck,217,color,[5,0,0,-1])
      for(const s of [-1,1])for(const ax of [-.955,.955]){
        const wheel=transform(s*.643,.269,ax,s<0?Math.PI:0,[1,.269,.269])
        world.add('fleet_wheel',wheel.premultiply(truck),217)
      }
    }
    const o=new Geometry()
    const business=kind===3
    const front=business?9.936:l
    const back=-l
    const half=(front-back)*.5
    o.box(point(0,front-half,-.587),2*w,1.174,2*half,apron,yaw)
    for(const a of [-1,1]){
      o.box(point(a*w,front-half-.049,-.673),.252,1.773,2*half+.243,edge,yaw)
      o.box(point(a*w,front-half-.05,.203),.281,.113,2*half+.269,edge,yaw)
    }
    o.box(point(0,back,-.621),2*w,.222+1.634,.283,edge,yaw)
    const name='sayoPad'+idx
    const tint:Shape=[.857+.126*rng(),.903+.093*rng(),.885+.1*rng()]
    if(!business){
      world.add('teaHouse'+kind,at(0,-.917),523,tint)
      if(idx%3!==0){
        load(.518*(idx%2?-1:1),3.821,1.625+.181*(rng()-.5),idx%2?[.939,.92,.887]:[.529,.711,.764])
        world.add('local'+(idx%2?4:6),at(idx%2?2.746:-2.738,3.093,.022,idx%2?-1.421:1.47,.943),95,white,[12,TAU*rng(),0,0])
      }
      for(const s of [-1,1]){
        for(const x of [2.59,4.567]){
          const a=s*x
          o.tube(point(a,4.994,-.004),point(a,4.994,1.016),.046,iron,7)
        }
        o.tube(point(s*2.59,4.994,.87),point(s*4.567,4.994,.87),.029,iron,6)
      }
      world.register(name,o,554)
      if(idx%4!==0)world.light(point(0,2.498,2.467),[.731,.913,1],5.141,true)
      continue
    }
    // The main yard is level. Along the narrow drainage channel its
    // lip follows the 2.4 percent road grade to the inside of the rail.
    const lip=lot.d-katsura.width*.5-.634
    function verge(u:number,v:number){
      const road=katsura.at(lot.s-u,lot.d-v)
      return point(u,v,mix(0,road.y-lot.y-.026,(v-front)/(lip-front)))
    }
    for(let i=0;i<32;i++){
      const a=mix(-w,w,i/32),b=mix(-w,w,(i+1)/32)
      for(const [v,q,m] of [[front,lip-.71,apron],[lip-.71,lip-.514,iron],[lip-.514,lip,edge]] as [number,number,Surface][]){
        o.quad(verge(a,v),verge(a,q),verge(b,q),verge(b,v),up,m)
      }
    }
    for(let i=0;i<7;i++){
      const a=-17.18+2.459*i,b=5.368,d=9.413
      o.quad(point(a,b,.013),point(a+.094,b,.013),point(a+.094,d,.013),point(a,d,.013),up,chalk)
      if(i<6)o.box(point(a+1.24,b+.163,.065),1.22,.138,.223,edge,yaw)
    }
    world.register(name,o,602)
    const origin=8.231
    world.add('teaShop',at(origin,0),698)
    world.add('teaAnnex',at(origin,0),267)
    world.add('teaWorks',at(-8.583,-3.596),723)
    for(const x of [-6.423,-3.847,3.851,6.427]){
      world.light(point(x+origin,5.524,2.264),lamplight,4.362)
    }
    world.light(point(origin+.242,4.583,2.325),lamplight,5.566)
    for(const [i,u] of [-17.611,-2.071,2.259,4.896,12.651,16.121].entries()){
      const angle=i%2?-.615:.756
      world.add('teaFlag'+[0,2,0,1,2,0][i],at(u,9.438,.008,angle,.974+.074*rng()),156,white,[59,TAU*rng(),0,0])
    }
    for(const u of [-9.633,-5.449,-.866])world.light(point(u,4.166,2.771),[.696,.957,.882],5.74,true)
    for(const u of [-10.97,-7.94,-4.961])world.light(point(u,4.023,6.156),[.826,.927,.968],4.661,true)
    load(-15.97,7.403,Math.PI-.056,[.818,.864,.873])
    load(-3.663,7.246,.077,[.44,.641,.781])
    for(const [i,[u,v,h,a,id]] of [
      [5.671,3.288,.294,.314,5],[6.036,5.869,0,3.287,6],[6.781,6.124,0,3.894,9],
      [12.076,7.967,0,-1.581,7],[11.017,8.476,0,1.962,2],[-10.483,4.116,.435,.866,4],
      [-5.879,6.027,0,-.697,3],[-7.887,8.718,0,-.284,1],
    ].entries()){
      world.add('local'+id,at(u,v,h,a,.911+rng()*.132),123,white,[i===7?10:12,TAU*rng(),id===7?1:0,0])
    }
    for(const [u,v,k,s] of [[16.872,-1.936,1,.698],[17.229,5.943,0,.391],[15.403,-8.742,2,.625],[-.278,7.65,0,.336],[6.71,-8.376,2,.502]]){
      const [x,h,z]=point(u,v)
      tree(world,'maple'+k,x,h,z,TAU*rng(),[s,s*1.123,s])
      for(let j=-1;j<=1;j++)world.add('azalea'+Math.floor(rng()*4),at(u+.184*j,v+j*.947,-.01,rng()*TAU,.482+rng()*.27),146,tint)
    }
  }
}
