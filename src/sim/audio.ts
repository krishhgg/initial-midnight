import motorCode from './motor.worklet.js?raw'
import type { Session } from './session'
import { Mix,type Listening } from './sound'

export class Audio {
  previous?:Session['book']['result']
  context?:AudioContext
  node?:AudioWorkletNode
  mix=new Mix()
  lastCue=-100
  level=.6
  async unlock(){
    if(this.context){if(this.context.state==='suspended')await this.context.resume();return}
    const ctx=this.context=new AudioContext({latencyHint:'interactive'})
    await ctx.resume()
    const url=location.protocol==='file:'?'data:application/javascript;charset=utf-8,'+encodeURIComponent(motorCode):URL.createObjectURL(new Blob([motorCode],{type:'application/javascript'}))
    try{
      await ctx.audioWorklet.addModule(url)
      this.node=new AudioWorkletNode(ctx,'kasane-car',{numberOfInputs:0,outputChannelCount:[2]})
      this.node.connect(ctx.destination)
    }finally{if(url.startsWith('blob:'))URL.revokeObjectURL(url)}
  }
  cue(tone='tap'){
    const ctx=this.context
    if(!ctx||!this.level)return
    const t=ctx.currentTime
    const pitches=tone==='win'?[622,830,1245]:tone==='go'?[1224]:tone==='count'?[654]:tone==='back'?[361]:[816]
    pitches.forEach((hz,i)=>{
      const start=t+i*.116
      const length=tone==='tap'||tone==='back'?.074:tone==='go'?.42:.238
      const osc=ctx.createOscillator(),gain=ctx.createGain()
      osc.type='sine';osc.frequency.value=hz
      gain.gain.setValueAtTime(.0001,start)
      gain.gain.exponentialRampToValueAtTime(.116*this.level,start+.008)
      gain.gain.exponentialRampToValueAtTime(.0001,start+length)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start);osc.stop(start+length+.02)
    })
  }
  silence(){this.context?.suspend().catch(()=>{})}
  tick(game:Session,dt:number,car:number,rev:number,view:Listening){
    this.level=game.settings.muted?0:game.settings.audio*.1
    if(this.node)this.node.port.postMessage(this.mix.sample(game,dt,car,rev,view))
    if(game.playing&&game.book.result&&game.book.result!==this.previous){
      const res=game.book.result
      this.cue(res.cancelled?'back':res.best?'win':'tap')
    }
    this.previous=game.book.result
    if(game.race&&game.playing){
      const count=Math.floor(game.race.elapsed)
      if(count!==this.lastCue&&count>=-3&&count<=0)this.cue(count===0?'go':'count')
      this.lastCue=count
    }else this.lastCue=-100
  }
}
