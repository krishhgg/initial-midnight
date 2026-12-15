import { readFileSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

export function worklet(hz=48000){
  const code=readFileSync(new URL('../src/sim/motor.worklet.js',import.meta.url),'utf8')
  const create=new Function('sampleRate','AudioWorkletProcessor','registerProcessor',code)
  let processor
  create(hz,class{port={}},(_,P)=>{processor=new P()})
  return processor
}
export function renderAudio(data,fps=60,hz=48000){
  const frames=Math.round(data.length*hz/fps)
  const audio=Buffer.alloc(frames*4)
  const engine=worklet(hz)
  let offset=0,peak=0,sum=0
  for(let i=0;i<data.length;i++){
    engine.port.onmessage({data:data[i]})
    const count=Math.round((i+1)*hz/fps)-offset
    const output=[new Float32Array(count),new Float32Array(count)]
    engine.process([],[output])
    for(let j=0;j<count;j++){
      for(let k=0;k<2;k++){
        const value=output[k][j]
        if(!Number.isFinite(value))throw new Error('Invalid audio at '+i)
        peak=Math.max(peak,Math.abs(value));sum+=value*value
        audio.writeInt16LE(Math.round(Math.max(-1,Math.min(1,value))*32767),(offset+j)*4+k*2)
      }
    }
    offset+=count
  }
  const header=Buffer.alloc(44)
  header.write('RIFF',0);header.writeUInt32LE(audio.length+36,4);header.write('WAVEfmt ',8)
  header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(2,22)
  header.writeUInt32LE(hz,24);header.writeUInt32LE(hz*4,28);header.writeUInt16LE(4,32)
  header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(audio.length,40)
  return {wav:Buffer.concat([header,audio]),rms:Math.sqrt(sum/(frames*2)),peak}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const channels=Number(process.env.CHANNELS??0)
  const data=[]
  for(const tone of [0,1,2,3,4,5,6]){
    const base={rpm:910,gas:0,slip:0,rain:0,water:0,wet:.48,tone,speed:0,volume:.63,boost:0}
    for(let i=0;i<175;i++){
      const gas=i>16&&i<128?1:0
      const rpm=gas?910+Math.min(6600,(i-16)*62):i>=128?900+6610*Math.exp((128-i)*.069):910
      const other={...base,tone:7,pan:.8,volume:.24,speed:9,pitch:1.03,approach:21,rpm:2841,gas:.34}
      data.push({...base,rpm,gas,boost:gas&&![0,4].includes(tone)?.85:0,
        rival:channels>0?other:null,traffic:channels>1?{...other,pan:-.6}:null})
    }
  }
  const start=performance.now()
  const {wav,peak,rms}=renderAudio(data)
  const elapsed=performance.now()-start
  console.log({peak,rms,seconds:data.length/60,wall:elapsed/1000,cpu:elapsed/(data.length/60*10)})
  await writeFile('artifacts/test-engines'+channels+'.wav',wav)
}
