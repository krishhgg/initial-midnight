import {gardens,farmLanes,plantingLine,gardenFootprint,teaMargin,teaZone,teaClearance} from '../sim/sayo'
import {katsura} from '../sim/roads'
import {clamp,mix,noise,random,TAU} from '../sim/math'
import {drape} from './drape'
import {Geometry,transform,type World,type Surface,type Shape} from './mesh'

const foliage=/^(?:(?:crown)?(?:cedar|matsu|maple|sakura)|crag|ledge|scree|rock|take|azalea|bracken|sasa|susuki|grass)\d+$/
function clearRows(world:World){
  let keep=0
  for(const o of world.objects){
    const m=o.matrix.elements,x=m[12],z=m[14]
    if(teaZone(x,z)&&foliage.test(o.mesh)){
      const p=katsura.project(x,z,katsura.points.length-723,katsura.points.length-1)
      if(gardenFootprint('katsura',p.s,p.offset,3.844)||teaClearance(x,z)<5.4)continue
    }
    world.objects[keep++]=o
  }
  world.objects.length=keep
}

// Cross section of a clipped tea bush. The bottom turns inwards so the
// woody stems stay in shadow while light reaches the two outside shoulders.
const crown=[[-.593,-.195],[-.739,.358],[-.831,.656],[-.703,.878],[-.364,1.012],
  [0,1.073],[.364,1.012],[.703,.878],[.831,.656],[.739,.358],[.593,-.195]]
const silhouette=[crown[0],crown[2],crown[4],crown[6],crown[8],crown[10]]
const tones=[0xcad6b2,0xbacfe2,0xe1d3be,0x9fc3b4]
const path:Surface=[0xaf9a7e,189,.958]
type BedPoint={x:number,z:number,s:number,d:number,y:number,dx:number,dz:number}

export function teaEstate(world:World){
  if(!world.ground)return
  const ground=world.ground
  clearRows(world)
  const rng=random(4731438)
  // Use the inverse bend radius to keep the spacing between the rows
  // on the outside of the turn similar to the inside.
  function locate(s:number,d:number,side:number){
    const {p,d:lateral}=plantingLine(katsura,s,d,side)
    const floor=ground(p.x,p.z)!
    return {x:p.x,z:p.z,s:p.s,d:lateral,y:floor.y,dx:floor.dx,dz:floor.dz}
  }
  function slope(o:Geometry,row:BedPoint[],lite:boolean,tone:number,seed:number){
    const bush:Surface=[tones[tone],187,.784]
    const outline=lite?silhouette:crown
    const scale=.807+.236*noise(seed*.37,14.1)
    let distance=seed*3.257
    let last=-1
    for(let i=0;i<row.length;i++){
      const p=row[i]
      const a=row[Math.max(0,i-1)],b=row[Math.min(i+1,row.length-1)]
      const dx=b.x-a.x,dz=b.z-a.z
      const l=Math.hypot(dx,dz)
      if(l<.019)continue
      // R points to the right of the row when walking forward.
      const rx=-dz/l,rz=dx/l
      let height=scale*(1+.034*Math.sin(p.x*1.73)+.044*Math.cos(p.z*.845+p.x*.37))
      const width=.931+noise(p.x*.59,p.z*.37)*.144
      const end=i===0||i===row.length-1
      if(end)height*=.731
      const along=(b.y-a.y)/l
      const roll=clamp(p.dx*rx+p.dz*rz,-.683,.683)
      if(i){
        const prev=row[i-1]
        distance+=Math.hypot(p.x-prev.x,p.z-prev.z,p.y-prev.y)
      }
      const start=o.n
      for(let j=0;j<outline.length;j++){
        const [u,v]=outline[j],low=outline[Math.max(0,j-1)],high=outline[Math.min(outline.length-1,j+1)]
        const lateral=u*width*(end?.847:1.)
        const across=high[1]-low[1],up=high[0]-low[0]
        const r=across/(Math.hypot(up,across)||1)
        const ny=up/(Math.hypot(up,across)||1)
        const nx=-r*rx-ny*(along*dx/l+roll*rx*.697)
        const nz=-r*rz-ny*(along*dz/l+roll*rz*.697)
        const tint=clamp(.247+v*.735+(rng()-.5)*.092)
        const rise=lateral*roll*(1-.265*clamp(v))
        const color:Surface=[bush[0],187,.734,0,0,tint]
        const position:Shape=[p.x+lateral*rx,p.y+v*height+rise+(rng()-.5)*.035,p.z+lateral*rz]
        // Follow the surface arc instead of projecting the top texture
        // down a vertical cut. Store distances in metres.
        o.vertex(position,[nx,ny,nz],color,distance,lite?[0,.694,1.24,1.962,2.607,3.29][j]:j*.329)
        if(j&&last>=0)o.face(last+j-1,last+j,start+j,start+j-1)
      }
      if(end){
        const k=o.vertex([p.x+Math.sign(i-.5)*dx*.239/l,p.y+.304,p.z+Math.sign(i-.5)*dz*.239/l],
          [Math.sign(i-.5)*dx/l,.14,Math.sign(i-.5)*dz/l],[bush[0],187,.812,0,0,.57],distance+.43,1.643)
        for(let j=0;j<outline.length-1;j++){
          if(!i)o.tri(k,start+j+1,start+j)
          else o.tri(k,start+j,start+j+1)
        }
      }
      last=start
    }
  }

  function scatter(row:BedPoint[],tone:number,seed:number){
    const h=.807+.236*noise(seed*.37,14.1)

    for(let i=0;i<row.length-1;i++){
      const a=row[i],b=row[i+1]
      if(a.d>21.4)continue
      const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)
      if(l>2.53||l<.68)continue
      const scale=.869+.336*rng()
      const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5
      const y=(a.y+b.y)*.5
      const yaw=Math.atan2(dx,dz)
      const across=(a.dx*dz-a.dz*dx)/l
      const m=transform(x,y-.084,z,yaw,[scale,h*Math.hypot(across,(b.y-a.y)/l,1),Math.hypot(l,b.y-a.y)],-Math.atan2(b.y-a.y,l),Math.atan(across))
      const tint:Shape=tone===0?[1,.986,.91]:tone===1?[.978,1,1.05]:tone===2?[1.14,1,.89]:[.849,.98,.847]
      world.add('teaPluck'+Math.floor(3*rng()),m,39+rng()*8,tint,[57,rng()*TAU,0,0],false,0,false)
    }
  }

  const on=random(748)
  function fan(p:BedPoint,side:number){
    if(teaClearance(p.x,p.z)<3.1)return
    const q=katsura.at(p.s)
    const yaw=-q.a-Math.PI*.5*side+(on()-.5)*1.044
    const red=on()>.693
    const gain=.938+on()*.141
    world.add('teaFan',transform(p.x,p.y-.094,p.z,yaw,gain),614)
    const shaft=.691*Math.cos(.291)*gain
    const height=(7.38-.691*Math.sin(.291))*gain
    const rotation=transform(p.x+shaft*Math.sin(yaw),p.y+height-.094,p.z+shaft*Math.cos(yaw),yaw,gain,.291)
    const rate=on()<.279?1.2+on()*2.7:.017+on()*.089
    world.add('teaRotor'+Number(red),rotation,511,undefined,[58,on()*TAU,rate,0])
  }
  function lane(o:Geometry,s:number,width:number,side:number){
    const n=Math.ceil((width-5)*.469)
    const corner=(u:number,d:number)=>{
      const {x,z}=locate(s+u,d,side)
      return {x,z,u,v:d}
    }
    let a=corner(-1.153,5.54),b=corner(1.153,5.54)
    for(let j=1;j<=n;j++){
      const d=mix(5.54,width,j/n)
      const u=corner(-1.153,d),v=corner(1.153,d)
      drape(o,ground!,[a,b,v,u],path,.027)
      a=u;b=v
    }
  }
  for(const {points,id} of farmLanes){
    const o=new Geometry()
    let station=0
    const dir=points.map((_,i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(i+1,points.length-1)]
      const angle=Math.atan2(b.x-a.x,b.z-a.z)
      return [Math.cos(angle),-Math.sin(angle)]
    })
    function corner(i:number,u:number,v:number){
      const p=points[i]
      return {x:p.x+dir[i][0]*u,z:p.z+dir[i][1]*u,u,v}
    }
    for(let j=1;j<points.length;j++){
      const a=points[j-1],b=points[j]
      const end=station+Math.hypot(b.x-a.x,b.z-a.z)
      drape(o,ground,[corner(j-1,-1.159,station),corner(j-1,1.159,station),
        corner(j,1.159,end),corner(j,-1.159,end)],path,.022)
      station=end
    }
    world.register('sayoPath'+id,o,412)
  }
  for(const [id,[start,end,side,depth,across,tone]] of gardens.entries()){
    const o=new Geometry(8192),low=new Geometry(2048)
    const spacing=2.015+.102*rng()
    const total=end-start
    const n=Math.floor((across?total:depth-8)/spacing)
    const runs=Math.ceil((across?depth-7:total)/1.783)
    const shelf=depth-7.91
    function trim(line:BedPoint[],seed:number){
      slope(o,line,false,tone,seed)
      slope(low,line.filter((_,k)=>k%2===0||k===line.length-1),true,tone,seed)
      scatter(line,tone,seed)
    }
    for(let j=0;j<n;j++){
      const line:BedPoint[]=[]
      const q=(j+.5)/n
      for(let k=0;k<=runs;k++){
        const f=k/runs
        const s=mix(start,end,across?q:f)
        const d=teaMargin(s,side)+(across?f:q)*shelf
        const point=locate(s,d,side)
        if(teaClearance(point.x,point.z)>2.311)line.push(point)
        else if(line.length){
          if(line.length>2)trim(line,100*id+j)
          line.length=0
        }
      }
      if(line.length>2)trim(line,100*id+j)
    }
    const poles=1+Math.floor(total/65)
    const aisles=depth>82?2:1
    for(let j=0;j<poles;j++)for(let k=0;k<aisles;k++){
      const s=mix(start,end,(j+.39+.23*on())/poles)
      const d=(k+.317+on()*.182)*(depth-9)/aisles+7.8
      if(on()<.123)continue
      fan(locate(s,d,side),side)
    }
    if(start>6350){
      lane(o,start-3.191,depth-.59,side)
      lane(low,start-3.191,depth-.59,side)
    }
    const title='sayoRows'+id
    world.register(title,o,923)
    world.define(title+'_lite',low)
  }
}
