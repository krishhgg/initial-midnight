import {prepare} from './takes'
import {Session} from '../src/sim/session'
import {switchbacks} from '../src/sim/nanase'
import {stepTime} from '../src/sim/dynamics'

for(const brake of [0,.32,.36,.41,.49])for(const wet of [0,1])for(const car of [0,1,2,3,4,5,6]){
  const g=new Session()
  const run=prepare(g,{stage:29,weather:wet?2:1,car,start:0,duration:0,brake,pace:.82})
  const v=g.player,r=g.race!
  const scores=switchbacks.map(()=>0)
  const held=scores.slice()
  let oldPoints=0,last=-1,lost=0,total=0
  for(let i=0;i<34000&&!r.outcome;i++){
    run()
    const s=v.road?.s??0
    const idx=switchbacks.findIndex(q=>s>=q.start-15&&s<=q.end+12)
    if(idx>=0&&v.isDrifting){
      last=idx;held[idx]+=stepTime;total+=stepTime
    }
    if(r.drift.total>oldPoints){
      if(last>=0)scores[last]+=r.drift.total-oldPoints
      else lost+=r.drift.total-oldPoints
      oldPoints=r.drift.total
    }
  }
  console.log(brake.toFixed(2),v.spec.id,wet,r.drift.total,scores.filter(s=>s>42).length,scores.filter(s=>s>168).length,
    held.filter(s=>s>1).length,held.filter(s=>s>2).length,lost,total.toFixed(2),scores.join(' '))
}
