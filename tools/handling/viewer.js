const $=id=>document.getElementById(id)
const metrics=[
  ['Drift angle','°',1,'Angle between the car and its direction of travel. Larger values mean more sideways motion.'],
  ['Speed',' km/h',1,'Speed over the road, including sideways motion.'],
  ['Yaw rate','°/s',1,'How fast the car rotates. A positive value means the nose is turning right.'],
  ['Rear cornering force','',2,'Absolute lateral force at the rear tires divided by their combined vertical load. A higher value means the tires are pulling harder across the car.'],
  ['Rear wheel slip','%',1,'Mean slip at the two rear wheels. Each tire speed differs from the speed along its contact patch by this percentage on average. The denominator has a minimum of 4.3 m/s.'],
  ['Road position',' m',2,'Lateral distance from the road center. Positive values lie to the right.'],
  ['Steering rack','°',1,'Steering rack angle after assistance. The bar below shows the filtered steering input sent to the car.'],
  ['Signed drift angle','°',1,'Positive when the nose points right of the direction of travel. Crossing zero can mark a change of direction.'],
  ['Sideways speed',' m/s',2,'Speed across the car, measured at its center of mass. Road position shows how close the car gets to the edge.'],
  ['Body roll','°',2,'Body roll from the suspension, including the bank of the road.'],
  ['Front axle load','%',1,'Share of the total vertical tire load carried by the front wheels. Watch it rise under braking.'],
  ['Engine speed',' rpm',0,'Engine speed in revolutions per minute. A gear change can alter the response to full throttle.'],
]
const add=(select,items)=>items.forEach((text,i)=>select.add(new Option(text,String(i))))
const cars=[...new Set(data.tests.map(x=>x.car))]
add($('car'),cars)
add($('first'),data.names)
add($('second'),data.names)
add($('metric'),metrics.map(x=>x[0]))
const control=['Steering','Throttle','Brake','Handbrake'].map(text=>{
  const node=document.createElement('div')
  node.className='control'
  node.textContent=text
  const amount=node.appendChild(document.createElement('b'))
  const bar=node.appendChild(document.createElement('span')).appendChild(document.createElement('i'))
  $('controls').appendChild(node)
  return {amount,bar}
})
let rows=[],times=[],selection=0,frame=0,left=0,right=0
const plot=$('plot'),c=plot.getContext('2d'),time=$('time')
const header=(names,label,caption)=>{
  $('title').textContent=label
  $('caption').textContent=caption
  $('a').textContent=names[0];$('b').textContent=names[1]
}
function configure(series,start=2.4){
  const n=Math.min(...series.map(t=>t.length))
  if(n<2)throw Error('This run is too short to compare.')
  rows=series.map(r=>r.slice(0,n))
  times=rows[0].map(r=>r[0])
  time.max=n-1
  seek(Math.max(0,Math.min(n-1,Math.round((start-times[0])/(times[n-1]-times[0])*(n-1)))))
}
function example(event){
  const test=data.tests.find(t=>t.car===cars[$('car').selectedIndex]&&t.wet===$('wet').selectedIndex)
  const first=$('first'),second=$('second')
  if(first.value===second.value){
    const other=event?.target===second?first:second
    other.selectedIndex=(other.selectedIndex+1)%data.names.length
  }
  const pick=[first.selectedIndex,second.selectedIndex]
  if(!data.inline){
    const route=location.protocol==='file:'?'Play.html':'index.html'
    const pair=pick.map(i=>data.names[i])
    $('drive').href=route+'#test='+[test.car,test.wet?2:1,...pair].join(',')
    $('drive').textContent='Drive '+pair[1]+' vs '+pair[0]+' ↗'
  }
  const traces=pick.map(i=>test.traces[i])
  const clipped=traces.some(t=>t.touch)
  header(pick.map(i=>data.names[i]),test.car+' · Nanase 01 · '+(test.wet?'Rain':'Dry'),
    '0.225 s handbrake tap, then full throttle and steering.'+(clipped?' Ends at rail contact.':''))
  $('status').textContent=''
  configure(traces.map(t=>t.rows))
}
function reset(){
  $('car').selectedIndex=0;$('wet').selectedIndex=0
  $('first').selectedIndex=data.names.indexOf('B05')
  $('second').selectedIndex=data.names.length-1
  $('metric').selectedIndex=0
  document.querySelector('nav').hidden=false
  document.querySelector('nav').style.display=''
  example()
}
const nice=x=>{
  const d=Math.pow(10,Math.floor(Math.log10(Math.max(x,1e-4))))
  return [1,2,2.5,5,10].find(v=>v*d>=x)*d||10*d
}
const color=key=>getComputedStyle(document.documentElement).getPropertyValue('--'+key).trim()
function render(){
  frame=0
  const rect=plot.getBoundingClientRect(),w=rect.width,h=rect.height,dpr=Math.min(3,devicePixelRatio||1)
  if(w<50||rows.length!==2)return
  const index=$('metric').selectedIndex,field=index+5
  const [,unit,precision,definition]=metrics[index]
  $('definition').textContent=definition
  const val=v=>Number(v.toFixed(precision)).toFixed(precision)+unit
  $('valueA').textContent=val(rows[0][selection][field])
  $('valueB').textContent=val(rows[1][selection][field])
  $('stamp').textContent=times[selection].toFixed(2)+' s'
  time.setAttribute('aria-valuetext',$('stamp').textContent)
  control.forEach(({amount,bar},k)=>{
    const value=rows[0][selection][k+1]
    const length=k?100:50
    bar.style.width=Math.abs(value)*length+'%'
    bar.style.left=(k?0:50+Math.min(value,0)*50)+'%'
    amount.textContent=Math.round(value*100)+'%'
  })
  if(plot.width!==Math.round(w*dpr)||plot.height!==Math.round(h*dpr)){
    plot.width=Math.round(w*dpr);plot.height=Math.round(h*dpr)
  }
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
  const muted=color('muted-foreground'),border=color('border'),ink=color('foreground')
  const palette=[color('chart-3'),color('chart-1')]
  let low=Infinity,high=-Infinity
  for(const a of rows)for(const row of a){low=Math.min(low,row[field]);high=Math.max(high,row[field])}
  if(index!==1){low=Math.min(0,low);high=Math.max(0,high)}
  const step=nice(Math.max(.01,high-low)/(data.inline?4:5))
  const floor=Math.floor(low/step)*step,ceil=Math.max(floor+step,Math.ceil(high/step)*step)
  left=46;right=w-18
  const top=12,bottom=h-27,start=times[0],end=times.at(-1)
  const x=i=>left+(right-left)*(times[i]-start)/(end-start)
  const y=v=>bottom-(v-floor)*(bottom-top)/(ceil-floor)
  const line=(a,b,d,e,stroke,width=1)=>{
    c.strokeStyle=stroke;c.lineWidth=width;c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()
  }
  c.font='11px ui-monospace,Menlo,monospace'
  c.textBaseline='middle';c.fillStyle=muted;c.textAlign='right'
  for(let tick=floor;tick<=ceil+.1*step;tick+=step){
    const at=y(tick)
    line(left,at,right,at,border,Math.abs(tick)<1e-6?1.5:.8)
    c.fillText(String(Number(tick.toFixed(3))),left-8,at)
  }
  const tick=nice((end-start)/Math.max(3,Math.floor((right-left)/74)))
  c.textAlign='center'
  for(let v=Math.ceil(start/tick-.000001)*tick;v<=end+.00001;v+=tick){
    c.fillText(Number(v.toFixed(2))+'s',left+(right-left)*(v-start)/(end-start),h-10)
  }
  c.lineJoin='round'
  for(const k of [0,1]){
    c.strokeStyle=palette[k];c.lineWidth=2.4;c.setLineDash(k?[]:[6,4])
    c.beginPath()
    rows[k].forEach((r,i)=>i?c.lineTo(x(i),y(r[field])):c.moveTo(x(i),y(r[field])))
    c.stroke()
  }
  c.setLineDash([]);const t=x(selection)
  c.globalAlpha=.59;line(t,top,t,bottom,ink);c.globalAlpha=1
  rows.forEach((v,k)=>{
    c.beginPath();c.arc(t,y(v[selection][field]),4.4,0,Math.PI*2)
    c.fillStyle=palette[k];c.fill()
    c.strokeStyle=color('background');c.lineWidth=1.4;c.stroke()
  })
}
function seek(i){
  selection=i;time.value=String(i)
  if(!frame)frame=requestAnimationFrame(render)
}
function pointer(e){
  const t=(e.clientX-plot.getBoundingClientRect().left-left)/(right-left)
  seek(Math.max(0,Math.min(times.length-1,Math.round(t*(times.length-1)))))
}
plot.addEventListener('pointerdown',e=>{plot.setPointerCapture(e.pointerId);pointer(e)})
plot.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='mouse')pointer(e)})
time.addEventListener('input',()=>seek(time.valueAsNumber))
$('metric').addEventListener('change',()=>seek(selection))
document.querySelectorAll('nav select').forEach(s=>s.addEventListener('change',example))
$('restore').addEventListener('click',reset)
new ResizeObserver(()=>seek(selection)).observe(plot)
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>seek(selection))

function readRun(contents){
  const lines=contents.trim().split(/\r?\n/)
  const fields=lines.shift().split(',')
  const columns=Object.fromEntries(fields.map((k,i)=>[k,i]))
  if(lines.length>65536||fields.length!==new Set(fields).size)throw Error('Check the size and columns of this run.')
  const result=[[],[]]
  let info,previous=-1,end=false
  const fail=()=>{throw Error('Choose a CSV saved on the hairpin results screen.')}
  for(const line of lines){
    const cols=line.split(',')
    if(cols.length!==fields.length)fail()
    const field=k=>cols[columns[k]]?.trim()||fail()
    const num=k=>{
      const v=Number(field(k))
      if(!Number.isFinite(v)||Math.abs(v)>1e7)fail()
      return v
    }
    const stamp=num('seconds'),index=num('tick')
    const meta=['car','hairpin','setup','driven','candidate'].map(field)
    meta.push(columns.baseline===undefined?'A':field('baseline'))
    if(!info)info=meta
    if(!/^B\d{2}$/.test(meta[4])||!/^(A|B\d{2})$/.test(meta[5])||meta[4]===meta[5]||
      ![meta[5],meta[4]].includes(meta[3])||
      info.some((v,i)=>v!==meta[i]||v.length>64)||index!==result[0].length||
      stamp<0||stamp<=previous||previous>=0&&Math.abs(stamp-previous-1/120)>1e-4)fail()
    previous=stamp
    const clean=num('clean')
    if(clean===0){end=true;break}
    if(clean!==1)fail()
    const common=['steering','throttle','brake','handbrake'].map(num)
    if(common.some((x,i)=>x>1.001||x<(i?-.001:-1.001)))fail()
    for(const [j,prefix] of ['a_','b_'].entries()){
      const get=k=>num(prefix+k)
      const load=get('rear_load_n')
      if(load<0)fail()
      result[j].push([stamp,...common,Math.abs(get('slip_deg')),get('kmh'),get('yaw_deg_s'),
        Math.abs(get('rear_fy_n'))/Math.max(1,load),50*(Math.abs(get('rear_l_slip'))+Math.abs(get('rear_r_slip'))),
        get('road_offset_m'),get('rack_deg'),-get('slip_deg'),Math.abs(get('sideways_ms')),
        get('roll_deg'),100*get('front_load_n')/Math.max(1,get('front_load_n')+load),get('rpm')])
    }
  }
  if(result[0].length<2)throw Error('The run ended too early to compare. Try another hairpin.')
  const [car,bend,setup,driven,b,a]=info
  const release=result[0].find((row,i,a)=>i&&a[i-1][4]>.5&&row[4]<=.5)
  const start=release?release[0]+1.2:result[0].find(row=>row[5]>=10)?.[0]??2.4
  const when=release?' Handbrake released at '+release[0].toFixed(2)+' s.':''
  return {rows:result,start,names:[a,b],label:car.toUpperCase()+' · Nanase '+bend.padStart(2,'0')+' · '+setup,
    caption:'You drove '+driven+'. Both cars received the same inputs.'+when+(end?' Ends at rail contact.':'')}
}
$('file').addEventListener('change',async event=>{
  const file=event.target.files[0]
  if(!file)return
  event.target.value=''
  try{
    if(file.size>32*1024*1024)throw Error('Choose a game CSV smaller than 32 MB.')
    const run=readRun(await file.text())
    configure(run.rows,run.start)
    header(run.names,run.label,run.caption)
    document.querySelector('nav').style.display='none'
    $('status').textContent=''
  }catch(e){
    $('status').textContent=e.message
  }
})
reset()
