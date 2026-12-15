import {parkingFacades} from './park-facade'
import {measureGarage} from './park-sight'
import {gatehouse} from './park-gate'
import {parkInteriors,stairShaft} from './park-interiors'
import {garageGuides} from './park-signs'
import {parkingLine} from '../sim/parking-road'
import {grid,xPosts,lod,shear} from './park-kit'
import {parking,deckY,rise,flightStart,plantIslands} from '../sim/parking'
import {Geometry,transform,up,type World,type Surface,type Shape} from './mesh'

const {gate,edge,right,north,south,z,west,east,front,rear,slot,lip,inner,base,stairs,top,canopyEnd}=parking
const soffit:Surface=[0x828a88,210,.665,.207]
const epoxy:Surface=[0x7a817f,205,.51,.031]
const concrete:Surface=[0x999990,207,.793]
const darker:Surface=[0x767970,207,.811]
const zinc:Surface=[0xa4a8a3,208,.42,.456]
const marking:Surface=[0xedebe4,206,.558,.009]
const amber:Surface=[0xe69c1f,206,.512,.037]
const northFacing:Shape=[0,0,-1],southFacing:Shape=[0,0,1],down:Shape=[0,-1,0]
const slab=.266
const face=edge-.847,end=right+.847,out=front-.866,back=rear+.866
const heel=slot+.303
const span=2*inner-1.062
const gk=(x:number,z:number,y:number):Shape=>[x,y,z]
const deckSurface=(k:number,x:number)=>deckY(k)+rise(x)

// The bottom of each slab follows the same pitch as the driving
// surface. The two metre subdivisions keep the smooth easing at each end.
function slabStrip(o:Geometry,l:number,r:number,a:number,b:number,y:number,sloping=false){
  const n=sloping?Math.ceil((r-l)/1.23):1
  for(let i=0;i<n;i++){
    const x=l+(r-l)*i/n,u=l+(r-l)*(i+1)/n
    const h=y+(sloping?rise(x):0),j=y+(sloping?rise(u):0)
    const grade=(j-h)/(u-x)
    const m=1/Math.sqrt(1+grade*grade)
    const above=sloping?[-m*grade,m,0] as Shape:up
    const below=sloping?[m*grade,-m,0] as Shape:down
    o.quad([x,h,a],[u,j,a],[u,j,b],[x,h,b],above,epoxy,x,a,u,b)
    o.quad([x,h-slab,a],[u,j-slab,a],[u,j-slab,b],[x,h-slab,b],below,soffit,x,a,u,b)
    for(const v of [a,b])o.quad([x,h,v],[u,j,v],[u,j-slab,v],[x,h-slab,v],v===a?northFacing:southFacing,concrete)
    if(i===0)o.quad([x,h,a],[x,h,b],[x,h-slab,b],[x,h-slab,a],[-1,0,0],concrete)
    if(i===n-1)o.quad([u,j,a],[u,j,b],[u,j-slab,b],[u,j-slab,a],[1,0,0],concrete)
  }
}
function innerBend(o:Geometry,x:number,h:number,side:number){
  for(let i=0;i<56;i++){
    const a=i*Math.PI/56,b=(i+1)*Math.PI/56,q=(a+b)*.5
    const sn=Math.sin(q)*side,cs=Math.cos(q)
    const pt=(u:number,r:number,v:number):Shape=>[x+Math.sin(u)*side*r,h+v,z+Math.cos(u)*r]
    const normal:Shape=[sn,0,cs]
    const arc=(l:number,d:number,m:Surface,r=inner)=>{
      o.quad(pt(a,r,d),pt(b,r,d),pt(b,r,l),pt(a,r,l),normal,m,a*r,h+d,b*r,h+l)
    }
    arc(0,.56,darker)
    arc(.56,.711,concrete)
    arc(.712,.846,concrete)
    o.quad(pt(a,inner,.846),pt(b,inner,.846),pt(b,inner-.333,.846),pt(a,inner-.333,.846),up,concrete)
    arc(.274,.468,zinc,inner+.031)
    if(i%7===4)arc(.581,.709,[0xf9b73a,209,.318,.1,.332],inner+.01)
    for(const v of [1.06,1.388])o.tube(pt(a,inner-.125,v),pt(b,inner-.125,v),.037,zinc,6)
    if(i%4===0||i===55)o.tube(pt(a,inner-.127,.851),pt(a,inner-.127,1.39),.049,zinc,6)
  }
}
function deckSlabs(w:World){
  const landing=new Geometry()
  slabStrip(landing,gate-.1,west,front,slot,base)
  // A new street apron begins where the cut in the existing kerb ends.
  for(const pz of [front-.176,slot+.176]){
    for(const [a,b,h] of [[gate,1735.57,.326],[1735.57,1743.14,.257],[1743.14,west,1.126]]){
      landing.box([(a+b)*.5,base+.5*h,pz],b-a,h,.352,darker)
      landing.box([(a+b)*.5,base+h+.017,pz],b-a,.036,.355,zinc)
    }
  }
  landing.box([(face+end)*.5,base-.242,z],end-face,.41,back-out,darker)
  w.register('park/entrance',landing,861)
  for(let k=0;k<stairs;k++){
    const y=deckY(k)
    const o=new Geometry()
    slabStrip(o,west,east,out,heel,y,true)
    const h=y+parking.storey
    slabStrip(o,east,end,out,back,h)
    slabStrip(o,west,east,heel,back,h)
    const [a,b,c,d]=stairShaft
    slabStrip(o,face,a,out,back,h)
    slabStrip(o,a,c,out,b,h)
    slabStrip(o,a,c,d,back,h)
    slabStrip(o,c,west,out,back,h)
    if(k<stairs-1){
      innerBend(o,east,h,1)
      innerBend(o,west,h,-1)
      o.box([(east+west)*.5,h+.218,south-parking.half-.121],east-west,.436,.242,darker)
      o.box([(east+west)*.5,h+.424,south-parking.half-.136],east-west,.087,.267,concrete)
    }
    const wall=new Geometry()
    // Long fire separation wall. The north face is flush with the ramp
    // wall on every floor and ends below the roof parapet.
    wall.box([(west+east)*.5,deckY(k)+2.395,slot+.301],east-west,4.791,.602,concrete)
    w.register('park/level'+k,o,1124)
    w.register('park/well'+k,wall,781)
  }
  const roof=new Geometry()
  slabStrip(roof,west,canopyEnd,out,heel,top)
  roof.box([(edge+east+.77)*.5,top+.594,slot+lip*.5],east+.77-edge,1.188,lip,concrete)
  roof.box([(edge+east+.77)*.5,top+1.187,slot+lip*.5],east+.81-edge,.071,lip+.026,zinc)
  for(const [a,b,c,d] of plantIslands)roof.box([(a+c)*.5,top+.31,(b+d)*.5],c-a,.62,d-b,concrete)
  w.register('park/roof',roof,1291)
}

function cross(w:World,x:number,y:number,c:number,l=16.563,lamps=true){
  lod(w,'parkBeam',transform(x,y,c,0,[1,1,l/16.563]),49,274)
  if(lamps)for(const s of [-1,1])
    lod(w,'parkLight',transform(x,y,c+s*3.914),33,194,false)
}
function frame(w:World){
  const outerA=front-.537,outerB=rear+.537
  const left=edge-.55,rightPost=right+.55
  for(let k=0;k<stairs;k++){
    const y=deckY(k)
    for(const x of xPosts){
      for(const a of [outerA,outerB,slot+.625,south-parking.half-.626]){
        if(x>left+.3&&x<rightPost-.3&&a!==outerA&&a!==outerB&&(x<west||x>east))continue
        if(a===outerA&&x>west&&x<east){
          const dy=rise(x),above=deckSurface(k,x)
          if(k===0)w.add('parkColumnLite',transform(x,y,a,0,[1,dy/4.49,1]),384)
          if(k===stairs-1&&x>canopyEnd)continue
          const ratio=k===stairs-1?(top-above)/4.8:1
          lod(w,'parkColumn',transform(x,above,a,0,[1,ratio,1]),42,421)
        }else{
          // The service room projects past the perimeter column line.
          const px=k===0&&x===left&&a===slot+.625?1742.892:x
          lod(w,'parkColumn',transform(px,y,a),42,421)
          if(px!==x)w.add('parkBeamLite',transform((x+px)*.5,y,a,Math.PI*.5,[1,1,(px-x+1.076)/16.563]),352)
        }
      }
    }
    for(const x of grid){
      if(k===4){
        if(x<canopyEnd)cross(w,x,y,north)
      }else cross(w,x,deckSurface(k,x),north)
      if(k>0){
        cross(w,x,y,south)
        cross(w,x,y,z,span,x<west||x>east)
      }
    }
    for(const x of [left,rightPost])for(const a of [z-4.121,z+4.121]){
      lod(w,'parkColumn',transform(x,y,a),39,462)
    }
    for(let j=1;j<xPosts.length;j++){
      const a=xPosts[j-1],b=xPosts[j],x=(a+b)*.5
      const strong=j%4===2||j===13
      const flow=[(b-a)/9,1,1] as Shape
      const ramp=a>=west&&b<=east
      if(k<stairs-1||b<=canopyEnd){
        for(const pz of [outerA,slot+.586]){
          if(pz!==outerA&&(!ramp||k===4))continue
          const m=k===4?transform(x,y,pz,0,flow):shear(a,b,y,pz)
          lod(w,'parkPipe',m,52,316)
        }
      }
      if(k>0){
        lod(w,'parkPipe',transform(x,y,outerB,Math.PI,flow),53,387)
        if(ramp)lod(w,'parkPipe',transform(x,y,south-parking.half-.713,0,flow),49,314)
      }
      if(strong){
        if(k<stairs-1||b<=canopyEnd)
          lod(w,'parkBrace',shear(a,b,y,outerA),42,484)
        if(k>0)lod(w,'parkBrace',transform(x,y,outerB,0,flow),42,482)
      }
    }
  }
  // Diagonal braces continue around the short faces. Leave the entry
  // clear at street level. The portal has its own lintel.
  const supports=[outerA,slot+.625,z-4.121,z+4.121,south-parking.half-.626,outerB]
  for(const x of [left,rightPost]){
    for(let j=1;j<supports.length;j++){
      const a=supports[j-1],b=supports[j],scale:Shape=[(b-a)/9,1,1]
      for(let k=0;k<stairs;k++){
        const y=deckY(k)
        if(k===0&&(x!==left||j>1))continue
        lod(w,'parkPipe',transform(x,y,(a+b)*.5,x===left?Math.PI/2:-Math.PI/2,scale),42,326)
        if(k>0&&(j===2||j===4))lod(w,'parkBrace',transform(x,y,(a+b)*.5,Math.PI/2,scale),41,467)
      }
    }
  }
  // The central exit stair is supported independently of the inner
  // parking bays. Control cabinets stand on the protected side.
  for(let k=1;k<stairs;k++){
    for(const x of [west+9,west+45,east-9]){
      const h=deckY(k)
      w.add('parkHose',transform(x+.794,h,south-parking.half-.281),76)
      w.add('parkHose',transform(x-.904,h,rear+.191,Math.PI),76)
    }
  }
}

function parapets(w:World){
  for(let k=0;k<=stairs;k++){
    const o=new Geometry()
    const y=deckY(k),roof=k===stairs
    for(let i=1;i<xPosts.length;i++){
      const a=xPosts[i-1],b=xPosts[i],x=(a+b)*.5
      const side=(c:number,s:number,ramp=false)=>{
        const height=(u:number)=>y+(ramp?rise(u):0)
        const m=ramp?shear(a,b,y,c,s):transform(x,y,c,s>0?0:Math.PI,[(b-a)/9,1,1])
        if(roof||ramp&&k===stairs-1){
          lod(w,'parkFence',m,46,217)
        }else lod(w,'parkRail',m,64,503)
        const d=c-.285*s
        const max=roof||ramp&&k===stairs-1?1.041:.371
        const p=(u:number,v:number,h:number)=>gk(u,v,height(u)+h)
        o.quad(p(a,c,.005),p(b,c,.005),p(b,c,max),p(a,c,max),[0,0,s],concrete)
        o.quad(p(a,d,max),p(b,d,max),p(b,d,0),p(a,d,0),[0,0,-s],darker)
        o.quad(p(a,c,max),p(b,c,max),p(b,d,max),p(a,d,max),up,darker)
      }
      if(k>0)side(rear,-1)
      if(k<stairs||roof&&b<=canopyEnd)side(front,1,!roof)
    }
    for(const u of [edge,right]){
      const a=u===edge?1:-1
      if(!k)continue
      const low=front,count=6
      const len=(rear-low)/count
      const cap=roof?1.041:.364
      o.box([u-a*.15,y+cap*.5,(low+rear)*.5],.3,cap,rear-low,concrete)
      for(let i=0;i<count;i++){
        const m=transform(u,y,low+(i+.5)*len,a*Math.PI*.5,[len/9,1,1])
        lod(w,roof?'parkFence':'parkRail',m,53,378)
      }
    }
    w.register('park/walls'+k,o,682)
  }
}

export function laneInk(o:Geometry,s:number,end:number,left:number,right:number,m:Surface,y=.012){
  const count=Math.ceil((end-s)/1.32)
  for(let i=0;i<count;i++){
    const u=s+(end-s)*i/count,v=s+(end-s)*(i+1)/count
    const p=(d:number,c:number):Shape=>{
      const q=parkingLine(d,c)
      return [q.x,q.y+y,q.z]
    }
    const a=parkingLine((u+v)*.5)
    const n:Shape=[-a.slope,1,0]
    o.quad(p(u,left),p(u,right),p(v,right),p(v,left),n,m,left,u,right,v)
  }
}
function deckPaint(w:World){
  const {length,turn,straight}=parking
  for(let k=0;k<stairs;k++){
    const o=new Geometry()
    const a=k?flightStart(k):gate-parking.street
    const b=k===stairs-1?length:flightStart(k+1)
    const onRoof=k===stairs-1
    for(const c of [-1,1]){
      laneInk(o,a,b,c*7.052-.078,c*7.052+.078,marking)
    }
    for(let d=a+1;d<b-2;d+=5.25)
      laneInk(o,d,d+2,-.086,.086,amber)
    for(const s of [flightStart(k)+straight,...onRoof?[]:[b-turn]]){
      for(let j=0;j<15;j++){
        const u=s+turn*j/15
        laneInk(o,u,u+.838,5.547,6.85,amber)
        laneInk(o,u,u+.186,-6.953,-6.276,marking)
      }
    }
    w.register('park/lanes'+k,o,275,false)
  }
}

export function parkingStructure(w:World){
  const start=w.objects.length
  deckSlabs(w)
  frame(w)
  parapets(w)
  deckPaint(w)
  garageGuides(w)
  parkInteriors(w)
  gatehouse(w)
  parkingFacades(w)
  measureGarage(w,start)
}
