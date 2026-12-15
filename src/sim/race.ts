import { type Input, Vehicle, idle, stepTime } from './dynamics'
import {collision,overlapCenter} from './impact'
import { driftAssist,preset } from './setup'
import { SlidePilot } from './slide'
import { Tandem,passMark,formation,type Pairing } from './tandem'
import {skyDeck,downRamp,parkingRoad} from './parking-road'
import {surfaceWater} from './tunnel'
import {BendSheet,courses,parkingGoals,parkingBends,bendGoals,stageGoals,westBends,westGoals} from './hairpins'
import { cars } from './cars'
import {snowCover} from './alpine'
import {parkingBoundary} from './parking'
import {millBoundary} from './timber'
import {barrier,lookoutBoundary} from './lookout'
import { figureEight,yardBoundary,millRun } from './yard'
import {meetBoundary} from './meet'
import {hakuro,iroha,shiosai,yunoki} from './roads'
import { stationBoundary } from './station'
import { Circuit,ginzaRun,lakesideGP,ginzaCup,aoiCup,nankoGP,courier,lantern } from './circuit'
import { Field, type Lane } from './field'
import { angle, clamp, distance, mix, smooth } from './math'
import { downhill, uphill, riverRun, lakeLoop, fullLoop, saddleRun, mapleRun, goldRun, springRun, grainRun,whiteRun,moonRun,skyRun,oldRun,traverse, nearest, Route, pass,momiji,karasu,bayshoreLap,counterLap,coastToClouds,mistTrail,sevenBends,sevenClimb,rooftopRun,spiralRun,helix,longDescent,fourTurns,azamiClimb,coveRun,type Road } from './roads'

export type Mode='duel'|'clock'|'drift'|'grid'|'tandem'
export type EventSpec={title:string,detail:string,mode:Mode,route:Route,target:number,opponent:number,grid?:number[],runout?:Route,bends?:number,club?:boolean,lesson?:number,pair?:Pairing,level?:number}
function tandem(title:string,pair:Pairing,runout:Route,opponent:number,leadOut:number,detail:string):EventSpec{
  const {road,from}=runout.parts[0]
  const turns=courses[pair]
  const route=new Route([[road,from,turns.at(-1)!.end+leadOut]])
  return {title,detail,mode:'tandem',route,runout,opponent,pair,target:Math.round(turns.length*100*passMark[1])}
}
function challenge(opponent:number,title:string,detail:string,route:Route):EventSpec{
  return {title,detail,mode:'duel',route,target:0,opponent,club:true}
}
function descent(road:Road,start:number,end:number){
  // Rivals who finish before the player stay on the road, decelerate,
  // then pull up beyond the timing line in the order they arrived.
  return {route:new Route([[road,start,road.length-end]]),runout:new Route([[road,start,road.length-12]])}
}
export const events: EventSpec[]=[
  {title:'Kasane downhill',detail:'Beat your rival to the market street.',mode:'duel',route:downhill,target:0,opponent:5},
  {title:'Shiro falls',detail:'Follow the river through town to the lakeside.',mode:'clock',route:riverRun,target:161,opponent:0},
  {title:'Hairpin drift',detail:'Link slides and straighten out to bank your score.',mode:'drift',route:downhill,target:3400,opponent:0},
  {title:'Hibari hillclimb',detail:'Catch the turbo sedan on the climb to the shrine.',mode:'duel',route:uphill,target:0,opponent:3},
  {title:'Lakeside sprint',detail:'Race a full lap of the waterfront.',mode:'duel',route:lakeLoop,target:0,opponent:1},
  {title:'Twin peaks',detail:'Descend through town and return by the east ridge.',mode:'clock',route:fullLoop,target:385,opponent:0},
  {title:'Karasu crossing',detail:'Take the western tunnel to the Shiro valley.',mode:'duel',route:saddleRun,target:0,opponent:2},
  {title:'Red leaves',detail:'Carry your drift through the eastern hairpins.',mode:'drift',route:mapleRun,target:4350,opponent:0},
  {title:'Dockside eight',detail:'Drift left around the first loop, then right around the second.',mode:'drift',route:figureEight,target:1100,opponent:0},
  {title:'Kogane traverse',detail:'Chase the NSX across the high road to Shiro.',mode:'duel',route:goldRun,target:0,opponent:4},
  {title:'Harvest express',detail:'Cut through the rice terraces under the railway.',mode:'clock',route:grainRun,target:98,opponent:0},
  {title:'Yunoki descent',detail:'Link the switchbacks below the hot springs.',mode:'drift',route:springRun,target:2450,opponent:0},
  {title:'Ginza circuit',detail:'Cross your own line on a tight street course through Mizuno.',mode:'clock',route:ginzaRun,target:124,opponent:0},
  {title:'Mizuno Grand Prix',detail:'Race two laps through the arcade and along the lake.',mode:'duel',route:lakesideGP,target:0,opponent:4},
  {title:'Hakuro ascent',detail:'Race uphill to the snow line. The shoulders lose grip near the summit.',mode:'duel',route:whiteRun,target:0,opponent:3},
  {title:'Moon over Tsukimi',detail:'Stay ahead through the long descent to Kogane pass.',mode:'duel',route:moonRun,target:0,opponent:6},
  {title:'Unkai sprint',detail:'Cross the gorge at speed and brake before the western approach.',mode:'clock',route:skyRun,target:60,opponent:0},
  {title:'Iroha switchbacks',detail:'Link the old road’s three tight hairpins on the way down to Karasu.',mode:'drift',route:oldRun,target:1820,opponent:0},
  {title:'Snow line endurance',detail:'Climb Hakuro and descend Tsukimi in one continuous run.',mode:'clock',route:traverse,target:508,opponent:0},
  {title:'Aoi Cup',detail:'Start sixth. Take the lead before the end of the second lap around Lake Aoi.',mode:'grid',route:aoiCup,target:0,opponent:5,grid:[5,0,1,6,3,2]},
  {title:'Ginza street race',detail:'Thread the field through the shopping streets. Two laps, six cars, one winner.',mode:'grid',route:ginzaCup,target:0,opponent:0,grid:[0,5,3,4,2,1]},
  {title:'Kasane four',detail:'Pass the three cars between the summit shrine and the cedar-lined finish.',mode:'grid',...descent(pass,54,187),target:0,opponent:5,grid:[5,0,1,2]},
  {title:'Through the mountain',detail:'Race four rivals through the Karasu tunnel and down to Shiro.',mode:'grid',...descent(karasu,41,215),target:0,opponent:3,grid:[3,6,1,5,2]},
  {title:'Momiji pursuit',detail:'Hunt down the lead pair past the pagoda. Brake early for the last switchback.',mode:'grid',...descent(momiji,25,183),target:0,opponent:2,grid:[2,1,5]},
  {title:'Shiosai midnight',detail:'Chase the Supra across the bay. Brake for the long left beyond the cable stays.',mode:'duel',route:bayshoreLap,target:0,opponent:6},
  {title:'Kiri drift',detail:'Chain the forest switchbacks before the motorway junction.',mode:'drift',route:mistTrail,target:730,opponent:0},
  {title:'Nanko Grand Prix',detail:'Pass the field on two laps through the financial district and along the quay.',mode:'grid',route:nankoGP,target:0,opponent:2,grid:[2,3,5,1,4,6]},
  {title:'Across the inlet',detail:'Drop out of Kiri pass, enter the expressway and run the coast south to Minato.',mode:'clock',route:coastToClouds,target:175,opponent:0},
  {title:'Bayshore six',detail:'Race counterclockwise through the harbor, tunnel and long bridge straight.',mode:'grid',route:counterLap,target:0,opponent:6,grid:[6,3,4,1,2,5]},
  {title:'Seven hairpins',detail:'Bank 100 points in a hairpin to count it. Follow the turn cues on the descent.',mode:'drift',route:sevenBends,target:stageGoals[1],bends:bendGoals[1],opponent:0},
  {title:'Nanase downhill',detail:'Take on a drift specialist through seven banked hairpins.',mode:'duel',route:sevenBends,target:0,opponent:1},
  {title:'Last light uphill',detail:'Climb Nanase against the clock. Save speed for the long exits.',mode:'clock',route:sevenClimb,target:138,opponent:0},
  {title:'Over the rooftops',detail:'Pass your rival on the descent to Umekita. Watch for the double hairpin.',mode:'duel',route:rooftopRun,target:0,opponent:5},
  challenge(2,'Mio after hours','Race the GT-R above the car meet. Look for the left that dives under the top deck.',spiralRun),
  {title:'Last exit',detail:'Start at Shiosai. Brake before the tightening bends and sprint downhill to the wharf.',mode:'clock',route:new Route([[helix,helix.length-32,39]]),target:103,opponent:0},
  challenge(0,'First light','Follow the old road up Kasane. Keep your speed through the cedars.',new Route([[pass,pass.length-38,43]])),
  challenge(1,'Temple bell','Climb the switchbacks to Yunoki. Watch for the hairpin above the hot springs.',new Route([[yunoki,yunoki.length-37,42]])),
  challenge(3,'Snowmelt','Follow the snowbanks down Hakuro. Brake early for the steepest corners.',new Route([[hakuro,hakuro.length-48,44]])),
  challenge(4,'Two pylons','Cross the bay at full throttle and hold your line on the north shore.',new Route([[shiosai,388,3094]])),
  challenge(5,'Tea break','Catch the Silvia on the narrow climb from Karasu to the top of Iroha.',new Route([[iroha,30,iroha.length-40]])),
  challenge(6,'Pagoda road','Head uphill from the lake. Get past the Supra before the pagoda.',new Route([[momiji,momiji.length-40,45]])),
  {title:'Night courier',detail:'Leave Nakamise, cross the north pier district and follow the monorail back to Akane.',mode:'clock',route:courier,target:98,opponent:0},
  {title:'Lantern circuit',detail:'Take the inside line through Sumire alley. Keep the Silvia behind you for two laps.',mode:'duel',route:lantern,target:0,opponent:5},
  {title:'Cedar slalom',detail:'Weave between the log stacks and turn through the drying shed. Complete two laps.',mode:'clock',route:millRun,target:46,opponent:0},
  {title:'Katsura downhill',detail:'Chase the NSX from the summit through the tea fields to the Shiro river.',mode:'duel',route:longDescent,target:0,opponent:4},
  {title:'Four hairpins',detail:'Change direction with each bend and bank the slide on the exit.',mode:'drift',route:fourTurns,target:westGoals[1],bends:westBends[1],opponent:0},
  {title:'Azami skyline',detail:'Climb through the snow line on the western road from Tsukimi.',mode:'clock',route:azamiClimb,target:126,opponent:0},
  {title:'Tsubaki sprint',detail:'Race the Evo uphill past the boathouses and the tea fields.',mode:'duel',route:coveRun,target:0,opponent:3},
  {title:'Nanko rooftop',detail:'Climb five ramps against the clock. The last turn opens onto the roof.',mode:'clock',route:skyDeck,target:89,opponent:0},
  {title:'Closing time',detail:'Race down to Bay Gate. Brake before the drop on each floor.',mode:'duel',route:downRamp,target:0,opponent:4},
  {title:'Nine right turns',detail:'Drift through the spiral. Bank 100 points per bend and keep clear of the inner wall.',mode:'drift',route:skyDeck,target:parkingGoals[1],opponent:0,bends:parkingBends[1]},
  tandem('Katsura tandem','katsura',fourTurns,5,45,'Follow through four corners. Drift on the same line and match the lead car’s angle.'),
  tandem('Nanase tandem','nanase',sevenBends,1,69,'Stay close through seven hairpins. Contact costs the current bend.'),
  tandem('Rooftop tandem','parking',skyDeck,5,22,'Match nine right turns on the climb. Leave room for the lead car to swing out.'),
]
export const clubRace=(car:number)=>events.findIndex(e=>e.club&&e.opponent===car)
export const rivalPaces=[.491,.723,.872]
export function opponentFor(spec:EventSpec,player:number){
  if(spec.pair&&spec.opponent===player)return player===1?5:1
  return spec.club||spec.opponent!==player?spec.opponent:spec.route===sevenBends?5:player===2?3:2
}
export function eventAtLevel(id:number,level:number,wet:number):EventSpec {
  const event=events[id]
  if(event.pair)return {...event,level,target:Math.round(courses[event.pair].length*100*passMark[level])}
  if(event.route===skyDeck){
    if(event.bends)return {...event,target:parkingGoals[level],bends:parkingBends[level]}
    wet*=.135
  }
  if(event.route===fourTurns)return {...event,target:westGoals[level],bends:westBends[level]}
  if(event.bends)return {...event,target:stageGoals[level],bends:bendGoals[level]}
  const goal=event.mode==='drift'?Math.round([1350,3400,5600][level]*event.target/3400/50)*50:
    Math.round(event.target*[1.31,1.109,1][level]*(1+wet*.129))
  return {...event,target:goal}
}
export function resolveWalls(v:Vehicle){
  const c=v.spec, fx=Math.sin(v.a), fz=-Math.cos(v.a)
  const hit=v.road
  if(hit && hit.edge<-c.length*.62) return
  for(const sign of [-1,1]){
    const arm=v.center+sign*(c.length-c.width)*.5
    const x=v.x+fx*arm,z=v.z+fz*arm
    const lot=parkingBoundary(x,z,v.y,v.x,v.z)??lookoutBoundary(x,z)??millBoundary(x,z)??stationBoundary(x,z)??yardBoundary(x,z)??meetBoundary(x,z,v.y)
    if(lot){
      const depth=c.width*.5-lot.clearance
      if(depth>0)v.hit(lot.nx,lot.nz,depth,arm)
      continue
    }
    let p=nearest(x,z,undefined,v.y)
    if(!p)continue
    let depth=p.edge+c.width*.5-barrier(p)
    if(depth<=0)continue
    // A narrow side road can have the closer centreline while its
    // boundary is still inside the wider carriageway at a junction.
    const cross=nearest(x,z,p.road,v.y)
    if(cross){
      const overlap=cross.edge+c.width*.5-barrier(cross)
      if(overlap<=0)continue
      if(overlap<depth){p=cross;depth=overlap}
    }
    const nx=(p.x-x)/p.d,nz=(p.z-z)/p.d
    v.hit(nx,nz,depth,arm)
  }
}
// Separating axes of two oriented chassis. Both cars receive the same impulse.
export function contact(a:Vehicle,b:Vehicle){
  if(Math.abs(a.y-b.y)>1.8||distance(a,b)>5.4)return false
  const af=Math.sin(a.a),ar=Math.cos(a.a),bf=Math.sin(b.a),br=Math.cos(b.a)
  const dx=b.x+bf*b.center-a.x-af*a.center,dz=b.z-br*b.center-a.z+ar*a.center
  let depth=Infinity,nx=0,nz=0
  for(const [x,z] of [[af,-ar],[ar,af],[bf,-br],[br,bf]]){
    const size=(a.spec.length*Math.abs(af*x-ar*z)+a.spec.width*Math.abs(ar*x+af*z)
      +b.spec.length*Math.abs(bf*x-br*z)+b.spec.width*Math.abs(br*x+bf*z))*.5
    const offset=dx*x+dz*z,overlap=size-Math.abs(offset)
    if(overlap<=0)return false
    if(overlap<depth){const sign=offset<0?-1:1;depth=overlap;nx=x*sign;nz=z*sign}
  }
  const share=b.spec.mass/(a.spec.mass+b.spec.mass)
  const extent=.5*(a.spec.length*Math.abs(af*nx-ar*nz)+a.spec.width*Math.abs(ar*nx+af*nz))
  const along=overlapCenter(a,b,dx,dz,nx,nz,extent-.5*depth)
  a.x-=nx*depth*share;a.z-=nz*depth*share;b.x+=nx*depth*(1-share);b.z+=nz*depth*(1-share)
  const x=a.x+af*a.center+nx*extent-nz*along
  const z=a.z-ar*a.center+nz*extent+nx*along
  collision(a,b,x,z,nx,nz)
  return true
}

export class Driver {
  s=0
  lateral=1.75
  passing=0
  command:Input=idle
  elapsed=1
  finish=Infinity
  stop=Infinity
  trapped=0
  retreat?:{distance:number,turn:number,time:number,about:boolean,braking:boolean}
  specialist?:SlidePilot
  field?:Field
  lane:Lane={side:1,bias:1,hold:0}
  constructor(readonly route:Route,readonly vehicle:Vehicle,public pace=.83){}
  think(wet:number,other?:Vehicle,dt=stepTime):Input{
    const input=this.follow(wet,other,dt)
    if(this.retreat||this.vehicle.gear<0)return input
    return this.specialist?.steer(this.vehicle,input,wet,dt,other)??input
  }
  private follow(wet:number,other?:Vehicle,dt:number=stepTime){
    const v=this.vehicle,r=this.route
    this.s=r.along(v.x,v.z,this.s).s
    this.elapsed+=dt
    if(this.elapsed<1/30)return this.command
    const elapsed=this.elapsed
    this.elapsed=0
    const speed=v.speed,here=r.at(this.s)
    if(v.road?.road===parkingRoad)wet=surfaceWater(wet,v.road)
    // After a spin, a forward steering target alone can pin the nose
    // against a rail. Back out under power with opposite lock, then
    // brake to first gear. Keep the car in contact with the road.
    const heading=angle(v.a-here.a)
    const side=(v.x-here.x)*Math.cos(here.a)+(v.z-here.z)*Math.sin(here.a)
    const outward=side*Math.sin(heading)
    const pinned=Math.abs(heading)>1.18&&outward>-.98||Math.abs(side)>2.47&&outward>.65
    const crossing=Math.abs(heading)>1.76&&speed<3.79
    this.trapped=pinned&&(speed<1.37||crossing)&&this.s+5<this.stop?this.trapped+Math.min(.04,elapsed):0
    if(this.trapped>0&&!this.retreat&&(speed<.47||crossing||this.trapped>.364)){
      // At half a turn the bearing wraps through pi. Pick the side
      // that backs the tail into open road and hold it through the turn.
      const about=Math.abs(heading)>2.43
      const turn=about&&Math.abs(side)>1.36?Math.sign(side):Math.sign(heading)
      this.retreat={distance:v.distance,turn,time:0,about,braking:false}
    }
    if(this.retreat){
      const reverse=this.retreat
      reverse.time+=Math.min(.04,elapsed)
      this.trapped=0
      const clear=Math.abs(heading)<.52||outward< -1.51||
        v.distance-reverse.distance>(reverse.about?8.9:4.36)||reverse.time>4.37
      const behind=(q:Vehicle)=>{
        if(q===v||v.road?.road===parkingRoad&&Math.abs(q.y-v.y)>2||distance(q,v)>7.4)return false
        const x=q.x-v.x,z=q.z-v.z
        return x*Math.sin(v.a)-z*Math.cos(v.a)<-1.9&&Math.abs(x*Math.cos(v.a)+z*Math.sin(v.a))<2.63
      }
      const blocked=this.field?this.field.view.some(q=>behind(q.v)):other&&behind(other)
      if(blocked&&pinned&&v.gear>0){
        // Wait for a passing car to clear the rear bumper. Keep brake
        // pressure below the automatic selector's reverse threshold.
        reverse.time=0
        return this.command={...idle,brake:.16,handbrake:1,steer:reverse.turn}
      }
      if(clear||blocked||reverse.braking){
        reverse.braking=true
        if(v.u>=-.48)this.retreat=undefined
        return this.command={...idle,throttle:.83,steer:v.u<-.83?reverse.turn:-reverse.turn}
      }
      return this.command={...idle,brake:clamp(1.04+v.u*.195,.23,.79),steer:v.u>.73?-reverse.turn:reverse.turn}
    }
    // For a spin toward the inside, take the available width at walking
    // pace. Pure pursuit cuts too shallow an arc for this manoeuvre.
    if(Math.abs(heading)>1.087&&speed<5.26&&outward<-.98){
      return this.command={...idle,throttle:clamp(.619-speed*.126,.141,.52),steer:-Math.sign(heading)}
    }
    let desired=1.55*(1-smooth(2,43,this.s))
    let reserve=0
    const highway=r.express&&(r.parts.length===1||this.s>r.parts[0].end)
    const ramp=r.parts[0].road===helix
    let cap=(highway?85:ramp?54:43)*this.pace
    if(this.field){
      const plan=this.field.plan(v,this.lane,elapsed)
      desired=plan.desired
      cap=Math.min(cap,plan.limit)
      if(isFinite(this.stop)){
        const left=this.stop-this.s
        const pull=smooth(85,32,left)
        cap=Math.min(cap,Math.sqrt(Math.max(0,left-1.77)*6.67))
        desired=mix(desired,-2.7,pull)
        if(left<3&&speed<.84)return this.command={throttle:0,brake:.15,handbrake:1,steer:0}
      }
    }else if(other && distance(v,other)<35&&(v.road?.road!==parkingRoad||Math.abs(other.y-v.y)<3.6)){
      // Measure the other car relative to its part of the bend. Projecting
      // it onto our tangent would swap the passing side at each switchback.
      const next=r.along(other.x,other.z,this.s)
      const line=r.at(next.s),gap=next.s-this.s
      const side=(other.x-line.x)*Math.cos(line.a)+(other.z-line.z)*Math.sin(line.a)
      const position=(v.x-here.x)*Math.cos(here.a)+(v.z-here.z)*Math.sin(here.a)
      const clearance=(v.spec.width+other.spec.width)*.5+.262
      if(next.d<7.6&&gap> -7.5&&gap<31){
        if(!this.passing||Math.abs(side)>1.11&&gap>9&&this.passing*side>0){
          this.passing=Math.abs(position-side)>.715&&gap<13?Math.sign(position-side):side>.12?-1:side<-.12?1:this.lateral<0?-1:1
        }
        const room=(r.parts[0].road.kind==='parking'?r.parts[0].road.width:nearest(line.x,line.z,undefined,line.y)?.road.width??9)*.5-v.spec.width*.5-.433
        // Yield the whole lane at overlap. Farther back, only pull out
        // for a pass when there is a chance of drawing alongside. A
        // drifting leader can cross the road twice within a single bend.
        const along=other.vx*Math.sin(line.a)-other.vz*Math.cos(line.a)
        const gain=clamp((speed-along)*1.38,0,13.5)
        const weight=1-smooth(10.1,22.3,gap-gain)
        // The sight line of a fast bend pulls the actual path wide of
        // the steering target. Allow for that excursion before turn-in.
        const curve=r.at(this.s+speed*.53+4).bend
        const outside=smooth(.88,4.981,-this.passing*curve*speed*speed)
        const paired=1-smooth(4.93,12.8,Math.abs(gap))
        const lane=clearance-.179-.417*outside+paired*(.317+.198*wet)*(1-smooth(21,30,speed))
        desired=mix(desired,this.passing*Math.min(room,lane),weight)
        // Compare lateral speeds in the respective road frames. Measuring
        // both on one tangent reports false closing speed on a tight turn.
        const across=v.vx*Math.cos(here.a)+v.vz*Math.sin(here.a)
        const sideRate=across-other.vx*Math.cos(line.a)-other.vz*Math.sin(line.a)
        // If the car is washing out into the other lane, hold back a
        // portion of the available tyre force to correct its line.
        const deviation=this.passing*(desired-position-.47*across)
        const carry=smooth(.248,1.736,deviation)
        // When defending the longer, outside line the nose has to turn
        // back in before accelerating. Wet tarmac and a snowy verge
        // both reduce the margin for that last steering correction.
        const shoulder=outside*(.133*wet*smooth(.005,.025,Math.abs(curve))+.166*snowCover(here.y,here.z))
        reserve=paired*carry*(.105+.082*wet)+paired*shoulder
        const approach=Math.abs(position-side+clamp(sideRate*(.487+.218*wet),-.997,.997))
        if(gap>0&&gap<13&&Math.min(approach,Math.abs(side-position))<clearance){
          // Match speed while moving out from behind, leaving a little room
          // to accelerate before drawing alongside.
          cap=Math.min(cap,Math.max(other.u+(gap-7.8)*1.165,4))
        }
      }else this.passing=0
    }else this.passing=0
    if(!this.field&&isFinite(this.stop)){
      const left=this.stop-this.s
      cap=Math.min(cap,Math.sqrt(Math.max(0,left-1.633)*7.116))
      if(left<3.6&&speed<1.08)return this.command={...idle,handbrake:1,brake:.17}
    }
    this.lateral=mix(this.lateral,desired,clamp(elapsed*3.3))
    const look=clamp(4.7+speed*.56,7,highway?41:22)
    const next=this.s+look
    const target=r.at(next>=r.length&&this.field?.lap?next-this.field.lap:Math.min(next,r.length),this.lateral)
    const aim=angle(Math.atan2(target.x-v.x,v.z-target.z)-v.a)
    const curvature=2*Math.sin(aim)/Math.max(5,distance(v,target))
    const steer=Math.atan(v.spec.wheelbase*curvature)
    const rack=Math.min(v.spec.lock,.064+Math.atan(14.8*v.spec.wheelbase/(v.u*v.u+36))*1.28)
    const dryGrip=9.8*v.spec.grip*(1-wet*.26)*this.pace*(1-reserve)
    // Leave room for the packed centre strip and for steering while braking
    // downhill. Look ahead to the next surface rather than reacting on it.
    const gripAt=(p:typeof here)=>{
      // Long open bends allow enough speed to ride up on the film of
      // standing water. Carry a reserve at the corresponding corner speed
      // before turning in, including while braking on the approach.
      const frost=snowCover(p.y,p.z)*(.094+wet*.115+.101*smooth(.021,.063,-p.slope))
      const sweeping=smooth(.016,.006,Math.abs(p.bend))*smooth(.613,.846,this.pace)
      const margin=sweeping*(.135+wet*wet*.010)
      return dryGrip*(1-frost)*(1-margin)*(ramp?.941:1)
    }
    const grip=gripAt(here)
    let prev=here
    cap=Math.min(cap,Math.sqrt(grip/Math.max(.00001,Math.abs(here.bend))))
    const preview=highway?clamp(120+speed**2/(1.037*grip),165,817):ramp?Math.max(168,speed*speed/(1.06*grip)+34):155
    const increment=highway?6:4
    for(let d=increment;d<Math.min(r.length-this.s,preview);d+=increment){
      const path=r.at(this.s+d)
      const bend=Math.max(Math.abs(angle(path.a-prev.a))/increment,Math.abs(path.bend)*.75)
      const nextGrip=gripAt(path)
      const brake=Math.min(grip,nextGrip)*(ramp?.486:.54)+9.81*Math.min(0,path.slope)*(ramp?1:snowCover(path.y,path.z))
      const allowed=Math.sqrt(nextGrip/Math.max(.0001,bend)+2*brake*Math.max(0,d-(highway?23:ramp?22:13)))
      cap=Math.min(allowed,cap);prev=path
    }
    const err=cap-speed
    const corner=clamp(Math.abs(curvature)*speed*speed/grip)
    this.command={throttle:clamp(.16+err*.34)*(1-corner*.57),brake:clamp(-err*.24),handbrake:0,
      steer:clamp(steer/rack*(1+Math.min(.54,speed*speed*.0012))-.15*(v.yaw-curvature*speed),-1,1)}
    return this.command
  }
}

export class Drift {
  total=0;combo=0;chain=0;seconds=0;grace=0;last=0
  bends?:BendSheet
  step(v:Vehicle,dt:number,valid=true){
    if(v.impact>2.1 || !valid){
      if(this.combo>0)this.bends?.close(false)
      this.combo=0;this.grace=0;this.chain=0;this.seconds=0;return
    }
    if(v.isDrifting){
      this.seconds+=dt
      this.chain=1+Math.min(4,Math.floor(this.seconds/.892))
      const score=Math.min(1.15,Math.abs(v.slip))*v.speed*dt*36*this.chain
      this.bends?.record(v,score,dt)
      this.combo+=score
      this.grace=1.08
    }else if(this.grace>0){
      this.grace-=dt
      if(this.grace<=0)this.bank()
    }
  }
  bank(){
    this.bends?.close(true)
    this.last=Math.round(this.combo)
    this.total+=this.last;this.combo=0;this.seconds=0;this.chain=0;this.grace=0
  }
}

export class Race {
  driver?:Driver
  tandem?:Tandem
  rivals:Driver[]=[]
  get opponents(){return this.rivals.map(d=>d.vehicle)}
  field?:Field
  get position(){return 1+this.rivals.filter(d=>isFinite(d.finish)||d.s>this.progress).length}
  get standings(){
    const standings=this.rivals.map(d=>({vehicle:d.vehicle,time:d.finish,s:d.s}))
    standings.push({vehicle:this.car,time:this.outcome&&this.progress>=this.spec.route.length-1?this.elapsed:Infinity,s:this.progress})
    return standings.sort((a,b)=>a.time-b.time||b.s-a.s)
  }
  progress=0
  elapsed=-3.4
  offRoute=0
  wrongWay=false
  drift=new Drift()
  outcome:''|'won'|'lost'=''
  splits:number[]=[]
  lapTimes:number[]=[]
  nextGate=230
  get spacing(){return this.spec.route.parts[0].road===parkingRoad?this.spec.route.length/10:this.spec.route===millRun?millRun.length/12:this.spec.route===figureEight?56:230}
  get finishZone(){return this.spec.route===millRun?24:this.spec.route===figureEight?26:58}
  checkpoint=0
  farthest=0
  opponentTime=Infinity
  constructor(readonly spec:EventSpec, public car:Vehicle,pace=.80){
    const route=spec.route,duel=spec.mode==='duel'
    if(spec.bends)this.drift.bends=new BendSheet(route===skyDeck?'parking':route===fourTurns?'katsura':'nanase')
    this.nextGate=route instanceof Circuit?route.gates[0]:this.spacing
    car.place(route.at(0,duel||spec.grid?-1.7:0))
    if(spec.pair&&spec.runout){
      const rival=new Vehicle(cars[opponentFor(spec,cars.indexOf(car.spec))])
      this.tandem=new Tandem(spec.pair,route.parts[0].from,route.length)
      rival.setup=preset(rival.spec,1)
      rival.assist=driftAssist
      rival.place(route.at(formation))
      this.driver=new Driver(spec.runout,rival,pace)
      this.driver.stop=Math.min(route.length+64,spec.runout.length-6)
      this.driver.s=formation
      this.driver.lateral=0
      this.driver.specialist=new SlidePilot(rival)
      this.tandem.update(car,rival,0,formation,0,false,true)
      this.rivals.push(this.driver)
    }else if(duel){
      const rival=new Vehicle(cars[opponentFor(spec,cars.indexOf(car.spec))])
      rival.place(route.at(0,1.7))
      this.driver=new Driver(route,rival,pace)
      if(route===sevenBends){
        rival.setup=preset(rival.spec,1)
        rival.assist=driftAssist
        this.driver.specialist=new SlidePilot(rival)
      }
      this.rivals.push(this.driver)
    }else if(spec.grid){
      const path=spec.runout??route
      this.field=new Field(path)
      const entries=spec.grid.filter(i=>cars[i]!==car.spec).slice(0,spec.grid.length-1)
      for(const [i,slot] of entries.entries()){
        const rival=new Vehicle(cars[slot])
        const side=(entries.length-i)%2===1?1:-1
        const s=(entries.length-i)*4.34
        rival.place(route.at(s,side*1.7))
        const d=new Driver(path,rival,pace*[.883,.928,.936,.954,.923][i])
        d.field=this.field;d.s=s;d.lateral=side*1.7
        d.lane={side,bias:side,hold:0}
        this.rivals.push(d)
      }
      this.driver=this.rivals[0]
      this.observe()
    }
  }
  observe(){
    this.field?.observe([{vehicle:this.car,s:this.progress},...this.rivals])
  }
  restore(){
    const r=this.spec.route
    this.tandem?.foul(this.progress)
    let place=r.at(this.checkpoint),clearance=-1
    // Look back if both lanes are occupied. Recovery cannot award distance.
    for(const back of [0,7,14,21,29]){
      for(const offset of [0,-2.267,2.267]){
        const p=r.at(Math.max(0,this.checkpoint-back),offset)
        let near=Infinity
        for(const d of this.rivals){
          const v=d.vehicle
          const along=(v.x-p.x)*Math.sin(p.a)-(v.z-p.z)*Math.cos(p.a)
          const across=(v.x-p.x)*Math.cos(p.a)+(v.z-p.z)*Math.sin(p.a)
          near=Math.min(near,Math.max(Math.abs(along)/(5.35+Math.max(0,v.u*.451)*Number(along<0)),Math.abs(across)/2.13))
        }
        if(near>clearance){place=p;clearance=near}
        if(near>1.2)break
      }
      if(clearance>1.2)break
    }
    this.car.place(place)
    this.progress=place.s;this.offRoute=0;this.wrongWay=false
    this.drift.step(this.car,0,false)
  }
  tick(input:Input,wet:number,dt=stepTime){
    if(this.outcome)return
    this.elapsed+=dt
    if(this.elapsed<0)return
    const v=this.car,d=this.driver,r=this.spec.route
    if(this.field)this.observe()
    v.step(input,wet,dt);resolveWalls(v)
    if(r instanceof Circuit)r.collide(v)
    for(const driver of this.rivals){
      const rival=driver.vehicle
      if(this.tandem)driver.pace=this.tandem.pace(this.progress,driver.s,this.spec.level??1)
      const blocking=!this.tandem||driver.s-this.progress<2.79
      const control=driver.think(wet,blocking?v:undefined,dt)
      rival.step(this.tandem?.formUp(control,this.progress,v,driver.s,rival)??control,wet,dt)
      resolveWalls(rival)
      if(r instanceof Circuit)r.collide(rival)
      if(driver.s>=r.length-2)driver.s=driver.route.along(rival.x,rival.z,driver.s).s
      if(driver.s>=r.length-1){
        if(!isFinite(driver.finish)){
          if(this.spec.runout&&!this.tandem)driver.stop=this.spec.runout.length-12*this.rivals.filter(q=>isFinite(q.finish)).length
          driver.finish=this.elapsed
        }
        if(!isFinite(this.opponentTime))this.opponentTime=this.elapsed
        if(this.field?.lap)driver.s-=this.field.lap
      }
    }
    let touched=false
    for(let i=0;i<this.rivals.length;i++){
      const a=this.rivals[i].vehicle
      if(contact(v,a))touched=true
      for(let j=0;j<i;j++)contact(a,this.rivals[j].vehicle)
    }
    const pos=r.along(v.x,v.z,this.progress)
    // At a right-angle junction the nearest point moves from one leg to
    // the next in a single step. Bound the jump by both lateral distances.
    const previous=r.at(this.progress)
    const jump=distance(v,previous)+pos.d+Math.max(.92,v.speed*dt)
    if(pos.d<8.3 && (r.parts[0].road!==parkingRoad||Math.abs(r.at(pos.s).y-v.y)<2)&&Math.abs(pos.s-this.progress)<Math.min(17,jump+.41)){
      this.progress=pos.s;this.offRoute=0
      if(this.progress>this.checkpoint+45)this.checkpoint=this.progress-5
    }else{
      this.offRoute+=dt
      if(this.offRoute>3)this.restore()
    }
    this.wrongWay=this.offRoute>.4 || (v.speed>2 && Math.cos(r.at(this.progress).a-v.a)*v.direction<-.38)
    if(this.progress>=this.nextGate&&this.nextGate<r.length){
      this.splits.push(this.elapsed)
      this.nextGate=r instanceof Circuit?r.gates[this.splits.length]??r.length:this.nextGate+this.spacing
    }
    if(r===millRun&&this.progress>=(this.lapTimes.length+1)*r.length*.5-1){
      this.lapTimes.push(this.elapsed-(this.lapTimes[0]??0))
    }
    if(r instanceof Circuit&&this.progress>=(this.lapTimes.length+1)*r.lapLength-1){
      this.lapTimes.push(this.elapsed-this.lapTimes.reduce((sum,t)=>sum+t,0))
    }
    this.farthest=Math.max(this.farthest,this.progress)
    const legal=this.offRoute===0 && !this.wrongWay && this.progress>=this.farthest-2.5
    if(this.tandem&&d){
      d.s=d.route.along(d.vehicle.x,d.vehicle.z,d.s).s
      this.tandem.update(v,d.vehicle,this.progress,d.s,this.elapsed,touched,legal)
      if(this.progress>=r.length-1)this.outcome=this.tandem.total>=this.spec.target?'won':'lost'
      return
    }
    this.drift.step(v,dt,legal)
    if(this.progress>=r.length-1 || !this.field&&this.opponentTime<=this.elapsed){
      this.drift.bank()
      const clean=(this.drift.bends?.count??0)>=(this.spec.bends??0)
      const won=d?this.elapsed<this.opponentTime:this.spec.mode==='clock'?this.elapsed<=this.spec.target:this.drift.total>=this.spec.target&&clean
      this.outcome=won?'won':'lost'
    }
  }
}
