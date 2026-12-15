import {events,rivalPaces,Driver,Race} from '../src/sim/race'
import {cars} from '../src/sim/cars'
import {Vehicle,idle} from '../src/sim/dynamics'
import {switchbacks} from '../src/sim/nanase'
import {distance} from '../src/sim/math'
const [index=30]=process.argv.slice(2).map(Number)
const summary=[]
const settings=process.env.PACES?.split(',').map(Number)??[0,.582,.741,.89]
for(const level of (process.env.LEVELS?.split(',').map(Number)??[0,1,2]))for(const car of (process.env.CARS?.split(',').map(Number)??[0,1,5]))for(const weather of (process.env.RAIN?.split(',').map(Number)??[0,.524,1])){
  for(const pace of settings){
    const event=events[index],v=new Vehicle(cars[car])
    const r=new Race(event,v,rivalPaces[level])
    const d=r.driver!,b=d.vehicle,pilot=new Driver(event.route,v,pace)
    pilot.lateral=Number(process.env.LATERAL??-1.7)
    let total=0,current=0,best=0,close=0,gap=Infinity,a=0,max=0,s=0,at=0
    const corners=new Set<number>()
    for(let i=0;i<26000&&!r.outcome&&!isFinite(d.finish);i++){
      const prev=b.impactCooldown,previous=v.impactCooldown
      const wet=weather>=0?weather:.5+.5*Math.sin(i/2061)
      r.tick(pace===0?{...idle,brake:.1,handbrake:1}:pilot.think(wet,b),wet)
      if(b.impactCooldown>prev)a++
      const hit=b.impactCooldown>prev||v.impactCooldown>previous
      if(process.env.TRACE && (i%Number(process.env.WINDOW??24)===0||hit)&&d.s>+(process.env.START??0)&&d.s<+(process.env.STOP??2600)){
        const row=[r.elapsed,d.s,pilot.s-d.s,b.road?.offset??0,v.road?.offset??0,b.speed,v.speed,b.slip*57.296,b.impact,v.slip*57.296,v.impact,pilot.lateral,d.lateral]
        console.log(row.map(x=>x.toFixed(1).padStart(7)).join('')+(hit?' *':''))
      }
      if(b.impact>max){max=b.impact;s=d.s}
      if(b.isDrifting){
        current++;total++
        if(current>best){best=current;at=r.elapsed}
        const p=b.road?.s??0
        const turn=switchbacks.findIndex(q=>p>q.start&&p<q.end)
        if(turn>=0)corners.add(turn)
        if(distance(v,b)<26&&d.s>pilot.s+1)close++
        gap=Math.min(gap,distance(v,b))
      }else current=0
    }
    const f=(n:number)=>Number(n.toFixed(2))
    const line={level,car,weather,pace,road:f(d.s),time:f(r.elapsed),finish:isFinite(d.finish)?'rival':'player',hits:a,max:f(max),collision:f(s),corners:corners.size,slide:f(total/120),longest:f(best/120),at:f(at-best/120),visible:f(close/120),gap:f(gap)}
    if(process.env.JSON)console.log(JSON.stringify(line))
    else console.log(Object.values(line).join(' '))
    summary.push(line)
  }
}
console.error('races',summary.length,'collisions',summary.filter(q=>q.hits>0).length,'drifts',summary.filter(q=>q.longest>1.7).length)
