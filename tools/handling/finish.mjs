// Re-render the successful offline keyboard trial at 60 fps with the
// game's HUD, audio and result. The key display follows the original
// key edges. The CSV ends at the first B05 contact. W stays down until
// the B13 finish, exactly as in the real-time test in direct.mjs.
import {open,writeFile,rm,access} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
import {recorded} from './recorded.ts'
import {harness} from './harness.mjs'
import {renderAudio} from '../soundtrack.mjs'
import {Session} from '../../src/sim/session.ts'
import {editions} from '../../src/sim/candidate.ts'
import {idle,stepTime} from '../../src/sim/dynamics.ts'
import {keyboard,baseline} from '../../src/sim/calibration.ts'

const reference=editions.find(v=>v.name==='B05')
const profile=editions.find(v=>v.name==='B13')
assert.ok(profile&&reference)
const edge={start:280,power:308,unwind:805}
const g=new Session()
g.changeCar(0);g.condition(1,true)
g.experiment=profile;g.player.handling=profile
g.startLesson(0,false,true,0,0,reference)
while(g.race.elapsed< -stepTime)g.tick(idle)
const tape=[],measurements=[]
let axis=0
for(let k=0;k<1700&&!g.race.outcome;k++){
  axis=keyboard(axis,+(k>=edge.start&&k<edge.unwind),baseline.turn,stepTime)
  const cmd={...idle,steer:axis,handbrake:+(k>=edge.start&&k<edge.power),throttle:+(k>=edge.power)}
  tape.push(cmd)
  g.tick(cmd)
  const v=g.player
  measurements.push([v.kmh,v.slip,v.yaw,v.steer,v.road.offset])
  assert.ok(!v.touchedWall)
}
const path=process.env.CSV??'release/AE86-live.csv'
if(await access(path).then(()=>true,()=>false)){
  const live=recorded(path,{car:0,bend:0},0)
  assert.equal(live.length,g.comparison.trace.length-1)
  for(const [i,cmd] of live.entries())for(const field of ['steer','handbrake','throttle','brake']){
    assert.equal(cmd[field],tape[i][field])
  }
}
assert.equal(g.race.outcome,'won')
assert.equal(g.race.drift.total,4347)
console.log('Native trial',g.race.elapsed,g.race.drift.total,tape.length)
const width=1920,height=1080,fps=60
const dir='artifacts/ae86-finish'
const out=process.env.OUTPUT??'release/AE86-finish.mp4'
const {page,browser,problems}=await harness(width,height,true)
const stream=await open(dir+'.h264','w')
try{
  await page.exposeFunction('packet',str=>stream.write(Buffer.from(str,'base64')).then(()=>undefined))
  const run=await page.evaluate(async({profile,reference,width,height,fps,tape,measurements,edge})=>{
    const {session:g,ui,effects,renderer,camera,audio,clear,setClock}=dev
    let clock=performance.now()
    for(let i=0;i<6;i++)stepFrame(clock+=1000/fps)
    const world=document.querySelector('#world'),hud=document.querySelector('#meters')
    const film=document.createElement('canvas')
    film.width=width;film.height=height
    const c=film.getContext('2d',{alpha:false})
    const config={codec:'avc1.64002A',width,height,framerate:fps,bitrate:32500000,latencyMode:'realtime',avc:{format:'annexb'}}
    if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('1080p AVC not supported')
    let pending=Promise.resolve(),fault
    const encoder=new VideoEncoder({
      output:chunk=>{
        const bytes=new Uint8Array(chunk.byteLength)
        chunk.copyTo(bytes)
        pending=pending.then(()=>window.packet(bytes.toBase64()))
      },error:e=>{fault=e.message},
    })
    encoder.configure(config)
    g.settings.steering=2;g.settings.manual=false;g.settings.launch=true
    g.settings.camera=0;g.settings.graphics=2
    g.changeCar(0);g.condition(1,true)
    g.experiment=profile;g.player.handling=profile
    g.startLesson(0,false,true,0,0,reference)
    const mix=new tools.Mix(),sounds=[]
    audio.tick=(...args)=>sounds.push(mix.sample(...args))
    ui.open('drive');ui.actionSeconds=15;clear();setClock(14)
    renderer.valid=false;g.resetCamera=true;camera.mode=0;effects.clear()
    let tick=0,largest=0,count=0
    const step=g.tick.bind(g)
    g.tick=()=>{
      if(g.race.elapsed< -1/120||!g.playing)return step({steer:0,handbrake:0,throttle:0,brake:0})
      const cmd=tape[tick],sample=measurements[tick++]
      if(!cmd)throw Error('Past end of input sequence')
      step(cmd)
      const v=g.player
      if(v.touchedWall)throw Error('B13 touched a barrier')
      const actual=[v.kmh,v.slip,v.yaw,v.steer,v.road.offset]
      largest=Math.max(largest,...actual.map((value,i)=>Math.abs(value-sample[i])))
    }
    const key=(x,w,text,pressed)=>{
      c.fillStyle=pressed?'#ffc847':'#06131ee8'
      c.beginPath();c.roundRect(x,965,w,54,7);c.fill()
      c.fillStyle=pressed?'#05111d':'#f2f9ff'
      c.font='800 24px "Avenir Next", sans-serif'
      c.textAlign='center';c.fillText(text,x+w/2,1001)
    }
    clock+=.125
    for(let i=0;i<960;i++){
      stepFrame(clock+=1000/fps)
      if(g.screen==='results')break
      if(!g.playing)throw Error('Unexpected game state '+g.screen)
      c.drawImage(world,0,0,width,height)
      c.drawImage(hud,0,0,width,height)
      // Keep the middle of the screen clear of the hairpin coach.
      key(358,59,'W',tick>edge.power)
      key(426,59,'D',tick>edge.start&&tick<=edge.unwind)
      key(494,125,'SPACE',tick>edge.start&&tick<=edge.power)
      const frame=new VideoFrame(film,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)})
      encoder.encode(frame,{keyFrame:i%(2*fps)===0});frame.close();count++
      if(fault)throw Error(fault)
      if(encoder.encodeQueueSize>6)await new Promise(ok=>encoder.addEventListener('dequeue',ok,{once:true}))
    }
    await encoder.flush();await pending;encoder.close()
    const score=g.race.drift.total
    for(let i=0;i<154;i++)stepFrame(clock+=1000/fps)
    return {score,tick,sounds,largest,count,screen:g.screen}
  },{profile,reference,width,height,fps,tape,measurements,edge})
  await stream.close()
  assert.ok(run.largest<.001,run.largest+' error')
  assert.equal(run.screen,'results')
  assert.equal(run.tick,tape.length)
  assert.equal(run.score,g.race.drift.total)
  assert.deepEqual(problems,[])
  const result=await page.locator('.result-value').innerText()
  assert.match(result,/4,347/)
  await page.screenshot({path:dir+'.png',animations:'disabled'})
  const {wav}=renderAudio(run.sounds,fps)
  await writeFile(dir+'.wav',wav)
  const end=(run.count+155)/fps
  const ff=['-loglevel','error','-y','-r','60','-f','h264','-i',dir+'.h264',
    '-framerate','60','-loop','1','-t',String(155/fps),'-i',dir+'.png','-i',dir+'.wav',
    '-filter_complex','[0:v]setpts=N/(60*TB),setsar=1,format=yuv420p[game];[1:v]setsar=1,format=yuv420p[still];[game][still]concat=n=2:v=1:a=0[video]',
    '-map','[video]','-map','2:a','-af','afade=t=in:st=0:d=0.08,afade=t=out:st='+(end-.35)+':d=0.35',
    '-c:a','aac','-b:a','224k','-c:v','libx264','-crf','16','-preset','fast','-fps_mode','cfr','-r','60',
    '-movflags','+faststart','-metadata','title=Initial Midnight | AE86 keyboard run',out]
  execFileSync('ffmpeg',ff)
  console.log(run.tick,'matching steps, error',run.largest,run.count,'driving frames',run.score,'points',out)
  for(const ext of ['.h264','.wav'])await rm(dir+ext)
}finally{await stream.close();await browser.close()}
