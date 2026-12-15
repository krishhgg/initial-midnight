import {preset} from '../src/sim/setup'
import {cars} from '../src/sim/cars'
import {Driver,resolveWalls} from '../src/sim/race'
import {Vehicle} from '../src/sim/dynamics'
import {switchbacks} from '../src/sim/nanase'
import {sevenBends} from '../src/sim/roads'
import {SlidePilot} from '../src/sim/slide'
import {angle} from '../src/sim/math'

for(const settings of process.argv.slice(2)){
  const [car,wet,pace=.82]=settings.split(',').map(Number)
  const v=new Vehicle(cars[car])
  if(process.env.TUNE)v.setup={...preset(v.spec,1),...JSON.parse(process.env.TUNE)}
  if(process.env.ASSIST)v.assist=Number(process.env.ASSIST)
  v.place(sevenBends.at(0,1.7))
  const pilot=new Driver(sevenBends,v,pace)
  pilot.specialist=new SlidePilot(v)
  let n=0,prev=-1,hits=0,best=0,now=0,angleMax=0,scored=0,integral=0,outer=0,inner=0,entry=0
  const stamp=performance.now()
  const stats=[]
  for(let i=0;i<24000&&pilot.s<sevenBends.length-1;i++){
    const u=pilot.think(wet)
    const p=v.road!, {start,end,side}=switchbacks[n]??{}
    if(p.s>=start){
      if(prev<0){prev=i;entry=v.speed}
      if(v.isDrifting){now++;scored++;integral-=v.slip*side}else{now=0}
      best=Math.max(best,now);angleMax=Math.max(angleMax,-side*v.slip)
      outer=Math.min(outer,p.offset*side);inner=Math.max(inner,p.offset*side)
    }
    if(Number(process.env.TRACE)===n+1&&p.s>start-23&&i%+(process.env.STEP??18)===0){
      const line=[i/120,p.s-start,v.speed,v.gear,-side*v.slip*57.296,side*v.yaw*57.296,angle(v.a+v.slip-p.a)*57.296*side,p.offset*side,v.steer*side*57.296,u.steer*side,u.throttle,u.brake,u.handbrake]
      console.log(line.map(x=>x.toFixed(2).padStart(7)).join(''))
    }
    const hit=v.impactCooldown
    v.step(u,wet)
    resolveWalls(v)
    if(v.impactCooldown>hit)hits++
    if(p.s>end+5){
      stats.push([n+1,entry,(i-prev)/120,scored/120,best/120,integral*57.296/scored,angleMax*57.296,outer,inner,hits].map((x,j)=>+x.toFixed(j<1?0:j===1?1:2)))
      n++;prev=-1;hits=best=now=angleMax=scored=integral=outer=inner=0
    }
  }
  console.log(settings,'ms',Math.round(performance.now()-stamp),'s',pilot.s.toFixed())
  console.log('turn entry duration drifting longest mean angle peak outside inside hits')
  for(const line of stats)console.log(line.join(' '))
}
