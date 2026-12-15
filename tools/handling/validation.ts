import {cars} from '../../src/sim/cars'
import {random} from '../../src/sim/math'
import {lessons} from '../../src/sim/school'
import {driftAssist} from '../../src/sim/setup'
import {grid,roadRun,surfaces,type Line} from './drivers'
import {timings} from './pressure'
import {heldRun,type Tap} from './holdLine'
import {powered} from './roadGrip'
import type {Model} from './probes'

const average=(a:number[])=>a.reduce((s,x)=>s+x,0)/Math.max(1,a.length)
const quantile=(a:number[],p:number)=>a.sort((a,b)=>a-b)[Math.max(0,Math.ceil(p*a.length)-1)]??0
const count=<T>(rows:T[],test:(r:T)=>boolean)=>rows.filter(test).length
const bends=lessons.map(l=>l.id)
export const taps=[.15,.225,.29,.35]

// The AE86 driver makes one steering input. There are no corrections
// for oversteer, entry speed, surface water or the approaching exit.
export function mountainCases(){
  return surfaces.flatMap(wet=>bends.flatMap(bend=>taps.map(tap=>({car:0,bend,wet,tap}))))
}
export function variableTaps(seed:number):Tap[]{
  const next=random(seed)
  return bends.flatMap(bend=>Array.from({length:16},(_,i)=>({
    car:0,bend,wet:next(),tap:.12+next()*.244,late:next()*3.1-.53,delta:next()*9-4.5,
    throttleIn:i%2,turnMs:30+Math.round(next()*12)*10,duration:2.51+next()*.99,
  })))
}

export function holdSummary(m:Model,tests:Tap[]){
  const a=tests.map(t=>({...t,...heldRun(t,m)}))
  const clear=a.filter(t=>!t.brush)
  return {total:a.length,clean:clear.length,impacts:count(a,r=>r.impact>0),hard:count(a,r=>r.rail),
    inside:count(a,r=>r.brush&&r.firstOffset>0),outside:count(a,r=>r.brush&&r.firstOffset<=0),
    over10:count(clear,r=>r.mean>=10),angle:average(clear.map(r=>r.mean)),
    retained:average(clear.map(r=>r.retained)),turn:average(clear.map(r=>r.force)),
    offset95:quantile(clear.map(r=>Math.max(r.inside,r.outside)),.95)}
}

// The second driver corrects its line at discrete intervals. Inputs
// diverge as the models react. Its pass rate measures task completion.
export function variedLines(seed:number):Line[]{
  const next=random(seed)
  const cases:Line[]=[]
  for(const keys of [true,false])for(const car of cars.keys())for(const bend of bends){
    for(let setup=0;setup<4;setup++){
      const assist=[1,driftAssist,1,.57][(bend+car+setup+Number(keys))%4]
      cases.push({car,bend,wet:next(),keys,setup,assist,
        reaction:keys?14+Math.floor(next()*7):10+Math.floor(next()*6),
        late:next()*2.8-1.4,hold:next()*.074-.032,turnMs:Math.round(next()*12)*10+20,
        delta:next()*7-3.5})
    }
  }
  return cases
}

type Result=Line&ReturnType<typeof roadRun>
export function summarize(runs:Result[]){
  const mean=(f:(x:Result)=>number)=>average(runs.map(f))
  return {total:runs.length,cleared:count(runs,r=>r.cleared),spin:count(runs,r=>r.spun),
    hard:count(runs,r=>r.rail),impacts:count(runs,r=>r.impact>0),any:count(runs,r=>r.brush),
    offset95:quantile(runs.map(r=>r.offset),.95),drift:mean(r=>r.slide),angle:mean(r=>r.anglePeak)}
}

export function standard(m:Model){
  const run=(keys:boolean,i:number)=>grid(m,keys,timings[i]).runs
  const keys=run(true,0),pad=run(false,0)
  const shifted=timings.slice(1).flatMap((_,k)=>[...run(true,k+1),...run(false,k+1)])
  return {keys:summarize(keys),pad:summarize(pad),school:summarize([...keys,...pad]),shifted:summarize(shifted)}
}

export function stress(m:Model,seed:number){
  const data=variedLines(seed).map(t=>({...t,...roadRun(t,m)}))
  return {overall:summarize(data),assists:[1,driftAssist,.57].map(a=>summarize(data.filter(t=>t.assist===a))),
    setups:[0,1,2,3].map(i=>summarize(data.filter(t=>t.setup===i))),
    byCar:cars.map((_,i)=>summarize(data.filter(t=>t.car===i)))}
}

export function highway(m:Model,seed:number){
  const next=random(seed)
  const rows=cars.flatMap((c,car)=>Array.from({length:32},(_,i)=>{
    const keys=i%2===0,double=i%4>=2
    const wet=next(),speed=22+next()*25
    const turn=powered({car,speed,wet,keys,double,raw:keys?1:.65+.35*next(),left:i%3===0,
      duration:double?1.92:2,gas:keys?1:.69+.31*next(),turnMs:30+Math.round(12*next())*10},m)
    return {...turn,normalized:turn.g/(c.grip*(1-.255*wet)),double}
  }))
  return {total:rows.length,p95Slip:quantile(rows.map(r=>r.peak),.95),
    p95Settle:quantile(rows.map(r=>r.settle),.95),over10:count(rows,r=>r.peak>10),
    over25:count(rows,r=>r.peak>25),maxSlip:Math.max(...rows.map(r=>r.peak)),
    turn:average(rows.filter(r=>!r.double).map(r=>r.normalized))}
}
