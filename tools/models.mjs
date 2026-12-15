import { spawnSync } from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import { fileURLToPath } from 'node:url'
import { seat } from '../src/sim/seat.ts'
import { cars } from '../src/sim/cars.ts'
const root=fileURLToPath(new URL('..',import.meta.url))
const executable=process.env.BLENDER || 'blender'
const args=process.argv.slice(2)
const selected=args.find(a=>a.startsWith('--replace='))?.slice(10).split(',')
const dir=mkdtempSync(join(tmpdir(),'kasane-survey-'))
try{
  if(!args.includes('--cars')&&(!selected||selected.includes('slope'))){
    const {tsImport}=await import('tsx/esm/api')
    const {nanase}=await tsImport('../src/sim/roads.ts',import.meta.url)
    const {slopeSurvey}=await tsImport('../src/sim/rockface.ts',import.meta.url)
    const path=join(dir,'bank.json')
    writeFileSync(path,JSON.stringify(slopeSurvey(nanase)))
    args.push('--bank='+path)
  }
  if(!args.includes('--cars')&&(!selected||selected.includes('tokiwa'))){
    const {tsImport}=await import('tsx/esm/api')
    const {gorge}=await tsImport('../src/sim/roads.ts',import.meta.url)
    const {tokiwaSurvey}=await tsImport('../src/sim/tokiwa.ts',import.meta.url)
    const path=join(dir,'tokiwa.json')
    writeFileSync(path,JSON.stringify(tokiwaSurvey(gorge)))
    args.push('--tokiwa='+path)
  }
  if(!args.includes('--cars')&&(!selected||selected.includes('spans'))){
    const {tsImport}=await import('tsx/esm/api')
    const {nanase}=await tsImport('../src/sim/roads.ts',import.meta.url)
    const {bridgeSurvey}=await tsImport('../src/sim/brook.ts',import.meta.url)
    const path=join(dir,'crossings.json')
    writeFileSync(path,JSON.stringify(bridgeSurvey(nanase)))
    args.push('--spans='+path)
  }
  const result=spawnSync(executable, ['-b','--factory-startup','--python-exit-code','1','-P',root+'/tools/blender/export.py','--',JSON.stringify(cars.map(car=>({...car,seat:seat(car)}))),...args],{cwd:root,stdio:'inherit'})
  if(result.error)throw result.error
  process.exitCode=result.status??1
}finally{rmSync(dir,{recursive:true,force:true})}
