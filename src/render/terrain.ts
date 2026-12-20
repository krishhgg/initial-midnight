import {grid,elevationGrid} from './height-grid'
import {railClearing} from '../sim/megane'
import {rawRelief} from './occlusion'
import {riparian} from './riverbank'
import {calderaIsles} from './islands'
import {onLot} from '../sim/parcels'
import {gradePlots} from '../sim/houses'
import { field } from '../sim/valley'
import { shiro } from './shiro'
import { scatterStone } from './outcrops'
import { Vector3 } from 'three'
import { clamp, fbm, mix, noise, random, smooth, TAU } from '../sim/math'
import { bridge, elevation, nearest, riverX, riverY, waterLine } from '../sim/roads'
import { Geometry, transform, type Surface, up, type World, xyz } from './mesh'

const TERRAIN:Surface=[0x62703c,7,.95]
const ROCK:Surface=[0x77705e,26,.92]
const WATER:Surface=[0x284f56,12,.135,.16]
export function elevationStripe(lane:number,lanes:number){
  const {nx,nz,north,west,W,axis,east}=grid
  const total=north+nz+1
  let rows=0
  for(let r=0;r<total;r++)if(((r>>>4)%lanes)===lane)rows++
  const out=new Float32Array(rows*W)
  let o=0
  for(let r=0;r<total;r++){
    if(((r>>>4)%lanes)!==lane)continue
    const z=axis(r-north),row=o*W+west
    for(let i=-west;i<=nx;i++)out[i+row]=elevation(east(i),z)
    o++
  }
  return out
}
export function stitchElevations(stripes:Float32Array[],lanes:number){
  const {nz,north,W}=grid
  const total=north+nz+1
  const h=new Float32Array(W*total)
  const cursor=new Int32Array(lanes)
  for(let r=0;r<total;r++){
    const lane=(r>>>4)%lanes
    const srcRow=cursor[lane]++
    h.set(stripes[lane].subarray(srcRow*W,(srcRow+1)*W),r*W)
  }
  return h
}
function ground(world:World,precomputed?:Float32Array){
  const {step,block,nx,nz,north,west,W,axis,east,index}=grid
  let h:Float32Array
  if(precomputed){
    h=precomputed
  }else{
    h=new Float32Array(W*(north+nz+1))
    for(let j=-north;j<=nz;j++){
      const z=axis(j),row=(j+north)*W+west
      for(let i=-west;i<=nx;i++)h[i+row]=elevation(east(i),z)
    }
  }
  gradePlots(step,(i,j)=>h[index(i,j)],(i,j,y)=>{h[index(i,j)]=y})
  world.relief=rawRelief(h,W,-west,-north,step)
  const {height,sample}=elevationGrid(h)
  world.heights=h
  world.ground=sample
  // Reuse the exact ground grid for a coarse, sun-independent relief
  // texture. The outer cells are wider, so both axes are inverted by walking
  // their measured vertex positions, not by assuming a fixed cell size.
  const resolution=Math.sqrt(world.horizon.length),cell=6144/resolution,center=(resolution-1)/2
  let row=-north
  for(let j=0;j<resolution;j++){
    const z=(j-center)*cell-1536
    if(z<axis(-north)||z>=axis(nz))continue
    while(axis(row+1)<z)row++
    const v=(z-axis(row))/(axis(row+1)-axis(row))
    let col=-west
    for(let i=0;i<resolution;i++){
      const x=(i-center)*cell-512
      if(x<east(-west)||x>=east(nx))continue
      while(east(col+1)<x)col++
      const u=(x-east(col))/(east(col+1)-east(col))
      const k=index(col,row)
      world.horizon[j*resolution+i]=mix(mix(h[k],h[k+1],u),mix(h[k+W],h[k+W+1],u),v)
    }
  }
  const normal=new Vector3()
  const basins=new Map<string,Geometry>()
  const coarse=4,span=block/coarse
  const rng=random(82745)
  const stone=scatterStone(world)
  const backdropSurface:Surface=[0x354a3e,27,.963]
  const plantedSurface:Surface=[TERRAIN[0],7,.943,0,0]
  const furrowX=new Float64Array(W)
  for(let i=-west;i<=nx;i++){
    const a=east(i)
    if(a< -1000)furrowX[i+west]=.465*(a+1610)+16*Math.sin(.011*a)+4*Math.sin(.028*a+.612)
  }
  for(let z0=-north;z0<nz;z0+=block)for(let x0=-west;x0<nx;x0+=block){
    if(axis(z0)>1030 && Math.abs(east(x0))<1050)continue
    // Keep the reconstruction grid tiled. A single world-size bound
    // would feed the entire valley to the vertex stage for every shot.
    const key='basin/'+Math.floor(x0/(5*block))+'/'+Math.floor(z0/(5*block))
    let backdrop=basins.get(key)
    if(!backdrop){backdrop=new Geometry(4225);basins.set(key,backdrop)}
    const o=new Geometry((block+1)**2)
    for(let j=0;j<=block;j++){
      const z=z0+j,b=axis(z),dz=axis(z+1)-axis(z-1)
      const zLo=z-1<-north?-north:z-1,zHi=z+1>nz?nz:z+1
      const rowMid=(z+north)*W,rowLo=(zLo+north)*W,rowHi=(zHi+north)*W
      const jStone=j%3===1,jCoarse=j%coarse===0,inFieldZ=b>=-310&&b<=765
      for(let i=0;i<=block;i++){
        const x=x0+i,a=east(x),dx=east(x+1)-east(x-1)
        const xCol=x+west,xLo=(x-1<-west?-west:x-1)+west,xHi=(x+1>nx?nx:x+1)+west
        const y=h[xCol+rowMid]
        const nx0=(h[xLo+rowMid]-h[xHi+rowMid])/dx,nz0=(h[xCol+rowLo]-h[xCol+rowHi])/dz
        const invL=1/Math.sqrt(nx0*nx0+1+nz0*nz0)
        const nnx=nx0*invL,nny=invL,nnz=nz0*invL
        if(jStone&&i%3===1&&nny<.922){
          normal.set(nnx,nny,nnz)
          const dx0=b< -1330?Math.floor(noise(a*.153,b*.426)*3)-1:0
          const dz0=b< -1330?Math.floor(noise(b*.253,a*.348)*3)-1:0
          stone(east(x+dx0),height(x+dx0,z+dz0),axis(z+dz0),normal)
        }
        const planted=inFieldZ?field(a,b):0
        const coverage=planted&&!onLot(a,b,1.37)?smooth(.3,.96,planted)*smooth(2.1,9.3,nearest(a,b)?.edge??99):0
        let m=TERRAIN
        if(nny<.61)m=ROCK
        else if(coverage>0){plantedSurface[4]=5*coverage;m=plantedSurface}
        const k=o.vertexXYZ(a,y,b,nnx,nny,nnz,m,a-.167*b,a< -1000?b+furrowX[xCol]:b)
        if(i>0&&j>0)o.face(k-block-2,k-block-1,k,k-1)
        if(jCoarse&&i%coarse===0){
          // A continuous coarse surface closes the gap to the alpine skyline.
          const base=backdrop.vertexXYZ(a,y-6,b,nnx,nny,nnz,backdropSurface)
          if(i&&j)backdrop.face(base-span-2,base-span-1,base,base-1)
        }
      }
    }
    // Root each distant conifer in a specific terrain triangle and put it in
    // the same batch. The two then share one frustum and range test.
    const xMin=east(x0),zMin=axis(z0)
    if(xMin<-2310||east(x0+block)>1256||zMin<-2592){
      const xMax=east(x0+block),zMax=axis(z0+block)
      const pitch=xMax< -2250&&xMin> -3800?6.67:10.23
      const cols=Math.ceil((xMax-xMin)/pitch),rows=Math.ceil((zMax-zMin)/pitch)
      for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
        const x=mix(xMin,xMax,(col+rng())/cols),z=mix(zMin,zMax,(row+rng())/rows)
        if(x>1194&&z> -867||x<1256&&x> -2310&&z> -2592||x>2774||x< -3916||z>870||z<-3048)continue
        let i=x0,j=z0
        while(east(i+1)<x)i++
        while(axis(j+1)<z)j++
        const dx=east(i+1)-east(i),dz=axis(j+1)-axis(j)
        const u=(x-east(i))/dx,v=(z-axis(j))/dz
        const a=height(i,j),d=height(i+1,j+1),b=height(i+1,j),c=height(i,j+1)
        const y=a*(1-Math.max(u,v))+d*Math.min(u,v)+(u>=v?b:c)*Math.abs(u-v)
        const slope=Math.hypot((a-b)/dx,(a-c)/dz)
        const density=fbm(x*.0081,z*.00918)
        if(x>1194||x< -2310){
          const road=nearest(x,z)
          if(road&&road.edge<96||railClearing(x,z)||x> -3078&&x< -2295&&z> -119&&z<650)continue
        }
        if(y<7||y>508+43*(density-.491)||slope>1.13||density<.239||rng()<smooth(.519,.25,density)*.86)continue
        const size=(7.76+rng()*6.31)*mix(1,.697,smooth(439,527,y)),tone=Math.floor(159+rng()*58)
        const theta=Math.atan2(x,z)+rng()*.616-.318,sx=size*.716*Math.cos(theta),sz=-size*.716*Math.sin(theta)
        const y0=y-size*.262,y1=y0+size*2
        const kind=density>.31?44+Math.floor(rng()*4):53
        const material:Surface=[(tone<<16)+((tone+6)<<8)+tone,kind,.92,0,0,.793]
        // Each crown needs a second plane where the switchbacks can
        // expose the first one edge on, even from a few hundred metres.
        o.quad([x-sx,y1,z-sz],[x+sx,y1,z+sz],[x+sx,y0,z+sz],[x-sx,y0,z-sz],up,material,.144,0,.856,1)
        o.quad([x-sz,y1,z+sx],[x+sz,y1,z-sx],[x+sz,y0,z-sx],[x-sz,y0,z+sx],up,material,2.144,0,2.856,1)
        world.distantTrees.push(x,y,z,size*1.814)
      }
    }
    world.register('hill/'+x0+'/'+z0,o,1450,false)
  }
  for(const [name,geo] of basins)world.register(name,geo,16000,false,false)
}

function peaks(world:World){
  // An irregular stack of foothills descends into the caldera basin. Bake
  // the slope normals from the actual ridges so they catch side lighting.
  const tessellate=(name:string,n:number,rows:number,fn:(a:number,u:number)=>Vector3,surface:Surface,layer=-1)=>{
    const pts=Array.from({length:rows+1},(_,j)=>Array.from({length:n},(_,i)=>fn(i/n*TAU,j/rows)))
    if(layer>=0 && layer<2){
      const forest=new Geometry()
      const rng=random(89421+layer)
      // Anchor trees to the actual silhouette and to the visible faces
      // immediately below it, including steep ravines between peaks.
      for(let j=rows-11;j<=rows;j++)for(let i=0;i<n;i++){
        const a=pts[j][i],b=pts[j][(i+1)%n]
        const len=Math.hypot(a.x-b.x,a.z-b.z)
        const delta=Math.abs(a.y-b.y)/len
        const freq=fbm(a.x*.00191+6.3,a.z*.00219)
        const chance=smooth(.16,.53,freq)*smooth(1.36,.489,delta)*smooth(737,475,a.y)
        if(chance<.027||a.y<12)continue
        const cols=Math.max(1,Math.round(len/(j===rows?6:14)))
        for(let k=0;k<cols;k++){
          if(rng()>chance)continue
          const u=(k+rng())/cols
          const v=j===rows?0:rng()*.893*(1-u)
          const c=pts[j<rows?j+1:j][i]
          const x=mix(a.x,b.x,u)+v*(c.x-a.x),z=mix(a.z,b.z,u)+v*(c.z-a.z)
          const y=mix(a.y,b.y,u)+v*(c.y-a.y)
          const height=9.2+rng()*10.3
          const width=height*(.393+.052*rng())
          const radius=Math.hypot(x,z),dx=width*z/radius,dz=-width*x/radius
          const top=y+height,bottom=y-height*.368
          const color=Math.round(147+53*rng()),kind=freq>.374?44+Math.floor(rng()*4):53
          forest.quad([x-dx,top,z-dz],[x+dx,top,z+dz],[x+dx,bottom,z+dz],[x-dx,bottom,z-dz],up,
            [color*65793+0x0509,kind,.965,0,0,.837],.185,0,.815,1)
        }
      }
      world.register('treeline'+layer,forest,15000,false,false)
    }
    // Reflections use the same silhouette, with fewer samples across
    // the slopes that project to a few pixels in a mirror or a cube face.
    const geo=new Geometry((n+1)*(rows+1))
    const lite=new Geometry()
    const tangent=new Vector3(),slope=new Vector3()
    for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
      const v=pts[j][i%n]
      tangent.subVectors(pts[j][(i+1)%n],pts[j][(i+n-1)%n])
      slope.subVectors(pts[Math.min(j+1,rows)][i%n],pts[Math.max(0,j-1)][i%n])
      tangent.cross(slope).normalize()
      if(tangent.y<0)tangent.negate()
      const shade=clamp(.68+.266*tangent.y+.157*j/rows,.45,1)
      const k=geo.vertex(xyz(v),xyz(tangent),[surface[0],surface[1],.943,0,0,shade],v.x,v.z)
      if(i&&j)geo.face(k-n-2,k-n-1,k,k-1)
      if(i%2===0&&j%3===0){
        const x=lite.vertex(xyz(v),xyz(tangent),[surface[0],surface[1],.943,0,0,shade],v.x,v.z)
        if(i&&j)lite.face(x-n/2-2,x-n/2-1,x,x-1)
      }
    }
    world.define(name+'_lite',lite)
    world.register(name,geo,16000,false)
  }
  for(let layer=0;layer<3;layer++){
    tessellate('horizon'+layer,768,21,(a,u)=>{
      const x=Math.sin(a),z=Math.cos(a)
      const radius=2470+1514*smooth(.267,.754,x)+1690*smooth(.32,.817,-z)+2413*smooth(.39,.85,-x)+layer*1700+noise(x*3+layer,z*4)*430
      const gap=smooth(.41,.931,z)*smooth(.779,.04,Math.abs(x+.08))
      const rise=fbm(x*4.2+11.1*layer,z*3.6)*431+fbm(x*17,z*14)*116+fbm(x*75,z*67)*34
      const summit=(rise*(1.05+.52*layer+.62*smooth(.37,.832,-z))+84+layer*52+smooth(.451,.86,-z)*189)*(1-.843*gap)
      const ridges=fbm(x*32+.5*u,z*32-u*2)-.527
      const r=radius-(1-u)*736+166*ridges
      const y=-85+u*(summit+85)+Math.sin(u*Math.PI)*(112*(fbm(x*r*.006,z*r*.006)-.463)+76*ridges)
      return new Vector3(r*x,y,r*z)
    },[layer===2?0x526376:layer===1?0x415a55:0x354d39,27],layer)
  }
  world.add('asahi',transform(-437,0,5300),16000,undefined,undefined,false)
  calderaIsles(world)
}

function water(world:World){
  const lake=new Geometry()
  for(let j=0;j<=18;j++)for(let i=0;i<=50;i++){
    const k=lake.vertex([(i-17)*143,waterLine,738+j*143],up,WATER,i,j)
    if(i&&j)lake.face(k-52,k-51,k,k-1)
  }
  world.register('lake_surface',lake,7000,false)
  const bay=new Geometry()
  for(let j=0;j<=19;j++)for(let i=0;i<=31;i++){
    const k=bay.vertex([1220+i*114,waterLine,738-j*109],up,WATER,i,j)
    if(i&&j)bay.face(k-33,k-32,k,k-1)
  }
  world.register('shiosaiInlet',bay,5200,false)
  const river=new Geometry(),rng=random(6551),pebble=random(30231)
  for(let j=0;j<=854;j++){
    const z=-684+j*2
    const dy=riverY(z)-riverY(z+1),fall=z>=-40 && z<=-22
    for(let i=0;i<=16;i++){
      const dx=(i/8-1)*(21+4*noise(0,z*.074))
      const phase=noise(dx*.56,z*.072)
      const x=riverX(z)+dx
      const m:Surface=[WATER[0],12,.15,0]
      const k=river.vertex([x,riverY(z)+phase*(fall?1.51:.21),z],[0,1/Math.sqrt(1+dy*dy),dy/Math.sqrt(1+dy*dy)],m,x,z)
      if(i&&j&&(z<=-38||z>=-22))river.face(k-18,k-17,k,k-1)
    }
    if(j%2===0 && z<920 && !bridge(riverX(z),z))for(const s of [-1,1]){
      const x=riverX(z)+s*(8+rng()*10)
      const size=.8+rng()*2.36
      const name='rock'+Math.floor(rng()*4),angle=TAU*rng()
      if(pebble()>.674)continue
      const tint=.58+.457*pebble()
      const altitude=riverY(z)-size*(.149+pebble()*.353)
      world.add(name,transform(x,altitude,z,angle,[size,size*(.594+pebble()*.364),size*(.72+.33*pebble())],pebble()*.198,.243*pebble()-.114),295,[tint,tint,tint])
    }
  }
  world.register('river',river,3000,false)
  shiro(world)
  riparian(world)
}
export function terrain(world:World,heights?:Float32Array){
  peaks(world)
  ground(world,heights)
  water(world)
}

