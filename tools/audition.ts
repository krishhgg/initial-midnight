import {writeFileSync} from 'node:fs'
import {Mix} from '../src/sim/sound'
import {Session} from '../src/sim/session'
import {stepTime,idle} from '../src/sim/dynamics'
import {pass} from '../src/sim/roads'
import {prepare} from './takes'
import {renderAudio} from './soundtrack.mjs'

const fps=60
function accelerate(id:number,seconds=12){
  const game=new Session()
  game.changeCar(id);game.screen='drive';game.condition(1,true)
  game.traffic.cars=[];game.settings.audio=8
  const v=game.player,mix=new Mix()
  v.place(pass.at(0));v.launch=process.env.SPIN!=='1'
  const midi=[]
  for(let i=0;i<seconds*fps;i++){
    const t=i/fps
    const gas=t>1.017&&t<6.842||t>8.456&&t<10.267
    for(let k=0;k<2;k++)v.step({...idle,throttle:gas?1:0,brake:t>10.688?.77:0},0,stepTime,true)
    game.worldTime=t
    midi.push(mix.sample(game,1/fps))
  }
  return midi
}
function run(id:string,seconds=8){
  const [stage,car,weather,start,view=0,difficulty=1,pace=.88]=id.split(',').map(Number)
  const g=new Session()
  g.settings.audio=8;g.settings.camera=view
  const step=prepare(g,{stage,car,weather,start,duration:seconds,view,difficulty,pace})
  const r=g.race!,mix=new Mix(),midi=[]
  while(r.elapsed<start&&!r.outcome)step()
  for(let i=0;i<seconds*fps&&!r.outcome;i++){
    step();step()
    g.worldTime=r.elapsed
    const v=g.player
    midi.push(mix.sample(g,1/fps,car,0,{x:v.x,y:v.y,z:v.z,a:v.a,mode:view,phase:(i/fps*1.267)%1}))
  }
  return midi
}
for(const id of process.argv.slice(2)){
  const data=id.includes(',')?run(id):accelerate(+id)
  const t=performance.now()
  const {wav,peak,rms}=renderAudio(data,fps)
  writeFileSync('artifacts/'+(process.env.LABEL??'listen')+'-'+id+'.wav',wav)
  console.log(id,'peak',peak.toFixed(3),'rms',rms.toFixed(3),'cpu',((performance.now()-t)*.1*fps/data.length).toFixed(3))
}
