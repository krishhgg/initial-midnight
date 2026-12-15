import {paceAt} from '../sim/hairpins'
import {clamp} from '../sim/math'
import type {Race} from '../sim/race'

const white='#fffdf5',gold='#ffcb46',aqua='#82f2d8',red='#ff765a'
const sans='Arial,Helvetica,sans-serif'
const digits='"Avenir Next Condensed","Arial Narrow",Arial,sans-serif'
const deg=(rad:number)=>Math.round(57.296*Math.abs(rad))+'°'

// Both silhouettes use the leader's velocity axis at the chase car's
// current station. They line up even when the cars enter at different times.
function marker(c:CanvasRenderingContext2D,x:number,y:number,slip:number,color:string){
  c.save();c.translate(x,y);c.rotate(clamp(-slip,-1.293,1.293))
  c.beginPath()
  c.roundRect(-5.6,-10.9,11.2,21.8,[3.1,3.1,1.6,1.6])
  c.fillStyle=color;c.fill()
  c.fillStyle='#172c37'
  c.beginPath();c.moveTo(-4.66,-6.6);c.lineTo(4.66,-6.6)
  c.lineTo(3.36,-2.24);c.lineTo(-3.36,-2.24);c.closePath();c.fill()
  c.fillRect(-3.86,4,7.72,2.7);c.restore()
}

export function tandemGauge(c:CanvasRenderingContext2D,r:Race,wet:number,pad:boolean){
  const t=r.tandem!,v=r.car,turn=t.current
  const last=t.last>=0?t.turns[t.last]:undefined
  const b=turn?.entry,deck=t.kind==='parking'
  const result=last&&r.elapsed-t.crossing<1.94&&(!b||b.start-r.progress>32)
  const inBend=!!b&&r.progress>=b.start
  const matched=t.quality>.67,failed=turn?.contact||turn?.passed
  const guide=t.reference
  const hand=pad?'X':'SPACE'
  const close=t.gap<.73
  let title='FINISH STRAIGHT',tip='CROSS THE LINE',right='',tone=gold
  if(b&&turn){
    const side=b.side>0?'RIGHT':'LEFT'
    const direction=pad?side:b.side>0?'D':'A'
    const rain=deck&&t.index<t.turns.length-1?0:wet
    const {entry,marker}=paceAt(b,rain,v.spec.id==='s15')
    const entryKmh=Math.round(entry*3.6)+' KM/H'
    const dist=marker-r.progress-(deck?(v.spec.awd?7.44:7.06):0)
    const brake=(v.speed*v.speed-entry*entry)/(10.1*(1-.265*rain))+.39*v.speed
    title='0'+(t.index+1)+'    '+side
    right=dist>3?Math.round(dist)+' M':Math.round(t.quality*100)+'% MATCH'
    if(failed){tip=turn.contact?'CONTACT   /   0 PTS':'OVERTAKE   /   0 PTS';tone=red;right=''}
    else if(t.gap< -1){tip='LET THE LEAD CAR BY';tone=red}
    else if(close&&v.speed>4){tip='LEAVE ROOM';tone=red}
    else if(dist>3&&v.speed>entry+1.85&&brake>Math.max(0,dist-12)){
      tip='BRAKE TO '+entryKmh;tone=red
    }else if(dist>26){
      tip=t.gap>15?'CLOSE THE GAP':t.index===0&&r.elapsed<3.8?'FOLLOW THE '+r.driver!.vehicle.spec.chassis:'ENTRY   '+entryKmh
    }else if(dist>6)tip='GET READY   '+direction+' + '+hand
    else if(v.hand>.37)tip='RELEASE '+hand
    else if(b.end-r.progress<v.speed*.621)tip='STRAIGHTEN OUT'
    else if(v.isDrifting&&guide){
      const offset=(v.road?.offset??0)-guide.offset
      tip=matched?'ON LINE':Math.abs(offset)>1.25?(offset>0?'MOVE LEFT':'MOVE RIGHT'):
        Math.abs(v.slip)>Math.abs(guide.angle)+.17?'COUNTERSTEER':'MATCH THE ANGLE'
      tone=matched?aqua:gold
    }else tip=direction+' + TAP '+hand
  }
  if(result){
    title='TURN 0'+(t.last+1)
    right='+'+last.score+' PTS'
    tip=last.contact?'CONTACT':last.passed?'OVERTAKE':last.score?'SCORE BANKED':'NO MATCH'
    tone=last.score?aqua:red
  }
  const x=16,width=217
  c.save();c.translate(44,162)
  c.fillStyle='rgba(7,17,28,.812)';c.fillRect(0,0,width,111)
  c.fillStyle=tone;c.fillRect(0,0,4,111)
  c.textBaseline='middle'
  c.fillStyle=white;c.textAlign='left';c.font='italic 900 19px '+digits
  c.fillText(title,x,19,169)
  c.textAlign='right';c.fillStyle=tone;c.font='italic 900 17px '+digits
  c.fillText(right,201,19,94)
  c.textAlign='left';c.font='bold 12px '+sans;c.fillText(tip,x,41,186)
  const color=close?red:t.gap>15?gold:aqua
  const slip=guide?.angle??0
  marker(c,x+9,72,slip,white);marker(c,x+69,72,v.slip,gold)
  c.font='italic 800 16px '+digits
  c.fillStyle=white;c.fillText(guide?deg(slip):'–',x+24,71,32)
  c.fillStyle=gold;c.fillText(deg(v.slip),x+84,71,32)
  c.font='bold 9px '+sans;c.fillStyle='#c6dade';c.fillText('GAP',x+121,71)
  c.textAlign='right';c.fillStyle=color;c.font='italic 900 16px '+digits
  c.fillText(Math.max(0,t.gap).toFixed(1)+' M',202,71,44)
  for(const [i,segment] of t.turns.entries()){
    const step=188/t.turns.length,left=x+step*i
    c.fillStyle='#ffffff36';c.fillRect(left,94,step-3,5)
    if(segment.complete){
      c.fillStyle=segment.score?aqua:red
      c.fillRect(left,94,(step-3)*Math.max(.105,segment.score/100),5)
    }else if(i===t.index){
      c.fillStyle=inBend?tone:white;c.fillRect(left,94,step-3,2)
    }
  }
  c.restore()
}
