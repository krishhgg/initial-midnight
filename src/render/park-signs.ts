import {Geometry,type Shape,type Surface,type World} from './mesh'
import {lotTile} from './parking-art'
import {parking,deckY,rise,flightStart} from '../sim/parking'
import {parkingLine} from '../sim/parking-road'

const {north,south,z,west,east,edge,right,front,rear,slot,stairs,top,straight}=parking
const casing:Surface=[0x243038,208,.364,.581]
const silver:Surface=[0xb7b9b2,208,.397,.468]
const resin:Surface=[0xe8e5d5,206,.483,.054]
const shutter:Surface=[0x253236,208,.512,.431]
const mica:Surface=[0xf6f3e5,209,.239,.128,.531]
const code=[0xe9a931,0x179483,0xb24462,0x356ba2,0xd46129,0x416579]
const dark:Surface=[0x3e4649,208,.497,.192]
const red:Surface=[0xf34e13,209,.31,.069,1.73]
const yellow:Surface=[0xffc543,209,.37,.068,1.14]
const level=(i:number):Surface=>[code[i],208,.497,.163]
const halfPi=Math.PI*.5

// A panel faces local +Z, with its centre at (x,y,z). The tilt of
// the road under a hanging sign does not rotate the lettering.
export function picture(o:Geometry,id:number,x:number,y:number,pz:number,w:number,h:number,a:number,glow=0){
  const c=Math.cos(a),s=Math.sin(a)
  const pt=(i:number,j:number):Shape=>[x+i*c*w*.5,y+j*h*.5,pz-i*s*w*.5]
  const [u,v,b,d]=lotTile(id)
  o.quad(pt(-1,1),pt(1,1),pt(1,-1),pt(-1,-1),[s,0,c],
    [0xffffff,glow>0?212:211,.344,.085,Math.abs(glow)],(u+2.7)/1024,(v+2.7)/1024,(u+b-2.7)/1024,(v+d-2.7)/1024)
}
export function signCase(o:Geometry,id:number,x:number,y:number,pz:number,w:number,h:number,a:number,glow=.514){
  o.box([x,y,pz],w+.1,h+.091,.127,casing,a)
  picture(o,id,x+Math.sin(a)*.066,y,pz+Math.cos(a)*.066,w,h,a,glow)
}
function suspended(o:Geometry,k:number,x:number,h:number,center:number,s:number,lane:number,id:number){
  const y=h+3.444,a=s*halfPi
  const pz=center+lane
  // Two threaded hangers, a glazed return face and a contrasting floor
  // tile that can still be read from the opposite side of the lane.
  o.box([x,y,pz],.217,.822,3.413,casing)
  for(const t of [-1,1]){
    const d=pz+t*1.124
    o.tube([x,y+.41,d],[x,h+4.29,d],.024,silver,6)
    o.box([x,y+.467,d],.176,.111,.204,silver)
  }
  picture(o,k,x+s*.112,y,pz+s*1.263,.741,.744,a,.399)
  picture(o,id,x+s*.112,y,pz-s*.393,2.487,.744,a,.506)
  for(const d of [-1,1])o.box([x-s*.115,y,pz+d*.863],.021,.803,.043,silver)
  o.box([x+s*.092,y-.415,pz],.02,.021,3.16,mica)
}
function slopeWall(o:Geometry,k:number){
  const darkline:Surface=[0x373f42,208,.563,.256]
  const pz=slot-.011
  const y=deckY(k)
  for(let i=0;i<54;i++){
    const x=west+1.5*i
    const v=(u:number,h:number):Shape=>[u,y+rise(u)+h,pz]
    const band=(a:number,b:number,m:Surface)=>o.quad(v(x,a),v(x,b),v(x+1.5,b),v(x+1.5,a),[0,0,-1],m)
    band(.034,.428,darkline);band(.429,.532,silver)
    band(.617,.686,level(k))
    band(.932,1.518,level(k))
    band(1.527,1.581,resin)
    if(i%6===0){
      const d=y+rise(x+.076)
      o.box([x+.081,d+1.216,pz-.039],.157,.122,.071,casing)
      o.box([x+.081,d+1.216,pz-.082],.123,.087,.026,yellow)
    }
  }
  for(const x of [west+7.92,west+35.382,east-8.421]){
    if(k===stairs-1&&x>1825)o.box([x,y+rise(x)+1.62,slot-.056],.122,1.371,.092,dark)
    signCase(o,k,x,y+rise(x)+2.394,slot-.104,1.224,1.224,Math.PI,.162)
  }
  for(const x of [west+18,east-24]){
    const b=y+rise(x)
    const words=x<1800?25:10
    signCase(o,words,x,b+2.487,slot-.107,words===25?4.638:.874,words===25?1.186:1.391,Math.PI,.182)
    for(const d of [-1,1]){
      const u=x+3.343*d
      o.box([u,y+rise(u)+2.037,slot-.067],.117,3.93,.102,silver)
      for(const height of [.36,1.76,3.14]){
        o.box([u,y+rise(u)+height,slot-.121],.175,.067,.067,dark)
      }
    }
  }
}
function bendSigns(o:Geometry,k:number,h:number,x:number,side:number){
  const a=halfPi*side
  for(const row of [north,south]){
    const face=row===north?1:-1
    const pz=row+face*3.228
    const y=h+2.093
    // Retroreflective turn arrows on a pair of independently mounted boards.
    for(const c of [0,1]){
      const px=x+side*.225,cz=pz+face*c*5.69
      for(const t of [-1,1]){
        o.box([x+side*.139,y-.738,cz+t*1.787],.116,2.896,.127,silver)
        o.box([x+side*.139,h+.282,cz+t*1.787],.262,.616,.285,casing)
      }
      o.box([px,y,cz],.201,1.139,4.872,shutter)
      o.box([px+side*.118,y,cz],.053,1.029,4.772,level(k))
      for(let j=0;j<5;j++){
        const v=cz+(j-2)*.911
        const col=j%2===0?yellow:red
        for(const dir of [-1,1]){
          const p=(d:number,a:number):Shape=>[px+.154*side,y+dir*a,v+face*d]
          o.quad(p(.118,0),p(.362,0),p(-.041,.428),p(-.285,.428),[side,0,0],col)
        }
      }
    }
  }
  if(k<stairs){
    signCase(o,k+25,x+side*.243,h+2.165,z,3.886,2.784,a,.316)
    signCase(o,k,x+side*.243,h+2.165,z+3.414*side,2.597,2.769,a,.383)
  }
}

function arrow(o:Geometry,s:number,d:number,dir:number){
  const pt=(f:number,l:number):Shape=>{
    const p=parkingLine(s+dir*f,d+dir*l)
    return [p.x,p.y+.02,p.z]
  }
  const n:Shape=[-parkingLine(s).slope,1,0]
  const p=(a:number,b:number,c:number,m:number,e:number,g:number,h:number,k:number)=>
    o.quad(pt(a,b),pt(c,m),pt(e,g),pt(h,k),n,resin)
  p(-2.739,-.148,-2.739,.148,2.186,.148,2.186,-.148)
  for(const side of [-1,1])p(2.625,0,.222,.807*side,.142,.529*side,1.661,0)
}
function postBands(o:Geometry,x:number,y:number,pz:number,i:number){
  o.box([x,y+2.434,pz],.492,1.179,.499,level(i))
  for(const v of [.734,1.375])o.box([x,y+v,pz],.49,.078,.498,level(i))
  for(const s of [-1,1])picture(o,i,x+.249*s,y+2.43,pz,.481,.586,s*halfPi,.154)
}

export function garageGuides(w:World){
  for(let k=0;k<stairs;k++){
    const o=new Geometry(),labels=new Geometry()
    const y=deckY(k),h=deckY(k+1)
    slopeWall(o,k)
    for(const x of [west+9,east-18]){
      if(k===4&&x>=parking.canopyEnd)continue
      const ceiling=k===4?y:y+rise(x)
      suspended(o,k+1,x,ceiling,north,-1,-3.483,x<1800?16:20)
      suspended(o,k,x,ceiling,north,1,3.483,17)
    }
    for(let i=0;i<10;i++){
      const x=west+i*9
      if(k<4||x<=parking.canopyEnd)postBands(o,x,y+rise(x),front-.537,k)
      if(k<4){
        postBands(o,x,h,rear+.537,k+1)
        postBands(o,x,h,south-parking.half-.626,k+1)
      }
    }
    bendSigns(o,k+1,h,right,-1)
    if(k<4){
      bendSigns(o,k+1,h,edge,1)
      for(const x of [west+18,east-18]){
        suspended(o,k+1,x,h,south,1,3.483,x<1800?20:16)
        suspended(o,k+1,x,h,south,-1,-3.483,x>1800?21:17)
      }
    }
    const a=flightStart(k)
    const left=a+straight+parking.turn
    for(const d of [-1,1]){
      for(const s of [a+23,a+63,left+22,left+62])arrow(labels,s,-d*3.58,d)
      if(!k)arrow(labels,30,-d*3.58,d)
    }
    w.register('park/wayfinding'+k,o,312)
    w.register('park/stencils'+k,labels,236,false)
  }
  const o=new Geometry()
  signCase(o,25,1748.284,top+2.681,503.633,8.732,2.337,0,.829)
  signCase(o,5,1754.152,top+2.681,503.633,2.181,2.337,0,.311)
  w.register('park/crown',o,436)
}
