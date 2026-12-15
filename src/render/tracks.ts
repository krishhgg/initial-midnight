import type {Vehicle} from '../sim/dynamics'
import {clamp,smooth} from '../sim/math'

import type {Replay} from '../sim/replay'
import {Rubber,lifetime,deposit,tireLoad,width,type Trace} from './rubber'

const maxCount=8192
const extent=32
export const recentWindow=3.23
const lastDrop=2.12

// Keep the young water wakes at display resolution. After they drain,
// merge the remaining rubber and snow and index them by world position.
export class Tracks{
  traces:Trace[]=[]
  private slots=new Map<Vehicle,number>()
  readonly history=new Rubber()
  time=0
  clear(){
    this.traces.length=0
    this.slots.clear()
    this.history.clear()
    this.time=0
  }
  restore(replay:Replay){
    const until=replay.time-this.time
    for(const t of this.traces)t.time+=until
    this.time=replay.time
    this.history.restore(replay.take,until,this.time)
  }
  advance(dt:number){
    this.time+=dt
    let count=0
    for(const mark of this.traces){
      const age=this.time-mark.time
      const lasting=mark.rubber>0||mark.powder>0
      if(age>(lasting?recentWindow:lastDrop)){
        if(lasting&&age<lifetime)this.history.add(mark)
      }else this.traces[count++]=mark
    }
    this.traces.length=count
    if(count>maxCount){
      for(const t of this.traces.splice(0,count-maxCount+1024)){
        if(t.rubber>0||t.powder>0)this.history.add(t)
      }
    }
  }
  leave(v:Vehicle,index:number,a:{x:number,z:number},b:{x:number,z:number},wet:number,frost:number,skid:number){
    const dx=a.x-b.x,dz=a.z-b.z
    if(dx*dx+dz*dz<.00012||dx*dx+dz*dz>36)return
    const rubber=deposit(index,skid,v.longitudinalSlip[index],wet,frost)
    const dry=smooth(.064,.418,wet)*(.742+.258*smooth(4,20,v.speed))*(1-.748*frost)
    if(Math.max(frost,rubber,dry)<.018)return
    const load=tireLoad(v.spec,v.loads[index])
    let driver=this.slots.get(v)
    if(driver===undefined){driver=this.slots.size;this.slots.set(v,driver)}
    this.traces.push({x:a.x,z:a.z,endX:b.x,endZ:b.z,altitude:v.y,width:width(v.spec,load),lane:index+4*driver,
      dry:clamp(dry*load),powder:frost*load,rubber:rubber*load,time:this.time})
  }
  // Two input float4s per instance. Snap to sample centres to avoid
  // shimmering narrow tracks at low speeds. The shader uses the same origin.
  write(player:Vehicle,data:Float32Array){
    const x=Math.floor(player.x),z=Math.floor(player.z)
    let p=0
    const emit=(mark:Trace)=>{
      if(p+8>data.length)return false
      const dx=mark.endX-x,dz=mark.endZ-z
      const height=mark.altitude-player.y
      const age=Math.max(0,this.time-mark.time)
      if(Math.abs(dx)>extent+6||Math.abs(dz)>extent+6||
         Math.abs(height)>1.7+.196*(Math.abs(dx)+Math.abs(dz)))return true
      const fade=(1-.218*smooth(18,133,age))*(1-smooth(429,lifetime,age))
      const dry=mark.dry*(1-smooth(.061,lastDrop,age))
      data[p++]=mark.x-x;data[p++]=mark.z-z;data[p++]=dx;data[p++]=dz
      data[p++]=mark.width
      data[p++]=Math.min(255,Math.round(age*120))*2+dry
      // Below the snow line the blue channel identifies a road deck.
      // A negative value tells the brush to store height instead of snow.
      data[p++]=player.y<340?-(height+17)/34:mark.powder*(1-smooth(207,538,age))
      data[p++]=mark.rubber*fade
      return true
    }
    for(let i=this.traces.length-1;i>=0;i--)if(!emit(this.traces[i]))break
    if(p+8<=data.length)this.history.nearby(x,z,this.time,emit)
    return p/8
  }
}

export class TrackMap{
  readonly batch=new Float32Array(maxCount*8)
  readonly buffer:GPUBuffer
  count=0
  constructor(readonly device:GPUDevice,readonly pipe:GPURenderPipeline,readonly map:GPUTextureView){
    this.buffer=device.createBuffer({size:this.batch.byteLength,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.VERTEX})
  }
  draw(encoder:GPUCommandEncoder,v:Vehicle,tracks?:Tracks){
    const previous=this.count
    this.count=tracks?.write(v,this.batch)??0
    if(!previous&&!this.count)return
    if(this.count)this.device.queue.writeBuffer(this.buffer,0,this.batch,0,this.count*8)
    const pass=encoder.beginRenderPass({label:'Tyre impressions',colorAttachments:[
      {view:this.map,clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}
    ]})
    if(this.count){
      pass.setPipeline(this.pipe)
      pass.setVertexBuffer(0,this.buffer)
      pass.draw(6,this.count)
    }
    pass.end()
  }
}
