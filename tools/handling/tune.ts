import {Worker} from 'node:worker_threads'
import {readFileSync,renameSync,writeFileSync} from 'node:fs'
import {development,pilot,refinement,evolution,modulation,contact,roadFeel,sustained,longSlide,correction,type Correction,type LongSlide,type Sustained,type RoadProfile,type ContactProfile,type Modulated,type Evolved,type Refined,type Profile} from '../../src/sim/handling'
import {random,clamp} from '../../src/sim/math'
import {evaluate} from './fitness'

const original={
  rack:[8,17],release:[11,24],catch:[.85,1.135],preview:[.02,.162],
  control:[.33,.84],powerSteer:[.092,.183],ceiling:[.09,.32],
  yawDrag:[1.12,4.65],inertia:[.96,1.18],relax:[.16,.64],traction:[.095,.232],
  clampRate:[106,342],loadTime:[.013,.085],powerLock:[.132,.43],coastLock:[.01,.106],
  feedback:[.012,.102],cutoff:[.22,.61],counter:[.04,.56],unwind:[.87,6.3],
  gearHold:[.18,.63],vector:[.68,1.07],rearStiffness:[1.01,1.17],handGain:[.86,1.12],
  handReturn:[7,14],rearFalloff:[0,.085],brake:[.972,1.16],
  roadGain:[1.04,1.96],roadLock:[.019,.061],roadDamping:[.018,.081],roadAlign:[.14,.56],
} satisfies Record<Exclude<keyof Profile,'name'>,[number,number]>

const {env}=process
const level=Number(env.LEVEL??(env.ROAD==='1'?9:env.GRIPPY==='1'?8:env.DURABLE==='1'?6:
  env.ROBUST==='1'?5:env.BROAD==='1'?4:env.EXTENDED==='1'?3:2))
const extended=level>=3,broad=level>=4,durable=level>=6,grippy=level>=8,road=level>=9,hold=level>=11
const expanded={
  ...original,preload:[.004,.09],progression:[.13,.48],follow:[.22,1.04],
  saturation:[.1,.47],fadeAngle:[.16,.74],unsprung:[.08,.37],balance:[9.6,17.2],
  lockTime:[.016,.076],roadShape:[0,.48],releaseGain:[.44,1],reserve:[0,.058],
  opposition:[.1,.81],powerRack:[.03,.36],angleBlend:[.187,.342],forceFeedback:[.21,1],
} satisfies Record<Exclude<keyof Refined,'name'>,[number,number]>
const evolvedRanges={...expanded,highLock:[.06,.73],brakeTurn:[-.012,.043],throttleBand:[-.05,.49],
  opening:[5.7,11.6],closing:[8.7,17.8],spread:[.04,.46],frontReturn:[.094,.34],transition:[.02,.84],build:[.04,.5],
} satisfies Record<Exclude<keyof Evolved,'name'>,[number,number]>
const rollIn={...evolvedRanges,initialCatch:[.032,.21],fade:[.73,5.1],loadAngle:[.21,.725],gasLimit:[.51,.941],
  coupling:[.18,.91],freewheel:[.4,1.37],driveOn:[-.051,.057],lowGas:[-.046,.049],lateralDelay:[.03,.173],
} satisfies Record<Exclude<keyof Modulated,'name'>,[number,number]>
const contactRanges={...rollIn,patch:[.235,.753],adhesion:[.05,.93],engine:[.084,.293],bite:[-.017,.088],center:[.03,.2],
  releaseSpeed:[13,38],returnDrag:[.24,.91],driveLean:[-.008,.098],spinClamp:[.011,.486],slideFriction:[.013,.29],
  overspeed:[.228,.625],slipCut:[.22,.759],wheelResponse:[13,44],
} satisfies Record<Exclude<keyof ContactProfile,'name'>,[number,number]>
const roadRanges={...contactRanges,curveLimit:[.65,.995],curveDamping:[.065,.38],loadBudget:[.03,.54],
  angleReserve:[.024,.194],powerRelease:[.52,1],roadSpeed:[19,36],roadStart:[4,13],
  travelLimit:[.18,.88],roadAttack:[.056,.143],roadDrain:[.065,.55],axleCut:[.4,1],
  windUp:[.071,.24],slipSpeed:[.047,.296],roadBeta:[.031,.115],alignLimit:[.14,.87],
  cornerDrive:[.22,.659],driveFade:[.034,.237],steerLoad:[.18,.678],axleRate:[.54,1.18],
  reach:[.16,.72],casterLoad:[.12,.523],releaseTime:[.43,2.1],
} satisfies Record<Exclude<keyof RoadProfile,'name'>,[number,number]>
const holdRanges={...roadRanges,patch:[.523,.887],slideFriction:[.075,.632],overspeed:[.186,.496],
  carryGrip:[.005,.29],carryStart:[.163,.512],carryRange:[.1,.526],carryVector:[.025,.47],
  carrySpeed:[.004,.29],driveReturn:[.04,.91],forwardShare:[.046,.78],
} satisfies Record<Exclude<keyof Sustained,'name'>,[number,number]>
const longRanges={...holdRanges,holdWeight:[0,.97],slipDecay:[0,.121],contactTime:[.75,4.5],
  spinLoss:[0,.192],unwindRate:[2.2,13.5],slowRoll:[0,.17],turnRelief:[-.02,.059],
} satisfies Record<Exclude<keyof LongSlide,'name'>,[number,number]>
const ranges={...longRanges,powerCaster:[.15,.86]} satisfies Record<Exclude<keyof Correction,'name'>,[number,number]>
const radius=Number(env.RADIUS??.134),minStep=Number(env.MIN_STEP??.005)
const keys=(extended?Object.keys(level>=15?ranges:level>=12?longRanges:hold?holdRanges:road?roadRanges:grippy?contactRanges:durable?rollIn:broad?evolvedRanges:expanded).filter(k=>!['loadTime','cutoff'].includes(k)&&(!grippy||k!=='closing')):Object.keys(original)) as (keyof typeof ranges)[]
// Bias this pass toward alignment, weight transfer and torque response
// while keeping a chance to revisit any other physical parameter.
if(level===15){
  const focus=keys.filter(k=>['powerCaster','opposition','center','bite','opening','catch','preview','control',
    'counter','unwind','transition','powerSteer','loadAngle','initialCatch','clampRate','powerLock','driveFade',
    'follow','handGain','handReturn','frontReturn','spread','freewheel','coupling','angleBlend','progression',
    'throttleBand','powerRack','driveOn','lowGas','driveLean','lateralDelay','releaseGain','casterLoad',
    'brakeTurn','unsprung','balance','holdWeight','turnRelief','slowRoll','axleCut'].includes(k))
  keys.push(...focus,...focus,'powerCaster','powerCaster','powerCaster')
}
const seed=Number(env.SEED??91573),nextValue=random(seed)
let draws=0
const rand=()=>{draws++;return nextValue()}
const generations=Number(env.STEPS??72),poolSize=Number(env.WORKERS??4)
const width=Number(env.BATCH??12),track=env.TRACK!=='0'
const path=env.OUT??'artifacts/tune-'+seed+'.json'
const base=level>=15?correction:level>=12?longSlide:hold?{...sustained,name:'B11'}:road?roadFeel:grippy?{...contact,name:'B08'}:durable?modulation:broad?evolution:extended?refinement:development
const start:Profile=env.FROM?{...base,...JSON.parse(readFileSync(env.FROM,'utf8')).best.model,name:base.name}:base
const workers=Array.from({length:poolSize},()=>new Worker(new URL('scorer.mjs',import.meta.url)))
const integer=(n:number)=>Math.floor(rand()*n)
const choose=<T>(list:T[])=>list[integer(list.length)]
type Result={model:Profile,score:number,results:Record<string,number>}

async function batch(models:Profile[]){
  let next=0
  const output:Result[]=[]
  await Promise.all(workers.map(async worker=>{
    while(next<models.length){
      const index=next++
      output[index]=await new Promise((resolve,reject)=>{
        const fail=(err:unknown)=>reject(err)
        worker.once('error',fail)
        worker.once('message',(r:Result)=>{worker.off('error',fail);resolve(r)})
        worker.postMessage({model:models[index],track,validate:false,level})
      })
    }
  }))
  return output
}

const mutate=(base:Profile,scale:number,n:number)=>{
  const child={...base} as Correction
  for(let i=0;i<n;i++){
    const key=choose(keys),[low,high]=hold?ranges[key]:roadRanges[key as keyof typeof roadRanges]
    const jitter=(rand()+rand()+rand()-1.5)*2
    child[key]=Number(clamp(child[key]+jitter*scale*(high-low),low,high).toFixed(6))
  }
  return child
}

// A seeded population hill climb. Generate jobs and sort ties on the main
// thread so results are independent of worker scheduling and CPU count.
async function climb(){
  const config={seed,generations,width,track,level,radius,minStep}
  const previous=env.RESUME==='1'?JSON.parse(readFileSync(path,'utf8')):null
  const first=(await batch([start]))[0]
  if(previous){
    if(!previous.elite||!previous.draws||!previous.step)throw Error('This run predates resumable tuning')
    if(Object.entries(config).some(([key,value])=>value!==previous[key])||
        JSON.stringify(first)!==JSON.stringify(previous.first))
      throw Error('Checkpoint configuration, starting vehicle or scoring has changed')
    for(let i=0;i<previous.draws;i++)rand()
  }
  let elite:Result[]=previous?.elite??[first]
  const gains:{step:number,score:number}[]=previous?.gains??[]
  const finalists:Result[]=previous?.finalists??[first]
  const snapshot=(step:number)=>{
    const best=elite[0]
    const pack={...config,step,draws,first,best,gains,finalists,elite}
    writeFileSync(path+'.partial',JSON.stringify(pack,null,2)+'\n')
    renameSync(path+'.partial',path)
  }
  const started=Date.now()
  for(let step=(previous?.step??0)+1;step<=generations;step++){
    const scale=radius*Math.exp(-3.15*step/generations)+minStep
    const models=Array.from({length:width},(_,i)=>{
      const parent=i<width/2?elite[0]:choose(elite)
      const spread=i%4===0?.38:i%4===1?2.1:1
      return mutate(parent.model,scale*spread,1+(i%3===0?0:integer(5)))
    })
    const last=elite[0].score
    const sorted=[...elite,...await batch(models)].sort((a,b)=>a.score-b.score)
    elite=sorted.filter((candidate,i)=>i===0||candidate.score!==sorted[i-1].score).slice(0,5)
    if(elite[0].score<last){
      gains.push({step,score:elite[0].score})
      if(gains.length%10===0){finalists.push(elite[0]);if(finalists.length>8)finalists.shift()}
    }
    if(step===1||step%8===0||step===generations){
      console.log(step,'loss',elite[0].score.toFixed(5),'gains',gains.length,'elapsed',((Date.now()-started)/1000).toFixed(1)+' s')
      snapshot(step)
    }
  }
  for(const model of [undefined,pilot,start,elite[0].model]){
    console.log(model?.name??'A',...([false,true].map(v=>evaluate(model,{level,validate:v,track}).score.toFixed(4))))
  }
  console.log(path)
}

try{await climb()}finally{await Promise.all(workers.map(w=>w.terminate()))}
