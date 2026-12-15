// Load the immutable comparison commit's complete sim in a temporary
// directory. No production checkout, package installs or worktree changes.
import {execFileSync} from 'node:child_process'
import {mkdir,mkdtemp,rm,writeFile,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {cars} from '../../src/sim/cars.ts'
import {Vehicle,stepTime,idle} from '../../src/sim/dynamics.ts'
import {lessons,rollingStart} from '../../src/sim/school.ts'
import {random} from '../../src/sim/math.ts'
import {preset} from '../../src/sim/setup.ts'
import {roadRun,surfaces} from './drivers.ts'
import {editions} from '../../src/sim/candidate.ts'
import {keyboard,baseline} from '../../src/sim/calibration.ts'

// B02, B04, B06, B08 and B09 were first distributed in the same
// archived executable with a different data-handling header.
const batch='cd104b8196cfef94608c0127fb717b58cd4758d3'
const revisions={
  A:'35c63ad67eebef3056b91ab65d17f643332f5ef4',
  B01:'5235b016bf5038257202a3ac7a9cd7866d4204bf',B02:batch,
  B03:'2c749c9a14ec6cf3f165bff0515feb40970ec5b8',B04:batch,
  B05:'b7537275b74d86d66939fd5451ad6540dffca78a',B06:batch,
  B07:'3e1c851f7d73d16e3479587a41a833db2271113f',B08:batch,B09:batch,
  B10:'b92b71ca7bebbcdc8eaf1cf4c23c0c34deeac096',
  B11:'73de4c6bf8537e283b88695e7f6265496dfa43db',
  B12:'0cc3bfa90a6f90469ee05a732eb714e0269d498c',
  B13:'a0edf6485ea2045946cbcf84ef5b9730b738be39',
}
async function verify(edition){
  const base=revisions[edition]
  assert.ok(Object.hasOwn(revisions,edition),'Unknown archived handling edition')
  const currentProfile=editions.find(p=>p.name===edition)
  assert.ok(edition==='A'||currentProfile)
  const root=execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim()
  await mkdir('artifacts',{recursive:true})
  const dir=await mkdtemp('artifacts/original-')
  try{
    const archive=execFileSync('git',['archive',base+':kasane/src/sim'],{cwd:root,maxBuffer:12*1024*1024})
    execFileSync('tar',['-xf','-','-C',dir],{input:archive})
    const load=f=>import(pathToFileURL(resolve(dir,f+'.ts')).href)
    const [{Vehicle:CarA},{cars:specs},school,defaults]=await Promise.all(['dynamics','cars','school','setup'].map(load))
    const profile=edition==='A'?undefined:
      edition==='B01'?(await load('handling')).pilot:
      edition==='B07'?(await load('handling')).contact:
      JSON.parse(await readFile(resolve(dir,edition+'.json'),'utf8'))
    assert.deepEqual(profile,currentProfile)
    const example=new CarA(specs[0])
    const keys=Object.keys(example).filter(k=>typeof example[k]==='number'||typeof example[k]==='boolean')
    const sets=Object.keys(example).filter(k=>Array.isArray(example[k])&&k!=='damper'||example[k] instanceof Float32Array)
    let comparisons=0,ticks=0,checks=0
    const same=(a,b)=>{
      for(const k of keys)if(!Object.is(a[k],b[k]))assert.fail('State '+k+' differs at step '+ticks+': '+a[k]+' vs '+b[k])
      for(const k of sets){
        if(a[k].length!==b[k].length)assert.fail('Count for '+k)
        for(let j=0;j<a[k].length;j++)if(!Object.is(a[k][j],b[k][j]))assert.fail(k+'['+j+'] differs at step '+ticks)
      }
      for(const key of ['pitch','roll','heave'])if(a[key].x!==b[key].x||a[key].v!==b[key].v)assert.fail(key)
      for(let i=0;i<4;i++)if(a.damper[i].x!==b.damper[i].x||a.damper[i].v!==b.damper[i].v)assert.fail('damper '+i)
      ++checks
    }
    const dice=random(48219)
    for(const i of cars.keys())for(const wet of surfaces){
      for(const l of lessons){
        const commands=roadRun({car:i,wet,bend:l.id,keys:(i+l.id)%2===0},undefined,true).inputs
        const old=new CarA(specs[i]),now=new Vehicle(cars[i])
        old.handling=profile;now.handling=currentProfile
        const a=school.rollingStart(school.lessons[l.id],old,wet,0)
        const b=rollingStart(l,now,wet,0)
        same(old,now)
        for(const input of commands){
          a.tick(input,wet);b.tick(input,wet)
          ticks++;same(old,now)
        }
        assert.equal(a.outcome,b.outcome)
        assert.equal(a.drift.total,b.drift.total)
        comparisons++
      }
      for(let j=0;j<4;j++){
        const original=new CarA(specs[i]),current=new Vehicle(cars[i])
        original.handling=profile;current.handling=currentProfile
        const setup={manual:j%2===0,assist:[0,.57,1,.9][j],launch:j===1||j===2}
        Object.assign(original,setup,{setup:defaults.preset(original.spec,j)})
        Object.assign(current,setup,{setup:preset(current.spec,j)})
        let input={...idle}
        for(let k=0;k<1872;k++){
          if(k%24===0){
            input={throttle:k<530?1:k<1210?dice():0,brake:k>=1210&&k<1640?1:0,
              handbrake:+(k===576||k===600||k===1032),steer:k<461?0:2*dice()-1,clutch:+(j%2===0&&k===504)}
            if(k===408||k===912){original.changeGear(1);current.changeGear(1)}
          }
          if(k===1000){original.hit(.8,-.6,.057,.71);current.hit(.8,-.6,.057,.71)}
          original.step(input,wet,stepTime,true);current.step(input,wet,stepTime,true)
          ticks++;same(original,current)
        }
        comparisons++
      }
    }
    const summary={base,comparisons,ticks,checks,scalarFields:keys.length,arrays:sets.length,springs:7}
    if(currentProfile){
      const old=new CarA(specs[0]),now=new Vehicle(cars[0])
      old.handling=profile;now.handling=currentProfile
      const a=school.rollingStart(school.lessons[0],old,0,0)
      const b=rollingStart(lessons[0],now,0,0)
      let axis=0,n=0
      while(n<1700&&!a.outcome&&!old.impact){
        axis=keyboard(axis,+(n>=280&&n<805),baseline.turn,stepTime)
        const cmd={...idle,steer:axis,handbrake:+(n>=280&&n<308),throttle:+(n>=308)}
        a.tick(cmd,0);b.tick(cmd,0);same(old,now);n++
      }
      summary.edition=edition
      summary.heldSteps=n
      summary.heldOutcome=a.outcome||'contact'
    }
    console.log(edition,summary.comparisons,'runs',summary.ticks,'steps',summary.heldOutcome??'')
    const file=currentProfile?edition+'-comparison':'original-comparison'
    await writeFile('artifacts/'+file+'.json',JSON.stringify(summary,null,2)+'\n')
    return summary
  }finally{await rm(dir,{recursive:true,force:true})}
}

if(process.argv.includes('--all')){
  const checks=[]
  for(const edition of Object.keys(revisions))checks.push(await verify(edition))
  await writeFile('artifacts/edition-checks.json',JSON.stringify(checks,null,2)+'\n')
}else await verify(process.env.EDITION??'A')
