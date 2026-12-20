// Encode the unmodified game canvas, the player's instruments and the same
// control stream sent to the audio worklet. Encoding time never advances
// simulation time. Use tools/benchmark.mjs to measure real rendering speed.
import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {mkdir,open,writeFile,rm} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {renderAudio} from './soundtrack.mjs'
import {reel} from './reel.mjs'
const fps=Number(process.env.FPS??60)
const height=Number(process.env.HEIGHT??1080)
const width=Math.round(height*8/9)*2
const bitrate=Number(process.env.BITRATE??Math.round(35200000*width*height/(1920*1080)*Math.sqrt(fps/60)))
const name=process.env.NAME??'road-film'
const dir='artifacts/'+name
const output=process.env.OUTPUT??dir+'.mp4'
const cuts=process.env.CUTS?.split(',').map(Number)
const shots=process.env.SHOTS?JSON.parse(process.env.SHOTS):cuts?cuts.map(id=>reel[id]):reel
const step=Number(process.env.STILLS??0)
const settings={fps,width,height,bitrate,quality:Number(process.env.DETAIL??2),step}
await mkdir('artifacts',{recursive:true})
const service=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}})
await service.listen()
const browser=await chromium.launch({headless:true,channel:'chromium'})
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
const stream=await open(dir+'.h264','w')
const errors=[]
page.on('console',m=>{
  if(m.type()==='error')errors.push(m.text())
  if(['warning','error'].includes(m.type()))console.log(m.type(),m.text().slice(0,450))
})
page.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,750))})
try{
  await page.exposeFunction('encoded',async bytes=>{await stream.write(Buffer.from(bytes,'base64'))})
  await page.exposeFunction('still',async (id,url)=>writeFile(dir+'-'+id+'.jpg',Buffer.from(url.split(',')[1],'base64')))
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=fn=>{
      if(fn.name!=='run')return raf(fn)
      window.advance=fn
      return 0
    }
  })
  await page.goto(service.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.advance&&window.dev||document.querySelector('[data-error]'),null,{timeout:60000})
  if(errors.length)throw Error(errors[0])
  const platform=await page.evaluate(async({width,height,fps,bitrate})=>{
    await document.fonts.ready
    const {prepare}=await import('/tools/takes.ts')
    const {Replay}=await import('/src/sim/replay.ts')
    const {Mix}=await import('/src/sim/sound.ts')
    const surface=document.createElement('canvas')
    surface.width=width;surface.height=height
    const c=surface.getContext('2d',{alpha:false})
    const world=document.getElementById('world')
    const meters=document.getElementById('meters')
    const config={codec:'avc1.64002A',width,height,framerate:fps,bitrate,latencyMode:'realtime',avc:{format:'annexb'}}
    if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('H.264 High is unavailable')
    const reel=window.reel={prepare,Replay,Mix,world,meters,c,t:performance.now(),number:0,pending:Promise.resolve(),tick:dev.session.tick}
    const encoder=reel.encoder=new VideoEncoder({
      output:chunk=>{
        const a=new Uint8Array(chunk.byteLength)
        chunk.copyTo(a)
        const bytes=a.toBase64()
        reel.pending=reel.pending.then(()=>window.encoded(bytes))
      },
      error:e=>{reel.fault=e.message;console.error(e.message)}
    })
    encoder.configure(config)
    window.advance(reel.t)
    return config
  },settings)
  console.log(name,platform)
  const mixes=[]
  const start=performance.now()
  let frames=0
  for(const [index,shot] of shots.entries()){
    const n=Math.round(shot.duration*fps)
    const data=await page.evaluate(async({s,n,settings,index})=>{
      const {fps,quality,width,height,step}=settings
      const roll=window.reel
      const {session:g,audio,ui,renderer,clear,setClock}=window.dev
      const {prepare,Replay,Mix,c,meters,world,encoder}=roll
      g.tick=roll.tick
      g.screen='drive';g.replay=g.race=g.recording=undefined
      g.settings.graphics=quality;g.settings.ghost=false
      g.settings.audio=7;g.settings.muted=false
      g.settings.steering=2
      const {factory}=await import('/src/sim/setup.ts')
      const {cars}=await import('/src/sim/cars.ts')
      g.settings.setups=cars.map(factory)
      const run=prepare(g,s)
      const r=g.race
      const pre=Math.round(.84*fps)
      const replay=s.replay!==undefined
      const rate=s.slow?.5:1
      const at=s.start-(pre+1)/fps*rate
      const seekTo=replay?s.start+n*rate/fps+3:at
      while(r.elapsed<seekTo-1e-6&&!r.outcome){
        g.worldTime=(s.clock??10)+r.elapsed
        run()
      }
      if(replay){
        const movie=g.replay=new Replay(g.recording)
        movie.view=s.replay;movie.focus=s.focus??0;movie.hide=true
        movie.seek(Math.max(0,at));movie.rate=s.slow?1:2
        ui.open('replay')
      }else{
        g.tick=run
        ui.open('drive')
      }
      clear();g.resetCamera=true;renderer.valid=false
      setClock((s.clock??10)+at)
      ui.actionSeconds=18
      const midi=[]
      const mix=new Mix()
      audio.tick=(...args)=>{midi.push(mix.sample(...args))}
      const time=[]
      for(let i=-pre;i<n;i++){
        const sim=s.start+(i-1)/fps*rate
        if(g.replay&&at<0)g.replay.paused=sim<-.0001
        roll.t+=1000/fps
        window.advance(roll.t)
        if(i<0)continue
        if(g.screen==='results'||g.replay?.ended)throw Error('Run ended before cut '+index+' at '+i)
        const car=g.replay?.car??g.player
        if(i%Math.round(fps/2)===0)time.push([+(g.replay?.time??r.elapsed).toFixed(2),Math.round(car.kmh),Math.round(car.slip*57.296),car.road?.road.id,Math.round(car.road?.s??0)])
        c.drawImage(world,0,0,width,height)
        if(!replay&&!s.hide)c.drawImage(meters,0,0,width,height)
        const t=roll.number++
        const frame=new VideoFrame(c.canvas,{timestamp:Math.round(t*1e6/fps),duration:Math.round(1e6/fps)})
        encoder.encode(frame,{keyFrame:!i||i%(2*fps)===0})
        frame.close()
        if(roll.fault)throw Error(roll.fault)
        if(step&&(i%step===0||i+1===n))await window.still(index+'-'+String(i).padStart(4,'0'),c.canvas.toDataURL('image/jpeg',.964))
        if(encoder.encodeQueueSize>8)await new Promise(resolve=>encoder.addEventListener('dequeue',resolve,{once:true}))
        if(i%32===31)await roll.pending
      }
      await encoder.flush()
      await roll.pending
      return {midi,time,pre}
    },{s:shot,n,settings,index})
    if(errors.length)throw Error(errors[0])
    if(data.midi.length!==n+data.pre)throw Error('The simulation dropped a frame')
    const {wav,rms,peak}=renderAudio(data.midi,fps)
    const clip=wav.subarray(44+4*Math.round(data.pre*48000/fps))
    for(let i=0;i<clip.length/4;i++){
      const fade=Math.min(1,i/849,(clip.length/4-i)/1685)
      if(fade<1)for(let channel=0;channel<2;channel++){
        const offset=i*4+channel*2
        clip.writeInt16LE(Math.round(clip.readInt16LE(offset)*fade),offset)
      }
    }
    mixes.push(clip)
    frames+=n
    console.log('Cut',index,shot.stage,shot.car,n,'frames in',(performance.now()-start).toFixed()+'ms','rms',rms.toFixed(3),'peak',peak.toFixed(3))
    console.log(data.time.map(t=>t.join('/')).join(' '))
  }
  await writeFile(dir+'.pcm',Buffer.concat(mixes))
  await stream.close()
  const result=spawnSync('ffmpeg',['-loglevel','error','-y','-r',String(fps),'-f','h264','-i',dir+'.h264',
    '-f','s16le','-ar','48000','-ac','2','-i',dir+'.pcm','-c:v','copy','-c:a','aac','-b:a','224k',
    '-movflags','+faststart','-metadata','title=Initial Midnight',output],{stdio:'inherit'})
  if(result.status!==0)throw Error('ffmpeg exited with code '+result.status)
  if(!process.env.KEEP)for(const ext of ['.h264','.pcm'])await rm(dir+ext)
  console.log(output,frames,'frames',+(frames/fps).toFixed(3),'seconds')
}finally{
  await stream.close()
  await browser.close()
  await service.close()
}
