import { angle, clamp, distance, type Point } from './math'
import {shoppingStreets} from './shin'
import { laneways,apron, roads, Route, sectors, streets, type Road } from './roads'
import {gulfIntersections} from './bay'
import type { Vehicle } from './dynamics'
import { onApron, surfaceAt } from './yard'
import {inGarage,parkingRoad,rooftopPoint} from './parking-road'
import {parking,deckName,parkingFloor,flightStart} from './parking'
import {lookout,onLookout} from './lookout'

export type Waypoint = { road:Road,s:number,name:string,offset?:number,direction?:number }
export type Destination = {road:Road,s:number}
const streetsById:Record<string,string>={...Object.fromEntries(shoppingStreets.map(s=>[s.id,s.name])),market:'Market street',arcade:'Ginza arcade',link0:'West Gate',link1:'Park street',link2:'Nishiki',link3:'East Gate',aoi:'Lakeshore',minato0:'Minato street',minato1:'Seaside avenue',baygate:'Nanko gate'}
type Link = [Road,number,number]
type Mark = {s:number,node:number}

// Every road meets the network at an endpoint. The market arcades also have
// through-crossings halfway along the four cross streets.
const nodes:Point[]=[]
const driveways=[...roads,lookout,parkingRoad]
const junctions=new Map<Road,Mark[]>(driveways.map(road=>[road,[]]))
function junction(p:Point){
  if(nodes.some(q=>distance(p,q)<.55))return
  const node=nodes.push(p)-1
  for(const road of driveways){
    const hit=road.project(p.x,p.z)
    if(hit.d<.5){
      const link=junctions.get(road)!
      link.push({node,s:hit.s})
      if(road.length-hit.s>1&&distance(p,road.points.at(-1)!)<.5)link.push({node,s:road.length})
      if(hit.s>1&&distance(p,road.points[0])<.5)link.push({node,s:0})
    }
  }
}
for(const road of driveways){
  junction(road.points[0])
  // The roof has no junction with the road directly beneath it.
  if(road!==parkingRoad)junction(road.points.at(-1)!)
}
for(const crossing of [...gulfIntersections,...laneways])junction(crossing)
junction({x:1479,z:778})
for(const road of streets)junction(road.at(road.length/2))

export function pin(x:number,z:number):Waypoint{
  if(inGarage(x,z))return x<parking.edge?{name:'Nanko entrance',road:parkingRoad,s:24}:{name:'Nanko rooftop',road:parkingRoad,s:rooftopPoint,offset:0,direction:-1}
  if(onLookout(x,z))return {name:'Tsubaki lookout',road:lookout,s:clamp(lookout.project(x,z).s,6,48)}
  // A click in the forest snaps to the closest accessible point on a road.
  const p=roads.map(road=>road.project(x,z)).sort((a,b)=>a.d-b.d)[0]
  return {name:streetsById[p.road.id]??sectors[p.road.kind],road:p.road,s:p.s}
}

export function directions(start:Destination,end:Destination){
  const source=nodes.length,goal=source+1
  const adj=Array.from({length:goal+1},()=>[] as {node:number,link:Link}[])
  for(const [road,marks] of junctions){
    const line=marks.slice()
    if(start.road===road)line.push({node:source,s:clamp(start.s,0,road.length)})
    if(end.road===road)line.push({node:goal,s:clamp(end.s,0,road.length)})
    line.sort((a,b)=>a.s-b.s)
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i]
      adj[a.node].push({node:b.node,link:[road,a.s,b.s]})
      adj[b.node].push({node:a.node,link:[road,b.s,a.s]})
    }
  }
  const best=adj.map(()=>Infinity),seen=adj.map(()=>false)
  const prev=adj.map(()=>({node:-1,link:null as Link|null}))
  best[source]=0
  for(;;){
    let id=-1
    for(let i=0;i<adj.length;i++)if(!seen[i]&&(id<0||best[i]<best[id]))id=i
    if(id===goal)break
    if(id===-1||!Number.isFinite(best[id]))throw Error('Disconnected road network')
    seen[id]=true
    for(const {node,link} of adj[id]){
      const cost=best[id]+Math.abs(link[1]-link[2])
      if(cost>=best[node])continue
      best[node]=cost
      prev[node]={node:id,link}
    }
  }
  const pieces:Link[]=[]
  for(let id=goal;id!==source;id=prev[id].node){
    const [road,a,b]=prev[id].link!
    if(Math.abs(a-b)<1e-4)continue
    const head=pieces[0]
    if(head&&head[0]===road&&Math.abs(head[1]-b)<.001)head[1]=a
    else pieces.unshift([road,a,b])
  }
  if(!pieces.length)pieces.push([end.road,end.s,end.s])
  return new Route(pieces)
}

export class Navigation {
  route:Route
  progress=0
  reroute=0
  backward=false
  destination:ReturnType<Road['at']>
  constructor(public target:Waypoint,position:Point&{y?:number}){
    this.route=directions(surfaceAt(position.x,position.z,position.y)??pin(position.x,position.z),target)
    this.destination=target.road.at(target.s)
  }
  get remaining(){return this.route.length-this.progress}
  get turn(){
    if(this.backward)return {kind:'Turn around',m:0,side:-1}
    const r=this.route
    const current=r.parts.find(p=>this.progress<p.end)
    if(current?.road===parkingRoad){
      const s=current.from+(this.progress-current.start)*current.sign
      const level=parkingFloor(s),up=current.sign>0
      const change=flightStart(up?level:level-1)+(up?parking.straight:0)
      const m=(change-s)*current.sign
      if(m>1&&m<current.end-this.progress)return {kind:(up?'Up to ':'Down to ')+deckName(level+(up?1:-1)),m,side:0}
    }
    for(let i=0;i<r.parts.length-1;i++){
      const edge=r.parts[i].end
      if(edge<this.progress+1)continue
      const a=r.at(Math.max(0,edge-5)),b=r.at(Math.min(r.length,edge+5))
      const d=angle(b.a-a.a)
      if(Math.abs(d)>.381)return {kind:d>0?'Turn right':'Turn left',m:edge-this.progress,side:Math.sign(d)}
    }
    return {kind:'Destination',m:this.remaining,side:0}
  }
  step(v:Vehicle,dt:number){
    if(distance(v,this.destination)<14&&Math.abs(v.y-this.destination.y)<(this.target.road===parkingRoad?1.72:7)||this.target.road===apron&&onApron(v.x,v.z)&&v.z>750)return true
    if(this.target.road!==apron&&onApron(v.x,v.z)){
      this.backward=false
      return false
    }
    if(onLookout(v.x,v.z)&&this.target.road!==lookout){
      this.backward=false
      return false
    }
    this.reroute=Math.max(0,this.reroute-dt)
    const {s,d}=this.route.along(v.x,v.z,this.progress)
    const here=d<Math.max(8,(v.road?.road.width??0)*.5+1)&&Math.abs(this.route.at(s).y-v.y)<(v.road?.road===parkingRoad?1.91:7)
    if(here)this.progress=s
    if(!here&&this.reroute===0){
      const pos=surfaceAt(v.x,v.z,v.y)
      if(pos){
        this.route=directions(pos,this.target)
        this.progress=0
        this.reroute=.6
      }
    }
    const aim=this.route.at(Math.min(this.route.length,this.progress+2.2))
    this.backward=Math.cos(aim.a-v.a)<(this.backward?-.12:-.50)
    return false
  }
}
