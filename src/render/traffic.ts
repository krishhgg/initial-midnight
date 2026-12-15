
import type { Motorist } from '../sim/traffic'
import type { CourseState } from '../sim/replay'
import type { Vehicle } from '../sim/dynamics'
import { distance } from '../sim/math'
import { nearest } from '../sim/roads'
import { Circuit } from '../sim/circuit'
import {timber,timberPoint} from '../sim/timber'
import {figureEight,millRun} from '../sim/yard'
import { transform, white } from './mesh'
import type { DrawList } from './draw'
import { paintRGB } from './camera'

export function localTraffic(list:DrawList,drivers:Motorist[],player:Vehicle){
  const lights:Vehicle[]=[]
  for(const driver of drivers){
    const v=driver.vehicle
    const range=distance(v,player)
    if(range>231)continue
    const car=transform(v.x,v.y+.006,v.z,-v.a,1,v.pitch.x,v.roll.x)
    list.add(v.spec.id,car,paintRGB(driver.paint),[5,driver.braking,driver.indicator*(1+driver.target*3.641%1),0])
    if(range<71)lights.push(v)
    const radius=v.spec.radius
    for(let i=0;i<4;i++){
      const side=i%2?1:-1
      const offset=transform(side*v.spec.track/2,radius,i<2?-v.spec.wheelbase*.5:v.spec.wheelbase*.5,
        (side<0?Math.PI:0)-(i<2?v.steer:0),[1,radius,radius],-side*v.wheelTurn[i])
      list.add('fleet_wheel',offset.premultiply(car),white,[40,0,0,0])
    }
    if(range<110){
      const shadow=transform(0,.025,0,0,[v.spec.width*.849,v.spec.length*.824,1],-Math.PI*.5)
      const frame=transform(v.x,v.road?.y??v.y,v.z,-v.a,1,Math.atan((v.road?.slope??0)*Math.cos((v.road?.a??v.a)-v.a)))
      list.add('puff',shadow.premultiply(frame),[.01,.011,.013],[21,.956,0,0],false)
    }
  }
  return lights.sort((a,b)=>distance(a,player)-distance(b,player))
}

export function course(list:DrawList,race:CourseState){
  const {route}=race.spec
  const checkpoint=(s:number,finish:boolean)=>{
    const p=route.at(s)
    if(route.parts[0].road.kind==='parking'){
      if(finish){
        // The exit line fits under the last soffit. There is no fixed
        // gantry on the open roof where drivers can cross at any angle.
        list.add(p.y>30?'parkLine':'parkTime',transform(p.x,p.y,p.z,-p.a))
      }
      return
    }
    const width=route===millRun?9.67:route===figureEight?12.482:nearest(p.x,p.z,undefined,p.y)?.road.width??10
    const stage=route instanceof Circuit?race.progress<39?1:route.laps>1&&race.progress<route.lapLength+39?2:0:0
    if(finish){
      list.add('gantry',transform(p.x,p.y,p.z,-p.a,[(width+1.741)/12.348,1,1]),white,[36,stage,route instanceof Circuit?race.elapsed:12,0])
    }
    for(const side of [-1,1]){
      const q=route.at(s+(finish?-4:0),side*(width*.5+.32))
      list.add(finish&&!stage?'goal':'banner',transform(q.x,q.y,q.z,-q.a+(side===1?Math.PI:0)),white,[17,side*s,0,0])
    }
  }
  if(route===millRun){
    const lap=millRun.length*.5,finish=race.progress>lap
    // In the shed it's possible to see both ends of the course through
    // the same columns. Keep the chevrons on the outer faces of the turns.
    const boards=(u:number,v:number,turn:number,direction:number)=>{
      const {x,z}=timberPoint(u,v)
      list.add(direction<0?'turnLeft':'turnRight',transform(x,timber.y+.014,z,turn-.067),white,[0,direction,0,0])
    }
    for(const v of [27.14,38.96,50.87]){
      boards(62.532,v,-Math.PI/2,-1)
      boards(-48.967,v,Math.PI/2,1)
    }
    boards(56.818,62.614,0,-1)
    boards(-40.079,65.617,0,1)
    for(let i=1;i<6;i++){
      const at=(finish?lap:0)+i*lap/6
      if(at>race.progress-11&&at<race.progress+81)checkpoint(at,false)
    }
    if(finish&&route.length-race.progress<115)checkpoint(route.length,true)
    else if(!finish&&lap-race.progress<72)checkpoint(lap,false)
  }else if(route instanceof Circuit){
    for(const b of route.barriers){
      if(distance(race.car,b)>265)continue
      const units=Math.ceil(b.span),part=b.span*2/units
      for(let i=0;i<units;i++){
        const d=part*(i+.5)-b.span
        const frame=transform(b.x-b.dz*d,b.y+.021,b.z+b.dx*d,-b.a,[part/2,1,1])
        list.add(i%2?'blocPearl':'blocRed',frame)
      }
      if(b.turn)list.add(b.turn<0?'turnLeft':'turnRight',transform(b.x,b.y+.026,b.z,-b.a),white,[0,b.turn,0,0])
    }
    // Each lap reuses the start gantry and the same set of split flags.
    for(const s of route.gates){
      if(s>=route.lapLength)break
      if(distance(race.car,route.at(s))<229)checkpoint(s,false)
    }
    if(distance(race.car,route.at(0))<281)checkpoint(route.lapLength,true)
  }else{
    for(let i=race.nextGate-race.spacing;i<=race.nextGate+race.spacing;i+=race.spacing){
      if(i>0&&i<route.length-race.finishZone&&i>race.progress-82)checkpoint(i,false)
    }
    if(route===figureEight?route.length-race.progress<137:route.length-race.progress<430||distance(race.car,route.at(route.length))<217)checkpoint(route.length,true)
  }
}
