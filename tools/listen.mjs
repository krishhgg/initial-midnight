import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const rate=48000
let processor
runInNewContext(readFileSync('./src/sim/motor.worklet.js','utf8'),{AudioWorkletProcessor:class{port={}},sampleRate:rate,registerProcessor(_,P){processor=P}})
for(let tone=0;tone<8;tone++){
  const synth=new processor()
  for(const [rpm,gas,slip,rain] of [[950,0,0,0],[3200,1,0,0],[6500,1,0,0],[5500,.6,.73,0],[4100,.4,0,1]]){
    synth.port.onmessage({data:{rpm,gas,slip,rain,wet:rain,tone,speed:gas?24:0,volume:.6,boost:.7,water:0}})
    const t=new Float32Array(rate/2)
    synth.process([],[[t,new Float32Array(rate/2)]])
    const s=t.slice(12000),peak=Math.max(...s.map(Math.abs)),rms=Math.sqrt(s.reduce((a,b)=>a+b*b,0)/s.length)
    console.log(tone,rpm,peak.toFixed(3),rms.toFixed(3))
  }
}
