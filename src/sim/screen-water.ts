import {random,clamp,smooth,TAU} from './math'

// The two rubber edges in cabin.py sit on this plane, in metres. Positive
// X goes towards the passenger. The left-hand-drive NSX mirrors the plane.
export const glass={left:-.359,right:1.497,top:.831,bottom:-.097}
export const blade={near:.1855,far:.6925,park:.013,sweep:1.882,second:.625}
export const sweepAngle=(phase:number)=>blade.park+.5*blade.sweep*(1-Math.cos(TAU*phase))
export const maxBeads=5696
export const sashHeight=.438
const strips=64
const slots=strips*2
const pitch=.012,columns=158,rows=81
const threshold=.00001
const small=1.597
const near2=blade.near**2,far2=blade.far**2
const origin=glass.left
const inBounds=(x:number,y:number)=>x>origin&&x<glass.right&&y>glass.bottom&&y<glass.top
const cell=(x:number,y:number)=>1+Math.floor((x-origin)/pitch)+(1+Math.floor((y-glass.bottom)/pitch))*columns
const bin=(radius:number)=>Math.min(strips-1,Math.floor(strips*(radius-blade.near)/(blade.far-blade.near)))

// Integrate both halves of a sweep, including the turnaround between two
// display frames. A parked blade can still catch a descending bead.
export function sweptRange(from:number,to:number){
  const a=sweepAngle(from),b=sweepAngle(to)
  const reversal=from<=.5&&to>=.5
  const park=from>to
  const low=park?blade.park:Math.min(a,b)
  const high=reversal?blade.park+blade.sweep:Math.max(a,b)
  return {loX:Math.cos(low),loY:Math.sin(low),hiX:Math.cos(high),hiY:Math.sin(high)}
}
type Sector=ReturnType<typeof sweptRange>

export function intercepted(s:Sector,x:number,y:number){
  for(let j=0;j<2;j++){
    const u=x-j*blade.second
    const r2=u*u+y*y
    if(r2<near2||r2>far2)continue
    if(y*s.loX-u*s.loY<-.0031||u*s.hiY-y*s.hiX<-.0031)continue
    return j*strips+bin(Math.sqrt(r2))
  }
  return -1
}

// The time since the last passage seeds a car already in the rain, e.g.
// after switching to a replay or moving from the chase camera to the seat.
export function lastWipe(x:number,y:number,phase:number){
  let ago=Infinity
  for(let j=0;j<2;j++){
    const u=x-j*blade.second
    const r2=u*u+y*y
    if(r2<near2||r2>far2)continue
    const angle=Math.atan2(y,u)-blade.park
    if(angle<0||angle>blade.sweep)continue
    const at=Math.acos(1-2*angle/blade.sweep)/TAU
    ago=Math.min(ago,(1+phase-at)%1,(phase+at)%1)
  }
  return ago
}

export interface Wind {
  rain:number // liquid reaching the glass
  speed:number // longitudinal airspeed
  lateral:number // apparent slip towards the passenger
  corner:number // lateral acceleration towards the passenger
  travel?:number // fraction of side glass below the weatherstrip
}

export class Windscreen {
  count=0
  // Centres in glass space. Radius is in millimetres.
  x=new Float32Array(maxBeads)
  y=new Float32Array(maxBeads)
  r=new Float32Array(maxBeads)
  vx=new Float32Array(maxBeads)
  vy=new Float32Array(maxBeads)
  age=new Float32Array(maxBeads)
  pin=new Float32Array(maxBeads)
  seed=new Float32Array(maxBeads)
  head=new Int16Array(rows*columns)
  chain=new Int16Array(maxBeads)
  load=new Float32Array(slots)
  previous=0
  clock=0
  drops=0
  captures=0
  unions=0
  rng=random(512753)
  constructor(readonly side:-1|0|1=0){}
  // Each side window has its own weatherstrip. Coordinates move with
  // the glass. A bead scraped off at the sill stays gone when it rises.
  bottom(wind:Wind){return this.side?sashHeight*clamp(wind.travel??0):glass.bottom}
  get top(){return this.side?sashHeight:glass.top}
  reset(phase:number,wind:Wind){
    this.count=this.drops=this.clock=this.captures=this.unions=0
    this.previous=phase
    this.rng=random(512753+1237*this.side)
    this.load.fill(0)
    const bottom=this.bottom(wind)
    const area=(this.top-bottom)/(glass.top-glass.bottom)
    const rate=.559+.708*wind.rain
    const initial=Math.ceil((2573+wind.rain*2658)*wind.rain*area*(this.side?.692:1))
    for(let i=0;i<initial;i++){
      const x=origin+(glass.right-origin)*this.rng(),y=bottom+(this.top-bottom)*this.rng()
      const age=2.117*this.rng()
      if(!this.side&&age*rate>=lastWipe(x,y,phase))continue
      this.create(x,y,this.radius(),age)
    }
  }
  radius(){
    const q=this.rng()
    return (.376+q*q*(.841+1.529*q*q))*(this.side?.921:1)
  }
  create(x:number,y:number,r:number,age=0,vx=0,vy=0){
    if(this.count>=maxBeads||!inBounds(x,y))return
    const i=this.count++
    this.x[i]=x;this.y[i]=y
    this.vx[i]=vx;this.vy[i]=vy
    this.r[i]=r;this.age[i]=age
    this.pin[i]=small+.974*this.rng()
    this.seed[i]=this.rng()
  }
  remove(i:number){
    const last=--this.count
    if(last===i)return
    this.x[i]=this.x[last];this.y[i]=this.y[last]
    this.r[i]=this.r[last];this.age[i]=this.age[last]
    this.vx[i]=this.vx[last];this.vy[i]=this.vy[last]
    this.seed[i]=this.seed[last];this.pin[i]=this.pin[last]
  }
  // A running drop absorbs neighbouring beads. Merge volume and momentum
  // in a 3x3 cell neighbourhood. Clear absorbed slots after the traversal
  // so a linked index never changes while it is still being used.
  merge(){
    this.head.fill(-1)
    for(let i=0;i<this.count;i++){
      const slot=cell(this.x[i],this.y[i])
      this.chain[i]=this.head[slot]
      this.head[slot]=i
    }
    for(let i=0;i<this.count;i++){
      let r=this.r[i]
      if(!r||Math.abs(this.vx[i])+Math.abs(this.vy[i])<.008)continue
      const x=this.x[i],y=this.y[i],slot=cell(x,y)
      for(let j=slot-columns;j<=slot+columns;j+=columns){
        for(let k=j-1;k<=j+1;k++){
          for(let other=this.head[k];other>=0;other=this.chain[other]){
            if(i===other)continue
            const s=this.r[other]
            if(s<=0)continue
            const dx=this.x[other]-x,dy=this.y[other]-y
            const touch=(r+s)*.001
            if(dx*dx+dy*dy>touch*touch)continue
            const mass=r*r*r+s*s*s
            const share=s*s*s/mass
            this.vx[i]+=(this.vx[other]-this.vx[i])*share
            this.vy[i]+=(this.vy[other]-this.vy[i])*share
            this.x[i]+=(this.x[other]-this.x[i])*share
            this.y[i]+=(this.y[other]-this.y[i])*share
            this.r[i]=r=Math.min(4.54,Math.cbrt(mass))
            this.r[other]=0
            this.unions++
          }
        }
      }
    }
    for(let i=this.count-1;i>=0;i--)if(!this.r[i])this.remove(i)
  }
  step(wind:Wind,phase:number,dt:number){
    const s=sweptRange(this.previous,phase)
    const speed=Math.max(0,wind.speed)
    const rush=smooth(0,56,speed)
    const rain=clamp(wind.rain)
    this.clock+=dt
    const bottom=this.bottom(wind)
    const area=(this.top-bottom)/(glass.top-glass.bottom)
    const rate=this.side?(734+1109*rush):1842+3557*rush
    this.drops+=dt*rain*area*rate
    while(this.drops>=1){
      this.drops--
      this.create(origin+(glass.right-origin)*this.rng(),bottom+(this.top-bottom)*this.rng(),this.radius())
    }
    const inertia=1-Math.exp(-dt*9.55)
    const cooling=dt*(.089+.264*(1-rain)+.069*rush)
    const slope=this.side?-.231+.049*rush:-.162+speed*speed*.000238
    const along=clamp(wind.speed*Math.abs(wind.speed)*.000239,-.242,.67)
    const lateral=clamp(-.0072*wind.lateral-.0081*wind.corner,-.263,.263)
    let moving=0
    for(let i=this.count-1;i>=0;i--){
      const vx=this.vx[i],vy=this.vy[i]
      const age=this.age[i]+=dt
      let radius=this.r[i]
      const slip=Math.abs(vx)+Math.abs(vy)
      const threshold=this.pin[i]-.83*rush-.32*(slip>.059?1:0)
      const run=smooth(threshold-.457,threshold+.63,radius)
      const start=this.x[i],top=this.y[i]
      const gust=this.side?along:(start-.544)*(.243*rush)+lateral
      // Wetting hysteresis holds a small drop in place until it takes
      // on water. A moving bead leaves a narrow trail and loses mass.
      if(run>.001||slip>.0008){
        const turn=this.seed[i]*79
        const meander=.017*Math.sin(turn+top*184+this.clock*.862)+.041*Math.sin(turn*.5+top*67)
        const fast=1+.343*(radius-2.13)
        const u=this.vx[i]+=inertia*(run*fast*(gust+meander)-vx)
        const v=this.vy[i]+=inertia*(run*fast*slope-vy)
        this.x[i]+=dt*u;this.y[i]+=dt*v
        radius-=dt*(.258+slip*1.418)
        moving++
      }
      radius-=cooling*(1+.74*smooth(3.47,6.812,age))
      this.r[i]=radius
      const x=this.x[i],y=this.y[i]
      if(radius<.269||!inBounds(x,y)||y<bottom){this.remove(i);continue}
      if(this.side)continue
      const hit=intercepted(s,x,y)
      if(hit>=0){
        this.load[hit]+=radius*radius*radius
        this.captures++
        this.remove(i)
      }
    }
    if(!this.side)this.shed(phase,dt)
    if(moving)this.merge()
    this.previous=phase
  }
  shed(phase:number,dt:number){
    const angle=sweepAngle(phase),turn=sweepAngle(this.previous)
    const stopped=angle>blade.park+blade.sweep-.04||angle<blade.park+.04
    const rate=Math.min(1,Math.abs(angle-turn)/Math.max(.0001,dt)*.129)
    const c=Math.cos(angle),s=Math.sin(angle)
    const outward=1-Math.exp(-dt*37*rate*rate)
    const bleed=Math.exp(-dt*(stopped?11:1.192))
    for(let j=slots-1;j>=0;j--){
      let mass=this.load[j]
      if(mass<threshold)continue
      const col=j%strips
      const bladeX=j>=strips?blade.second:0
      if(col<strips-1){
        const along=mass*outward*(.214+.713*col/strips)
        mass-=along
        this.load[j+1]+=along
      }
      if(mass>1.81&&(col===strips-1||stopped)){
        const out=col===strips-1?1:-1
        const r=bladeRadius(col)+(out>0?.018:0)
        const distance=out>0?.013:angle>1?-.022:.02
        const bead=Math.min(mass,3.5+23*this.rng())
        const shove=angle>=turn?.114:-.114
        this.create(bladeX+r*c+distance*s,r*s-distance*c,Math.cbrt(bead),.072,
          .088*c-shove*s,.156*s+shove*c)
        mass-=bead
      }
      this.load[j]=mass*bleed
    }
  }
  advance(wind:Wind,phase:number,dt:number){
    if(dt<=0)return
    const n=Math.max(1,Math.min(9,Math.ceil(dt*60-.00001)))
    const start=this.previous
    const travel=phase-start+(phase<start?1:0)
    for(let i=1;i<=n;i++)this.step(wind,i===n?phase:(start+travel*i/n)%1,Math.min(.024,dt/n))
  }
}

export function bladeRadius(column:number){
  return blade.near+(column+.5)*(blade.far-blade.near)/strips
}
export const bladeBins=strips
