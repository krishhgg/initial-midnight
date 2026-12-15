import {mkdirSync,writeFileSync} from 'node:fs'
import {cars} from '../../src/sim/cars'
import candidate,{editions} from '../../src/sim/candidate'
import {stepTime} from '../../src/sim/dynamics'
import {corner,slide,straight,trailBrake,type Model} from './probes'
import {arc} from './arc'
import {visibleSwing} from './visible'
import {keyboardRun} from './recorded'
import {heldRun} from './holdLine'
import {manualLink} from './manual'
import {regrip} from './regrip'
import {trim,hold,correct,lift,liftLong,straighten,ease} from './trim'
import {highway,holdSummary,mountainCases,standard,stress,variableTaps} from './validation'

// Fixed before final selection. Keep these samples out of the loss and
// the development seed used to screen candidate profiles.
const seed=9081567
const trial={car:0,speed:18,wet:0}
const trimActions={hold,lift,liftLong,straighten,correct,ease}
function correction(m:Model,keys:boolean){
  const effects:Record<string,object>={}
  for(const [label,input] of Object.entries(trimActions)){
    if(keys&&label==='ease')continue
    const {entry,min,tMin,drop,a30,a60,a90,peak,finish,retained,travel}=trim({...trial,keys},m,input)
    effects[label]={entry,min,tMin,drop,a30,a60,a90,peak,finish,retained,travel}
  }
  return effects
}
function vehicle(car:number,m:Model){
  const t={...trial,car}
  const q=corner({...t,speed:24},m)
  const p=slide(t,m,.91,.36,'link')
  const j=manualLink({...t,setup:1},m)
  const a=straight(t,m,true),b=straight(t,m,false),c=straight({...t,wet:1},m,false)
  const brake=trailBrake({...t,speed:29},m)
  const {start,attach,a60,settled,overshoot,reverse}=regrip(t,m)
  const {angle,yaw,force,retained,spin,rear}=arc({...t,keys:true},m)
  const pedal=[.36,.52,.68,.84,1].map(throttle=>slide(t,m,throttle).hold)
  return {car:cars[car].chassis,grip:{ten:q.ten,ninety:q.ninety,settle:q.settle,
    peak:q.peak,beta:q.beta,steadyG:q.g,roll:q.roll},sixty:a.sixty,hundred:a.time,
    stoppingM:{dry:b.distance,rain:c.distance},trail:{front:brake.front,g:brake.brakeG,beta:brake.peakBeta},
    held:{angle,yaw,force,retained,spin,rear},pedal,
    link:{onset:p.onset,peak:p.peak,opposite:p.opposite,yaw:p.yaw,transition:p.transition,linked:p.linked,
      neutral:p.neutral,retained:p.speedFlip,tailSlipTime:p.loss,spin:p.spin},
    manual:{linked:j.linked,transition:j.transition,retained:j.retained},
    lift:{start,attach,a60,settled,overshoot,reverse}}
}
function mountain(m:Model,wet:number){
  const test={car:0,bend:0,wet,tap:.225}
  const r=heldRun(test,m)
  return {lead:r.start*stepTime,entry:r.entry,exit:r.velocity,retained:r.retained,peak:r.peak,angle:r.mean,
    rear:r.rear,spin:r.spin,force:r.force,yaw:r.peakYaw,offset:r.offset,heading:r.heading,contact:r.brush}
}
function results(m:Model){
  const t=mountainCases()
  return {
    dry:mountain(m,0),rain:mountain(m,1),recorded:m?keyboardRun(m):undefined,
    circle:arc({...trial,keys:true,arc:29},m),
    keyCorrection:correction(m,true),padCorrection:correction(m,false),
    camera:{direct:visibleSwing(m,true),assisted:visibleSwing(m,false)},
    cars:cars.map((_,i)=>vehicle(i,m)),
    mountain:holdSummary(m,t),
    extended:holdSummary(m,t.map(a=>({...a,duration:5}))),
    variable:holdSummary(m,variableTaps(seed)),
    highSpeed:highway(m,seed),
    standard:standard(m),mixed:stress(m,seed),
  }
}
const report:Record<string,ReturnType<typeof results>>={}
const models=process.env.MODELS?.split(',')??['A','B05','B11','B12',candidate.name]
for(const name of new Set(models)){
  const profile=editions.find(p=>p.name===name)
  if(!profile&&name!=='A')throw Error('Unknown handling setting '+name)
  const r=report[name]=results(profile)
  console.log(name,r.mountain.clean,r.extended.clean,r.variable.clean,r.standard.school.cleared,
    r.standard.shifted.cleared,r.mixed.overall.cleared,r.highSpeed.over10)
}
mkdirSync('artifacts',{recursive:true})
writeFileSync(process.env.OUT??'artifacts/measurements.json',JSON.stringify({hz:1/stepTime,seed,report},
  (key,v)=>{
    if(typeof v!=='number')return v
    if(!Number.isFinite(v))throw Error('Invalid result for '+key)
    return Number(v.toFixed(5))
  },2)+'\n')
