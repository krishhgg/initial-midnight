import {cars} from '../sim/cars'
import {sectors} from '../sim/roads'
import {formatMark,grade,labels,routeFor,sections,stars,units,type Mark} from '../sim/records'
import {icon} from './art'
import {overview} from './map'

const row=(count:number)=>'<b class="stars" aria-label="'+count+' out of three stars">'+'★'.repeat(count)+'<i>'+'★'.repeat(3-count)+'</i></b>'
export function logbook(index:number,sign:number,marks:Mark[],pad:boolean){
  const current=sections[index],mark=marks[index]
  const route=routeFor(current,sign)
  const road=sectors[current.road.kind]
  const score=mark.value?formatMark(current,mark.value)+' '+units[current.kind]+'  /  '+cars[mark.car].chassis:'No score yet'
  const entries=sections.map((s,i)=>{
    const unit=s.kind==='speed'?sectors[s.road.kind]:(s.hi-s.lo)+' m'
    return `<button class="entry ${i===index?'current':''}" data-idx="${i}"><span>${s.name}<small>${labels[s.kind]} &nbsp; / &nbsp; ${unit}</small></span>
    ${row(grade(s,marks[i].value))}</button>`
  }).join('')
  const rules={speed:'Cross the timing line at speed.',pace:'Keep your average up between the gates.',angle:'Link slides between the gates.'}
  const approach=Math.round(route.length-current.hi+current.lo)
  const targets=current.targets.map((n,i)=>`<span class="${mark.value>=n?'earned':''}">${'★'.repeat(i+1)} <b>${n.toLocaleString()}</b></span>`).join('')
  return `<div class="shelf"><div class="eyebrow">Free roam &nbsp; / &nbsp; ${stars(marks)} of ${3*sections.length} stars</div><h1>Road records</h1>
    <div class="entries">${entries}</div><p>${rules[current.kind]} You can approach from either end. A hard collision ends the attempt.</p></div>
    <div class="map-panel">${overview(route)}<div class="caption">
      <strong>${road}</strong>
      <div class="direction"><button data-act="left" aria-label="Other approach">‹</button>
      <span>${sign===1?'Forward':'Reverse'} &nbsp; / &nbsp; ${approach} m run-up</span>
      <button data-act="right" aria-label="Change direction">›</button></div>
      <div class="targets">${targets} <em>${units[current.kind]}</em></div>
      <span class="best">Best &nbsp; ${score}</span>
      <div class="map-actions"><button class="cta directions" data-act="shiftUp"><kbd>${pad?'X':'F'}</kbd>Set route</button>
      <button class="cta" data-act="start"><kbd>${pad?'A':'Enter'}</kbd>Drive here ${icon('arrow')}</button></div>
    </div></div>`
}
