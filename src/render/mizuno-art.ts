import {random,TAU} from '../sim/math'

// The entertainment strip occupies tiles 256–343 on the large sign sheet.
// A venue uses the same type and colours on its canopy, menu and directory.
export function mizunoSigns(c:CanvasRenderingContext2D){
  const gothic='"Hiragino Sans","Yu Gothic",sans-serif'
  const mincho='"Hiragino Mincho ProN","Yu Mincho",serif'
  const poster='Impact,"Arial Black",sans-serif'
  const white='#fff3d8',ice='#86edff',navy='#111729'
  const strip=[
    ['#671129','#ff246c','歌声横丁','カラオケ','深夜５時まで','UTAGOE','歌声横丁'],
    ['#152751','#02c9fa','GALAXY','ゲーム館','音楽・対戦','GALAXY','銀河遊戯'],
    ['#b1280f','#ffddad','らーめん朱','中華そば','一杯　七百円','SHU','らーめん朱'],
    ['#152032','#ffd578','MIZUNO CINEMA','映画館','本日上映中','MIZUNO CINEMA','水野劇場'],
    ['#402013','#f09a32','鳥かぐら','炭火焼鳥','地鶏と地酒','KAGURA','鳥かぐら'],
    ['#044544','#52d1a3','青葉書店','本と珈琲','新刊・古書','AOBA BOOKS','青葉書店'],
    ['#331c57','#c581fc','SOUND STATION','レコード','新譜入荷','SOUND STATION','音の駅'],
    ['#10293f','#fff7d8','白波寿司','江戸前鮨','市場直送','SHIRANAMI','白波寿司']
  ]
  const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  const circle=(x:number,y:number,r:number,col:string)=>{
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  }
  function start(i:number,bg:string,w=1,h=1){
    c.setTransform(1,0,0,1,i%8*256,Math.floor(i/8)*128)
    box(0,0,256*w,128*h,bg)
  }
  function frame(x:number,y:number,w:number,h:number,col:string,d=3){
    c.strokeStyle=col;c.lineWidth=d;c.strokeRect(x+d*.5,y+d*.5,w-d,h-d)
  }
  function text(t:string,x:number,y:number,size:number,width:number,col=white,font=gothic){
    c.fillStyle=col;c.textAlign='center';c.textBaseline='middle'
    c.font='900 '+size+'px '+font
    c.fillText(t,x,y,width)
  }
  function italic(t:string,x:number,y:number,size:number,w:number,col:string){
    c.save();c.translate(x,y);c.transform(1,0,-.219,1,0,0)
    text(t,0,0,size,w,col,poster)
    c.restore()
  }
  c.save()
  for(const [i,[bg,fg,logo,blade,offer,brand,directory]] of strip.entries()){
    const diner=[2,4,7].includes(i)
    const face=diner?mincho:gothic
    start(256+2*i,bg,2)
    if(i===0||i===5){
      circle(61,64,44,fg)
      text(i?'青':'♫',61,67,i?60:57,65,white,i?gothic:'sans-serif')
      text(logo,265,64,77,291)
      text(i?'本店':'24 H',458,64,39,83,fg,i?gothic:poster)
    }else if(i===3){
      frame(5,7,502,114,fg,4)
      for(let k=0;k<29;k++)for(const y of [10,118])circle(18+k*17,y,4,white)
      text(logo,256,62,83,466,fg,poster)
    }else if(diner){
      frame(9,9,494,110,fg,3)
      text(logo,224,64,89,407,i===4?fg:white,mincho)
      box(435,27,51,75,'#d32a15')
      text('本',460,47,35,42,white,mincho);text('店',460,84,35,42,white,mincho)
    }else{
      for(const y of [8,16,108,116])box(11,y,490,4,fg)
      italic(logo,260,71,80,456,fg)
      italic(logo,255,64,80,456,i===1?'#ffc5eb':'#ffec41')
    }
    start(272+i,bg,1,4)
    frame(8,6,240,500,fg,5)
    box(28,28,200,7,fg)
    const step=380/blade.length
    for(const [n,v] of [...blade].entries())text(v,128,54+step*(n+.5),Math.min(116,step*.91),135,i===2?fg:white,face)
    box(28,449,200,40,fg)
    text(i%2?'1F  3F':'B1  2F',128,470,32,167,bg,poster)
    const field=i===6?'#ffeb45':i%2?fg:bg
    const dark=i===6||i%2?bg:white
    start(304+i,field)
    text(offer,128,47,55,232,dark,face)
    box(6,84,244,38,dark)
    text(brand,128,103,30,226,field,poster)
    start(336+i,'#101721')
    for(const [j,v] of [offer,blade,directory].entries()){
      const y=4+41*j
      box(6,y,47,36,j===1?fg:'#d6cbba')
      text((3-j)+'F',29,y+18,25,41,navy,poster)
      text(v,152,y+19,30,185,j===2?fg:white,face)
      box(62,y+37,187,1,'#657076')
    }
  }
  for(const [i,[b,f,title,sub]] of [
    ['#212f32','#ffd294','水 野 銀 座','M I Z U N O    G I N Z A'],
    ['#861c31','#ffdecf','夜 市 入 口','N I G H T   M A R K E T'],
    ['#16325b','#aaeeff','急行 しらかば','INAHO    /    EXPRESS'],
    ['#302134','#ffe5b5','天然温泉　湯ノ木','YUNOKI    ONSEN']
  ].entries()){
    start(312+i*2,b,2);frame(6,5,500,118,f,4)
    text(title,256,48,63,449,f,mincho)
    text(sub,256,97,24,415,f,poster)
  }
  function sky(i:number,b:string,t:string){
    start(i,b,2,2)
    const grad=c.createLinearGradient(0,0,0,256)
    grad.addColorStop(0,b);grad.addColorStop(1,t)
    c.fillStyle=grad;c.fillRect(0,0,512,256)
    c.save();c.beginPath();c.rect(0,0,512,256);c.clip()
  }
  const dice=random(26347)
  sky(320,'#0b2e4b','#de907f')
  circle(345,111,80,'#ffc278')
  for(let k=0;k<4;k++){
    c.beginPath();c.moveTo(-2,257)
    for(let j=0;j<=256;j++){
      const x=j*2
      const t=1-Math.min(1,Math.abs(x-291+27*k)/228)
      const h=216+15*k-(118-k*7)*t+Math.cos(x*.064+j*.019)*5+Math.sin(x*.11+k*5)*2+dice()*2
      c.lineTo(x,h)
    }
    c.lineTo(514,258);c.closePath();c.fillStyle=['#513150','#313052','#232443','#151f33'][k];c.fill()
  }
  text('湯ノ木温泉',146,71,54,252,white,mincho)
  text('山あいの湯宿',145,127,24,232)
  text('YUNOKI     /     16 km',117,211,23,185,'#ffdf89',poster)
  c.restore()
  sky(322,'#c12723','#400e1d')
  c.save();c.translate(354,124)
  for(let i=0;i<20;i++){
    c.rotate(TAU/20)
    c.fillStyle='#f79235';c.beginPath();c.moveTo(0,0);c.lineTo(-15,466);c.lineTo(24,466);c.fill()
  }
  circle(0,0,107,'#fff0c2');circle(0,0,96,'#ec7e21')
  c.strokeStyle='#ffe894';c.lineWidth=4
  for(let j=0;j<22;j++){
    c.beginPath();c.ellipse(dice()*21-10,dice()*18-9,67+dice()*12,19+dice()*45,j*.34,.13,5.7);c.stroke()
  }
  for(let j=0;j<3;j++)circle(-36-j*5,28-j*25,27,'#9e3929')
  circle(43,-41,32,'#fff5d3');circle(43,-41,21,'#ffab29')
  for(const y of [0,11]){
    c.strokeStyle='#181421';c.lineWidth=6;c.beginPath();c.moveTo(75,31+y);c.lineTo(182,-69+y);c.stroke()
  }
  c.restore()
  box(10,34,236,174,'#a01a17')
  text('旨辛',128,97,89,202,white,mincho)
  text('味噌らーめん',128,170,34,221)
  c.restore()
  sky(324,'#2c1846','#fb5054')
  circle(380,118,69,'#24203b');circle(380,118,22,'#ff96b2');circle(380,118,6,navy)
  for(let j=0;j<8;j++){
    c.beginPath();c.arc(380,118,63+12*j,1.27*j,1.27*j+3.93)
    c.strokeStyle=j%2?'#ff89b6':ice;c.lineWidth=4;c.stroke()
  }
  box(11,217,489,22,'#321940')
  text('星空',137,100,94,215,white,mincho)
  text('夏の音楽祭',137,178,43,235,ice)
  text('A O I   •   N I G H T    S E S S I O N',256,228,18,370,'#ff8092',poster)
  c.restore()
  sky(326,'#141b4a','#0e5274')
  for(let j=1;j<14;j++)box(0,18+1.33*j*j,512,1.6,'#2778af')
  for(let j=0;j<=12;j++){
    c.beginPath();c.moveTo(256,34);c.lineTo(j*72-176,256);c.strokeStyle='#2778af';c.lineWidth=1.8;c.stroke()
  }
  circle(262,102,78,'#ff5046')
  for(let j=0;j<8;j++)box(160,91+12*j,198,2+j*.93,'#171d41')
  italic('K A S A N E',263,129,105,438,navy)
  italic('K A S A N E',257,121,105,438,white)
  italic('ドリフト　走行会',256,205,33,328,ice)
  c.restore();c.restore()
}
