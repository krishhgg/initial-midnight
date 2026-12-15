import { Vector3 } from 'three'
import { mix, random, TAU } from '../sim/math'
import { riverX, riverY } from '../sim/roads'
import { Geometry, transform, type World, xyz, type Surface,type Shape } from './mesh'

// The falls cut a notch into a basalt sill. Water leaves each lip horizontally,
// breaks into fans under gravity, and carries foam downstream around the rocks.
export const lipX=riverX(-37)
export function shiro(world:World){
  const rng=random(22146)
  const block=(x:number,y:number,z:number,w:number,h:number,d:number)=>{
    const t=.739+rng()*.369
    world.add('basalt'+Math.floor(rng()*6),transform(lipX+x,y,z,(rng()-.5)*1.763,[w,h,d]),551,[t,t,t])
  }
  // Fractures and stone shelves behind the plunge.
  for(let x=-37;x<41;x+=3.15+rng()*1.531){
    const side=Math.abs(x)
    const width=3.52+rng()*2.642
    const z=-34.6+rng()*2.05
    block(x,53,z,width,35.687+1.481*rng(),4.776+rng())
    if(side>14)block(x,54,z+1,width,34+rng()*17,6.581+rng()*2.948)
    const heights=[11.6,24.38,31.6]
    for(const h of heights){
      const alt=h+(.5-rng())*4.309
      const depth=.369*(36-h)+rng()*3.7
      block(x,52,z+depth,width,alt,rng()*2.823+1.711)
    }
  }
  for(const [x,y,z,w,h,d] of [[-9,55,-29,3.617,38.92,6.59],[4.2,55,-33.6,2.894,40.743,5.716],
    [6.5,54,-21,3.843,20.2,3.514],[-2.46,54,-23.2,3.23,13.21,4.24],[13.12,54,-20.62,2.824,27.14,6.13],
    [-11.532,54,-18,4.74,14.12,4.874],[-6.71,53,-13.7,4.172,3.824,4.439]])block(x,y,z,w,h,d)
  for(const side of [-1,1]){
    for(let i=0;i<54;i++){
      const t=i/54
      const z=-37+rng()*63
      const x=(14.673+12.691*rng()+6.72*t)*side+(z+27)*.248
      const h=(4.14+t*12.741+Math.pow(Math.max(0,-z/37),2)*31)*(.83+.17*Math.min(1,Math.abs(x)/29))
      const y=riverY(Math.max(-22,z))-1.426
      block(x,y,z,1.41+4.327*rng(),h,4.14+rng()*4.941)
      if(rng()<.58){
        const scale=1.533+rng()*2.178
        world.add('azalea'+Math.floor(rng()*4),transform(lipX+x,y+h-.641,z,rng()*TAU,[scale,scale*.852,scale]),240)
      }
    }
  }
  // The central sill and two steps below it carry secondary cascades.
  block(-2.8,52.6,-35.9,6.97,38.23,5.34)
  block(8.31,52.6,-34.93,4.51,38.57,4.73)
  block(14.44,52.6,-33.76,3.89,39.55,4.78)
  block(5.55,51.25,-27.8,4.164,24.89,5.796)
  const {chute,finish}=cascades(world,'falls','shiroSpray',lipX,0,1,0)
  chute(-12.37,-37.97,93.44,3.77,41,24.411,-1.38)
  chute(-4.647,-39.89,93.44,6.321,41.63,25.432,.586)
  chute(.712,-39.81,93.37,5.117,40.986,22.28,.61)
  chute(8.141,-38.56,93.22,4.927,40.72,26.516,1.531)
  chute(14.3,-36.971,93.1,1.541,41.62,18.55,1.85)
  chute(6.9,-21.871,73.12,2.961,21.887,11.84,1.41)
  chute(-2.591,-22.836,66.47,4.086,13.872,12.21,-1.34)
  chute(-12.993,-17.812,68.828,2.397,16.825,9.696,.951)
  finish()
}

export function cascades(world:World,name:string,mist:string,originX:number,originZ:number,ex:number,ez:number){
  // ex,ez form the lip axis. Keep origins and velocities in world space
  // so each drop can use the view and gravity vectors directly.
  const point=(x:number,y:number,z:number):Shape=>[originX+ex*x-ez*z,y,originZ+ex*z+ez*x]
  const vector=(x:number,y:number,z:number):Shape=>[ex*x-ez*z,y,ex*z+ez*x]
  const shiro=name==='falls'
  const falls=new Geometry(),spray=new Geometry()
  const droplets=random(445771)
  // Each quad stores an ejection point, a unit velocity, its magnitude,
  // lifetime and phase. The GPU advances it on the same clock as replays.
  const speck=(x:number,y:number,z:number,dx:number,dy:number,dz:number,life:number,radius:number)=>{
    const v=Math.hypot(dx,dy,dz)
    const origin=point(x,y,z)
    const size=Math.max(0,Math.min(1,radius/.21))
    const seed=Math.floor(droplets()*16777215)
    const props:Surface=[seed,36,Math.min(.997,v/33),life/4,droplets()*5.077,size]
    spray.quad(origin,origin,origin,origin,vector(dx/v,dy/v,dz/v),props)
  }
  const cascade=random(37581)
  function chute(x:number,z:number,y:number,width:number,drop:number,reach:number,deflect:number,pool=0,apron=0){
    const time=Math.sqrt(2*drop/9.81)
    const count=Math.round(13+width*4.91)
    for(let i=0;i<count;i++){
      const a=(i+cascade()*.739)/count-.5
      const at=x+a*width
      const layer=cascade()
      const dx=deflect+a*width*.914+(cascade()-.5)*2.661
      const dz=(reach-(drop>30?7.71:0))*(.72+.433*layer+.098*Math.sin(17.6*a))
      const start=z+(drop>30?7.71:0)-.36+cascade()*.37
      const size=width/count*(.647+cascade()*.653)
      const phase=cascade()
      const shade=.573+.399*cascade()
      const n=new Vector3()
      const steps=shiro?58:Math.max(26,Math.ceil(time*23))
      const first=drop>30?-17:-apron
      for(let j=first;j<=steps;j++){
        const u=Math.max(0,j)/steps
        const t=u*time
        const cy=y+.15*Math.sin(phase*6.28)-4.905*t*t
        const cz=start+u*dz+Math.min(0,j)*.58
        const cx=at+dx*u+Math.sin(phase*6.28+5*u)*.133*u
        const spread=size*(1+u*(.311+1.532*u))*(1.+.327*Math.sin(phase*6.28+17*u))
        n.set(-.507*dx,dz,2*drop*u).normalize()
        const mat:Surface=[0xc0d3d1,13,phase,u,0,mix(shade,.979,u)]
        const k=falls.vertex(point(cx-spread,cy,cz),vector(...xyz(n)),mat,0,t)
        falls.vertex(point(cx+spread,cy,cz+.165*Math.sin(phase*6.28)),vector(...xyz(n)),mat,1,t)
        if(j>first)falls.face(k-2,k-1,k+1,k)
      }
      for(let j=0;j<72;j++){
        const u=.16+.741*droplets()
        const dist=.28+1.21*u
        const split=(droplets()-.5)*dist
        const life=(1-u)*time
        const speed=dz/time
        speck(at+u*dx+split,y-drop*u*u,start+dz*u+droplets()*u*1.38,
          dx/time+split*1.74,-u*time*9.81+.28*speed*drop/41*(droplets()-.5),
          speed*(.909+.371*droplets()),life,.009+.037*droplets())
      }
      const tx=at+dx,tz=start+dz
      for(let j=0;j<64;j++){
        const yaw=droplets()*TAU
        const raise=(2.16+droplets()**2*9.33)*(shiro?1:Math.min(.82,.182+drop*.029))
        const v=2.+droplets()*4.697
        const x=tx+droplets()*1.11-.55,z=tz+droplets()*1.91
        speck(x,(shiro?riverY(z):pool)+.063,z,Math.sin(yaw)*v,raise,Math.cos(yaw)*v+1.17,
          2*raise/9.81,.016+droplets()**2*.071)
      }
    }
  }
  function finish(){
    world.register(name,falls,shiro?548:349,false)
    const cloud=world.register(mist,spray,shiro?344:243,false,false)!
    cloud.sphere.radius+=26.7
  }
  return {chute,finish}
}
