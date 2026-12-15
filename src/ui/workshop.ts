import './workshop.css'
import {wrap,clamp} from '../sim/math'
import type {Car} from '../sim/cars'
import type {Action,Controls} from '../sim/input'
import {adjustments,editSetting,factory,formatSetting,nameOfSetup,preset,presets,setupGroups,speedInGear,type Setup} from '../sim/setup'

export class Workshop {
  fields
  value
  stock
  row=0
  holdTime=0
  previous=0
  constructor(readonly spec:Car,saved:Setup){
    this.fields=adjustments(spec)
    this.value={...saved}
    this.stock=factory(spec)
  }
  tab(n:number){this.row=wrap(n,3)*4}
  get group(){return Math.floor(this.row/4)}
  get name(){return nameOfSetup(this.spec,this.value)}
  change(i:number,by:number){
    this.row=i
    editSetting(this.value,this.fields[i],by)
  }
  fraction(i:number,f:number){
    this.row=i
    const a=this.fields[i]
    const steps=Math.round(clamp(f)*(a.high-a.low)/a.step)
    this.value[a.key]=a.low
    editSetting(this.value,a,steps)
  }
  selectPreset(n:number){
    this.value=preset(this.spec,n)
  }
  input(key:Action){
    if(key==='reset'){this.value=factory(this.spec)}
    else if(key==='change')this.tab(this.group+1)
    else if(key==='right'||key==='left')this.change(this.row,key==='right'?1:-1)
    else if(key==='next'||key==='previous')this.row=wrap(this.row+(key==='next'?1:-1),this.fields.length)
    else if(key==='weather'||key==='events'){
      this.selectPreset(wrap(presets.indexOf(this.name)+1,presets.length))
    }else return false
    return true
  }
  repeat(c:Controls,dt:number){
    const pad=c.pad
    const axis=pad?.axes[0]??0
    const right=c.has('ArrowRight','KeyD')||c.trigger(15)>.5||axis>.65
    const left=c.has('ArrowLeft','KeyA')||c.trigger(14)>.5||axis<-.65
    const direction=Number(right)-Number(left)
    if(direction!==this.previous||!direction){
      this.previous=direction;this.holdTime=0
      return false
    }
    this.holdTime+=dt
    if(this.holdTime<.391)return false
    this.holdTime-=.088
    this.change(this.row,direction)
    return true
  }
  html(pad:boolean){
    const selected=this.fields[this.row],page=this.group,value=this.value,spec=this.spec
    const tabs=setupGroups.map((group,i)=>
      `<button data-group="${i}" aria-pressed="${page===i}">${group}</button>`).join('')
    const changes=this.fields.slice(4*page,4*page+4).map((a,idx)=>{
      const i=4*page+idx
      const pct=(v:number)=>((v-a.low)/(a.high-a.low)*100).toFixed(2)+'%'
      const label=formatSetting(value,a)
      const selected=this.row===i
      return `<div class="adjustment ${selected?'active':''}" data-adjust="${i}">
        <button data-tap="-1" aria-label="Decrease ${a.name}">‹</button>
        <button class="tune-slider" aria-label="${a.name}, ${label}" data-tap="0">
          <span>${a.name}</span><b>${label}</b>
          <i style="--val:${pct(value[a.key])};--stock:${pct(this.stock[a.key])}"></i>
        </button>
        <button data-tap="1" aria-label="Increase ${a.name}">›</button>
      </div>`
    }).join('')
    const states=presets.map((p,i)=>`<button data-prescription="${i}" aria-pressed="${p===this.name}">${p}</button>`).join('')
    const gearTable=spec.gears.map((_,i)=>`<span><em>${i+1}</em>${Math.round(speedInGear(spec,value,i+1))}</span>`).join('')
    const legend=`<button class="hot" data-act="change"><kbd>${pad?'RB':'C'}</kbd>Section</button>
      <button class="hot" data-act="weather"><kbd>${pad?'X':'T'}</kbd>Preset</button>
      <button class="hot" data-act="reset"><kbd>${pad?'LS':'R'}</kbd>Factory</button>
      <button class="hot" data-act="start"><kbd>${pad?'A':'Enter'}</kbd>Apply</button>
      <button class="hot" data-act="back"><kbd>${pad?'B':'Esc'}</kbd>Cancel</button>`
    return `<section class="tuning">
      <div class="eyebrow">${spec.make} &nbsp; / &nbsp; ${spec.chassis} &nbsp; / &nbsp; ${spec.engine}</div>
      <header><h1>Car setup</h1><b>${this.name}</b></header>
      <nav class="presets" aria-label="Handling presets">${states}</nav>
      <nav class="banks" aria-label="Setup section">${tabs}</nav>
      <div class="adjustments">${changes}</div>
      <div class="tune-note"><b>${selected.name} &nbsp; / &nbsp; Stock ${formatSetting(this.stock,selected)}</b>${selected.note}</div>
      <button data-act="start" class="cta">Apply setup<span>›</span></button>
    </section>
    <div class="gear-chart"><div><strong>Speed at redline</strong> &nbsp; km/h</div>${gearTable}</div>
    <div class="strip tune-keys"><span class="hot"><kbd>↑ ↓</kbd>Select</span><span class="hot"><kbd>← →</kbd>Adjust</span>${legend}</div>`
  }
}
