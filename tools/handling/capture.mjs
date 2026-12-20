// Render the same 120 Hz controls twice. Composite instruments after the
// WebGPU pass and encode offline. This is deliberately separate from timing.
import {open,writeFile,rm} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
import {harness} from './harness.mjs'
import {renderAudio} from '../soundtrack.mjs'
import {heldRun} from './holdLine.ts'
import {roadRun} from './drivers.ts'
import {recorded} from './recorded.ts'
import candidate,{editions} from '../../src/sim/candidate.ts'
import {lessons,rollingStart} from '../../src/sim/school.ts'
import {Vehicle} from '../../src/sim/dynamics.ts'
import {cars} from '../../src/sim/cars.ts'
import {preset} from '../../src/sim/setup.ts'
import {Forecast} from '../../src/sim/weather.ts'

function version(name){
  if(!name||name==='A')return undefined
  assert.match(name,/^B[0-9]{2}$/)
  const v=editions.find(v=>v.name===name)
  assert.ok(v,'Unknown version '+name)
  return v
}
const left=version(process.env.LEFT),right=version(process.env.RIGHT)??candidate
function water(s){
  const forecast=new Forecast()
  forecast.select(s.weather,true)
  assert.ok(!forecast.dynamic,'Use fixed weather for fixed input footage')
  return forecast.current.wet
}

// Play back every recorded control through the simulation outside the
// renderer. Check both clock alignment and actual motion including the
// in-between ticks that are not individually encoded in a 60 fps video.
function verifyMotion(shot,tape,profile,{series,model}){
  assert.equal(model,profile?.name??'A')
  const v=new Vehicle(cars[shot.car])
  v.handling=profile
  v.assist=1;v.launch=true
  v.setup=preset(v.spec,Math.max(0,shot.setup??0))
  const wet=water(shot),race=rollingStart(lessons[shot.bend],v,wet,0,shot.delta)
  let k=0,error=0,touches=0
  for(const sample of series){
    while(k<sample[0]){
      race.tick(tape[k++],wet)
      touches+=Number(v.touchedWall)
    }
    const expected=[v.kmh,v.slip*180/Math.PI,v.yaw*180/Math.PI,v.steer,v.gear]
    for(let j=0;j<expected.length;j++)error=Math.max(error,Math.abs(expected[j]-sample[2+j]))
    error=Math.max(error,Math.abs(v.road.offset-sample[11]))
  }
  console.log(model,series.length,'matching frames, max absolute error',error,'ticks touching a rail',touches)
  assert.ok(error<.001,'Mismatch between recorded frame and physics at '+model+' / '+shot.bend)
  if(!shot.allowTouches)assert.equal(touches,0)
}
const shots=JSON.parse(process.env.SHOTS??'null')??[
  {car:5,bend:3,weather:1,keys:true,driver:'B',start:1.2,seconds:7.6},
  {car:5,bend:0,weather:2,keys:false,driver:'A',start:1.15,seconds:7.6},
]
const name=process.env.NAME??'compare',dir='artifacts/'+name
const out=process.env.OUTPUT??dir+'.mp4'
const fps=60,width=960,height=1080,view=810
const {page,problems,browser}=await harness(width,view,true)
const logs=[]
let stream
try{
  await page.exposeFunction('packet',bytes=>stream.write(Buffer.from(bytes,'base64')).then(()=>undefined))
  await page.exposeFunction('photo',(id,data)=>writeFile(dir+'-'+id+'.jpg',Buffer.from(data.split(',')[1],'base64')))
  await page.evaluate(()=>{
    window.captureClock=performance.now()
    window.rawTick=dev.session.tick.bind(dev.session)
    for(let i=0;i<6;i++)stepFrame(window.captureClock+=1000/60)
  })
  const tapes=shots.map(s=>{
    const wet=water(s)
    const inputs=s.csv?recorded(s.csv,s,wet):(s.tap?heldRun:roadRun)({...s,wet},s.driver==='A'?left:right,true).inputs
    assert.ok(inputs.length>(s.start+s.seconds)*120,'Input recording ended before the cut')
    return inputs
  })
  for(const side of [0,1]){
    stream=await open(dir+side+'.h264','w')
    const soundtrack=[]
    const sides=[]
    for(const [index,shot] of shots.entries()){
      const data=await page.evaluate(async({shot,tape,width,height,fps,view,side,index,quick,profile})=>{
        const {session:g,effects,renderer,ui,camera,audio,setClock,clear}=dev
        const {car,bend,weather,keys,start,seconds}=shot
        const n=Math.round(fps*seconds),lead=Math.round((start+.55)*fps)
        const color=side?'#64eed4':'#ffcb4b'
        const paint=document.createElement('canvas')
        paint.width=width;paint.height=height
        const c=paint.getContext('2d',{alpha:false})
        const world=document.getElementById('world')
        const config={codec:'avc1.64002A',width,height,framerate:fps,bitrate:24500000,latencyMode:'realtime',avc:{format:'annexb'}}
        if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('H.264 encoding unavailable')
        let fault,pending=Promise.resolve()
        const encoder=new VideoEncoder({
          output:chunk=>{
            const bytes=new Uint8Array(chunk.byteLength)
            chunk.copyTo(bytes)
            const encoded=bytes.toBase64()
            pending=pending.then(()=>window.packet(encoded))
          },error:e=>{fault=e.message},
        })
        encoder.configure(config)
        g.tick=window.rawTick
        if(g.race)g.quitRace()
        g.settings.manual=false;g.settings.launch=true
        g.settings.steering=2;g.settings.camera=0;g.settings.graphics=2
        g.condition(weather,true);g.changeCar(car)
        g.player.handling=profile
        g.player.oilC=71;g.player.waterC=76;g.player.odometer=0;g.player.fuel=1
        g.worldTime=14
        g.startLesson(bend,false,true,shot.delta??0,shot.setup??-1)
        g.guideMode=2
        const v=g.player,r=g.race
        const mix=new tools.Mix(),sounds=[]
        audio.tick=(...args)=>sounds.push(mix.sample(...args))
        ui.open('drive');ui.actionSeconds=18;clear();setClock(14)
        renderer.valid=false;g.resetCamera=true;camera.mode=0
        const none={throttle:0,steer:0,brake:0,handbrake:0}
        let k=0,ticks=0,cmd=none
        g.tick=()=>{
          ticks++
          cmd=r.elapsed< -1/120?none:tape[k++]
          if(!cmd)throw Error('Unrecorded input at '+k)
          window.rawTick(cmd)
        }
        const words=(text,x,y,size,ink='#f7f8f5',right=false,wide=false)=>{
          c.fillStyle=ink
          c.font=wide?'bold '+size+'px "Avenir Next",sans-serif':'italic 900 '+size+'px "Avenir Next Condensed","Arial Narrow",sans-serif'
          c.textAlign=right?'right':'left';c.fillText(text,x,y)
        }
        const inputs=(label,value,x,ink,signed=false)=>{
          words(label,x,1036,16,'#a1b7c3',false,true)
          words(Math.round(value*100)+'%',x+191,1036,20,'#ffffff',true)
          c.fillStyle='#32414f';c.fillRect(x,1049,191,7)
          c.fillStyle=ink
          const w=signed?95.5:191
          c.fillRect(x+(signed?w:0),1049,w*value,7)
          if(signed){c.fillStyle='#fefefe';c.fillRect(x+95,1046,2,13)}
        }
        const series=[]
        // Keep frame boundaries away from floating-point equality in
        // the accumulator. This leaves a 0.125 ms remainder throughout.
        window.captureClock+=.125
        for(let i=-lead;i<n;i++){
          ticks=0
          stepFrame(window.captureClock+=1000/fps)
          if(ticks!==2)throw Error('Expected two physics steps. Got '+ticks+' at frame '+i)
          if(i<0)continue
          if(g.screen!=='drive')throw Error('Run ended early in cut '+index+' at '+r.elapsed)
          const slip=v.slip*180/Math.PI,yaw=v.yaw*180/Math.PI
          c.fillStyle='#08141e';c.fillRect(0,0,width,height)
          c.drawImage(world,0,114,width,view)
          c.fillStyle=color;c.fillRect(0,108,width,6)
          c.fillStyle='#08141e';c.fillRect(side?0:width-2,0,2,height)
          words(g.model+(side?'    EXPERIMENTAL':profile?'    EARLIER BUILD':'    ORIGINAL'),34,56,42,color)
          const weatherName=['DAMP','DRY','RAIN','NIGHT'][weather]
          words(v.spec.chassis+'    /    NANASE 0'+(bend+1)+'    /    '+weatherName,34,87,18,'#ecf2f6',false,true)
          words((keys?'KEYBOARD':'GAMEPAD')+'    /    SAME INPUTS',width-34,43,17,'#bfced9',true,true)
          words(r.elapsed.toFixed(2)+' s',width-34,84,31,'#ffffff',true)
          const display=(x,label,value)=>{
            words(label,x,957,16,'#a1b7c3',false,true)
            words(value,x,996,35)
          }
          display(34,'SPEED',Math.round(v.kmh)+' km/h')
          display(268,'SLIP',(Math.round(slip*10)/10).toFixed(1)+'°')
          display(502,'YAW RATE',Math.round(yaw)+'°/s')
          display(736,'GEAR',String(v.gear))
          inputs('STEER',cmd.steer,34,color,true)
          inputs('THROTTLE',cmd.throttle,268,'#64eed4')
          inputs('BRAKE',cmd.brake,502,'#ff8469')
          inputs('HANDBRAKE',cmd.handbrake,736,'#ff8469')
          series.push([k,r.elapsed,v.kmh,slip,yaw,v.steer,v.gear,cmd.steer,cmd.throttle,cmd.brake,
            cmd.handbrake,v.road.offset,v.impact,v.tread[2],v.longitudinalSlip[2],v.longitudinalSlip[3],v.rpm,effects.tracks.traces.length,
            v.touchedWall,(v.tireFy[2]+v.tireFy[3])/Math.max(1,v.loads[2]+v.loads[3])])
          if(i%Math.round(fps*(quick?.5:2))===0||i===n-1)
            await photo(index+'-'+side+'-'+i,paint.toDataURL('image/jpeg',.93))
          const frame=new VideoFrame(paint,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)})
          encoder.encode(frame,{keyFrame:i%(2*fps)===0})
          frame.close()
          if(fault)throw Error(fault)
          if(encoder.encodeQueueSize>7)await new Promise(r=>encoder.addEventListener('dequeue',r,{once:true}))
        }
        await encoder.flush();await pending;encoder.close()
        return {sounds,series,n,lead,model:g.model}
      },{shot,tape:tapes[index],width,height,fps,view,side,index,profile:side?right:left,quick:!!process.env.QUICK})
      assert.deepEqual(problems,[])
      assert.equal(data.sounds.length,data.n+data.lead)
      verifyMotion(shot,tapes[index],side?right:left,data)
      const {wav}=renderAudio(data.sounds,fps)
      const pcm=wav.subarray(44+data.lead*3200)
      for(let i=0;i<pcm.length/4;i++){
        const fade=Math.min(1,i/1240,(pcm.length/4-i)/2137)
        if(fade<1)for(let ch=0;ch<2;ch++){
          const p=i*4+ch*2
          pcm.writeInt16LE(Math.round(pcm.readInt16LE(p)*fade),p)
        }
      }
      soundtrack.push(pcm);sides.push(data.series)
      console.log(data.model,index,data.n,'frames. Peak slip',Math.max(...data.series.map(x=>Math.abs(x[3]))).toFixed(1))
    }
    await stream.close()
    await writeFile(dir+side+'.pcm',Buffer.concat(soundtrack))
    logs.push(sides)
  }
  for(const [i,series] of logs[0].entries())for(const [j,r] of series.entries()){
    const b=logs[1][i][j]
    assert.equal(r[0],b[0]);assert.equal(r[1],b[1]);assert.deepEqual(r.slice(7,11),b.slice(7,11))
  }
  await writeFile(dir+'.json',JSON.stringify({left:left?.name??'A',right:right.name,shots,logs}))
  const video=side=>['-r',String(fps),'-f','h264','-i',dir+side+'.h264']
  const sound=side=>['-f','s16le','-ar','48000','-ac','2','-i',dir+side+'.pcm']
  const ff=spawnSync('ffmpeg',['-loglevel','error','-y',...video(0),...video(1),...sound(0),...sound(1),
    '-filter_complex','[0:v][1:v]hstack[v];[2:a]pan=mono|c0=0.5*c0+0.5*c1[a];[3:a]pan=mono|c0=0.5*c0+0.5*c1[b];[a][b]amerge=inputs=2[s]',
    '-map','[v]','-map','[s]','-c:v','libx264','-crf','17','-preset','fast','-pix_fmt','yuv420p',
    '-c:a','aac','-b:a','224k','-movflags','+faststart','-metadata','title=Initial Midnight | Matched control test',out],{stdio:'inherit'})
  assert.equal(ff.status,0)
  for(const s of [0,1])for(const ext of ['.h264','.pcm'])await rm(dir+s+ext)
  console.log(out)
}finally{await stream?.close();await browser.close()}
