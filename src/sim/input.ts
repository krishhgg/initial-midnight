import {calibration,keyboard,stick,type Calibration,Feedback} from './calibration'
import type {Vehicle} from './dynamics'
import { clamp } from './math'
import type { Input } from './dynamics'
export type Action='reference'|'windows'|'telemetry'|'records'|'zoomIn'|'zoomOut'|'shiftUp'|'shiftDown'|'transmission'|'lights'|'next'|'previous'|'left'|'right'|'start'|'back'|'drive'|'change'|'reset'|'pause'|'events'|'garage'|'map'|'weather'|'photo'|'controls'|'mute'|'save'|'settings'|'view'
const keys:Record<string,Action>={
  Equal:'zoomIn',NumpadAdd:'zoomIn',Minus:'zoomOut',NumpadSubtract:'zoomOut',
  ArrowUp:'previous',ArrowDown:'next',ArrowLeft:'left',ArrowRight:'right',
  KeyW:'drive',Enter:'start',Space:'start',Escape:'back',KeyC:'change',KeyR:'reset',KeyV:'view',
  KeyK:'reference',KeyJ:'windows',KeyI:'telemetry',KeyU:'records',KeyE:'events',KeyG:'garage',KeyM:'map',KeyT:'weather',KeyP:'photo',KeyH:'controls',
  KeyL:'lights',KeyN:'mute',KeyO:'settings',KeyF:'shiftUp',KeyQ:'shiftDown',KeyB:'transmission',KeyA:'left',KeyD:'right',KeyS:'next',
}
const buttons:Partial<Record<number,Action>>={
  0:'start',1:'back',2:'events',3:'garage',5:'change',8:'map',9:'pause',10:'reset',11:'photo',
  12:'previous',13:'next',14:'left',15:'right',
}
export class Controls {
  pressed=new Set<string>()
  recentPad=false
  disconnected=false
  calibrating=false
  pad:Gamepad|null=null
  last=new Set<number>()
  private feedback=new Feedback()
  private repeating?:Action
  private repeatTime=0
  suppressConfirm=false
  axis=0
  onAction:(action:Action)=>void=()=>{}
  onUnlock:()=>void=()=>{}
  onLoss:()=>void=()=>{}
  constructor(public tuning:Calibration=calibration()){
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return
      const k=e.code
      if(keys[k]||['KeyZ','KeyX','ShiftLeft','ShiftRight','Backspace'].includes(k))e.preventDefault()
      if(this.pressed.has(k)||e.repeat)return
      this.recentPad=false
      this.pressed.add(k)
      this.onUnlock()
      if(this.calibrating&&['KeyW','KeyA','KeyS','KeyD'].includes(k))return
      if(keys[k])this.onAction(keys[k])
    })
    window.addEventListener('keyup',e=>this.pressed.delete(e.code))
    window.addEventListener('blur',()=>this.clear())
    window.addEventListener('pointerdown',()=>{this.recentPad=false;this.onUnlock()})
  }

clear(){
    this.pressed.clear();this.axis=0;this.repeating=undefined
    this.feedback=new Feedback()
    const actuator=this.pad?.vibrationActuator
    if(actuator?.reset)actuator.reset().catch(()=>{})
  }
  private active(){
    let pads:(Gamepad|null)[]
    try{pads=navigator.getGamepads?.()??[]}catch{return null}
    const previous=this.pad?pads[this.pad.index]:null
    if(previous?.connected)return previous
    return pads.find(p=>p?.connected&&p.mapping==='standard')??pads.find(p=>p?.connected)??null
  }
  poll(menu:boolean){
    const calibrating=this.calibrating
    const old=this.pad
    const pad=this.pad=this.active()
    if(old&&(!pad||pad.index!==old.index||pad.id!==old.id)){
      this.last.clear();this.suppressConfirm=false
      if(this.recentPad){
        this.disconnected=true;this.recentPad=false
        this.clear();this.onLoss()
      }
      // A second controller may have its confirm button down.
      pad?.buttons.forEach((b,i)=>{if(b.pressed)this.last.add(i)})
      return
    }
    if(!pad)return
    if(this.trigger(0)<.12)this.suppressConfirm=false
    const down=new Set<number>()
    for(let i=0;i<pad.buttons.length;i++)if(pad.buttons[i].pressed)down.add(i)
    if(!menu&&(Math.abs(this.steering)>.08||Math.abs(this.yaw)>.1||this.pedal(7)>.087||this.pedal(6)>.087)){
      if(!this.recentPad)this.onUnlock()
      this.recentPad=true
    }
    if(menu&&!calibrating){
      if(pad.axes[1]<-.65)down.add(12)
      if(pad.axes[1]>.65)down.add(13)
      if(pad.axes[0]<-.65)down.add(14)
      if(pad.axes[0]>.65)down.add(15)
    }
    for(const i of down){
      if(this.last.has(i))continue
      this.recentPad=true;this.disconnected=false;this.onUnlock()
      const action=!menu&&i===13?'lights':!menu&&i===14?'shiftDown':!menu&&i===15?'shiftUp':buttons[i]
      if(action && (i!==2||menu))this.onAction(action)
      if(i===7&&menu&&!calibrating)this.onAction('drive')
    }
    this.last=down
  }
  repeat(dt:number,horizontal:boolean,vertical:boolean){
    const key=(cursor:string,wasd:string)=>this.has(cursor)||!this.calibrating&&this.has(wasd)
    const action=vertical&&(key('ArrowUp','KeyW')||this.last.has(12))?'previous':
      vertical&&(key('ArrowDown','KeyS')||this.last.has(13))?'next':
      horizontal&&(key('ArrowLeft','KeyA')||this.last.has(14))?'left':
      horizontal&&(key('ArrowRight','KeyD')||this.last.has(15))?'right':undefined
    if(!action||this.repeating!==action){
      this.repeating=action;this.repeatTime=.413
    }else if((this.repeatTime-=dt)<=0){
      this.repeatTime+=.102
      this.onAction(action)
    }
  }
  trigger(i:number){return this.pad?.buttons[i]?.value??0}
  pedal(i:number){return stick(this.trigger(i),this.tuning.trigger)}
  has(...codes:string[]){return codes.some(k=>this.pressed.has(k))}
  get rear(){return this.has('KeyZ','ShiftLeft','ShiftRight')||this.trigger(4)>.5}
  get pitch(){return stick(this.pad?.axes[3]??0,this.tuning.deadzone)}
  get yaw(){return stick(this.pad?.axes[2]??0,this.tuning.deadzone)}
  get steering(){return stick(this.pad?.axes[0]??0,this.tuning.deadzone,this.tuning.curve)}
  get keyAxis(){return Number(this.has('KeyD','ArrowRight'))-Number(this.has('KeyA','ArrowLeft'))}
  read(dt=0):Input{
    const throttle=this.has('KeyW')||!this.calibrating&&this.has('ArrowUp')?1:this.pedal(7)
    const brake=this.has('KeyS')||!this.calibrating&&this.has('ArrowDown')?1:this.pedal(6)
    if(dt)this.axis=keyboard(this.axis,this.calibrating?Number(this.has('KeyD'))-Number(this.has('KeyA')):this.keyAxis,this.tuning.turn,dt)
    return {throttle,brake,steer:this.axis||this.steering,
      clutch:this.has('KeyX')?1:this.trigger(12),
      handbrake:this.has('Space')?1:Math.max(this.trigger(2),this.suppressConfirm?0:this.trigger(0))}
  }
  roadFeel(v:Vehicle,dt:number){
    if(!this.recentPad||!this.tuning.vibration||!this.pad?.vibrationActuator)return
    const signal=this.feedback.update(v,dt)
    if(signal)this.rumble(signal.strong,signal.weak,signal.ms)
  }
  rumble(strong:number,weak=strong*.89,duration=135){
    const actuator=this.pad?.vibrationActuator
    if(!actuator?.playEffect||!this.tuning.vibration)return
    const gain=this.tuning.vibration*.01
    actuator.playEffect('dual-rumble',{duration,weakMagnitude:clamp(weak*gain),strongMagnitude:clamp(strong*gain)}).catch(()=>{})
  }
}
