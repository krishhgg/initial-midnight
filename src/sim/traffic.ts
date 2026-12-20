import {localRuns,shoppingRuns} from './circuit'
import vehicleTypes from './fleet.json'
import { cars, type Car } from './cars'
import { crossings, lamp, offset } from './signals'
import { Vehicle, idle, stepTime, type Input } from './dynamics'
import { contact, resolveWalls } from './race'
import { angle, clamp, distance, mix, random, smooth, wrap } from './math'
import { arcade, coast, gorge, karasu, main, momiji, kogane, inaho, yunoki, pass, ridge, Route, streets, hakuro, tsukimi, unkai, iroha, harumi,nanko,umekita,minato,shiosai,sakae,kozue,helix,quay,court,bayshoreLap,tsubaki,katsura,sayo,azami,type Sample } from './roads'

const townRoute=new Route([[main],[coast]])
const mountainRoute=new Route([[pass],[main,140,860],[ridge]])
const byFalls=pass.project(-531,39).s,byTunnel=gorge.project(-889,32).s
const westRoute=new Route([[karasu],[gorge,byTunnel,0],[pass,byFalls,0]])
const riverRoute=new Route([[gorge],[main,0,140],[pass,pass.length,byFalls]])
const eastRoute=new Route([[momiji],[coast,coast.project(692,624).s,0],[main,main.length,860],[ridge,0,ridge.project(486,-793).s]])
const localRoute=new Route([[arcade],[streets[3],180],[coast,coast.project(400,900).s,coast.project(-320,900).s],[streets[0],360,180]])
const gridRoute=new Route([[streets[1]],[coast,coast.project(-90,900).s,coast.project(145,900).s],[streets[2],360,0],[main,605,370]])
const highRoad=kogane.project(-1443,-869).s, riceGate=kogane.project(-2131,-118).s
const westPass=new Route([[kogane],[gorge,gorge.project(-940,454).s,byTunnel],[karasu,karasu.length,karasu.project(-1172,-737).s]])
const throughSpa=new Route([[yunoki],[inaho,inaho.project(-1360,86).s,0],[kogane,riceGate,highRoad]])
const terraced=new Route([[inaho],[kogane,kogane.project(-1250,550).s,riceGate]])
const eastBridge=hakuro.project(119,-1611).s,westBridge=tsukimi.project(-1490,-1681).s
const scenicOverlook=unkai.project(-1188,-1844).s,baseStation=karasu.project(-772,-1193).s
const mountaintop=new Route([[hakuro,eastBridge],[tsukimi,0,westBridge],[unkai,unkai.length,0]])
const westernAlps=new Route([[iroha],[unkai,scenicOverlook],[tsukimi,westBridge],
  [kogane,kogane.project(-1871,-1080).s,0],[karasu,karasu.project(-1172,-737).s,baseStation]])
const northLoop=new Route([[hakuro,0,eastBridge],[unkai,0,scenicOverlook],[iroha,iroha.length,0],
  [karasu,baseStation,0],[ridge,ridge.length,ridge.project(486,-793).s],[momiji,0,momiji.project(796,-948).s]])
const chuo=new Route([[harumi,harumi.project(1490,300).s,harumi.project(1724,300).s],
  [nanko,nanko.project(1724,300).s,nanko.project(1724,-438).s],[umekita,umekita.length,0]])
const nankoRoute=new Route([[nanko]])
const crossTown=new Route([[minato[0]],[nanko,nanko.project(1984,52).s,nanko.project(1984,-196).s],
 [minato[1],minato[1].length,0],[umekita,umekita.project(1490,-196).s,umekita.project(1490,52).s]])
const hillFork=sakae.project(1365,-550).s,branch=harumi.project(1340,300).s
const hillRoad=new Route([[sakae,0,hillFork],[kozue],[harumi,branch,0],
  [momiji,momiji.project(1010,372).s,momiji.project(1094,173).s]])
const cottages=new Route([[sakae,hillFork],[umekita,umekita.project(1583,-438).s,0],
  [harumi,harumi.project(1490,300).s,branch],[kozue,kozue.length,0]])
// Feed the elevated road from the parking area. The main straight wraps
// across the start line, so both halves of the circle are included.
const interchange=new Route([[helix],[shiosai,shiosai.project(1834,554).s,0],
  [shiosai,shiosai.length,shiosai.project(1515,554).s],[court],[quay,quay.project(1515,804).s]])
const teaFork=katsura.project(sayo.points[0].x,sayo.points[0].z).s
export const westRuns=[
  new Route([[azami],[katsura,0,teaFork],[sayo],[kogane,riceGate,kogane.project(-1871,-1080).s],
    [tsukimi,tsukimi.length,tsukimi.project(-2164,-1841).s]]),
  new Route([[katsura,teaFork],[tsubaki],[coast,coast.project(-580,708).s,coast.project(-320,900).s],
    [streets[0],360,0],[main,140,0],[gorge,gorge.length,gorge.project(-940,454).s],
    [kogane,kogane.length,riceGate],[sayo,sayo.length,0]]),
]
const localPaint=['#efe8dd','#3e525e','#e8ece9','#91a7b4','#bf4741','#273442','#786c62','#c6d7ca']
export const fleet:Car[]=vehicleTypes.map(c=>({
  ...cars[0],...c,track:c.width-.189,torque:111,power:87,front:.53,
}))

// Sample the left lane in order of travel. Smooth the centre of intersections
// into arcs that can be followed with a finite steering angle.
const giveWay=[
  {x:-580,z:708},{x:-2164,z:-1841},{x:-2250.61,z:-132.10},
  {x:1515,z:554},{x:1834,z:554},{x:1515,z:804},
  {x:1094,z:173},{x:1365,z:-550},{x:1340,z:300},{x:1010,z:372},{x:1583,z:-438},
  {x:1380,z:-930},{x:1360,z:511},{x:857,z:-890},
  {x:796,z:-948},{x:-1871,z:-1080},{x:119,z:-1611},{x:-1490,z:-1681},{x:-1188,z:-1844},{x:-772,z:-1193},
  {x:-1443,z:-869},{x:-1172,z:-737},{x:-940,z:454},{x:-2131,z:-118},{x:-1360,z:86},{x:-1250,z:550},
  {x:-476,z:541},{x:0,z:-1120},{x:-531,z:39},{x:-889,z:32},
  {x:486,z:-793},{x:692,z:624},{x:788,z:497},{x:691,z:722}
].map(point=>({...point,phase:-1}))
type Stop={s:number,phase:number,crossing:typeof giveWay[number],through:boolean,turn:number}
export class Lane {
  points:Sample[]=[]
  stops:Stop[]=[]
  length=0
  constructor(readonly route:Route,readonly sign:number){
    const count=Math.round(route.length/1.65)
    // On the inside of an acute junction the offset curves actually
    // double back. Move away from the kerb for the approach, then take
    // a wider arc through the crossing before returning to the left.
    const tight=route.parts.flatMap(p=>{
      const turn=sign*angle(route.at(wrap(p.start+5,route.length)).a-route.at(wrap(p.start-5,route.length)).a)
      return turn<-.731?[{s:p.start,angle:-turn}]:[]
    })
    const inset=new Float32Array(count)
    const samples=Array.from({length:count},(_,i)=>{
      const s=i*route.length/count
      const road=route.parts.find(p=>s<p.end)!.road
      const offset=road===shiosai?5.841:Math.min(2.81,road.width*.229)
      let w=0
      for(const arc of tight){
        const ds=Math.abs(arc.s-s)
        w=Math.max(w,smooth(29,10,Math.min(ds,route.length-ds))*smooth(.73,2.089,arc.angle))
      }
      inset[i]=w
      return route.at(s,-sign*offset*(1-.622*w))
    })
    for(let i=0;i<count;i++){
      const index=wrap(sign*i,count)
      let x=0,y=0,z=0
      const diameter=7+Math.round(3*inset[index])
      for(let j=1-diameter;j<diameter;j++){
        const q=samples[wrap(index+j,count)],w=(diameter-Math.abs(j))/(diameter*diameter)
        x+=q.x*w;y+=q.y*w;z+=q.z*w
      }
      const prev=this.points.at(-1)
      if(prev)this.length+=distance(prev,{x,z})
      this.points.push({x,y,z,a:0,s:this.length,slope:0,bend:0,bank:samples[index].bank*sign})
    }
    this.length+=distance(this.points[0],this.points.at(-1)!)
    this.points.forEach((p,i)=>{
      const a=this.points[wrap(i-1,count)],b=this.points[(i+1)%count]
      p.a=Math.atan2(b.x-a.x,a.z-b.z)
      p.slope=(b.y-a.y)/distance(b,a)
    })
    this.points.forEach((p,i)=>{
      const a=this.points[wrap(i-1,count)],b=this.points[(i+1)%count]
      p.bend=angle(b.a-a.a)/distance(a,b)
    })
    for(const crossing of [...crossings,...giveWay]){
      // A circular bus or delivery route can revisit the same crossing
      // on the perpendicular street. Find a stop line for every approach,
      // including an approach that spans the start of the route.
      const entries:{near:Sample,d:number}[]=[]
      for(const p of this.points){
        if(Math.abs(p.x-crossing.x)>8||Math.abs(p.z-crossing.z)>8)continue
        const d=distance(p,crossing)
        if(d>=8)continue
        const entry=entries.find(e=>{
          const gap=Math.abs(e.near.s-p.s)
          return Math.min(gap,this.length-gap)<32
        })
        if(!entry)entries.push({near:p,d})
        else if(d<entry.d){entry.d=d;entry.near=p}
      }
      for(const {near} of entries){
        // Measure from the centre of the actual crossing. The smoothed
        // turning arc itself can sit several metres inside the corner.
        const approach=this.at(near.s-27)
        const along=(crossing.x-approach.x)*Math.sin(approach.a)-(crossing.z-approach.z)*Math.cos(approach.a)
        const bend=angle(this.at(near.s+26).a-approach.a)
        const turn=Math.cos(bend)>.909?0:Math.sign(bend)
        this.stops.push({s:wrap(approach.s+along-16.6,this.length),phase:offset(crossing,approach.a),crossing,
          through:crossing.phase>=0&&turn===0,turn})
      }
    }
  }
  at(meters:number):Sample{
    const s=wrap(meters,this.length),n=this.points.length
    let i=Math.floor(s/this.length*n)
    while(i>0&&this.points[i].s>s)i--
    while(i<n-1&&this.points[i+1].s<s)i++
    const a=this.points[i],b=this.points[(i+1)%n]
    const f=clamp((s-a.s)/((b.s||this.length)-a.s))
    return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f),z:mix(a.z,b.z,f),a:a.a+angle(b.a-a.a)*f,s,slope:a.slope,bend:a.bend,bank:mix(a.bank,b.bank,f)}
  }
}

export class Motorist {
  vehicle:Vehicle
  command:Input=idle
  braking=0
  indicator=0
  delay=0
  lost=0
  remote=true
  permit?:Stop
  amberStop?:Stop
  constructor(readonly lane:Lane,public s:number,readonly spec:Car,readonly paint:string,readonly target:number){
    this.vehicle=new Vehicle(spec)
    this.restart()
  }
  restart(speed=this.target*.772){
    const p=this.lane.at(this.s)
    this.vehicle.place(p,speed)
    this.vehicle.gear=speed<6?1:2
    this.delay=0;this.lost=0;this.indicator=0
    this.permit=undefined;this.amberStop=undefined
  }
  think(wet:number,player:Vehicle,others:Motorist[],time?:number){
    const v=this.vehicle,actual=this.lane.at(this.s)
    const tangentX=Math.sin(actual.a),tangentZ=-Math.cos(actual.a)
    const drift=(v.x-actual.x)*tangentX+(v.z-actual.z)*tangentZ
    this.s=wrap(this.s+clamp(drift,-2.6,2.6),this.lane.length)
    const turn=this.lane.at(this.s+4.78)
    const setback=smooth(.057,.204,-turn.bend)*1.844
    const ahead=this.lane.at(this.s+clamp(3.62+v.speed*.464-setback,3.58,11))
    const heading=angle(Math.atan2(ahead.x-v.x,v.z-ahead.z)-v.a)
    const curvature=2*Math.sin(heading)/Math.max(3.7,distance(v,ahead))
    const lock=Math.min(v.spec.lock,.064+Math.atan(14.8*v.spec.wheelbase/(v.u*v.u+36))*1.28)
    const steer=clamp(Math.atan(curvature*v.spec.wheelbase)/lock*(1+Math.min(.29,v.speed**2*.0017)),-1,1)
    let requested=this.target*(1-wet*.108)
    const freeway=this.lane.route.express
    for(let i=0;i<=(freeway?110:32);i+=4){
      const limit=Math.sqrt(4.72/Math.max(.001,Math.abs(this.lane.at(this.s+i).bend))+6.44*Math.max(i-5,0))
      requested=Math.min(requested,limit)
    }
    const position=this.s,lane=this.lane
    function yieldTo(car:Vehicle,leader?:Motorist){
      const dx=car.x-v.x,dz=car.z-v.z
      const range=freeway?94:33
      if(Math.abs(dx)>range||Math.abs(dz)>range||Math.abs(v.y-car.y)>2.3+Math.hypot(dx,dz)*.122)return
      // A queue can reach around a bend. Use station along the lane for
      // a vehicle in our own stream, and the immediate corridor for merges.
      const follows=leader?.lane===lane
      const d=follows?wrap(leader.s-position,lane.length):dx*tangentX+dz*tangentZ
      const side=follows?0:Math.abs(-dx*tangentZ+dz*tangentX)
      if(d>0&&d<range&&side<2.097){
        const pace=clamp(follows?car.u:car.vx*tangentX+car.vz*tangentZ,0,requested)
        const room=d-Math.max(6.35,(v.spec.length+car.spec.length)*.5+2)
        requested=Math.min(requested,Math.max(0,room*.611+pace*.46),Math.sqrt(Math.max(0,room*7.9+pace*pace)))
      }
    }
    yieldTo(player)
    for(const other of others)if(other!==this&&!other.remote)yieldTo(other.vehicle,other)
    if(time!==undefined){
      // Allow opposing streams of through traffic. A turning motorist takes
      // the crossing only after vehicles already in it have cleared the exit.
      if(this.permit&&wrap(this.s-this.permit.s+24,this.lane.length)>56)this.permit=undefined
      this.indicator=0
      for(const stop of this.lane.stops){
        if(stop.turn&&wrap(stop.s-this.s+25,this.lane.length)<51)this.indicator=stop.turn
        const gap=wrap(stop.s-this.s+6,this.lane.length)-6
        if(gap>(freeway?126:45))continue
        const color=stop.crossing.phase<0?'green':lamp(time,stop.phase)
        // Latch the decision to stop. During the first few metres of
        // braking the stopping distance can still grow relative to the gap.
        if(color==='amber'&&gap>.1&&(gap>v.speed*v.speed/8+.8||v.speed<2))this.amberStop=stop
        if(color!=='amber'&&this.amberStop===stop)this.amberStop=undefined
        const clear=color==='green'||(color==='amber'&&this.amberStop!==stop&&v.speed>2)
        if(!clear&&this.permit===stop&&gap>.1)this.permit=undefined
        if(this.permit===stop)continue
        if(clear){
          // Account for braking distance on a fast approach to a side
          // street. A car already turning might still own the crossing.
          if(gap>Math.max(22,4+v.speed*.318+v.speed*v.speed/6))continue
          const occupied=others.some(other=>{
            const inUse=other.permit
            return !other.remote&&inUse?.crossing===stop.crossing&&!(stop.through&&inUse.through&&stop.phase===inUse.phase)
          })
          if(!occupied&&requested>.3){this.permit=stop;continue}
        }
        const usable=Math.max(0,gap-.36)
        requested=Math.min(requested,Math.sqrt(6*usable),usable*1.08)
      }
    }
    const error=requested-v.speed
    const brake=requested<.3&&v.speed<.5?0:clamp(-error*.219)
    this.braking=requested<.3?1:brake
    this.command={steer,brake,throttle:requested<.3?0:clamp(.082+error*.22,0,.8),handbrake:requested<.3&&v.speed<.5?1:0}
    if(distance(v,actual)>6.8||Math.abs(heading)>1.54||requested>4&&v.speed<.52)this.lost+=.07
    else this.lost=0
    if(this.lost>4 && distance(player,v)>28)this.restart()
  }
  tick(wet:number,player:Vehicle,others:Motorist[],dt:number,time?:number){
    const v=this.vehicle
    const dist=(v.x-player.x)**2+(v.z-player.z)**2
    this.s=wrap(this.s+dt*(this.remote?this.target:v.u),this.lane.length)
    if(dist>(this.remote?297:371)**2){
      this.remote=true
      this.permit=undefined
      this.delay-=dt
      if(this.delay<0){
        const p=this.lane.at(this.s)
        v.x=p.x;v.z=p.z;v.y=p.y;v.a=p.a
        this.delay=.21
      }
      return
    }
    if(this.remote){
      let speed=this.target*.772
      if(time!==undefined){
        // Select a free patch before switching from distant lane animation to
        // tyre simulation. Never insert a moving vehicle into a stationary queue.
        let clear=false
        for(let i=0;i<8;i++){
          const entry=this.lane.at(this.s)
          const blocked=others.some(m=>m!==this&&!m.remote&&Math.abs(m.vehicle.y-entry.y)<3&&distance(entry,m.vehicle)<17&&Math.cos(m.vehicle.a-entry.a)>.48)
          const inside=this.lane.stops.some(stop=>wrap(this.s-stop.s+14,this.lane.length)<46)
          if(!blocked&&!inside&&distance(entry,player)>30){clear=true;break}
          this.s=wrap(this.s-13.7,this.lane.length)
        }
        if(!clear)return
        const entry=this.lane.at(this.s)
        const fx=Math.sin(entry.a),fz=-Math.cos(entry.a)
        for(const m of others){
          if(m===this||m.remote)continue
          const u=m.vehicle
          const dx=u.x-entry.x,dz=u.z-entry.z
          if(Math.abs(dx)>89||Math.abs(dz)>89)continue
          const follows=m.lane===this.lane
          if(!follows&&(Math.abs(dx*fz-dz*fx)>2.33||Math.abs(u.y-entry.y)>3))continue
          const d=follows?wrap(m.s-this.s,this.lane.length):dx*fx+dz*fz
          if(d<=0||d>89)continue
          const ahead=Math.max(0,follows?u.u:u.vx*fx+u.vz*fz)
          speed=Math.min(speed,Math.sqrt(Math.max(0,ahead*ahead+6.1*(d-7.24))))
        }
        // Match the speed of a car that saw the queue, corner, or red
        // light before reaching the edge of the simulation area.
        for(const stop of this.lane.stops){
          const gap=wrap(stop.s-this.s,this.lane.length)
          if(gap>86)continue
          if(stop.crossing.phase>=0&&lamp(time,stop.phase)!=='green'||others.some(m=>m.permit?.crossing===stop.crossing))
            speed=Math.min(speed,Math.sqrt(5.6*Math.max(0,gap-.45)))
        }
        for(let d=0;d<72;d+=4){
          const curvature=Math.abs(this.lane.at(this.s+d).bend)
          speed=Math.min(speed,Math.sqrt(4.72/Math.max(.001,curvature)+6.44*Math.max(d-5,0)))
        }
      }
      this.restart(speed);this.remote=false
    }
    this.delay-=dt
    if(this.delay<=0){
      this.delay=1/15
      this.think(wet,player,others,time)
    }
    v.step(this.command,wet,dt)
    resolveWalls(v)
    contact(v,player)
  }
}

const flows=[
  {route:townRoute,light:12,busy:24,rural:false},
  {route:mountainRoute,light:5,busy:13,rural:true},
  {route:westRoute,light:6,busy:15,rural:true},
  {route:eastRoute,light:6,busy:15,rural:true},
  {route:riverRoute,light:3,busy:7,rural:true},
  {route:localRoute,light:4,busy:8,rural:false},
  {route:gridRoute,light:3,busy:6,rural:false},
  {route:westPass,light:6,busy:13,rural:true},
  {route:throughSpa,light:4,busy:10,rural:true},
  {route:terraced,light:3,busy:6,rural:true},
  {route:mountaintop,light:5,busy:13,rural:true},
  {route:westernAlps,light:4,busy:10,rural:true},
  {route:northLoop,light:5,busy:11,rural:true},
  {route:chuo,light:3,busy:7,rural:false},
  {route:nankoRoute,light:4,busy:9,rural:false},
  {route:crossTown,light:2,busy:5,rural:false},
  {route:bayshoreLap,light:8,busy:19,rural:true},
  {route:hillRoad,light:3,busy:7,rural:false},
  {route:cottages,light:2,busy:4,rural:false},
  {route:interchange,light:5,busy:11,rural:true},
  ...localRuns.map(route=>({route,light:5,busy:10,rural:false})),
  ...shoppingRuns.map(route=>({route,light:Math.ceil(route.length/405),busy:Math.ceil(route.length/211),rural:false})),
  ...westRuns.map(route=>({route,light:Math.ceil(route.length/1260),busy:Math.ceil(route.length/605),rural:true})),
]
type FlowLane=(typeof flows)[number]&{lane:Lane}
let cachedLanes:FlowLane[]|undefined
function getLanes(){
  return cachedLanes??=flows.flatMap(flow=>[1,-1].map(sign=>({...flow,lane:new Lane(flow.route,sign)})))
}
export class Traffic {
  cars:Motorist[]=[]
  time=0
  level=-1
  reset(player:Vehicle,level:number){
    this.level=level
    this.cars.length=0
    if(level===0)return
    const rng=random(44121)
    for(const {lane,rural,light,busy} of getLanes()){
      const n=level===1?light:busy
      for(let i=0;i<n;i++){
        const s=lane.length*(i+.1+.681*rng())/n
        const spec=fleet[Math.floor(rng()*fleet.length)]
        const color=spec.id==='taxi'?(rng()<.4?'#253236':'#dfaa31'):localPaint[Math.floor(rng()*localPaint.length)]
        const car=new Motorist(lane,s,spec,color,(lane.route.express?21.4:rural?12:9.8)+rng()*2.79)
        if(distance(car.vehicle,player)<50){
          car.s=wrap(car.s+89,lane.length)
          car.restart()
          if(distance(car.vehicle,player)<39)continue
        }
        if(this.cars.some(other=>distance(other.vehicle,car.vehicle)<7))continue
        this.cars.push(car)
      }
    }
  }
  tick(player:Vehicle,wet:number,dt=stepTime){
    this.time+=dt
    for(const car of this.cars)car.tick(wet,player,this.cars,dt,this.time)
    for(let i=0;i<this.cars.length;i++){
      const a=this.cars[i]
      if(a.remote)continue
      for(let j=0;j<i;j++){
        const b=this.cars[j]
        if(!b.remote)contact(a.vehicle,b.vehicle)
      }
    }
  }
}
