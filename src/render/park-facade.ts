import {deckY,parking,rise} from '../sim/parking'
import {fleet} from '../sim/traffic'
import {paintRGB} from './camera'
import {lod,shear,xPosts} from './park-kit'
import {picture,signCase} from './park-signs'
import {Geometry,transform,white,type World,type Surface,type Shape} from './mesh'

const {base,edge,west,east,right,z,front,rear,slot,stairs,canopyEnd,top}=parking
const a=front-.946,b=rear+.946,c=edge-.929,d=right+.929
const halfPi=Math.PI*.5
const whitewash:Surface=[0xd3d3ca,208,.454,.183]
const metal:Surface=[0xa4b1ad,208,.423,.465]
const gray:Surface=[0x838e88,207,.736,.033]
const ground:Surface=[0x686d6b,207,.806]
const dark:Surface=[0x40494b,208,.472,.233]
const yellow:Surface=[0xf3b636,206,.514,.124]
const teal:Surface=[0x207366,208,.401,.372]
const blade:Surface=[0x1f4047,208,.44,.196]
const light:Surface=[0xe9ede5,209,.192,.095,1.889]
const amber:Surface=[0xffb973,209,.262,.143,.881]

function cornice(w:World) {
  const o=new Geometry()
  for(let i=0;i<xPosts.length-1;i++){
    const l=xPosts[i],r=xPosts[i+1],x=(l+r)/2
    const scale:Shape=[(r-l)/9,1,1]
    for(let k=0;k<=stairs;k++){
      const y=deckY(k)
      if(k<stairs&&(l>=west||k>0))lod(w,'parkEdge',shear(l,r,y,a,-1),39,843)
      if(k===stairs&&r<=canopyEnd)lod(w,'parkEdge',transform(x,y,a,Math.PI,scale),39,843)
      if(k>0)lod(w,'parkEdge',transform(x,y,b,0,scale),39,843)
    }
    // The last canopy ends over the ramp. Cap its exposed end grain.
    if(r===canopyEnd)lod(w,'parkEdge',transform(r+.048,top,(a+slot)*.5,halfPi,[(slot-a)/9,1,1]),45,691)
  }
  for(const side of [-1,1]){
    const x=side<0?c:d
    for(let i=0;i<6;i++){
      const span=(b-a)/6
      const r=a+(i+.5)*span
      for(let k=1;k<=stairs;k++){
        if(side<0&&i===0&&k===1)continue
        lod(w,'parkEdge',transform(x,deckY(k),r,side*halfPi,[span/9,1,1]),41,842)
      }
    }
  }
  // Horizontal panels meet under vertically folded metal corner covers.
  for(const x of [c,d])for(const pz of [a,b]){
    o.box([x,base+12.343,pz],.584,25.174,.544,whitewash)
    o.box([x+(x===c?-1:1)*.29,base+12.242,pz],.104,24.49,.294,teal)
    for(let k=1;k<=stairs;k++)o.box([x,deckY(k)-.032,pz],.61,.321,.617,blade)
  }
  w.register('park/corners',o,923)
  // Fins at the braced bays form a continuous sun shield. Use full height
  // only where there is a slab behind their upper fixing.
  for(let k=1;k<=stairs-1;k++){
    const y=deckY(k)
    for(const x of [1752,1770,1788,1815,1824,1851,1869]){
      lod(w,'parkScreen',transform(x,y,b+.391),56,642)
      const cut=rise(x)
      const dy=x<canopyEnd?0:cut
      if(k===stairs-1&&x>=canopyEnd&&cut<4.795)continue
      const h=x>=east?0:dy
      lod(w,'parkScreen',transform(x,y+h,a-.391,Math.PI),57,639)
    }
    for(const pz of [a+2.882,slot-.111,z+4.121,rear-7.988]){
      lod(w,'parkScreen',transform(d+.379,y,pz,halfPi),55,611)
      if(pz>slot||k>1)lod(w,'parkScreen',transform(c-.379,y,pz,-halfPi),52,612)
    }
  }
}

function underRamp(w:World){
  const o=new Geometry()
  const m=a+.127
  for(let i=0;i<9;i++){
    const l=west+9*i,r=l+9,x=l+4.5
    const h=base+rise(l),end=base+rise(r)
    const p=(u:number,v:number):Shape=>[u,v,m]
    o.quad(p(l,base-.053),p(r,base-.053),p(r,end-.217),p(l,h-.217),[0,0,-1],gray,l,base,r,h)
    if(h-base>.271)o.box([l,(base+h-.08)*.5,a+.03],.339,h-base-.08,.312,gray)
    if(i>2){
      const height=Math.min(2.211,h-base-.811)
      lod(w,'parkVent',transform(x,base+.219,a+.043,Math.PI,[.912,height,1]),44,348)
    }
    if(i>3){
      o.box([x,base+.058,a-.099],8.516,.171,.557,ground)
      o.box([l+.684,base+.517,a-.138],.186,1.09,.174,dark)
      o.box([l+.684,base+.884,a-.138],.209,.098,.192,yellow)
    }
  }
  const end=1742.467
  o.box([(west+end)*.5,base+2.204,slot+.691],west-end,4.465,1.211,gray)
  for(let i=0;i<3;i++){
    const x=1747.408+i*9
    o.box([x,base+2.428,slot+.043],8.837,3.727,.081,whitewash)
    o.box([x,base+1.304,slot+.008],8.828,.183,.053,teal)
    const inside=i===2
    if(!inside){
      lod(w,'parkVent',transform(x,base+2.416,slot+.008,Math.PI,[.931,1,1]),41,219)
    }else{
      signCase(o,25,x,base+2.599,slot-.082,5.329,1.421,Math.PI,.323)
      for(const s of [-1,1])signCase(o,8,x+s*3.343,base+2.572,slot-.074,1.011,1.04,Math.PI,.442)
    }
  }
  w.register('park/rampFoot',o,731)
}

function repair(w:World){
  const mid=515.707,span=8.172
  const doorX=c-.286
  const pos=(u:number,h:number,v:number,yaw=0)=>transform(doorX-v,base+h,mid+u,yaw-halfPi)
  lod(w,'parkService',transform(doorX,base,mid,-halfPi,[span/9,1,1]),79,579)
  w.add('parkHoist',pos(0,.077,-3.697),114)
  w.add('bay_benchTools',pos(-.036,.078,-6.932),62)
  w.add('bay_parts',pos(-3.42,.078,-4.279,halfPi),48)
  w.add('bay_compressor',pos(3.307,.079,-5.823),76)
  // The service car is supported by the four lift pads under the sills.
  const spec=fleet[4],body=pos(0,.913,-3.694)
  w.add(spec.id,body,174,paintRGB('#983127'),[5,0,0,-1])
  for(const s of [-1,1])for(const h of [-1,1]){
    const wheel=transform(s*spec.track*.5,spec.radius-.009,h*spec.wheelbase*.5,s<0?Math.PI:0,[1,spec.radius,spec.radius])
    w.add('fleet_wheel',wheel.premultiply(body),158,white,[40,0,0,0])
  }
  w.add('localInspector',pos(1.467,.064,-2.368,-halfPi),82,white,[12,2.622,1.41,2])
  for(const u of [-2.181,2.22]){
    w.light([doorX+3.231,base+3.871,mid+u],[.839,.887,.977],7.278,true)
  }
  w.light([doorX-.371,base+3.261,mid],[.657,.785,1],8.013,true)
}

function cladding(w:World){
  const o=new Geometry()
  const south=['Door','Duct','Shutter','Shutter','Duct','Door','Duct','Shutter','Shutter','Duct','Duct','Door','Duct','Shutter','Door']
  const west=['Door','Duct','Service','Shutter','Door']
  const east=['Duct','Shutter','Door','Duct','Shutter','Duct']
  const wall=(type:string,x:number,pz:number,size:number,yaw:number)=>{
    lod(w,'park'+type,transform(x,base,pz,yaw,[size/9,1,1]),60,592)
    if(type==='Duct')return
    const s=Math.sin(yaw),t=Math.cos(yaw)
    w.light([x+s*.639,base+3.618,pz+t*.639],type==='Door'?[.814,.656,.42]:[.629,.79,.803],6.539,true)
  }
  for(let j=0;j<south.length;j++){
    const u=xPosts[j],v=xPosts[j+1],x=(u+v)*.5
    wall(south[j],x,b+.243,v-u,0)
    if(u>=parking.east)wall(['Door','Duct','Shutter'][j-12],x,a-.258,v-u,Math.PI)
    if(j%5===1){
      const sign=deckY(2)+1.707
      signCase(o,25,x+4.283,sign,b+.679,9.623,2.481,0,.44)
      for(const s of [-1,1])o.box([x+4.283+s*3.044,sign,b+.578],.128,5.024,.104,metal)
    }
  }
  const gaps=[498.347,z-4.121,z+4.121,519.793,528.136,b]
  for(let i=0;i<5;i++){
    if(i===2){repair(w);continue}
    wall(west[i],c-.288,(gaps[i]+gaps[i+1])*.5,gaps[i+1]-gaps[i],-halfPi)
  }
  for(let j=0;j<east.length;j++){
    const span=(b-a)/east.length
    wall(east[j],d+.251,a+span*(j+.5),span,halfPi)
  }
  o.box([(c+d)*.5,base-.299,b+4.397],d-c+.681,.673,9.416,ground)
  o.box([d+4.092,base-.202,z],8.721,.504,b-a+.164,ground)
  o.box([c-2.013,base-.244,(slot+b)*.5],5.266,.558,b-slot-.037,ground)
  o.box([c-4.592,base+.011,(slot+b)*.5],.168,.109,b-slot-.062,whitewash)
  o.box([d+8.409,base+.061,z],.234,.184,b-a,gray)
  for(let i=0;i<7;i++){
    const x=c+5.718+i*20.291
    for(let j=0;j<4;j++)o.box([x+1.077*j,base+.055,b+3.522],.381,.022,4.673,yellow,-.488)
    for(const s of [-1,1]){
      const u=x+1.613+s*3.59
      o.tube([u,base+.048,b+1.864],[u,base+1.046,b+1.864],.108,dark,8)
      for(const h of [.472,.792])o.tube([u,base+h,b+1.864],[u,base+h+.139,b+1.864],.111,yellow,8)
      o.box([u,base+1.066,b+1.864],.158,.057,.156,amber)
    }
  }
  for(let j=0;j<2;j++){
    const pz=505.038+j*4.531
    const x=c-1.252
    for(const s of [-1,1])o.box([x,base+2.764,pz+s*1.694],.173,4.221,.194,metal)
    o.box([x,base+2.38,pz],.153,3.791,3.557,blade)
    picture(o,26+j,x-.087,base+2.534,pz,3.29,2.391,-halfPi,.234)
    picture(o,25,x-.087,base+.953,pz,2.691,.558,-halfPi,.363)
    o.box([x,base+4.221,pz],.626,.21,3.715,teal)
    o.box([x-.244,base+4.103,pz],.111,.032,3.483,light)
  }
  w.register('park/street',o,815)
}

export function parkingFacades(w:World){
  cornice(w)
  underRamp(w)
  cladding(w)
  roof(w)
}

function roof(w:World){
  const o=new Geometry(),details=new Geometry()
  const mark:Surface=[0xd3d2bb,206,.684,.021]
  const darkSlot:Surface=[0x303837,207,.756,.021]
  const glow:Surface=[0xff4f15,209,.211,.103,2.45]
  const nameX=1765.518,nameZ=486.971,lift=3.313
  lod(w,'parkName',transform(nameX,top+lift,nameZ),163,1849)
  for(let i=-3;i<=3;i++){
    const u=nameX+i*4.39
    o.box([u,top+lift-.161,nameZ],.786,.353,5.74,dark)
    for(const s of [-1,1]){
      const z=nameZ+2.461*s
      o.box([u,top+.143,z],.947,.294,.853,gray)
      o.box([u,top+lift*.5,z],.357,lift,.334,metal)
      for(const h of [.359,lift-.393])o.box([u,top+h,z],.526,.139,.453,blade)
      if(i!==3){
        o.tube([u,top+.524,z],[u+4.39,top+lift-.382,z],.077,dark,6)
        o.tube([u,top+lift-.382,z+.096],[u+4.39,top+.524,z+.096],.072,dark,6)
      }
    }
    if(i!==3)o.box([u+2.195,top+lift-.286,nameZ],4.424,.581,.566,gray)
  }
  for(const x of [1755,1767,1773.32]){
    w.light([x,top+lift+4.762,nameZ+2.394],[.302,.636,.681],12.418)
    w.light([x,top+lift+4.573,nameZ-1.862],[.224,.453,.599],10.173)
  }
  const mast=(x:number,y:number,pz:number,yaw:number)=>{
    lod(w,'parkMast',transform(x,y,pz,yaw),79,733)
    w.light([x+Math.sin(yaw)*2.061,y+5.712,pz+Math.cos(yaw)*2.061],[1.251,1.062,.816],17.883,true)
  }
  for(const x of [1746.5,1779,1811.5,1844,1876.5]){
    mast(x,x<=canopyEnd||x>=east?top:deckY(4)+rise(x),front-.519,0)
    mast(x,top,rear+.524,Math.PI)
  }
  for(const x of [edge,right])mast(x+(x===edge?-.538:.535),top,z,x===edge?halfPi:-halfPi)
  // Flush intercept drains sit on the dry side of the crash rail. Each
  // opening has a steel surround and a separate dark well below the slots.
  const drain=(x:number,pz:number,yaw:number)=>{
    o.box([x,top+.009,pz],.912,.013,.53,darkSlot,yaw)
    const sx=Math.cos(yaw),sz=Math.sin(yaw)
    for(let i=-9;i<=9;i++){
      details.box([x+.046*i*sx,top+.018,pz-.046*i*sz],.021,.014,.486,metal,yaw)
    }
    for(const s of [-1,1]){
      details.box([x+sz*.241*s,top+.023,pz+sx*.241*s],.951,.018,.047,metal,yaw)
      details.box([x+sx*.456*s,top+.023,pz-sz*.456*s],.046,.018,.514,metal,yaw)
    }
  }
  for(let j=0;j<8;j++){
    const x=1757.5+j*16.42
    drain(x,rear-.416,0)
    if(x>1774&&x<1850)drain(x,slot+1.137,0)
  }
  for(let i=0;i<5;i++)drain(right-.434,485.517+10.822*i,halfPi)
  // Yellow keep-clear areas end well short of the return lane.
  for(const [x0,x1,pz] of [[1742.117,1760.323,505.536],[1765.461,1769.263,505.536],[1742.422,1749.161,524.067]]){
    const dir=pz>520?-1:1
    o.box([(x0+x1)*.5,top+.018,pz],x1-x0,.011,.121,yellow)
    for(let x=x0+.743;x<x1-.411;x+=1.267)
      o.box([x,top+.022,pz-dir*.686],.149,.012,1.493,yellow,-dir*.639)
  }
  for(let j=0;j<14;j++){
    const x=1772.781+5.666*j,v=slot+.642
    o.box([x,top+.571,v],1.212,.169,.017,mark)
    o.box([x,top+.578,v+.027],.38,.111,.043,yellow)
    if(j%2===0){
      o.box([x,top+1.277,slot+.395],.194,.138,.216,blade)
      o.box([x,top+1.374,slot+.398],.162,.073,.186,glow)
    }
  }
  // Two exit arrows face the practice area and point back to the ramp.
  for(const x of [1793.5,1838.5]){
    for(const s of [-1,1])o.box([x+s*.951,top+1.806,slot+.385],.094,1.238,.073,metal)
    signCase(o,23,x-.474,top+2.112,slot+.391,1.851,.894,0,.374)
    signCase(o,36,x+.971,top+2.112,slot+.391,.864,.894,0,.498)
  }
  w.register('park/lid',o,466)
  w.register('park/drain',details,61,false)
}
