import {random,TAU} from '../sim/math'
import {court,quay,waterLine} from '../sim/roads'
import {
  bayLanes,craneLine,cranes,exportColors,frame,hardstand,holdHeight,isoStep,loadZone,
  piers,stacks,stores,tanks,vessels,handling,lightPosts,aisleCodes,staging
} from '../sim/terminal'
import {paintRGB} from './camera'
import {Geometry,transform,up,white,type Shape,type Surface,type World} from './mesh'
import {tree} from './trees'

const aggregate:Surface=[0xb9b5ab,108,.741,.046],masonry:Surface=[0x878785,108,.791]
const pitch:Surface=[0x25272b,11,.812],iron:Surface=[0x383f44,19,.511,.649]
const rail:Surface=[0x96a7a9,19,.494,.632],brass:Surface=[0xce7e1d,19,.532,.223]
const stripe:Surface=[0xe4dfcd,29,.696],amber:Surface=[0xd78d26,29,.671],boxShadow:Surface=[0x242526,68,.816]
const cool:Surface=[0xe8ffff,21,.21,.15,3.84],sodium:Surface=[0xffcf8f,21,.238,.186,2.88]
const red:Surface=[0xff3319,21,.183,.229,1.52]
const warning:Surface=[0xffffff,151,.497,.169,.081]
const blueLight:Shape=[.711,.849,1],goldLight:Shape=[1,.663,.356]
const ground=hardstand
const halfPi=Math.PI*.5

function foundations(world:World){
  const skin=new Geometry()
  const slab=(x:number,z:number,u:number,v:number,tint:number)=>{
    skin.quad([x,ground,z],[u,ground,z],[u,ground,v],[x,ground,v],up,[tint,68,.838],x,z,u,v)
  }
  slab(1211,581,1372,729,0x676564)
  slab(1372,566,1515,729,0x625e59)
  slab(1515,566,1799,729,0x746d68)
  slab(1799,566,1905,729,0x706c67)
  slab(1156.78,729,1380,934,0x6e6a63)
  slab(1380,729,1774,934,0x605c58)
  slab(1774,729,1905,934,0x716d67)
  slab(1226,934,1719,1065,0x6c6865)
  world.register('mio/slabs',skin,2340,false)
  // Coping is level with the car deck of the ship. Massive pier sections
  // continue below the lowest trough of the wind-driven water.
  const wall=new Geometry(),gear=new Geometry(),trim=new Geometry()
  function caissons(x:number,z:number,turn:number,length:number){
    const f=frame(x,z,turn)
    const at=(u:number,h:number,v:number):Shape=>{
      const [a,b]=f.point(u,v)
      return [a,h,b]
    }
    const n=Math.ceil(length/9.7),d=length/n
    wall.box(at(length/2,6.46,-2.189),length,10.338,4.61,masonry,f.yaw)
    wall.box(at(length/2,5.02,-.327),length,2.317,1.31,pitch,f.yaw)
    wall.box(at(length/2,11.638,-1.154),length,.697,2.69,aggregate,f.yaw)
    for(let j=0;j<n;j++){
      const u=(j+.5)*d,bridge=z===1065&&Math.abs(x+u-1439.8)<8.6
      wall.box(at(u,8.237,-.32),d-.062,6.481,.946,aggregate,f.yaw)
      wall.box(at(u,7.336,.163),d-.059,1.713,.097,masonry,f.yaw)
      wall.box(at(u,10.93,.186),d-.044,.231,.094,iron,f.yaw)
      for(let k=0;k<6;k++){
        const v=u+((k+.5)/6-.5)*d
        trim.box(at(v,11.863,.237),d/6,.227,.113,(j+k)%2?brass:iron,f.yaw)
        trim.box(at(v,12.004,.029),d/6,.021,.293,(j+k)%2?brass:iron,f.yaw)
      }
      gear.box(at(u,8.427,.471),2.01,4.781,.667,pitch,f.yaw)
      gear.box(at(u,8.51,.881),1.632,4.328,.383,iron,f.yaw)
      for(const s of [-1,1]){
        for(const h of [6.823,8.12,9.483]){
          gear.tube(at(u+.587*s,h,.987),at(u+.587*s,h,1.119),.119,rail,6)
        }
        trim.tube(at(u+.987*s,9.519,.51),at(u+2.181*s,11.371,.34),.054,iron,6)
      }
      if(bridge)continue
      if(j%2===0){
        const stem=u+1.922
        gear.box(at(stem,12.101,-1.47),.843,.25,.861,iron,f.yaw)
        gear.tube(at(stem,12.088,-1.47),at(stem,12.621,-1.47),.22,brass,11,.265)
        gear.box(at(stem,12.615,-1.52),.773,.238,.681,brass,f.yaw)
      }else if(j%5===1){
        for(const s of [-1,1])trim.tube(at(u+3+s*.368,5.5,.482),at(u+3+s*.368,12.394,.482),.064,brass,7)
        for(let k=0;k<18;k++){
          const h=5.681+k*.38
          trim.tube(at(u+2.631,h,.477),at(u+3.369,h,.477),.037,brass,6)
        }
      }
    }
  }
  caissons(1156.9,934,0,69.1)
  caissons(1226,934,-1,131)
  caissons(1226,1065,0,493)
  caissons(1719,1065,1,131)
  caissons(1719,934,0,186)
  caissons(1905,934,1,370)
  world.register('mioWall/main',wall,2407)
  world.register('mioWall/fenders',gear,594)
  world.register('mioWall/steps',trim,337)
}

function vesselsAtBerth(world:World){
  const {carrier:a,feeder:b}=vessels
  const rng=random(9112)
  world.add('carrier',transform(a.x,waterLine,a.z),2782)
  world.add('feeder',transform(b.x,waterLine,b.z,halfPi),2782)
  for(let i=0;i<9;i++){
    world.light([a.x+16.2*(i-4),waterLine+23.7,a.z-17.11],i%2?blueLight:goldLight,12.98,true)
  }
  world.light([a.x-52.22,waterLine+13,a.z-19],goldLight,11.19,true)
  world.light([b.x-11.5,waterLine+26.1,b.z+54],blueLight,18.74,true)
  const rig=new Geometry()
  function cable(start:Shape,end:Shape){
    const pt=(t:number):Shape=>[
      start[0]+(end[0]-start[0])*t,start[1]+(end[1]-start[1])*t-2.44*t*(1-t),
      start[2]+(end[2]-start[2])*t,
    ]
    for(let i=0;i<10;i++)rig.tube(pt(i/10),pt((i+1)/10),.059,iron,5)
    rig.box(end,.814,.865,.826,brass)
  }
  for(const s of [-1,1]){
    for(const n of [-1,1]){
      cable([a.x+67*s,waterLine+7.955,a.z-14.64],[a.x+(67+22*n)*s,12.27,1063.496])
      cable([b.x-10.706,waterLine+6.598,b.z+61*s],[1903.749,12.317,b.z+(62+14*n)*s])
    }
    rig.box([1439.778+s*6.45,12.003,1032.82],.26,.022,42.419,amber)
    rig.box([1439.778+s*3.6,12.003,1032.82],.16,.017,42.419,stripe)
    for(let i=0;i<5;i++)rig.box([1439.778+s*2.44,11.971,1019+i*6],.171,.013,2.704,stripe)
  }
  rig.box([1439.778,12.065,1053.596],12.88,.167,1.282,iron)
  world.register('mio/ropes',rig,419,false)
  for(let i=0;i<7;i++)for(let j=0;j<7;j++){
    const x=b.x+(j-3)*2.681,z=b.z+36.3265-i*12.827
    const lifting=i%3===0&&j===2
    const count=lifting?2:2+Math.floor(rng()*2)
    for(let k=0;k<count;k++){
      const num=Math.floor(rng()*6)
      world.add('freight'+num,transform(x,waterLine+holdHeight+k*isoStep,z,halfPi),1764)
    }
  }
  const tracks=new Geometry()
  for(const d of [-9.2,9.2]){
    const x=craneLine+d
    tracks.box([x,ground+.077,793],1.529,.152,253.72,masonry)
    for(const o of [-.61,.61])tracks.box([x+o,ground+.159,793],.113,.033,253.52,stripe)
    tracks.box([x,ground+.231,793],.294,.244,253.44,rail)
    for(const z of [666.55,919.348]){
      tracks.box([x,ground+.843,z],1.716,1.686,1.632,brass)
      tracks.box([x,ground+.906,z],1.767,.413,1.661,iron)
    }
  }
  world.register('mio/rail',tracks,1186)
  for(const [i,z] of cranes.entries()){
    const offset=i*.411+.123
    const from=waterLine+holdHeight+2*isoStep-ground,to=(i%2+1)*isoStep
    world.add('portCrane',transform(craneLine,ground,z,halfPi),2791,white,[50,offset,from,to])
    const load=world.add('freight'+(3-i),transform(craneLine+33.59,ground+9.423,z,halfPi),1648,white,[51,offset,from,to])
    load.sphere.center.x-=30.67
    load.sphere.radius+=32.969
    for(let j=0;j<i%2+1;j++)world.add('freight'+((j+i+4)%6),transform(loadZone,ground+j*isoStep,z,halfPi),1129)
    for(const d of [-19.43,1.48,26.697])world.light([craneLine+d,ground+27.551,z],i===1?blueLight:goldLight,32.817,true)
  }
}

function marking(g:Geometry,x:number,z:number,x1:number,z1:number,width=.16,m:Surface=stripe,y=ground+.014){
  const r=.5*width/Math.hypot(z1-z,x1-x),u=(z1-z)*r,v=(x-x1)*r
  g.quad([x+u,y,z+v],[x1+u,y,z1+v],[x1-u,y,z1-v],[x-u,y,z-v],up,m)
}

function depot(world:World){
  const rng=random(74671),bar=new Geometry(),tires=new Geometry()
  const crate=new Geometry(),east=new Geometry()
  const draw=(x:number,z:number,u:number,v:number,w=.16,m:Surface=stripe)=>marking(bar,x,z,u,v,w,m)
  for(const f of stores){
    const {x,z,yaw,point,kind}=f
    world.add('mioShed'+kind,transform(x,ground,z,yaw),1611)
    const mark=(x:number,z:number,u:number,v:number,w=.158,m:Surface=stripe)=>draw(...point(x,z),...point(u,v),w,m)
    mark(-32.5,16.19,-32.5,33.27,.317,amber)
    mark(-32.5,33.27,32.5,33.27,.317,amber)
    mark(32.5,16.19,32.5,33.27,.317,amber)
    const gray=.754+.246*rng()
    for(let j=-5;j<=5;j++){
      const xx=j*5.11
      mark(xx,16.367,xx,31.637)
      mark(xx,31.637,xx+.523,31.637)
      for(const end of [-1,1])mark(xx+end*1.987,31.07,xx+end*2.236,31.07,.28,amber)
      if(j>=4)continue
      const [px,pz]=point(xx+2.555,24.089)
      if(rng()<.597){
        world.add('tractor'+Math.floor(rng()*4),transform(px,ground,pz,yaw),737,[gray,gray,gray])
        tires.box([px,ground+.004,pz],2.539,.007,12.826,boxShadow,yaw)
      }else if(rng()<.308){
        const [a,b]=point(xx+2.555,26.044)
        world.add('lift',transform(a,ground,b,yaw+2.76+rng()*.713),249)
      }
    }
    for(let j=0;j<10;j++){
      const xx=21.312+j*1.063
      mark(xx,28.71,xx+1.99,31.376,.142,amber)
    }
    for(let j=0;j<6;j++){
      const [u,v]=point((j-2.5)*10.22,21.173)
      world.light([u,ground+5.692,v],kind%2?blueLight:goldLight,9.67,true)
    }
  }
  for(const {x,z,yaw,model,point} of staging){
    world.add('tractor'+model,transform(x,ground,z,yaw),752)
    tires.box([x,ground+.004,z],2.546,.007,12.826,boxShadow,yaw)
    for(const s of [-1,1])draw(...point(s*1.744,-7.3),...point(s*1.744,7.52),.117)
    draw(...point(-1.732,-7.3),...point(1.732,-7.3),.129,amber)
  }
  for(const {x,z,h,turn,n} of stacks){
    const yaw=turn*halfPi
    const side=n<.5?0:Math.PI
    for(let k=0;k<h;k++){
      const tint=.741+rng()*.29
      world.add('freight'+Math.floor(rng()*6),transform(x,ground+isoStep*k,z,yaw+side),846,[tint,tint,tint])
    }
    const f=frame(x,z,turn)
    const pad=x>1611?east:crate
    const p=f.pad(0,0,12.343,2.596)
    pad.quad([p[0],ground+.009,p[1]],[p[2],ground+.009,p[1]],[p[2],ground+.009,p[3]],[p[0],ground+.009,p[3]],up,boxShadow)
    for(const d of [-1,1]){
      const u=d*6.243
      marking(pad,...f.point(u,-1.279),...f.point(u,1.281),.116,d===1?stripe:amber)
    }
  }
  for(const lot of bayLanes){
    const {x,z,n,gap,dir}=lot
    const at=x-.5*gap,u=at+n*gap
    const top=z+2.663*dir,base=z-2.65*dir
    draw(at,base,u,base,.098,amber)
    for(let j=0;j<=n;j++){
      const a=at+j*gap
      draw(a,base,a,top,.078)
      draw(a-.24,top,a+.24,top,.116)
    }
    for(const car of lot.cars){
      const {x,z,model,color,yaw}=car
      world.add('consignment'+model,transform(x,ground+.002,z,yaw),674,paintRGB(exportColors[color]),[5,0,0,-1])
      tires.quad([x-.924,ground+.006,z-2.228],[x+.924,ground+.006,z-2.228],[x+.924,ground+.006,z+2.228],[x-.924,ground+.006,z+2.228],up,boxShadow)
    }
  }
  for(const [x,z] of [[1423,1025],[1418,1025],[1413,1025],[1408,1025],[1403,1025],[1437.28,1058.68],[1442.78,1066.411]]){
    const ramp=x>1430
    const y=ramp?waterLine+7.614:ground
    world.add('consignment4',transform(x,y,z,Math.PI),728,paintRGB(exportColors[0]),[5,0,0,-1])
  }
  for(const [x,z] of handling){
    world.add('lift',transform(x,ground,z,rng()*TAU),248)
  }
  for(const [x,v,z] of [[1362,1544,817.321],[1362,1544,908.937],[1335,1598,952.23],[1469,1703,1054.61],
    [1227,1391,647.61],[1527,1792,742.745],[1411,1501,638.613],[1529,1693,793.185]]){
    for(const d of [-4.489,4.489])draw(x,z+d,v,z+d,.177,amber)
    for(let j=x+.98;j<v-2;j+=6.997)draw(j,z,j+3.46,z,.143)
  }
  for(const [x,z,v] of [[1462.06,820,942],[1351.28,915,1030],[1537.64,598,794],[1808.83,683,910],[1645.61,639,741],[1868.61,678,914]]){
    for(const d of [-3.672,3.672])draw(x+d,z,x+d,v,.149,amber)
    for(let j=z+.28;j<v-2;j+=5.681)draw(x,j,x,j+2.681,.144)
  }
  world.register('mio/transfer',bar,652,false)
  world.register('mio/containers',east,448,false)
  world.register('mio/boxes',crate,448,false)
  world.register('mio/tread',tires,728,false)
}

function tankFarm(world:World){
  const o=new Geometry(),rails=new Geometry()
  for(const [i,[x,z]] of tanks.entries()){
    const s=i%8>=4?-1:1
    world.add('mioTank',transform(x,ground,z,Math.PI*(s===1?0:1)),1633)
    const p=x+s*12.5
    const root=ground+.197
    const side=(u:number,v:number,h:number):Shape=>[p+u,root+h,z+v]
    for(const d of [-1,1]){
      const reach=x<1300?12.5:12
      const finish=i%4===3?9.36:reach,start=i%4===0?-9.36:-reach
      const y=d<0?.844:1.36,v=2.687*d
      o.tube(side(-s*3.344,v,y),side(.684*d,v,y),.186,rail,9)
      if(s<0)continue
      o.tube(side(.635*d,start,y),side(.635*d,finish,y),.214,rail,10)
      o.tube(side(.677*d,v,y),side(.677*d,v,y+1.543),.087,iron,8)
      o.tube(side(.677*d,v,y+1.4),side(.677*d,v,y+1.48),.448,brass,10)
      for(let j=-1;j<=1;j++)o.tube(side(.672*d,6.44*j,y),side(.672*d,.261+6.44*j,y),.269,iron,10)
      for(let j=-1;j<=1;j++){
        o.box(side(.723*d,6.44*j,.732),.213,1.824,.284,masonry)
        rails.box(side(1.83*d,6.44*j,.653),.074,1.741,.078,brass)
      }
      for(const h of [.913,1.576])rails.box(side(1.83*d,0,h),.074,.068,reach*2,brass)
    }
    world.light(side(-s*3.214,4.118,6.731),i%3?goldLight:blueLight,12,true)
  }
  world.register('mio/pipes',o,739)
  world.register('mio/valves',rails,257,false)
}

function frontage(world:World){
  const rng=random(745919)
  const wall=new Geometry(),posts=new Geometry(),wire=new Geometry(),signs=new Geometry()
  const lamp=new Geometry(),beam=new Geometry()
  const green:Surface=[0x455038,7,.927]
  const pipe:Surface=[0x446d6a,19,.561,.54]
  const grid:Surface=[0x78938a,153,.476,.378]
  function fence(p:[number,number],q:[number,number],gate=false,label=false,side=1){
    const [x,z]=p,[x1,z1]=q,dx=x1-x,dz=z1-z,length=Math.hypot(dx,dz)
    const yaw=Math.atan2(-dz,dx)
    const m=(u:number,h:number,t=0):Shape=>[x+(dx*u-dz*t)/length,ground+h,z+(dz*u+dx*t)/length]
    wall.box(m(length/2,.047),length+.026,.614,.302,masonry,yaw)
    wall.box(m(length/2,.366),length+.024,.118,.396,aggregate,yaw)
    const high=gate?3.371:2.227
    if(!gate){
      wire.quad(m(0,.342),m(length,.342),m(length,high),m(0,high),[-dz/length,0,dx/length],grid,0,0,length,high-.342)
    }
    const n=Math.ceil(length/3.423)
    for(let i=0;i<=n;i++){
      const u=i*length/n
      posts.box(m(u,high*.5),.123,high+.13,.127,pipe,yaw)
      posts.box(m(u,high+.053),.155,.071,.155,rail,yaw)
      if(gate){
        const step=length/n
        for(let j=1;j<n+9&&i<n;j++)posts.box(m(u+j*step/(n+9),high*.5),.054,high,.086,iron,yaw)
      }
    }
    for(const h of [.419,1.034,high])posts.box(m(length*.5,h),length,.081,.092,pipe,yaw)
    if(label||gate){
      const u=length*.5,t=side*.133
      signs.box(m(u,1.681,t),1.186,.683,.082,rail,yaw)
      const s=.567*side
      const n:Shape=[-dz*side/length,0,dx*side/length]
      signs.quad(m(u-s,1.993,t+.051*side),m(u+s,1.993,t+.051*side),m(u+s,1.371,t+.051*side),m(u-s,1.371,t+.051*side),n,warning,.752,.877,.998,.998)
    }
  }
  function straight(a:number,b:number,c:number,d:number,side:number,gate=-1){
    const n=Math.ceil(Math.hypot(c-a,d-b)/8.023)
    const point=(i:number):[number,number]=>[a+(c-a)*i/n,b+(d-b)*i/n]
    for(let i=0;i<n;i++)fence(point(i),point(i+1),i===gate,i%4===2,side)
  }
  straight(1383.822,706.1,1383.822,795.289,-1)
  straight(1383.822,690.4,1383.822,706.1,-1)
  straight(1374.4,678,1503.791,678,1)
  straight(1503.791,678,1503.791,697,-1)
  straight(1503.791,567,1503.791,676,-1,10)
  straight(1526.62,568,1526.62,793,1,20)
  straight(1526.62,793,1592,793,1)
  straight(1384.19,815.514,1596.64,815.514,-1,9)
  straight(1451,567.198,1502.52,567.198,-1)
  straight(1527.155,567.198,1819,567.198,-1,10)
  straight(1847.65,567.198,1902,567.198,-1)
  const verge=(x:number,z:number,i:number)=>{
    if(piers.some(q=>(q.x-x)**2+(q.z-z)**2<4.86**2))return
    if(i%8===5){
      const scale=.497+rng()*.271
      tree(world,i%24===13?'maple0':'matsu0',x,ground,z,rng()*TAU,[scale,scale*1.065,scale])
    }
    const size=1.19+rng()*.34
    world.add('azalea'+(i%2),transform(x,ground-.045,z,rng()*TAU,[size,size*.918,size]),179)
  }
  for(const side of [-1,1]){
    const end=side>0?quay.project(1384,803).s:quay.project(1363,801).s
    const n=Math.ceil((end-21.4)/7.924)
    for(let i=0;i<n;i++){
      const s=21.4+(end-21.4)*i/n,tip=21.4+(end-21.4)*(i+1)/n
      const offset=side*(quay.width*.5+6.357)
      const p=quay.at(s,offset),q=quay.at(tip,offset)
      fence([p.x,p.z],[q.x,q.z],i===10,i%4===1,side)
      for(let k=0;k<6;k++){
        const v=quay.at(s+(tip-s)*k/6,offset+side*1.286)
        if(v.x>=1374&&side<0||Math.abs(i-10)<1)continue
        verge(v.x,v.z,i*6+k)
      }
    }
  }
  for(const [x,z,u,v] of [[1380,699,1380,790],[1500.64,577,1500.64,672],[1528.49,577,1528.49,787],
    [1385,817.1,1442,817.1],[1476,817.1,1589,817.1],[1534,569.72,1728,569.72],[1852,569.72,1899,569.72]]){
    const dist=Math.hypot(v-z,u-x),n=Math.ceil(dist/1.29)
    wall.box([(x+u)/2,ground+.036,(v+z)/2],2.429,.135,dist+.6,green,Math.atan2(u-x,v-z))
    for(let j=0;j<=n;j++)verge(x+(u-x)*j/n,z+(v-z)*j/n,j)
  }
  // The car meet sits behind the west boundary fence. The entrance lanes
  // cut through the southern strip, so their kerbs stay open all the way.
  const islands=[[1386,1390],[1412,1433],[1449,1467],[1493,1504]]
  for(const [x,u] of islands){
    wall.box([(x+u)/2,12.199,794.481],u-x,.165,2.417,green)
    for(let j=x;j<u;j+=1.1){
      world.add('azalea0',transform(j,12.174,794.48,rng()*TAU,1.32),175)
    }
    if(u-x>7)tree(world,'maple0',(x+u)/2,12.251,794.41,rng()*TAU,[.491,.573,.491])
  }
  for(const [i,[x,z,h]] of lightPosts.entries()){
    const top=ground+h,yaw=1.973*i
    const warm=i%5===3||i%7===4
    lamp.box([x,ground+.645,z],1.037,1.291,1.033,masonry)
    lamp.tube([x,ground+.869,z],[x,top+.08,z],.237,rail,9,.124)
    lamp.box([x,top,z],3.652,.302,.832,iron,yaw)
    lamp.box([x,top+.674,z],.224,1.004,.247,iron)
    lamp.box([x,top+1.162,z],.265,.224,.264,red)
    for(let k=-2;k<=2;k++)for(const s of [-1,1]){
      const a=x+k*.671*Math.cos(yaw)+s*.467*Math.sin(yaw)
      const b=z-k*.671*Math.sin(yaw)+s*.467*Math.cos(yaw)
      beam.box([a,top-.052,b],.596,.511,.584,iron,yaw)
      lamp.box([a+s*.15*Math.sin(yaw),top-.288,b+s*.15*Math.cos(yaw)],.53,.237,.528,warm?sodium:cool,yaw)
    }
    for(const s of [-1,1])world.light([x+s*4.01*Math.sin(yaw),top-.86,z+s*4.01*Math.cos(yaw)],warm?goldLight:blueLight,h*1.74,true)
  }
  world.register('mio/perimeter',wall,936)
  world.register('mio/uprights',posts,366)
  world.register('mio/fence',wire,184,false,false)
  world.register('mio/noEntry',signs,216,false)
  world.register('mio/flood',lamp,1137)
  world.register('mio/floodTrim',beam,219)
}

export function wharf(world:World){
  foundations(world)
  vesselsAtBerth(world)
  depot(world)
  tankFarm(world)
  frontage(world)
  directions(world)
}

function directions(world:World){
  const print=new Geometry(),badges=new Geometry()
  for(const [road,s,i,sign] of [[quay,194,0,1],[court,103,1,1],[court,202,4,1],[quay,431,1,-1]] as const){
    const p=road.at(s)
    world.add('mioWay'+i,transform(p.x,p.y,p.z,-p.a+(sign<0?Math.PI:0)),586)
    for(const d of [-3.052,3.052]){
      const q=road.at(s-sign*1.947,d)
      world.light([q.x,q.y+7.961,q.z],blueLight,5.61)
    }
  }
  function arrow(x:number,z:number,yaw:number,turn:number){
    const u=Math.cos(yaw),v=Math.sin(yaw)
    const at=(a:number,b:number):Shape=>[x+u*a+v*b,12.061,z-v*a+u*b]
    function box(a:number,b:number,c:number,d:number){
      print.quad(at(a,b),at(c,b),at(c,d),at(a,d),up,stripe)
    }
    const wedge=(a:number,b:number,c:number,d:number,e:number,f:number,g:number,h:number)=>{
      print.quad(at(a,b),at(c,d),at(e,f),at(g,h),up,stripe)
    }
    box(-.132,-1.543,.132,2.47)
    wedge(-.586,-.849,0,-2.717,0,-1.517,-.181,-.849)
    wedge(.586,-.849,0,-2.717,0,-1.517,.181,-.849)
    if(turn!==0){
      const s=turn
      wedge(0,.733,0,1.32,.723*s,.107,.59*s,-.211)
      wedge(.351*s,-.013,1.064*s,-.465,1.021*s,.851,.735*s,.123)
    }
  }
  for(const [road,s,dir,offset,t] of [
    [quay,233,1,-2.7,-1],[quay,320,1,-2.7,-1],[quay,365,-1,2.68,1],
    [quay,282,-1,2.68,1],[court,135,1,-2.63,1],[court,199,1,-2.63,1],
    [court,183,-1,2.63,-1],[court,75,1,-2.63,0],[quay,178,1,-2.739,0]
  ] as const){
    const p=road.at(s,offset)
    arrow(p.x,p.z,-p.a+(dir<0?Math.PI:0),t)
  }
  // Stop at the end of the approach before turning onto Wharf Road.
  marking(print,1515.033,796.127,1519.975,796.127,.412,stripe,12.063)
  const x=1517.56,z=791.314,y=12.059
  print.quad([x+1.319,y,z+2.071],[x-1.319,y,z+2.071],[x-1.319,y,z-2.071],[x+1.319,y,z-2.071],up,[0xffffff,149,.71],.504,.856,.621,.995)
  for(const [x,z,i,yaw] of [
    [1390.432,793.261,2,-halfPi+.176],[1466.88,793.261,2,-halfPi+.176],
    [1503.727,708.78,3,Math.PI-.057],[1504.584,764.016,3,Math.PI-.173],
  ]){
    world.add('mioWay'+i,transform(x,12.11,z,yaw),417)
    world.light([x,17.1,z+.479],blueLight,4.155)
  }
  // Each terminal apron has a letter and an aisle number. The larger
  // markers face the marshalling lanes, above the roofs of parked cars.
  for(const [i,[x,z,turn,letter]] of aisleCodes.entries()){
    const f=frame(x,z,turn)
    const at=(u:number,y:number,v:number):Shape=>{const [a,b]=f.point(u,v);return [a,y+ground,b]}
    badges.box(at(0,.695,0),.522,1.391,.533,aggregate)
    badges.tube(at(0,.711,0),at(0,5.524,0),.135,rail,8)
    badges.box(at(0,4.223,0),2.408,1.548,.21,iron,f.yaw)
    for(const s of [-1,1])for(let j=0;j<2;j++){
      const id=j===0?letter:3+i%5
      const a=(j-.5)*1.156
      const p=(u:number,v:number)=>at((a+.549*u)*s,4.219+.666*v,.134*s)
      badges.quad(p(-1,1),p(1,1),p(1,-1),p(-1,-1),[Math.sin(f.yaw)*s,0,Math.cos(f.yaw)*s],[0xffffff,154,.511,.173,.209],id*.125+.003,.867,id*.125+.122,.996)
    }
  }
  world.register('mio/approach',print,333,false)
  world.register('mio/apronLetters',badges,592)
}
