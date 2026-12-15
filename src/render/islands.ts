import {Vector3} from 'three'
import {fbm,mix,random,smooth,TAU} from '../sim/math'
import {waterLine} from '../sim/roads'
import {Geometry,type World,transform,type Surface,up,xyz} from './mesh'

const group=[
  [-1049,1245,468,162],[-542,1591,303,105],[641,1493,241,86],
  [984,1522,430,178],[279,1760,416,86],[-121,1371,139,26]
]
// Wooded slopes rise from the eroded rim of the lake. Use the actual
// triangulation when rooting trees, even along a concave inlet.
export function calderaIsles(world:World){
  const normal=new Vector3(),ab=new Vector3(),ac=new Vector3()
  for(const [id,[x,z,r,h]] of group.entries()){
    const rng=random(8431+id*301)
    const n=Math.max(112,Math.round(r*.439)),rows=Math.round(18+r*.056)
    const stone=new Geometry((rows+1)*n)
    const canopy=new Geometry()
    const position=(a:number,t:number)=>{
      const nx=Math.cos(a),nz=Math.sin(a)
      const variation=fbm(nx*3+id*.569,nz*3)
      const r1=r*(1-t)*(.71+variation*.66)
      const X=x+nx*r1+r*t*.149
      // The north face drops steeply into the channel used by the
      // launch at Tsubaki. The broader southern apron stays shallow.
      const channel=id===0?.477*smooth(-.29,-.887,nz)*smooth(-728,-1071,X):0
      const Z=z+nz*r1*.716*(1-channel)
      const top=fbm(X*.017,Z*.017)
      const scar=fbm(X*.039,Z*.044)
      const bump=smooth(.041,.31,t)*(1-smooth(.93,1,t))
      const rib=(fbm(X*.0071+11.52,Z*.011)-.49)*.294*bump
      const y=waterLine-9+h*((1-(1-t)**2)*(.666+top*.604)+rib)
              +variation*t*4*(1-t)+bump*(scar-.461)*15
      return new Vector3(X,y,Z)
    }
    const pts=Array.from({length:rows+1},(_,i)=>Array.from({length:n},(_,j)=>position(TAU*j/n,i/rows)))
    // Scatter groups of wind-pruned trees separated by rocky seams.
    function forest(a:Vector3,b:Vector3,c:Vector3){
      ab.subVectors(b,a);ac.subVectors(c,a);normal.crossVectors(ab,ac)
      const planArea=Math.abs(normal.y)*.5
      if(planArea<.008)return
      const slope=Math.abs(normal.y)/normal.length()
      const count=Math.floor(planArea/32.471+rng())
      for(let k=0;k<count;k++){
        let u=rng(),v=rng()
        if(u+v>1){u=1-u;v=1-v}
        const x=a.x+u*ab.x+v*ac.x,z=a.z+u*ab.z+v*ac.z,y=a.y+u*ab.y+v*ac.y
        const seam=fbm(.018*x,.015*z)
        if(y<waterLine+2){
          if(y>waterLine-7&&rng()<.48&&seam>.319){
            const size=3+rng()*7
            const height=size*(.476+rng()*.639)
            world.add('basalt'+Math.floor(rng()*6),transform(x,y-height*.38,z,rng()*TAU,[size,height,size*.674]),952,undefined,undefined,false)
          }
          continue
        }
        const coast=smooth(waterLine+1.43,waterLine+14,y)
        const mass=smooth(.194,.419,seam)
        if(rng()>.982*mass*(.481+.519*coast)*smooth(.379,.787,slope+.243*(seam-.37)))continue
        const clump=fbm(x*.008+6.333,z*.009)+rng()*.147
        const species=clump>.591?44+Math.floor(rng()*4):clump>.437?53+Math.floor(rng()*2):clump>.361?48:49
        const pine=species<48
        const height=(pine?16.6:11.46)*(.66+rng()*.711)*(.731+.269*coast)
        const width=height*(pine?.418:.686)
        const yaw=.877*(rng()-.5)+Math.atan2(-x*.17,z-842)
        const tx=width*Math.cos(yaw),tz=width*Math.sin(yaw)
        const top=y+height,base=y-height*(pine?.317:.42)
        const shade=Math.floor(150+59*rng()+13*seam)
        const color=shade*65793+0x0307
        const leaf:Surface=[color,species,.891,0,0,mix(.566,.867,seam)]
        const border=pine?.173:.023
        canopy.quad([x-tx,top,z-tz],[x+tx,top,z+tz],[x+tx,base,z+tz],[x-tx,base,z-tz],up,leaf,border,0,1-border,1)
        if(z<1328||rng()<.426){
          canopy.quad([x+tz,top,z-tx],[x-tz,top,z+tx],[x-tz,base,z+tx],[x+tz,base,z-tx],up,leaf,border,0,1-border,1)
        }
        if(z<1235)world.distantTrees.push(x,y,z,height)
      }
    }
    for(let i=0;i<=rows;i++)for(let j=0;j<n;j++){
      const a=pts[i][j]
      ab.subVectors(pts[i][(j+1)%n],pts[i][(j+n-1)%n])
      ac.subVectors(pts[Math.min(i+1,rows)][j],pts[Math.max(0,i-1)][j])
      normal.crossVectors(ab,ac).normalize()
      if(normal.y<0)normal.negate()
      if(i===rows)normal.set(0,1,0)
      const green=fbm(a.x*.018,a.z*.015)
      const tint=(.58+.39*normal.y)*(.791+.334*green)
      const mat:Surface=[a.y>waterLine+7?0x313f31:0x47433e,27,.93,0,0,tint]
      const k=stone.vertex(xyz(a),xyz(normal),mat,a.x,a.z)
      if(!i)continue
      const e=j===n-1?k-j:k+1
      // The last vertex of this ring also joins its first.
      stone.face(k-n,e-n,e,k)
      const b=pts[i-1][j],c=pts[i-1][(j+1)%n],d=pts[i][(j+1)%n]
      forest(b,c,d);forest(b,d,a)
    }
    world.register('island'+id,stone,3600,false)
    world.register('aoiGrove'+id,canopy,3599,false,false)
  }
}
