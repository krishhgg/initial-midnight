import {random} from '../sim/math'
import {fleet} from '../sim/traffic'
import {parking,deckY,plantIslands} from '../sim/parking'
import {paintRGB} from './camera'
import {Geometry,transform,white,type Shape,type Surface,type World} from './mesh'
import {lod} from './park-kit'
import {picture,signCase} from './park-signs'

const {west,z,slot,south,half,stairs,top}=parking
const stepX=1765.5,stepZ=501.246
export const stairShaft=[stepX-3.533,stepZ-1.801,stepX+3.533,stepZ+1.801]
const cream:Surface=[0xe1dfce,206,.556]
const curb:Surface=[0x858880,207,.762]
const asphalt:Surface=[0x161b1c,207,.781]
const zinc:Surface=[0x929c9c,208,.456,.437]
const blue:Surface=[0x286788,206,.613]
const whiteLamp:Surface=[0xecefe5,209,.274,.113,2.58]
const shell:Surface=[0xcdcdbd,208,.484,.156]
const yellow:Surface=[0xefa727,208,.527,.093]
const rubber:Surface=[0x292c2a,208,.637,.113]
const lens:Surface=[0xfebe4e,209,.269,.116,.528]
const paints=['#c9c7c0','#243642','#536366','#eeeeeb','#b0b3ac','#dad7c2','#426688','#2a2628','#e6e4dc','#4c3242','#892b17','#22252a']

function parked(w:World,o:Geometry,x:number,y:number,z:number,a:number,rng:()=>number){
  const pool=[0,0,0,1,3,3,3,3,4,4,5,5,6]
  const spec=fleet[pool[Math.floor(rng()*pool.length)]]
  const pose=transform(x,y+.004,z,a)
  w.add(spec.id,pose,143,paintRGB(paints[Math.floor(rng()*paints.length)]),[5,0,0,-1])
  for(const s of [-1,1])for(const end of [-1,1]){
    const m=transform(s*spec.track*.5,spec.radius-.005,end*spec.wheelbase*.5,s<0?Math.PI:0,[1,spec.radius,spec.radius])
    w.add('fleet_wheel',m.premultiply(pose),123,white,[40,0,0,0])
  }
  o.box([x,y+.014,z],spec.width*.961,.012,spec.length*.937,asphalt,a)
}

function paintBay(o:Geometry,x:number,y:number,pz:number,side:number,id:number,special:boolean){
  const py=y+.011
  const front=pz-side*2.47
  for(const s of [-1,1]){
    o.box([x+s*1.306,py,pz],.083,.01,5.22,cream)
    o.box([x+s*1.116,py,front],.44,.011,.128,cream)
    const ax=x+s*.725,az=pz+side*1.913
    o.box([ax,py+.071,az],.719,.136,.199,curb)
    o.box([ax,py+.139,az],.702,.014,.151,yellow)
  }
  o.box([x,py,pz+side*2.567],2.532,.008,.083,cream)
  if(special)o.box([x,py-.011,pz],2.679,.019,5.311,blue)
  const [u,v,r,b]=special?[384,784,128,128]:[id%16*64,912,64,112]
  const d=special?.556:.281
  const h=special?.584:.437
  const p=(i:number,k:number):Shape=>[x-i*side*d,py+.007,front+.554*side+k*h*side]
  o.quad(p(-1,1),p(1,1),p(1,-1),p(-1,-1),[0,1,0],[0xffffff,211,.681],(u+3)/1024,(v+3)/1024,(u+r-3)/1024,(v+b-3)/1024)
}

function bays(w:World,o:Geometry,k:number){
  const y=deckY(k),rng=random(29532+k*469)
  for(const side of [-1,1]){
    const pz=side===1?south-half-3.319:slot+4.119
    // The middle bay is a pedestrian crossing and the adjacent pair are
    // accessible stalls. Leave a clear strip at each of the column bases.
    let serial=0
    for(let j=0;j<9;j++){
      const mid=west+9*j+4.5
      const u=side===1?pz+2.132:pz-2.126
      if(j===4){
        for(let i=-3;i<=3;i++){
          o.box([mid+.629*i,y+.014,pz],.296,.012,6.16,cream)
        }
        for(const a of [-1,1]){
          const x=mid+2.926*a
          o.box([x,y+.64,u],.14,1.292,.14,zinc)
          signCase(o,34,x,y+1.412,u,.414,.433,side>0?Math.PI:0,.16)
        }
        continue
      }
      for(const a of [-1,0,1]){
        const x=mid+a*2.766
        const access=j===5&&a===-1
        paintBay(o,x,y,pz,side,serial++,access)
        const probability=[0,.674,.578,.582,.311][k]
        if(access||rng()>probability)continue
        const yaw=(rng()<.131?Math.PI:0)+(side<0?Math.PI:0)+.047*(rng()-.5)
        parked(w,o,x+(rng()-.5)*.137,y,pz-(.049+.13*rng())*side,yaw,rng)
      }
      if(j%2===1){
        const x=mid,sz=pz-side*2.917
        o.box([x,y+4.084,sz],5.875,.12,.371,zinc)
        for(const a of [-1,1]){
          o.tube([x+1.557*a,y+4.101,sz],[x+1.557*a,y+4.562,sz],.023,zinc,6)
          o.box([x+1.434*a,y+4.004,sz],2.166,.074,.19,whiteLamp)
        }
      }
    }
    o.box([west+40.5,y+.016,pz-side*3.238],80.76,.011,.14,cream)
  }
  for(let i=-4;i<=4;i++){
    o.box([1810.5,y+.015,z+.823*i],4.681,.013,.397,cream)
  }
  for(const x of [1770,1797,1824,1851]){
    for(const a of [-1,1]){
      const pz=z+2.606*a
      const h=y+3.468
      signCase(o,18,x,h,pz,1.901,.599,a*Math.PI*.5,.227)
      for(const d of [-1,1])o.box([x,y+3.946,pz+d*.747],.031,.671,.039,zinc)
    }
  }
}

function floorRooms(w:World,k:number){
  const y=deckY(k),o=new Geometry()
  lod(w,'parkSteps',transform(stepX,y,stepZ),69,243)
  const [l,a,r,b]=stairShaft
  for(const pz of [a,b]){
    for(let i=0;i<6;i++){
      const x=l+.12+(r-l-.24)*i/5
      o.box([x,y+.58,pz],.061,1.137,.064,zinc)
      if(i%5===0)o.box([x,y+.347,pz],.123,.659,.113,yellow)
    }
    for(const v of [.443,.798,1.148])o.tube([l+.036,y+v,pz],[r-.036,y+v,pz],.033,zinc,6)
  }
  o.box([stepX,y+.056,b+.235],7.546,.108,.286,rubber)
  signCase(o,12,stepX+.053,y+2.393,b+.091,1.071,1.108,0,.53)
  o.box([stepX+.053,y+3.744,b+.091],.072,1.889,.028,zinc)
  // The elevator and local stair discharge into the central aisle.
  lod(w,'parkLift',transform(1854.908,y,507.603,-Math.PI*.5),71,277)
  for(const s of [-1,1])
    w.add('parkDisplay',transform(1851.721,y+2.864,507.603+1.172*s,-Math.PI*.5),39,white,[65,s,0,0],false)
  if(k>0){
    signCase(o,k+25,1858.121,y+1.982,509.037,4.044,2.466,Math.PI*.5,.419)
    signCase(o,k,1858.119,y+1.982,505.457,2.544,2.46,Math.PI*.5,.331)
  }
  lod(w,'parkCash',transform(1851.129,y,510.866,-Math.PI*.5),41,137)
  w.add('drink',transform(1849.344,y,502.739,-Math.PI*.5),91)
  w.add('drink',transform(1849.324,y,504.163,-Math.PI*.5),91)
  for(const px of [1847.81,1772.012]){
    o.box([px,y+.043,z],1.488,.086,7.249,curb)
    for(const d of [-1,1]){
      const sz=z+d*3.418
      o.box([px,y+.516,sz],.186,1.027,.182,rubber)
      for(let j=0;j<3;j++)o.box([px,y+.27+j*.273,sz],.192,.138,.188,yellow)
    }
  }
  if(k>0){
    bays(w,o,k)
    // Landing beneath the flight and a small store with public toilets.
    o.box([1764.048,y+2.253,510.139],7.892,4.501,6.177,shell)
    o.box([1764.049,y+.18,513.198],8.057,.341,.221,curb)
    o.box([1764.074,y+3.044,513.194],8.038,.638,.158,blue)
    for(const s of [-1,1]){
      const x=1764.071+1.819*s
      o.box([x,y+1.186,513.371],1.817,2.365,.267,rubber)
      o.box([x,y+1.175,513.496],1.655,2.302,.086,zinc)
      o.box([x-.643*s,y+1.065,513.559],.035,.314,.069,shell)
      signCase(o,s>0?13:32,x,y+2.971,513.301,.593,.601,0,.439)
    }
    w.add('parkHose',transform(1764.088,y,513.462),76)
    picture(o,k+25,1760.078,y+2.174,510.317,4.186,2.911,-Math.PI*.5,.263)
    picture(o,k,1768.012,y+2.352,510.137,2.438,2.512,Math.PI*.5,.382)
  }
  w.register('park/rooms'+k,o,319)
}

function plant(w:World){
  const o=new Geometry()
  const [l,a,r,b]=plantIslands[0]
  const y=top
  const roof:Surface=[0x505856,208,.642,.24]
  const grate:Surface=[0x404443,208,.517,.152]
  // Enclose only the stairhead and ductwork. The end of the lane
  // opposite the access door remains part of the open drifting area.
  o.box([(l+r)*.5,y+2.116,b-.558],r-l-.65,4.112,.174,shell)
  o.box([(l+r)*.5,y+2.116,a+.461],r-l-.65,4.112,.176,curb)
  for(const px of [l+.416,r-.416])o.box([px,y+2.103,(a+b)*.5],.193,4.064,b-a-.876,shell)
  o.box([(l+r)*.5,y+4.201,(a+b)*.5],r-l-.436,.293,b-a-.32,roof)
  o.box([(l+r)*.5,y+4.39,(a+b)*.5],r-l-.168,.097,b-a-.138,zinc)
  for(let i=0;i<9;i++){
    const x=l+1.728+i*3.052
    o.box([x,y+2.206,b-.433],.056,4.12,.063,zinc)
    o.box([x,y+4.433,(a+b)*.5],.082,.087,b-a-.129,zinc)
  }
  for(let k=0;k<2;k++){
    const x=1757.18+2.094*k
    o.box([x,y+2.33,b-.429],1.551,2.833,.184,grate)
    for(let j=0;j<16;j++)o.box([x,y+1.07+j*.164,b-.315],1.44,.061,.124,zinc)
  }
  // Service-side window and downpipe on the end facing the final bend.
  const endZ=(a+b)*.5
  signCase(o,25,r-.247,y+3.184,endZ,5.173,1.117,Math.PI*.5,.316)
  for(const q of [-1,1]){
    const pz=endZ+1.171*q
    o.box([r-.266,y+1.778,pz],.167,1.211,2.303,grate)
    for(let j=0;j<3;j++)o.box([r-.164,y+1.778,pz+.736*(j-1)],.047,1.113,.683,[0x557477,16,.214,.349,.121])
    o.box([r-.12,y+1.143,pz],.179,.103,2.356,zinc)
    o.tube([r-.147,y+.214,endZ+q*3.241],[r-.147,y+4.296,endZ+q*3.241],.081,zinc,10)
    for(const h of [.74,2.597,4.082])
      o.box([r-.203,y+h,endZ+q*3.241],.367,.111,.243,grate)
  }
  const doorX=1762.683
  o.box([doorX,y+1.842,b-.389],1.977,2.491,.146,rubber)
  for(const q of [-1,1]){
    o.box([doorX+.458*q,y+1.827,b-.283],.906,2.337,.097,blue)
    o.box([doorX+.459*q,y+2.248,b-.212],.392,.625,.071,grate)
    o.box([doorX+.164*q,y+1.661,b-.201],.051,.592,.144,zinc)
  }
  signCase(o,32,doorX,y+3.454,b-.221,1.034,.434,0,.654)
  o.box([doorX,y+3.81,b+.151],3.671,.147,1.687,zinc)
  o.box([doorX,y+3.718,b+.657],1.577,.041,.143,whiteLamp)
  for(let j=0;j<3;j++){
    const h=y+.096+j*.206
    o.box([doorX,h,b+.688-.294*j],2.617,.203,1.561-.464*j,curb)
    o.box([doorX,h+.099,b+1.419-.526*j],2.629,.021,.072,j?zinc:yellow)
  }
  for(const side of [-1,1]){
    const x=doorX+side*1.209
    o.tube([x,y+.181,b+1.309],[x,y+1.122,b+1.309],.034,zinc,8)
    o.tube([x,y+.472,b+.287],[x,y+1.548,b+.287],.034,zinc,8)
    o.tube([x,y+1.103,b+1.368],[x,y+1.548,b+.289],.044,zinc,8)
    o.tube([x,y+1.548,b+.289],[x,y+1.548,b-.261],.044,zinc,8)
  }
  w.light([doorX,y+3.612,b+.743],[.88,.891,.751],5.611,true)
  const [u,c,v,d]=plantIslands[2]
  for(let i=0;i<2;i++)for(let j=0;j<3;j++){
    const x=u+1.913+i*3.375,pz=c+1.672+j*3.392
    lod(w,'parkFans',transform(x,y+.631,pz,Math.PI*.5),91,391)
    w.add('parkRotor',transform(x,y+.631,pz),91,white,[64,i*1.1+j*2.903,5.39+j*.342+i*.68,0],false)
    if(!i){
      o.tube([x,y+1.433,pz+.791],[x+4.396,y+1.433,pz+.791],.119,zinc,8)
    }
  }
  const px=v-.132
  for(const h of [.716,2.086,2.831])o.box([px,y+h,(c+d)*.5],.084,.066,d-c-.121,zinc)
  for(let j=0;j<=6;j++)o.box([px,y+1.771,c+.074+(d-c-.148)*j/6],.072,2.489,.066,zinc)
  o.box([px,y+1.771,(c+d)*.5],.032,2.15,d-c-.157,[0x9b9d96,213,.528,.412])
  for(const [x,pz] of [[r,b],[v,c],[v,d]]){
    for(const h of [.157,.423])o.box([x,y+h,pz],.479,.126,.503,yellow)
    o.box([x,y+.656,pz],.481,.084,.518,lens)
  }
  w.register('park/services',o,817)
}

export function parkInteriors(w:World){
  for(let k=0;k<stairs;k++)floorRooms(w,k)
  plant(w)
}
