import {tirePressure} from '../sim/thermal'
import {clamp} from '../sim/math'
import type {Vehicle} from '../sim/dynamics'

const face='Arial, Helvetica, sans-serif'
const numerals='"Avenir Next Condensed","Arial Narrow",Arial,sans-serif'
const ink='#f4fbff',muted='#c2d0d7',yellow='#ffcf51'
const format=(n:number)=>Math.round(n).toString()

export function diagnostic(c:CanvasRenderingContext2D,v:Vehicle,x:number,y:number){
  c.save()
  c.translate(x,y)
  c.textBaseline='middle'
  c.shadowColor='transparent'
  c.shadowBlur=0
  c.fillStyle='rgba(6,17,25,.811)'
  c.fillRect(-3,-4,238,242)
  c.fillStyle=yellow;c.fillRect(-3,-4,3,29)
  c.font='italic 900 17px '+numerals;c.textAlign='left'
  c.fillText('TELEMETRY',11,11)
  c.textAlign='right';c.font='700 12px '+face;c.fillStyle=ink
  c.fillText(v.spec.chassis,221,11)
  c.lineWidth=1
  c.strokeStyle='#e6f4ff61'
  const circle=(x:number,y:number,r:number,solid=false)=>{
    c.beginPath();c.arc(x,y,r,0,Math.PI*2)
    if(solid)c.fill()
    else c.stroke()
  }
  circle(55,77,41);circle(55,77,20)
  c.beginPath()
  c.moveTo(14,77);c.lineTo(96,77);c.moveTo(55,36);c.lineTo(55,118);c.stroke()
  const g=Math.hypot(v.ax,v.ay)/9.81
  const scale=41/(9.81*Math.max(1.2,g))
  c.strokeStyle=yellow;c.lineWidth=1.5
  c.beginPath();c.moveTo(55,77)
  c.lineTo(55+v.ay*scale,77-v.ax*scale);c.stroke()
  c.fillStyle=yellow
  circle(55+v.ay*scale,77-v.ax*scale,4,true)
  c.font='700 12px '+face
  c.textAlign='center';c.fillStyle=ink;c.fillText(g.toFixed(2)+' g',55,132)
  c.textAlign='left'
  for(let i=0;i<3;i++){
    const value=i===0?v.throttle:i===1?v.braking:v.hand
    const row=43+i*26
    c.font='700 10px '+face;c.fillStyle=muted
    c.fillText(i===0?'THROTTLE':i===1?'BRAKE':'HANDBRAKE',111,row)
    c.textAlign='right';c.fillStyle=ink;c.fillText(format(value*100)+'%',221,row)
    c.textAlign='left';c.fillStyle='#ffffff35';c.fillRect(111,row+8,110,4)
    c.fillStyle=i===0?'#82f2d8':i===1?'#ff6549':yellow
    c.fillRect(111,row+8,110*value,4)
    if(!i&&v.traction>.01){c.fillStyle=yellow;c.fillRect(111+110*value*(1-v.traction),row+8,110*value*v.traction,4)}
  }
  c.fillStyle=muted;c.fillText('SLIP ANGLE',111,128)
  c.font='italic 900 21px '+numerals;c.fillStyle=v.isDrifting?yellow:ink
  c.textAlign='right';c.fillText((v.speed<1?0:Math.abs(v.slip)*180/Math.PI).toFixed(1)+'°',222,127)
  c.fillStyle='#cddde43e';c.fillRect(10,146,212,1)
  c.font='700 10px '+face;c.fillStyle=muted
  for(const [i,title] of ['TIRE °C','kPa','DISC °C','H₂O mm'].entries())c.fillText(title,[84,121,171,222][i],159)
  for(let i=0;i<4;i++){
    const row=176+i*16
    const warm=clamp((v.tread[i]-32)/45)
    const hot=clamp((v.tread[i]-82)/34)
    c.textAlign='left';c.font='700 11px '+face;c.fillStyle=muted
    c.fillText(['FL','FR','RL','RR'][i],11,row)
    c.fillStyle='hsl('+(202-76*warm-120*hot)+',88%,67%)'
    c.fillRect(32,row-3,9,6)
    c.textAlign='right';c.font='700 13px '+face
    c.fillText(format(v.tread[i]),84,row)
    c.fillStyle=ink;c.fillText(format(tirePressure(v,i)),121,row)
    c.fillStyle=v.discCelsius[i]>590?'#ff6747':ink
    c.fillText(format(v.discCelsius[i]),171,row)
    c.fillStyle=v.lift[i]>.15?yellow:v.filmMm[i]>.42?'#79deff':muted
    c.fillText(v.filmMm[i].toFixed(2),222,row)
  }
  c.restore()
}
