import {overlook,overlookAxes,overlookPoint,lookoutIsles,rampStation} from '../sim/lookout'
import {tsubaki} from '../sim/roads'
import {villageLimits} from '../sim/cove'
import {mix,random,TAU} from '../sim/math'
import {edge} from './streets'
import {tree} from './trees'
import {Geometry,transform,white,up,type World,type Shape,type Surface} from './mesh'

const {a,c,t,west,east,front,rear,gateL,gateR}=overlook
const slabs:Surface=[0x807b71,68,.833]
const cement:Surface=[0xb8b3a6,108,.798]
const edging:Surface=[0x878981,108,.872]
const riser:Surface=[0x7f7d78,195,.826]
const flat:Surface=[0x968f84,108,.891]
const stripe:Surface=[0xede7d4,29,.653]
const marker:Surface=[0xd59827,29,.671]
const iron:Surface=[0x565955,166,.413,.614]
const bright:Surface=[0xb8b5a9,166,.38,.628]
const rubber:Surface=[0x2a2823,166,.814,.02]
const zinc:Surface=[0x787d77,166,.367,.699]
const amber:Surface=[0xe9a018,166,.49,.136]
const stop:Surface=[0xd63a18,169,.374,.092,1.567]
const light:Surface=[0xffedce,169,.241,.174,2.173]
const lamp:Shape=[1,.742,.423]

function point(u:number,v:number,h=0):Shape{
  const q=overlookPoint(u,v)
  return [q.x,overlook.y+h,q.z]
}
function face(g:Geometry,l:number,b:number,r:number,d:number,paint:Surface,h=.013){
  g.quad(point(l,b,h),point(r,b,h),point(r,d,h),point(l,d,h),up,paint,l,b,r,d)
}
function foundation(world:World){
  const floor=new Geometry(),base=new Geometry(),seams=new Geometry()
  const curb=tsubaki.width/2+.41
  const approach=(i:number,d:number,h:number)=>edge(tsubaki.points[i],d,h)
  const wharf=villageLimits.wharf
  // Join the straight cap of the pier to the circular approach. At
  // each end the inner face follows the normal of the last paving slab.
  function coordinates(i:number,d:number){
    const [x,,z]=approach(i,d,0)
    return overlookAxes(x,z)
  }
  function end(i:number){
    const drive=i>=overlook.entry&&i<=overlook.exit
    return coordinates(i,drive?curb:wharf).u
  }
  for(let i=overlook.first;i<overlook.last;i++){
    const l=end(i),r=end(i+1)
    if(!rampStation(i)){
      const left=approach(i,wharf,.072),right=approach(i+1,wharf,.072)
      base.quad(left,right,point(r,front,.136),point(l,front,.136),up,flat)
      continue
    }
    const d=tsubaki.width*.5+.081
    const left=approach(i,d,.003),right=approach(i+1,d,.003)
    floor.quad(left,right,point(r,front,.003),point(l,front,.003),up,slabs,l,4.26,r,front)
    const u=approach(i,d+.324,.011),v=approach(i+1,d+.324,.011)
    seams.quad(approach(i,d+.071,.011),approach(i+1,d+.071,.011),v,u,up,iron)
    for(let j=0;j<34;j++){
      const l=tsubaki.points[i].s,r=tsubaki.points[i+1].s
      const from=tsubaki.at(mix(l,r,j/34)),to=tsubaki.at(mix(l,r,(j+.288)/34))
      seams.quad(edge(from,d+.068,.016),edge(to,d+.068,.016),edge(to,d+.325,.016),edge(from,d+.325,.016),up,bright)
    }
  }
  for(const [i,u,sign] of [[overlook.entry,gateL,1],[overlook.exit,gateR,-1]]){
    const v=coordinates(i,curb).v
    const out:Shape=[sign*c,0,-sign*t]
    base.quad(point(u,v,-.201),point(u,v,.086),point(u,front,.136),point(u,front,-.201),out,cement)
    base.quad(approach(i,curb,.086),approach(i,wharf,.072),point(u,front,.136),point(u,v,.086),up,flat)
    // Stone kerb and short return into the concrete landing.
    base.box(point(u-sign*.11,(v+front)/2,.051),.241,.218,front-v,cement,a)
  }
  for(let i=0;i<10;i++)for(let j=0;j<8;j++){
    face(floor,mix(west,east,i/10),mix(front,rear,j/8),mix(west,east,(i+1)/10),mix(front,rear,(j+1)/8),slabs,.003)
  }
  for(const [l,r] of [[west,gateL],[gateR,east]]){
    base.box(point((l+r)*.5,front-.116,.041),r-l,.216,.236,cement,a)
  }
  for(const [l,b,r,d] of lookoutIsles){
    base.box(point((l+r)/2,(b+d)/2,.058),r-l,.226,d-b,edging,a)
    face(base,l+.13,b+.13,r-.13,d-.13,flat,.175)
    for(const u of [l+.059,r-.059])base.box(point(u,(b+d)*.5,.133),.117,.137,d-b,cement,a)
    for(const v of [b+.059,d-.059])base.box(point((l+r)*.5,v,.133),r-l,.137,.117,cement,a)
  }
  for(const [u,v,e,f,dir] of [
    [west,front,west,rear,-1],[east,front,east,rear,1],[west-.811,rear,east+.811,rear,0],
  ]){
    const sideWidth=dir?.822:2.567
    const dx=dir*sideWidth,dz=dir===0?sideWidth:0
    const normal:Shape=dir===0?[t,0,c]:[dir*c,0,-dir*t]
    const corner=(s:number,h:number,p=1)=>point(mix(u,e,s)+dx*p,mix(v,f,s)+dz*p,h)
    const length=Math.hypot(e-u,f-v)
    base.quad(corner(0,.137),corner(0,-5.917),corner(1,-5.917),corner(1,.137),normal,riser)
    base.quad(corner(0,.137,0),corner(0,-.651,0),corner(1,-.651,0),corner(1,.137,0),[-normal[0],0,-normal[2]],edging)
    base.quad(corner(0,.137,0),corner(0,.137),corner(1,.137),corner(1,.137,0),up,flat)
    const yaw=a+(dir?Math.PI/2:0)
    base.box(corner(.5,.114,.104/sideWidth),length,.144,.217,cement,yaw)
    base.box(corner(.5,.098,1-.13/sideWidth),length,.274,.336,cement,yaw)
    const n=Math.round(length/2.213)
    for(let i=0;i<=n;i++){
      const p=i/n
      if(i%3===1){
        base.box(corner(p,-2.47,1),.293,5.01,.222,riser,yaw)
        base.box(corner(p,-1.863,1+.178/sideWidth),.212,3.558,.224,rubber,yaw)
      }
      const pole=(s:number,h:number)=>corner(s,h,1-.146/sideWidth)
      base.tube(pole(p,.218),pole(p,1.272),.049,zinc,8)
      base.tube(pole(p,.212),pole(p,.397),.077,iron,9)
      if(i%2===0)base.tube(pole(p,.868),pole(p,.954),.054,amber,9)
      if(i<n)for(const h of [.533,.821,1.261]){
        base.tube(pole(p,h),pole((i+1)/n,h),h>1?.052:.026,iron,7)
      }
    }
  }
  for(const [u,i] of [[west,overlook.first],[east,overlook.last]]){
    const s=Math.sign(u),p=approach(i,wharf,.082)
    const start=overlookAxes(p[0],p[2]).v
    base.box(point(u,(front+start)*.5,-2.742),.133,5.659,front-start,edging,a)
    base.box(point(u+s*.417,front,-2.72),.873,5.687,.146,riser,a)
    for(const v of [start,(start+front)*.5,front])base.tube(point(u,v,.086),point(u,v,1.237),.048,zinc)
    for(const h of [.428,.766,1.243])base.tube(point(u,start,h),point(u,front,h),.038,iron)
  }
  world.register('umiPlatform',base,898)
  world.register('umiParking',floor,937,false)
  world.register('umiDrain',seams,126,false)
}

function paint(world:World){
  const g=new Geometry()
  // Recessed wheel stops are at the boundary of the drivable area.
  // The spaces closest to the water remain open for the player.
  const pitch=2.736
  const x0=-19.77
  for(let i=0;i<=16;i++){
    const x=x0+i*pitch
    face(g,x-.058,rear-5.441,x+.058,rear-.203,stripe)
    face(g,x-.382,rear-5.44,x+.382,rear-5.327,stripe)
    if(i===16)continue
    for(const d of [-1,1]){
      const u=x+pitch*.5+d*.76
      g.box(point(u,rear-.093,.082),.565,.164,.229,edging,a)
      g.box(point(u,rear-.214,.096),.336,.048,.022,amber,a)
    }
    face(g,x+.084,rear-.312,x+pitch-.087,rear-.201,stripe)
  }
  for(const sign of [-1,1]){
    const u=sign<0?west:east
    const offset=sign===1?0:-1
    for(let i=offset;i<6;i++){
      const z=27.996+i*pitch
      if(z<25.92)continue
      face(g,u-.368*sign,z,u-5.781*sign,z+.115,stripe)
      face(g,u-5.881*sign,z-.228,u-5.749*sign,z+.364,stripe)
    }
    if(sign===1){
      for(const z of [22.524,25.26])face(g,u-.368,z,u-5.781,z+.115,stripe)
    }
  }
  // One arrow in each direction at the mouth of the car park.
  for(const d of [1,-1]){
    const x=4.863*d,z=11.929
    const p=(u:number,v:number)=>point(x+u,z+v*d,.019)
    g.quad(p(-.177,-2.113),p(.177,-2.113),p(.177,.246),p(-.177,.246),up,stripe)
    for(const f of [1,-1]){
      g.quad(p(0,2.092),p(f*.943,-.518),p(f*.118,.209),p(0,.191),up,stripe)
    }
  }
  for(let j=0;j<4;j++)face(g,.216,5.253+j*2.669,.389,6.498+j*2.669,marker)
  face(g,-9.697,6.19,-.189,6.634,stripe)
  for(const [u,v,w] of [[0,17.241,19.1],[-13.461,25.15,3.413],[11.249,34.24,4.81],[-7.83,48.966,19.51]]){
    for(let x=u-w*.5;x<u+w*.5;x+=3.01)face(g,x,v,x+1.557,v+.116,stripe)
  }
  for(const x of [gateL+.318,gateR-.301]){
    face(g,x-.061,4.786,x+.061,14.417,stripe)
  }
  world.register('umiMarks',g,322,false)
}

function lighting(world:World){
  const g=new Geometry()
  for(const [u,v,sign] of [[west+.804,24.52,1],[east-.744,19.613,-1],[west+1.096,46.317,1],[east-1.61,47.341,-1],[-4.181,57.63,1]]){
    const along=(s:number,h:number)=>point(u+s*sign,v,h)
    g.tube(along(0,.164),along(0,1.19),.169,iron,13)
    g.tube(along(0,1.19),along(0,7.755),.113,zinc,11,.066)
    g.tube(along(0,1.155),along(0,1.203),.178,bright,11)
    g.tube(along(0,7.66),along(1.754,7.918),.065,zinc,9)
    g.tube(along(0,7.032),along(1.166,7.825),.034,zinc)
    g.box(along(1.847,7.931),1.029,.182,.49,iron,a)
    g.box(along(1.847,7.819),.865,.053,.384,light,a)
    g.box(along(2.369,7.921),.036,.131,.388,stop,a)
    world.light(along(1.847,7.684),lamp,17.73,true)
    for(const k of [0,.33,.66])g.tube(along(0,.309+k),along(0,.459+k),.176,amber,13)
    g.tube(along(0,.165),along(0,.215),.233,bright,14)
  }
  world.register('umiColumns',g,448)
}
export function lookoutDeck(world:World){
  foundation(world)
  paint(world)
  lighting(world)
  const rng=random(2148)
  const at=(u:number,v:number,y:number,angle=0,size=1)=>transform(...point(u,v,y),a+angle,size)
  const half=Math.PI*.5
  world.add('umiOffice',at(-23.365,20.157,.176,half),442)
  for(const d of [-3.89,0,3.89])world.light(point(-20.094,20.157+d,2.259),lamp,5.803)
  world.add('umiPlan',at(24.895,17.882,.175,-half),221)
  world.light(point(24.42,17.882,2.623),[1,.789,.606],5.537)
  world.add('umiPark',at(gateL-1.642,6.281,.093,half+.041),235)
  world.add('umiClock',at(12.776,6.318,3.82,-1.927,.996),228)
  for(const [u,v,h,b,id] of [
    [-18.613,19.42,.183,-1.244,1],[-19.042,20.833,.184,-1.871,6],
    [-21.986,20.145,.313,1.429,9],[23.943,18.33,.183,1.772,7],
    [28.742,47.167,.179,-1.412,4],[29.229,48.504,.179,-2.553,8],
  ]){
    world.add('local'+id,at(u,v,h,b,.963+.091*rng()),124,white,[12,TAU*rng(),id===7?1:0,u< -21?1:0])
  }
  for(let j=0;j<3;j++)world.add('bicycle',at(27.873+j*.534,19.966,.182,.873),98,[.89,.869,.795+j*.043])
  for(const [i,z] of [16.976,18.072].entries()){
    world.add('drink',at(-20.361,z,.413,half),129,i?[.694,.716,.749]:white)
    world.light(point(-19.308,z,1.771),[.553,.785,1],3.229)
  }
  for(const [u,v,k,size] of [[-19.591,23.894,1,1.223],[-19.821,23.077,0,.897],[-19.143,23.342,2,.941],[24.643,15.579,3,1.122],[24.968,20.168,0,.965]]){
    world.add('tsubaFlora'+k,at(u,v,.173,rng()*TAU,size),118,white,[57,TAU*rng(),0,0])
  }
  const truck=at(-16.637,22.413,.181,-.258)
  world.add('keitoras',truck,179,[.839,.861,.846],[5,0,0,-1])
  for(const side of [-1,1])for(const axle of [-.955,.955]){
    world.add('fleet_wheel',transform(side*.643,.269,axle,side<0?Math.PI:0,[1,.269,.269]).premultiply(truck),179)
  }
  for(const [u,v,size] of [[-25.326,43.46,.515],[-24.218,52.17,.623],[29.076,51.234,.611],[29.297,17.524,.627],[-16.778,17.294,.474]]){
    tree(world,rng()>.47?'matsu0':'maple3',...point(u,v,.158),TAU*rng(),[size,size*1.037,size])
    for(let j=0;j<7;j++){
      const r=1.116+.428*rng(),angle=TAU*j/7
      world.add('azalea'+Math.floor(rng()*4),at(u+Math.cos(angle)*r,v+Math.sin(angle)*r,.126,angle,.671+.273*rng()),132)
    }
  }
  for(const [i,[x,z,angle]] of [[-15.167,57.263,.051],[8.898,57.357,-.034],[18.383,57.332,.024]].entries()){
    world.add('bench',at(x,z,.14,angle),199)
    if(i===1)continue
    world.add('local'+(i===0?2:6),at(x+2.011,z+.131,.14,i===0?-.701:.19),115,white,[12,TAU*rng(),0,0])
  }
  world.add('mirror',at(gateR+.491,6.664,.097,-2.843,.913),168)
  world.add('mirror',at(gateL-.563,6.689,.101,2.487,.974),168)
}
