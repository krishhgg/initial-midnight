import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cars} from '../../src/sim/cars'
import {presets,preset} from '../../src/sim/setup'
import {keyboard,baseline} from '../../src/sim/calibration'
import {Session} from '../../src/sim/session'
import type {Handling} from '../../src/sim/handling'
import {Vehicle,stepTime,idle,type Input} from '../../src/sim/dynamics'
import {lessons,rollingStart} from '../../src/sim/school'
import {editions} from '../../src/sim/candidate'

interface Shot {car:number,bend:number,delta?:number,setup?:number}

// Use only the common interval from a live CSV. Check the two original
// trajectories before sending any input to a third handling edition.
// The video rig runs an automatic gearbox, full assist and fixed weather.
export function recorded(path:string,shot:Shot,wet:number){
  const [first,...rows]=readFileSync(path,'utf8').trim().split(/\r?\n/)
  const header=first.split(','),index=Object.fromEntries(header.map((s,i)=>[s,i]))
  const setup=Math.max(0,shot.setup??0)
  const commands:Input[]=[]
  const profile=rows[0]?.split(',')[index.candidate]
  const model=editions.find(m=>m.name===profile)
  assert.ok(model,'The recorded B version must be available')
  const reference=rows[0]?.split(',')[index.baseline]??'A'
  const baseline=editions.find(m=>m.name===reference)
  assert.ok(reference==='A'||baseline&&baseline!==model,'Invalid baseline')
  const pair=[baseline,model].map(handling=>{
    const v=new Vehicle(cars[shot.car])
    v.handling=handling
    v.assist=1;v.launch=true
    v.setup=preset(v.spec,setup)
    return rollingStart(lessons[shot.bend],v,wet,0,shot.delta)
  })
  let error=0
  for(const row of rows){
    const cols=row.split(',')
    assert.equal(cols.length,header.length)
    const field=(key:string)=>cols[index[key]]
    const value=(key:string)=>{
      const n=Number(field(key))
      assert.ok(Number.isFinite(n),key+' is missing or invalid')
      return n
    }
    if(!value('clean'))break
    assert.equal(field('baseline')??'A',reference)
    assert.equal(field('candidate'),profile)
    assert.equal(field('car'),cars[shot.car].id)
    assert.equal(field('setup'),presets[setup])
    assert.equal(value('hairpin'),shot.bend+1)
    assert.equal(value('manual'),0)
    assert.equal(value('assist'),1)
    assert.equal(value('wet'),wet)
    assert.equal(value('tick'),commands.length)
    assert.ok(Math.abs(value('seconds')-commands.length*stepTime)<1e-5)
    const input={steer:value('steering'),throttle:value('throttle'),brake:value('brake'),
      handbrake:value('handbrake'),clutch:value('clutch')}
    assert.ok(Math.abs(input.steer)<=1)
    for(const level of [input.throttle,input.handbrake,input.brake,input.clutch])assert.ok(level>=0&&level<=1)
    commands.push(input)
    for(const [i,r] of pair.entries()){
      r.tick(input,wet)
      const v=r.car
      const get=(k:string)=>value((i?'b_':'a_')+k)
      error=Math.max(error,Math.abs(v.kmh-get('kmh')),Math.abs(v.slip*180/Math.PI-get('slip_deg')),
        Math.abs(v.yaw*180/Math.PI-get('yaw_deg_s')),Math.abs(v.road!.offset-get('road_offset_m')),
        Math.abs(v.steer*180/Math.PI-get('rack_deg')))
      assert.equal(v.touchedWall,false)
    }
  }
  assert.ok(commands.length>=2)
  assert.ok(error<.001,'Input/condition mismatch. Maximum error '+error)
  console.log(commands.length,'clean inputs matched both recorded models. Maximum error',error)
  return commands
}

// A real keyboard run in the offline B12 build. Preserve the key edges
// separately from the sampled telemetry so it can be replayed in new builds.
// The comparison ends as soon as either side grazes the barrier.
export function keyboardRun(model:Handling,save?:string){
  const g=new Session()
  g.experiment=model
  g.changeCar(0)
  g.condition(0,true)
  g.startLesson(0,false,true)
  const pair=g.comparison!,vehicles=[g.player,pair.car]
  const input={...idle}
  const sample=(v:Vehicle)=>({angle:-v.slip*180/Math.PI,yaw:v.yaw*180/Math.PI,kmh:v.kmh,
    offset:v.road!.offset,sideSpeed:Math.abs(v.v),rack:v.steer*180/Math.PI})
  const points:Record<string,ReturnType<typeof sample>[]>={}
  const peak=[0,0],release=514
  while(g.race!.elapsed< -stepTime)g.tick(idle)
  for(let k=0;k<1200&&!pair.stopped;k++){
    input.steer=keyboard(input.steer,Number(k>=282&&k<release),baseline.turn,stepTime)
    input.handbrake=Number(k>=282&&k<310)
    input.throttle=Number(k>=310&&k<release)
    g.tick(input)
    if(pair.stopped)break
    for(let i=0;i<2;i++)peak[i]=Math.max(peak[i],-vehicles[i].slip*180/Math.PI)
    if(k===281)points.entry=vehicles.map(sample)
    if(k===release-1)points.beforeLift=vehicles.map(sample)
    if(k===release+71)points.afterLift=vehicles.map(sample)
  }
  if(save)writeFileSync(save,pair.trace.csv())
  return {peak,points,rows:pair.trace.length,end:pair.elapsed,contact:pair.rows.map(x=>x.contact)}
}
