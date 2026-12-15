import {cars} from '../sim/cars'
import {gauges,seat} from '../sim/seat'

export const sweep=2.316

export function instruments(c:CanvasRenderingContext2D){
  const origin=(tile:number)=>{
    c.setTransform(1,0,0,1,(tile%8)*256,Math.floor(tile/8)*128)
  }
  const lettering=(x:number,y:number,text:string,size:number,color:string,bold=false)=>{
    c.fillStyle=color
    c.font=(bold?'700 ':'500 ')+size+'px Arial, sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y)
  }
  function face(tile:number,full:number,cut:number,unit:string,i:number,steps:number){
    origin(tile)
    const tach=tile<167
    const auxiliary=tile===167||tile===183
    const cream=(i===3||i===5)&&!auxiliary
    const accent=['#ffb576','#f9dbba','#c0e7ff','#222122','#faf8e5','#2a2b29','#ffd797','#d6dec5'][i]
    const black='#181b1e',red='#f04321'
    const fill=c.createRadialGradient(118,93,13,129,130,128)
    fill.addColorStop(0,cream?'#f2ede2':'#262b30')
    fill.addColorStop(.71,cream?'#e5e0da':'#15181a')
    fill.addColorStop(1,cream?'#ada99e':'#090c0f')
    c.fillStyle=fill;c.fillRect(0,0,256,256)
    const point=(a:number,r:number)=>[128+Math.sin(a)*r,128-Math.cos(a)*r] as const
    const angle=(t:number)=>sweep*(t*2-1)
    const arc=(lo:number,hi:number,r:number,w:number,color:string)=>{
      c.beginPath();c.arc(128,128,r,angle(lo)-Math.PI*.5,angle(hi)-Math.PI*.5)
      c.lineWidth=w;c.strokeStyle=color;c.stroke()
    }
    arc(0,1,113,2.2,accent)
    if(tach)arc(cut/full,1,105,12.4,red)
    const n=steps*5
    for(let j=0;j<=n;j++){
      const a=angle(j/n)
      const mark=!(j%5)
      c.beginPath();c.moveTo(...point(a,mark?89:101));c.lineTo(...point(a,111))
      c.strokeStyle=j/n>cut/full?red:accent;c.lineWidth=mark?3.4:1.62;c.stroke()
      if(!mark)continue
      let text=String(Math.round(j*full/n/(tach?1000:1)))
      if(auxiliary)text=j===0?tile===167?'E':'C':j===n?tile===167?'F':'H':''
      lettering(...point(a,73),text,tach?21:auxiliary?27:18,j/n>cut/full?red:accent,true)
    }
    if(!tach&&!auxiliary){
      c.fillStyle='#080a0a';c.fillRect(67,174,122,28)
      c.strokeStyle=cream?'#66655d':'#4b5152';c.lineWidth=1.2;c.strokeRect(67,174,122,28)
    }
    lettering(128,auxiliary?125:161,unit,auxiliary?23:14,accent,true)
    if(tach)lettering(128,182,cars[i].engine,13,cream?black:'#d9d4cc')
  }
  cars.forEach((spec,i)=>{
    const pos=seat(spec)
    face(160+i,pos.tach.full,spec.limit,'×1000 RPM',i,pos.tach.full/1000)
    face(176+i,pos.speed.full,Infinity,'km/h',i,pos.speed.full===300?10:9)
    origin(193+i)
    lettering(128,64,['T R U E N O','R X – 7','G T – R','E V O   IV','N S X','S I L V I A','S U P R A'][i],36,'#cccbbe',true)
  })
  face(167,1,Infinity,'FUEL',7,4)
  face(183,1,Infinity,'TEMP',7,4)
  for(const [gauge,{tile,low,high}] of Object.entries(gauges)){
    if(tile<500)continue
    origin(tile);c.scale(1,.5)
    const [text,unit,n]=({
      boost:['BOOST','bar',4],volts:['BATT','V',5],oil:['OIL','°C',4],
      pressure:['OIL','bar',7],split:['FRONT','%',5],
    } as Record<string,[string,string,number]>)[gauge]
    const ink='#e8e4dd'
    const face=c.createRadialGradient(126,170,4,128,128,126)
    face.addColorStop(0,'#292d32');face.addColorStop(.82,'#171a1d');face.addColorStop(1,'#060809')
    c.fillStyle=face;c.fillRect(0,0,256,256)
    c.strokeStyle='#bec7c6';c.lineWidth=2.75;c.beginPath();c.arc(128,128,117,0,Math.PI*2);c.stroke()
    for(let i=0;i<=n*4;i++){
      const f=i/(n*4)
      const a=(f*2-1)*sweep
      const pt=(r:number)=>[128+Math.sin(a)*r,128-Math.cos(a)*r] as const
      const col=f>.834&&gauge!=='split'?'#ff6129':ink
      const major=i%4===0
      c.strokeStyle=col;c.lineWidth=major?4:2
      c.beginPath();c.moveTo(...pt(111));c.lineTo(...pt(major?93:102));c.stroke()
      const value=gauge==='boost'?['−1','−.5','0','.6','1.2'][i/4]:String(Math.round(low+f*(high-low)))
      if(major)lettering(...pt(74),value,22,col,true)
    }
    lettering(128,157,text,24,ink,true)
    lettering(128,187,unit,20,'#ffa460',true)
  }
  // Individual drum numbers and signal lenses occupy two 256 x 128 tiles.
  origin(508)
  c.fillStyle='#151517';c.fillRect(0,0,256,128)
  for(let j=0;j<=9;j++)lettering((j%5+.5)*51.2,(j>4?96:32)+1,String(j),56,'#fbf7e8',true)
  origin(509)
  c.fillStyle='#101112';c.fillRect(0,0,256,128)
  for(const [j,text] of ['( ! )','E','▲','R','◖','ABS','P','H'].entries()){
    const x=(j%4)*64+32,y=(j>3?96:32)
    lettering(x,y,text,j===5?24:j===0?31:42,'#ffffef',true)
    if(j===4){
      c.fillStyle='#ffffef'
      for(let k=-2;k<=2;k++)c.fillRect(x+3,y+k*4,18,2.4)
    }
  }
  origin(510)
  c.fillStyle='#191b1e';c.fillRect(0,0,256,128)
  lettering(129,30,'INT    LO    HI',32,'#f6f7ee',true)
  lettering(129,91,'PULL    WASH',30,'#c5c7c3',true)
  origin(511)
  c.fillStyle='#191b1e';c.fillRect(0,0,256,128)
  lettering(129,32,'OFF    ◐    ☼',32,'#fafbf3',true)
  lettering(129,93,'◄    TURN    ►',30,'#c5c7c3',true)
  origin(192)
  c.fillStyle='#102120';c.fillRect(0,0,256,128)
  lettering(128,51,'FM   81.7',49,'#91d5bc',true)
  for(let i=0;i<24;i++){
    c.fillStyle=i===12?'#f8a862':'#62a788'
    c.fillRect(16+i*9,87,4,i%3?12:21)
  }
}
