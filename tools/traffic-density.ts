// Measure other cars actually on the road ahead. This excludes queued vehicles
// hidden around corners or on the other level of a grade-separated crossing.
import {Traffic} from '../src/sim/traffic'
import {cars} from '../src/sim/cars'
import {Vehicle,idle,stepTime} from '../src/sim/dynamics'
import {roads} from '../src/sim/roads'
const stations=[
  [45,17],[45,145],[41,29],[41,171],[41,320],[48,66],[48,361],
  [44,235],[44,36],[46,16],[47,21],[42,66],[43,34],[42,176],
  [25,213],[25,1365],[24,678],[26,98],[26,334],[27,60],[28,127],
  [3,22],[3,391],[3,616],[5,142],[0,223],[0,1596],[18,311],[21,1286],[21,4814],
  [49,125],[49,2852],[50,2635],[50,3555],[50,4990],[50,6210],[51,778],[51,1631],[52,64]
]
const play=new Vehicle(cars[0]),t=new Traffic()
for(const level of [1,2]){
  let hits=0,samples=0,collision=0,work=0,peak=0,peakLocal=0,peakWhere=''
  for(const [index,s] of stations){
    const r=roads[index],p=r.at(s,-1.6)
    const sin=Math.sin(p.a),cos=Math.cos(p.a)
    play.place(p)
    t.time=0
    t.reset(play,level)
    let list='',closest=Infinity
    const start=performance.now()
    for(let step=0;step<15/stepTime;step++){
      play.step(idle,.2)
      t.tick(play,.2)
      if(play.impact>1)collision++
      if(step%120)continue
      let count=0,local=0
      for(const n of t.cars)if(!n.remote){
        local++
        const v=n.vehicle
        const x=v.x-p.x,z=v.z-p.z
        const d=x*sin-z*cos,u=x*cos+z*sin
        if(d>1&&d<137&&Math.abs(u-1.6)<r.width*.5+1.65&&Math.abs(v.y-p.y)<6+d*.068){
          count++
          closest=Math.min(closest,d)
        }
      }
      list+=count
      if(count)hits++
      samples++
      peakLocal=Math.max(peakLocal,local)
    }
    const delta=(performance.now()-start)/900
    if(delta>peak){peakWhere=r.id+' '+s;peak=delta}
    work+=delta
    console.log(level,r.id,s,list,closest.toFixed(1),delta.toFixed(2)+'ms')
  }
  console.log('result',{level,sets:stations.length,samples,hits,collision,simulation:work/stations.length,peak,peakWhere,peakLocal,total:t.cars.length})
}
