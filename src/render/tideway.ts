import {tsubaki} from '../sim/roads'
import {villageLimits} from '../sim/cove'
import {TAU,random} from '../sim/math'
import {pavement} from './quayside'
import {tree} from './trees'
import {transform,white,Geometry,type World,type Surface,type Shape} from './mesh'
import {strip,edge} from './streets'

const line:Surface=[0xe8e3d1,29,.682]
// Applied to the same interpolated road surface as the tyre contact.
function crossing(world:World,s:number){
  const o=new Geometry()
  const p=tsubaki.at(s-1.742),q=tsubaki.at(s+1.742)
  for(let i=-4;i<=4;i++)strip(o,p,q,i*.829-.223,.022,i*.829+.223,.022,line)
  for(const t of [-1,1]){
    const stop=s+t*3.925
    strip(o,tsubaki.at(stop-.199),tsubaki.at(stop+.199),t*.076,.024,t*3.714,.024,line)
    world.add('tsubaCross',pavement(s+t*2.118,t*5.226,.006,t*Math.PI*.5),229)
    for(const offset of [26.114,42.653]){
      const point=tsubaki.at(s+t*offset)
      const d=t*1.958
      for(const k of [-1,1]){
        for(const f of [-1,1]){
          const m=edge(point,d,.019,f*2.244),n=edge(point,d+.734*k,.019)
          const a=edge(point,d,.019,f*1.614),b=edge(point,d+.571*k,.019)
          o.quad(m,n,b,a,[0,1,0],line,d,point.s,d+.751*k,point.s+2.39*f)
        }
      }
    }
  }
  world.register('tsubaPaint'+Math.round(s),o,267,false)
}
export function tideway(world:World){
  const rng=random(91371)
  shoreWork(world)
  const stand=(s:number,d:number,angle:number,id:number,inside=false)=>{
    world.add('local'+id,pavement(s,d,0,angle),129,white,[12,TAU*rng(),id===7?1:0,inside?1:0])
  }
  for(const s of [857.519,villageLimits.pier+2.703])crossing(world,s)
  // Space the covers as two independent drainage runs. Keep them out
  // of the stop and advance warning marks on both approaches.
  for(const side of [-1,1]){
    for(let s=692+(side>0?16:0);s<1308;s+=38.77+rng()*9.16){
      const shift=Math.min(Math.abs(s-857.519),Math.abs(s-1003.203))
      if(shift<5.35||Math.abs(shift-26)<3||Math.abs(shift-42)<3)continue
      const p=tsubaki.at(s,side*(2.265+.591*rng()))
      world.add('tsubaCover',transform(p.x,p.y+.005,p.z,-p.a+(side<0?Math.PI:0)+.234*(rng()-.5)),111,white,undefined,false)
    }
  }
  const flags=[
    [724.618,-5.172,5,-1.323],[734.417,-5.18,5,1.287],[805.462,-5.184,6,-1.426],
    [848.68,-6.041,7,-.822],[864.436,-6.196,7,.851],
    [899.279,-5.224,2,-1.286],[905.842,-5.223,2,1.322],
    [972.238,-5.208,3,-1.376],[980.375,-5.195,3,1.216],
    [994.289,-5.172,0,-1.374],[1003.98,-5.181,4,1.417],
    [987.342,5.432,1,-1.826],[1007.641,5.437,1,1.873],[1013.84,5.383,1,1.879],
    [1030.59,-5.249,0,-1.28],[1127.98,-5.219,5,-1.46],
  ]
  for(const [s,d,id,angle] of flags){
    const height=id===7?1.163:.846+.176*rng()
    const n=world.add('tsubaBanner'+id,pavement(s,d,-.009,angle,height),188,white,[59,TAU*rng(),0,0])
    n.sphere.radius+=.46
  }
  for(const [s,side] of [[925.61,1],[934.56,-1]]){
    const a=side>0?Math.PI:0
    world.add('tsubaBus',pavement(s,5.311*side,0,side*1.124),203)
    for(let j=0;j<2;j++){
      const along=s+side*(j*2.643-2.212)
      world.add('tsubaBench',pavement(along,8.738*side,0,a),169)
      if(j===0){
        world.add('local'+(side>0?3:7),pavement(along+.394,8.622*side,0,a-.177),94,white,[12,TAU*rng(),side>0?0:1,3])
      }
    }
    if(side<0)world.add('tsubaWait',pavement(s+.891,-8.738),331)
    const pos=tsubaki.at(s,7.82*side)
    world.light([pos.x,pos.y+(side>0?2.885:2.465),pos.z],[.957,.751,.437],5.622)
    stand(s-.397*side,6.633*side,a+side*1.093,side>0?6:8,side<0)
  }
}

// The open water side of a gap has work racks. The enclosed upper
// side has a delivery yard and small gardens shared by adjoining houses.
function shoreWork(world:World){
  const rng=random(10672)
  const point=(s:number,d:number,h:number):Shape=>{
    const p=tsubaki.at(s,d)
    return [p.x,p.y+.082+h,p.z]
  }
  const worker=(s:number,d:number,a:number,k:number)=>{
    world.add('localMill'+k,pavement(s,d,-.002,a,.982),121,white,[12,TAU*rng(),0,2])
  }
  const co=1161.263
  world.add('tsubaCooler',pavement(co,-14.334,-.006),571)
  for(const u of [-6,0,6])world.light(point(co+u,-9.391,3.413),[1,.799,.567],6.473)
  const truck=pavement(co-3.914,-7.976,.002,.084)
  world.add('keitoras',truck,212,[.786,.853,.889],[5,0,0,-1])
  for(const side of [-1,1])for(const axle of [-.955,.955]){
    world.add('fleet_wheel',transform(side*.643,.269,axle,side<0?Math.PI:0,[1,.269,.269]).premultiply(truck),212)
  }
  worker(co-5.238,-8.873,1.792,1)
  worker(co+3.612,-8.926,2.667,0)
  for(const [s,d,a,k] of [[781.529,9.688,.044,.914],[1107.667,9.451,.166,1],[1204.085,9.582,-.096,1.039]]){
    world.add('tsubaNet',pavement(s,d,-.006,Math.PI+a,k),245)
  }
  worker(1109.781,8.556,-.812,1)
  for(const [s,d,a] of [[940.371,-9.628,-.331],[941.331,-9.587,-.159],[1016.131,-12.663,-.619],[1104.314,9.411,.492],[1168.726,-7.568,.247]]){
    world.add('bicycle',pavement(s,d,.002,a,.96),144,[.791,.866,.835])
  }
  for(const [s,d,k] of [[931.189,-8.853,0],[938.919,-8.515,1],[1169.883,-8.866,3],[1151.185,-9.425,2],[1114.24,9.584,0]]){
    world.add('tsubaFlora'+k,pavement(s,d,-.011,TAU*rng(),1.14),171,white,[57,TAU*rng(),0,0])
  }
  for(const [s,d,kind,size] of [
    [763.668,-12.773,1,.486],[937.068,-15.128,2,.839],[1010.988,-13.873,0,.824],
    [1076.378,-16.571,3,.694],[1149.169,-10.782,2,.519],[1173.631,-15.134,1,.42],
    [1234.547,-12.281,0,.715],[1302.061,-11.988,1,.594],[1309.376,-14.737,2,.772],
    [777.416,9.24,2,.386],[943.173,-11.446,0,.388],[1113.384,9.883,3,.421],[1200,9.304,1,.348],
  ]){
    const p=tsubaki.at(s,d)
    const a=Math.PI*.5-p.a
    const w=Math.min(5.172,5.481*size+.138),b=Math.min(5.381,w*.967)
    const plant=new Geometry()
    const frame=(u:number,z:number,h:number):Shape=>[p.x+Math.cos(a)*u+Math.sin(a)*z,p.y+.082+h,p.z-Math.sin(a)*u+Math.cos(a)*z]
    plant.box(frame(0,0,.126),w,.272,b,[0x64513a,195,.886],a)
    const edging:Surface=[0x86847a,195,.813]
    const top:Surface=[0xbeb7a8,196,.803]
    const bedding:Surface=[0x5b5b54,195,.879]
    for(const t of [-1,1]){
      const z=t*(b*.5-.086),x=t*(w*.5-.087)
      plant.box(frame(0,z,.132),w-.018,.281,.146,bedding,a)
      plant.box(frame(x,0,.132),.145,.281,b-.303,bedding,a)
      for(const along of [false,true]){
        const run=along?w:b-.348,n=Math.round(run/.593),step=run/n
        for(let j=0;j<n;j++){
          const u=(j+.5)*step-.5*run
          const cx=along?u:x,cz=along?z:u
          plant.box(frame(cx,cz,.137),along?step-.015:.169,.281,along?.173:step-.015,edging,a)
          plant.box(frame(cx,cz,.301),along?step-.009:.196,.049,along?.191:step-.009,top,a)
        }
      }
    }
    world.register('tsubaYard'+Math.round(s),plant,315)
    tree(world,['maple3','matsu0','maple0','maple1'][kind],...frame(0,0,.27),rng()*TAU,[size,size*1.041,size])
    const count=Math.floor(4+7*size)
    for(let j=0;j<count;j++){
      const t=TAU*((j+.371*rng())/count),angle=TAU*rng()
      const m=transform(...frame(.367*w*Math.sin(t),.357*b*Math.cos(t),.227),angle,.45+.337*rng())
      world.add('azalea'+Math.floor(rng()*4),m,173)
    }
  }
}
