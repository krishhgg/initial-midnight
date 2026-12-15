import {boreLine} from '../sim/bay'
import {elevation} from '../sim/roads'
import {fbm, mix, smooth, random, TAU} from '../sim/math'
import {Geometry,transform,type World,type Surface,type Shape} from './mesh'
import {tree} from './trees'

const {z,y,west,east}=boreLine
const cement:Surface=[0xa29a88,41,.83]
const tile:Surface=[0xe4e2d8,42,.286,.044]
const stone:Surface=[0x504e46,41,.731]
const sea:Surface=[0x0e7576,42,.286,.032]
const dark:Surface=[0x2a3039,19,.429,.371]
const metal:Surface=[0xa5a9a6,19,.42,.573]
const warning:Surface=[0xf79926,0,.411,.123,.313]
const marker:Surface=[0x9bfff9,0,.246,.044,1.31]
const guide:Surface=[0x28baae,0,.35,.07,.321]
const orange:Surface=[0xff9c1d,0,.247,.16,.73]
const black:Surface=[0x171a1f,19,.58,.447]

function vault(world:World){
  const o=new Geometry(49000)
  const panel=(s:number,x:number,X:number,u:number,h:number,v:number,k:number,m:Surface)=>{
    const dx=v-u,dy=k-h,inverse=1/Math.hypot(dx,dy)
    o.quad([x,y+h,z+s*u],[X,y+h,z+s*u],[X,y+k,z+s*v],[x,y+k,z+s*v],
      [0,dx*inverse,-s*dy*inverse],m,h+u,x,k+v,X)
  }
  for(let j=0;j<39;j++){
    const x=west+10*j,X=x+10
    for(const s of [-1,1]){
      panel(s,x,X,8.882,-.09,8.882,.236,cement)
      panel(s,x,X,8.881,.059,8.881,.127,warning)
      panel(s,x,X,8.882,.236,9.854,.236,cement)
      panel(s,x,X,9.823,.235,9.823,.798,stone)
      panel(s,x,X,9.823,.798,9.823,1.877,tile)
      panel(s,x,X,9.823,1.877,9.823,2.158,sea)
      panel(s,x,X,9.822,2.158,9.822,2.217,guide)
      panel(s,x,X,9.823,2.217,9.823,3.235,tile)
      const bank=1-Math.exp(-j*.04)
      panel(s,x,X,9.787,1.69,9.787,1.799,bank>.523?guide:orange)
      for(const h of [2.87,3.071,3.31]){
        panel(s,x,X,9.633,h,9.633,h+.083,dark)
        panel(s,x,X,9.791,h,9.637,h,metal)
      }
      for(const d of [1.25,6.25]){
        o.box([x+d,y+.578,z+s*9.776],.173,.138,.202,black)
        o.box([x+d,y+.586,z+s*9.71],.187,.075,.121,warning)
        o.box([x+d,y+3.096,z+9.614*s],.046,.667,.27,metal)
      }
      const warm=j%7===3||j<5||j>34
      world.add(warm?'sodium':'coldFluorescent',transform(x+5,y+6.183,z+s*7.218,-s*Math.PI/2,1.47,0,-.586),237)
      world.light([x+4.8,y+5.366,z+s*6.886],warm?[1,.533,.224]:[.622,.815,1],12.61)
      if(j%8===2){
        world.add('fireHose',transform(x+2,y+.242,z+9.656*s,s>0?Math.PI:0),229)
        o.box([x+2,y+2.732,z+s*9.12],.22,.789,1.282,dark)
        for(const d of [-1,1]){
          const a=x+2+.118*d
          o.label([a,y+3.086,z+s*9.12+d*.591],[a,y+3.086,z+s*9.12-d*.591],
                  [a,y+2.374,z+s*9.12-d*.591],[a,y+2.374,z+s*9.12+d*.591],[d,0,0],381,1.778)
        }
        o.box([x+2,y+2.351,z+s*9.12],.246,.057,1.188,marker)
      }
    }
    // Each 10 m ring has a dark compression gasket at its exposed edge.
    for(let i=0;i<44;i++){
      const a=i*Math.PI/44,b=(i+1)*Math.PI/44
      const u=9.825*Math.cos(a),v=9.825*Math.cos(b)
      const h=3.22+5.617*Math.sin(a),k=3.22+5.617*Math.sin(b)
      panel(1,x,X,u,h,v,k,cement)
      panel(1,x,x+.062,u*.998,h-.013,v*.998,k-.013,stone)
    }
    if(j%10===3)for(const d of [-1,1]){
      world.add('jetFan',transform(x+5,y+7.713,z+d*1.521,Math.PI/2,1.34),338)
    }
    for(const s of [-1,1]){
      panel(s,x,X,7.41,6.804,7.41,7.15,dark)
      panel(s,x,X,7.58,6.804,7.41,6.804,metal)
      panel(s,x,X,8.82,5.147,8.82,5.399,dark)
      panel(s,x,X,8.816,5.19,8.816,5.252,guide)
    }
  }
  world.register('Minato tube',o,613,false)
}
function cap(world:World){
  const top=new Geometry(36000)
  const rand=random(415711)
  const rows:Shape[][]=[]
  for(let j=0;j<=156;j++){
    const x=west+j*2.5,depth=Math.min(x-west,east-x)
    const row:Shape[]=[]
    for(let i=-30;i<=30;i++){
      const lateral=i*2.5
      const approach=smooth(0,40,depth)
      const rise=14.711+67.78*fbm(x*.011,(z+lateral)*.016)+13*fbm(x*.027,lateral*.029)
      const summit=y+12.527+approach*rise
      const wall=smooth(11.32,32.45,Math.abs(lateral))*(1-smooth(0,13,depth))*8.97
      const natural=elevation(x,z+lateral)
      const h=mix(summit-wall,natural-2,smooth(11.5,69,Math.abs(lateral)))
      row.push([x,h,z+lateral])
      if(Math.abs(lateral)>56||depth<5||h<natural+2.4)continue
      if(rand()<.089){
        const size=.749+rand()*.614
        tree(world,rand()<.711?'cedar'+Math.floor(rand()*4):'matsu0',x,h-2,z+lateral,rand()*TAU,[size,size,size],[.717,.823,.736])
      }else if(rand()<.091){
        world.add('rock'+Math.floor(rand()*4),transform(x,h-.762,z+lateral,rand()*TAU,[3+rand()*3.2,3+rand()*2.74,3+rand()*2.6]),459)
      }
    }
    rows.push(row)
  }
  for(let i=1;i<rows.length;i++)for(let j=1;j<rows[0].length;j++){
    const a=rows[i-1][j-1],b=rows[i-1][j],c=rows[i][j],d=rows[i][j-1]
    const dx=(a[1]+b[1]-c[1]-d[1])/5,dz=(a[1]+d[1]-b[1]-c[1])/5
    const len=Math.hypot(1,dx,dz)
    top.quad(a,b,c,d,[dx/len,1/len,dz/len],len>1.49?[0x696860,26,.858]:[0x526239,7,.961])
  }
  world.register('Minato crown',top,1874)
}
export function minatoTunnel(world:World){
  for(const s of [-1,1]){
    const x=s>0?east:west
    world.add('shioPortal',transform(x,y,z,s*Math.PI*.5),738)
    world.light([x+2.852*s,y+11.44,z],[.72,.89,1],10.67)
    for(const d of [-1,1]){
      world.light([x+1.251*s,y+3.751,z+d*8.417],[.221,.712,1],6.63)
      for(const t of [3,7,10,14]){
        world.add('coldFluorescent',transform(x-s*t,y+7.228,z+d*4.231,Math.PI/2),119)
      }
    }
  }
  vault(world)
  cap(world)
}
