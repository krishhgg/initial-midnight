import './pedals.css'
import {inputFields,stick} from '../sim/calibration'
import type {Controls} from '../sim/input'
import {clamp} from '../sim/math'

function channel(id:string,label:string){
  return `<div class="pad-meter" data-meter="${id}"><span>${label}</span><strong>0%</strong><i><b></b></i></div>`
}
export function inputPanel(c:Controls,index:number){
  const config=c.tuning
  const rows=inputFields.map(([key,label],i)=>{
    const unit=key==='turn'?' ms':'%'
    return `<button class="entry ${i===index?'current':''}" data-idx="${i}">${label}<strong><i data-decrease>‹</i>${config[key]}${unit}<i>›</i></strong></button>`
  })
  const path=Array.from({length:41},(_,i)=>[i*5,105-100*stick(i/40,config.deadzone,config.curve)].join(',')).join(' ')
  return `<div class="shelf pedals">
    <div class="eyebrow">Keyboard and gamepad</div><h1>Input settings</h1>
    <div class="test-grid"><section><div class="entries">${rows.join('')}</div>
    <p>${inputFields[index][4]}</p></section>
    <aside><div class="eyebrow" data-device>Keyboard</div>
      <svg class="curve" viewBox="0 0 200 110" aria-label="Stick travel plotted against steering output">
        <rect x="0" y="5" width="${2*config.deadzone}" height="100" fill="#e8eaef17"/>
        <path d="M0,5 H200 M0,30 H200 M0,55 H200 M0,80 H200 M0,105 H200 M0,5 V105 M50,5 V105 M100,5 V105 M150,5 V105 M200,5 V105" fill="none" stroke="#deeaf43d" stroke-width=".7"/>
        <path d="M0,105 L200,5" fill="none" stroke="#e6efec" opacity=".46" stroke-dasharray="3 4"/>
        <polyline points="${path}" vector-effect="non-scaling-stroke" stroke-width="2.4" stroke="currentColor" fill="none"/>
        <circle data-stick cx="0" cy="105" r="3.9" fill="white"/>
      </svg>
      ${channel('steer','Steering')}${channel('throttle','Throttle')}${channel('brake','Brake')}
    </aside></div>
  </div>`
}
export function updateInputPanel(c:Controls,root:HTMLElement,dt:number){
  const text=root.querySelector<HTMLElement>('[data-device]')
  if(!text)return
  const label=c.pad?'Gamepad connected':'Keyboard'
  if(text.textContent!==label)text.textContent=label
  const state=c.read(dt)
  const dot=root.querySelector('[data-stick]')!
  dot.setAttribute('cx',String(200*clamp(Math.abs(c.pad?.axes[0]??0))))
  dot.setAttribute('cy',String(105-100*Math.abs(c.steering)))
  for(const id of ['steer','throttle','brake'] as const){
    const holder=root.querySelector<HTMLElement>('div[data-meter='+id+']')!
    const bar=holder.querySelector('b')!
    const fraction=state[id]
    bar.style.width=Math.abs(fraction)*(id==='steer'?50:100)+'%'
    if(id==='steer')bar.style.left=50+Math.min(0,fraction)*50+'%'
    const number=holder.querySelector('strong')!
    const amount=Math.round(100*fraction)+'%'
    if(number.textContent!==amount)number.textContent=amount
  }
}
