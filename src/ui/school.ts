import type {HandlingTrace} from '../sim/handlingTrace'
import type {Comparison} from '../sim/comparison'
import type {Input} from '../sim/dynamics'
import {icon} from './art'
import {lessons,grade,lookAtDemo,type Demo} from '../sim/school'
import {paceAt} from '../sim/hairpins'
import {cars} from '../sim/cars'
import type {Session} from '../sim/session'
import type {Replay} from '../sim/replay'
import './school.css'

export const stars=(points:number)=>`<span class="stars" aria-label="${grade(points)} of 3 stars">${[1,2,3].map(k=>
  '<i class="'+(grade(points)>=k?'earned':'open')+'">'+icon('star')+'</i>').join('')}</span>`

export function school(g:Session,id:number){
  const {bend,spec}=lessons[id]
  const {school,teacher}=g.settings
  const car=g.player.spec
  const pace=paceAt(bend,g.forecast.current.wet,car.id==='s15')
  const passed=school.filter(q=>grade(q.points)).length
  const row=school[id]
  return `<div class="shelf">
    <div class="eyebrow">Nanase Pass &nbsp; / &nbsp; ${passed} of 7 cleared</div>
    <h1>Drift school</h1>
    <nav class="drills">${lessons.map(({bend,id:i,spec})=>`<button class="drill ${id===i?'current':''}" data-idx="${i}" aria-pressed="${id===i}">
      <span><b>0${i+1}</b>
      <svg class="u-turn" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 22V9a7 7 0 0 1 14 0v10m-5-5 5 6 5-6" stroke-width="2.7" stroke="currentColor" fill="none" transform="${bend.side===1?'translate(-1 0)':'translate(25 0) scale(-1 1)'}"/></svg>
      <strong>${spec.title}</strong>${stars(school[i].points)}</span></button>`).join('')}</nav>
      <div class="thresholds">${[100,400,1000].map((q,i)=>' <b>'+icon('star').repeat(i+1)+'</b> '+q.toLocaleString()+' pts').join('')}</div>
    </div>
    <div class="drill-best"><b>${car.chassis} &nbsp; / &nbsp; ${teacher?'Guide on':'Guide off'}</b><span>${row.points?row.points.toLocaleString()+' pts &nbsp; / &nbsp; '+cars[row.model].chassis+' best':'No score yet'}</span></div>
    <section class="briefing">
      <div class="eyebrow">${bend.side>0?'Right':'Left'} &nbsp; / &nbsp; ${bend.radius} m radius &nbsp; / &nbsp; ${Math.round((pace.entry+.22)*3.6)} km/h rolling start</div>
      <p>${spec.detail}</p>
      <div class="drill-actions"><button class="cta" data-act="start">Drive ${car.chassis} ${icon('arrow')}</button>
      <button class="cta secondary" data-act="change">Watch demo ${icon('play')}</button></div>
    </section>`
}

export const controllerReadout=`<section class="pedal-demo">
   <strong class="coach-call"></strong>
   <div class="inputs">${['Steering','Throttle','Brake','Handbrake'].map((label,i)=>
     `<label>${label}<span><i class="pedal-${i}"></i></span></label>`).join('')}</div>
   <div class="angle-readout"></div>
</section>`

export function updateReadout(root:HTMLElement,t:Replay,example:Demo,pad:boolean){
  const input=lookAtDemo(example,t.cursor)
  const id=t.spec.lesson!
  const {bend,runIn}=lessons[id]
  const before=runIn-t.progress
  const after=bend.end-bend.start+before
  const key=pad?'X':'Space'
  const turn=bend.side===1?'right':'left'
  const action=before>8?'Set up wide':input.handbrake>.22?'Turn '+turn+' + tap '+key:
    before>1?'Turn '+turn:after<10?'Unwind the wheel':Math.abs(t.car.slip)>.26?'Balance the throttle':'Hold the line'
  root.querySelector('.coach-call')!.textContent=action
  root.querySelector('.angle-readout')!.textContent='Drift angle   '+Math.round(Math.abs(t.car.slip)*180/Math.PI)+'°'
  pedals(root,input)
}

export function updateComparison(root:HTMLElement,t:Replay,pair:Comparison){
  const input=pair.command(t)
  if(!input)return
  const model=t.take===pair.take?pair.other.name:pair.driving.name
  root.querySelector('.coach-call')!.textContent=model+(model==='A'?'   /   Original':model===pair.baseline?.name?'   /   Reference':'   /   Experimental')
  root.querySelector('.angle-readout')!.textContent='Slip  '+(Math.round(t.car.slip*1800/Math.PI)/10).toFixed(1)+'°     Yaw  '+Math.round(t.car.yaw*180/Math.PI)+'°/s'
  pedals(root,input)
}

function pedals(root:HTMLElement,input:Input){
  const bars=root.querySelectorAll<HTMLElement>('.inputs i')
  const values=[input.steer,input.throttle,input.brake,input.handbrake]
  for(const [i,v] of values.entries()){
    bars[i].style.width=(i===0?50:100)*Math.abs(v)+'%'
    if(i===0)bars[i].style.left=50+Math.min(0,v)*50+'%'
  }
}

export function saveTelemetry(trace:HandlingTrace){
  const url=URL.createObjectURL(new Blob([trace.csv()],{type:'text/csv;charset=utf-8'}))
  const link=document.createElement('a')
  link.href=url
  link.download=trace.filename
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),10_000)
}

export function report(g:Session){
  const r=g.race!,a=g.lesson!,s=a.lesson
  const pair=g.comparison
  if(!pair){
    return `<section class="school-card">
      <header>Hairpin 0${s.id+1} ${stars(a.blocked?0:r.drift.total)}</header>
      <dl>
        <dt>Entry speed</dt><dd>${a.entry?Math.round(a.entry)+' km/h':'—'}</dd>
        <dt>Handbrake</dt><dd>${a.firstPull.toFixed(2)} s</dd>
        <dt>Peak angle</dt><dd>${a.peak.toFixed(1)}°</dd>
        <dt>Time sideways</dt><dd>${a.duration.toFixed(2)} s</dd>
      </dl>
      <div class="eyebrow">${a.blocked||'Driver notes'}</div>
      <p>${a.feedback(r)}</p>
    </section>`
  }
  const end=pair.rows.find(q=>q.contact)
  const row=(label:string,a:string,b:string)=>`<div><dt>${label}</dt><dd>${a}</dd><dd>${b}</dd></div>`
  const [x,y]=pair.rows
  const lift=pair.trace.liftSample
  return `<section class="school-card">
    <header>Hairpin 0${s.id+1} ${stars(a.blocked?0:r.drift.total)}</header>
    <div class="pair-time">Same inputs over ${pair.elapsed.toFixed(2)} s${end?' · '+end.name+' rail contact':''}</div>
    <dl class="paired">
      ${row('Model',x.name+(g.model===x.name?' · You':''),y.name+(g.model===y.name?' · You':''))}
      ${row('Peak angle',x.peak.toFixed(1)+'°',y.peak.toFixed(1)+'°')}
      ${row('Time sideways',x.sideways.toFixed(2)+' s',y.sideways.toFixed(2)+' s')}
      ${row('Peak yaw rate',Math.round(x.yaw)+'°/s',Math.round(y.yaw)+'°/s')}
      ${row('Speed at end',Math.round(x.speed)+' km/h',Math.round(y.speed)+' km/h')}
      ${row('Speed retained',Math.round(x.retained)+'%',Math.round(y.retained)+'%')}
      ${lift?row('Slip 0.6 s after lift',lift[0].toFixed(1)+'°',lift[1].toFixed(1)+'°'):''}
    </dl>
    <div class="eyebrow">${a.blocked||'Driver notes'}</div>
    <p>${a.feedback(r)}</p>
  </section>`
}
