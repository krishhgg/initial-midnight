import { angle, distance, type Point } from './math'
import { arcade, coast, main, nearest, Road, Route, streets, harumi,umekita,nanko,minato,shin,type Knot } from './roads'
import { crossings } from './signals'
import type { Vehicle } from './dynamics'

type Leg=[Road,number?,number?]
export type Closure=Point&{a:number,span:number,turn:number,y:number,dx:number,dz:number}
const shore=(x:number)=>coast.project(x,900).s

// Offset the racing line inside each right-angle turn. The pavement itself
// stays in the street network, so both drivers have the full intersection.
function racingLine(id:string,legs:Leg[]){
  const path=new Route(legs),knots:Knot[]=[]
  const bendAt=(i:number)=>[path.parts[i].road,path.parts[i+1]?.road].reduce((r,p)=>p?.kind==='shin'?Math.min(r,1.082*p.width):r,10.918)
  const sample=(s:number)=>{const p=path.at(s);knots.push([p.x,p.z,p.y])}
  for(const [i,part] of path.parts.entries()){
    const first=i===0,last=i===path.parts.length-1
    const radius=bendAt(i)
    const start=part.start+(first?0:bendAt(i-1)),end=part.end-(last?0:radius)
    const intervals=Math.ceil((end-start)/6.2)
    for(let j=0;j<=intervals;j++)sample(start+(end-start)*j/intervals)
    if(last)continue
    const before=path.at(end),after=path.at(part.end+radius)
    const f=radius*.55228475
    const u=before.x+f*Math.sin(before.a),v=before.z-f*Math.cos(before.a)
    const w=after.x-f*Math.sin(after.a),h=after.z+f*Math.cos(after.a)
    for(let j=1;j<8;j++){
      const t=j/8,s=1-t
      const x=before.x*s**3+3*s*t*(u*s+w*t)+after.x*t**3
      const z=before.z*s**3+3*s*t*(v*s+h*t)+after.z*t**3
      knots.push([x,z,before.y])
    }
  }
  return new Road(id,'town',10,knots)
}

function cordons(line:Road){
  const result:Closure[]=[]
  for(const crossing of crossings){
    const visits=line.points.filter((p,i,points)=>distance(p,crossing)<8&&
      distance(points[Math.max(i-1,0)],crossing)>=distance(p,crossing)&&
      distance(points[Math.min(i+1,points.length-1)],crossing)>distance(p,crossing))
    if(!visits.length)continue
    const through=visits.map(p=>({from:line.at(p.s-26).a,to:line.at(p.s+26).a}))
    for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){
      if(through.some(({from,to})=>Math.cos(a-from)<-.89||Math.cos(a-to)>.89))continue
      const dx=Math.sin(a),dz=-Math.cos(a)
      const x=crossing.x+dx*10.15,z=crossing.z+dz*10.15
      const approach=through.find(({from})=>Math.cos(a-from)>.89)
      const turn=approach?Math.sign(angle(approach.to-approach.from)):0
      const surface=nearest(x,z)
      if(surface&&surface.d<.85&&Math.abs(Math.cos(surface.a-a))>.92){
        result.push({x,z,a,dx,dz,span:surface.road.width*.5+.53,turn,y:surface.y})
      }else if(turn){
        // T junction. Keep the sign on the shoulder of the cross street.
        const street=crossing.roads.find(p=>Math.abs(Math.cos(p.a-a))<.34)!
        const depth=street.road.width*.5+.77
        result.push({x:crossing.x+dx*depth,z:crossing.z+dz*depth,a,dx,dz,span:3.72,turn,y:street.y})
      }
    }
  }
  return result
}

export class Circuit extends Route{
  readonly lapLength:number
  readonly barriers:Closure[]
  readonly gates:number[]=[]
  constructor(id:string,legs:Leg[],readonly laps:number){
    const line=racingLine(id,legs)
    super(Array.from({length:laps},()=>[line]))
    this.lapLength=line.length
    this.barriers=cordons(line)
    // Place split flags on the straights, beyond the pedestrian crossings.
    const checkpoints=Math.round(line.length/186)
    for(let lap=0;lap<laps;lap++){
      for(let j=1;j<checkpoints;j++){
        let s=j*line.length/checkpoints
        const p=line.at(s)
        if(crossings.some(q=>distance(p,q)<29)){
          for(const delta of [47,-44,31,-29,58,-56,69,-68]){
            if(s+delta<31||s+delta>line.length-31)continue
            const q=line.at(s+delta)
            if(crossings.every(c=>distance(q,c)>25.5)){s+=delta;break}
          }
        }
        this.gates.push(lap*line.length+s)
      }
      if(lap<laps-1)this.gates.push(line.length*(lap+1))
    }
  }
  lap(s:number){return Math.min(this.laps,1+Math.floor(s/this.lapLength))}
  collide(v:Vehicle){
    const c=v.spec,fx=Math.sin(v.a),fz=-Math.cos(v.a)
    for(const b of this.barriers){
      if(Math.abs(b.x-v.x)>10||Math.abs(b.z-v.z)>10)continue
      for(const sign of [-1,1]){
        const arm=v.center+sign*(c.length-c.width)*.5
        const ux=v.x+fx*arm-b.x,uz=v.z+fz*arm-b.z
        const plane=ux*b.dx+uz*b.dz
        if(plane< -1.68||plane>2.43)continue
        const across=uz*b.dx-ux*b.dz
        if(Math.abs(across)>b.span+c.width*.47)continue
        const depth=c.width*.5+.34+plane
        if(depth>0)v.hit(-b.dx,-b.dz,depth,arm)
      }
    }
  }
}

const grandstand=harumi.project(1817,300).s
const center=minato[0].project(1724,52).s
// Snake west through both Minato shopping streets, then use the long
// right-hander to set up a pass on the return to the Harumi grandstand.
export const nankoGP=new Circuit('nanko-gp',[
 [harumi,grandstand,harumi.project(1490,300).s],
 [umekita,0,umekita.project(1490,52).s],
 [minato[0],0,center],[nanko,nanko.project(1724,52).s,nanko.project(1724,-196).s],
 [minato[1],minato[1].project(1724,-196).s,0],[umekita,umekita.project(1490,-196).s],
 [nanko,nanko.project(1724,-438).s,nanko.project(1984,300).s],
 [harumi,harumi.length,grandstand]
],2)
const ginzaStreets:Leg[]=[
  [arcade,55,465],[streets[2],180,0],[main,605,860],[streets[3]],
  [coast,shore(400),shore(-90)],[streets[1],360,0],[main,370,140],[streets[0],0,180],[arcade,0,55],
]
export const ginzaRun=new Circuit('ginza-circuit',ginzaStreets,1)
export const ginzaCup=new Circuit('ginza-cup',ginzaStreets,2)
export const aoiCup=new Circuit('aoi-cup',[[main,76],[coast],[main,0,76]],2)

export const lakesideGP=new Circuit('mizuno-gp',[
  [main,52],[coast,0,shore(400)],[streets[3],360,180],[arcade,720,0],[streets[0],180],
  [coast,shore(-320)],[main,0,52],
],2)

// A narrow arcade and a fast pair of bends behind Harumi give the
// southern circuit a different rhythm from the waterfront straights.
const [nakamise,suzuran,futo,hoshino,sumire,akane,ginan,shinmachi]=shin
const u=(z:number)=>umekita.project(1490,z).s
const bay=(x:number,z:number)=>nanko.project(x,z).s
const east=(x:number)=>harumi.project(x,300).s
const southMarket=(x:number)=>minato[0].project(x,52).s
const ak=(x:number)=>akane.project(x,174).s
const northLoop:Leg[]=[
  [nakamise,187],[hoshino,hoshino.project(1614,-315).s,hoshino.project(1860,-315).s],
  [futo,futo.project(1860,-315).s,futo.project(1860,-438).s],[ginan,136],
  [nanko,bay(1984,-438),bay(1984,174)],[akane,akane.length,ak(1614)],
  [nakamise,126,187],
]
const southLoop:Leg[]=[
  [shinmachi,51],[harumi,east(1421),east(1490)],[umekita,0,u(-74)],
  [sumire],[nanko,bay(1724,-74),bay(1724,52)],[minato[0],southMarket(1724),southMarket(1860)],
  [suzuran,suzuran.length,suzuran.project(1860,174).s],[akane,ak(1860),ak(1614)],
  [nakamise,126,0],[shinmachi,0,51],
]
export const courier=new Circuit('courier',northLoop,1)
export const lantern=new Circuit('lantern',southLoop,2)
export const localRuns=[new Route(northLoop),new Route(southLoop)]

// Commuters use short connected loops so every side street carries both
// directions of traffic, including the blocks outside the race closures.
const onNorth=(x:number)=>hoshino.project(x,-315).s
const station=(r:Road,x:number,z:number)=>r.project(x,z).s
export const shoppingRuns=[
  new Route([[akane,0,ak(1614)],[nakamise,126],[hoshino,onNorth(1614),0],[umekita,u(-315),u(174)]]),
  new Route([[suzuran],[minato[0],southMarket(1860),southMarket(1614)],
    [nakamise,station(nakamise,1614,52),0],[harumi,east(1614)],
    [nanko,bay(1984,300),bay(1860,461)]]),
  new Route([[futo],[nanko,bay(1860,-624),bay(1984,-196)],
    [minato[1],minato[1].length,station(minato[1],1860,-196)]]),
  new Route([[hoshino],[nanko,bay(1984,-315),bay(1984,-196)],
    [minato[1],minato[1].length,0],[umekita,u(-196),u(-315)]]),
  new Route([[ginan,0,136],[futo,station(futo,1860,-438),station(futo,1860,-624)],
    [nanko,bay(1860,-624),bay(1724,-438)]]),
  new Route([[shinmachi],[harumi,east(1421),east(1614)]])
]
