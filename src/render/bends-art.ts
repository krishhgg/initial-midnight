import {random,TAU} from '../sim/math'

// Enamel artwork for the four numbered curves and the old line. All
// shapes are painted at export time, including the local silhouettes.
export function bendsArt(){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=1024
  const c=sheet.getContext('2d')!
  const ink='#103d67',ivory='#fffbeb',black='#192024'
  const red='#db341d',yellow='#ffcc31'
  const rng=random(11640)
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  const circle=(x:number,y:number,r:number,color:string)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  }
  const path=(d:string,color:string)=>{c.fillStyle=color;c.fill(new Path2D(d))}
  function label(t:string,x:number,y:number,w:number,h:number,col=ivory,weight=800){
    c.font=weight+' '+h+'px Arial, "Hiragino Kaku Gothic ProN", "Hiragino Sans", sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=col;c.fillText(t,x,y,w)
  }
  function frame(x:number,y:number,w:number,h:number,t:number,color:string,r=8){
    c.strokeStyle=color;c.lineWidth=t
    c.beginPath();c.roundRect(x,y,w,h,r);c.stroke()
  }
  function icon(i:number){
    c.save()
    c.beginPath();c.arc(0,0,89,0,TAU);c.clip()
    const sky=c.createLinearGradient(0,-90,0,53)
    sky.addColorStop(0,['#167398','#f2cb86','#a2d8d8','#2d7f90'][i]);sky.addColorStop(1,'#f4e7c7')
    c.fillStyle=sky;c.fillRect(-90,-90,180,180)
    circle(36,-43,27,[ivory,'#d54520',ivory,'#f68757'][i])
    if(i===0){
      path('M-92 22 L-59 -2 -39 -9 -15 -46 -6 -51 6 -63 12 -59 27 -34 32 -32 43 -12 64 -4 92 22 V91 H-92Z',ink)
      path('M-44 -4 L-15 -46 -6 -51 6 -63 12 -59 27 -34 32 -32 43 -12 23 -27 18 -21 10 -39 -2 -31 2 -47 -14 -24 -14 -32Z',ivory)
      path('M-90 0 Q-28 35 20 16 T94 -5 V90 H-90Z','#5a978d')
      for(let j=-88;j<91;j+=6){
        const h=13+26*rng(),y=56-28*Math.abs(Math.sin(.024*j+1))
        c.save();c.translate(j,y);c.scale(.89,h/25)
        path('M-11 9 L-6 0 -10 0 -3 -14 -7 -13 0 -26 7 -13 4 -13 10 1 6 0 11 9Z',ink)
        c.restore()
      }
      path('M-92 26 Q-48 65 5 38 Q62 17 92 40 V90 H-92Z',ink)
      path('M-92 56 Q-43 79 14 50 Q64 40 92 44 V90 H-92Z','#448595')
    }else if(i===1){
      path('M-91 -21 Q-51 -61 2 -17 Q49 -48 91 -17 V92 H-91Z','#63877b')
      path('M-90 -22 Q-32 47 37 -1 L98 -30 V91 H-90Z','#24494c')
      path('M-13 30 Q55 53 -22 94 H23 Q69 40 4 28Z','#6fabb7')
      rect(-90,-15,180,8,'#59332a')
      for(let x=-64;x<90;x+=43){
        c.save();c.translate(x,0)
        path('M-22 -13 H22 V42 H16 V17 A16 16 0 0 0 -16 17 V38 H-22Z','#c46638')
        c.strokeStyle='#edbf86';c.lineWidth=3
        c.stroke(new Path2D('M-17 21 V17 A17 17 0 0 1 17 17 V21'))
        c.restore()
      }
      for(const d of [-1,1])for(let j=0;j<26;j++)circle(d*(41+48*rng()),19+50*rng(),7+8*rng(),rng()<.31?'#d36e12':'#933524')
    }else if(i===2){
      path('M-93 -14 L-46 -54 15 -7 58 -41 95 -24 V93 H-93Z','#44706d')
      path('M-93 -28 Q-53 -17 22 -1 T94 -12 V99 H-93Z','#42703e')
      for(let j=0;j<9;j++){
        c.save();c.translate(-70,3+j*j*1.5)
        c.strokeStyle=['#aac648','#75a835','#c1ca4e'][j%3];c.lineWidth=2+j*.853
        c.stroke(new Path2D('M-30 6 Q15 -19 67 -6 T175 -13'))
        c.restore()
      }
      for(const [x,y] of [[-37,-4],[45,15]]){
        rect(x-2,y-43,4,43,ivory)
        rect(x-12,y-45,24,4,black)
        circle(x,y-43,4,red)
      }
    }else{
      path('M-92 -42 Q-22 6 11 -16 Q49 -30 94 -8 V56 H-92Z','#134b5b')
      rect(-90,4,180,86,'#136784')
      for(let j=0;j<76;j++)rect(181*rng()-90,6+78*rng(),4+14*rng(),1.2,j%3===0?'#86d6cd':'#2f8da4')
      rect(28,-49,2,62,ivory)
      path('M31 -48 L31 9 62 9Z M24 -35 L24 7 -5 7Z M-6 13 H70 L60 21 H8Z',ivory)
      c.translate(-34,9)
      for(let j=0;j<7;j++){
        c.rotate(TAU/7)
        circle(0,-23,23,j%2?'#d9272d':'#b91f25')
        circle(2,-29,14,'#ea4041')
      }
      circle(1,1,13,'#e5a429')
      for(let j=0;j<14;j++)circle(18*rng()-9,16*rng()-8,2,ivory)
    }
    c.restore()
    c.strokeStyle=ivory;c.lineWidth=5;c.beginPath();c.arc(0,0,89,0,TAU);c.stroke()
  }
  for(let i=0;i<4;i++){
    c.save();c.translate(i%2*512,Math.floor(i/2)*232)
    rect(0,0,512,232,ivory);frame(11,11,490,210,9,ink,15)
    rect(25,24,197,184,ink)
    c.save();c.translate(123,116);icon(i);c.restore()
    label('桂 峠',279,56,99,36,ink)
    label('KATSURA',279,87,99,19,ink)
    label(String(i+1),404,97,131,161,ink,900)
    label('カ ー ブ',284,143,97,28,ink)
    rect(229,169,255,39,ink)
    label(['山 頂','鉄 道 橋','茶 畑','椿 浦'][i],282,190,101,24)
    label(['Skyline','Railway','Tea fields','Tsubaki'][i],409,190,128,23,ivory,700)
    c.restore()
  }
  for(const i of [0,1]){
    c.save();c.translate(i*512,464)
    rect(0,0,512,215,yellow);frame(11,11,490,193,7,black,13)
    c.save()
    c.translate(118,104);c.scale(i?1:-1,1)
    const curve=new Path2D('M-53 78 L-53 -6 C-53 -79 63 -79 63 -7 L63 19')
    c.strokeStyle=black;c.lineWidth=25;c.stroke(curve)
    path('M29 10 L63 63 94 10Z',black);c.restore()
    label('この先',355,44,196,37,black)
    label('急カーブ',351,111,257,68,red)
    rect(221,151,249,42,black);label('速度落せ',346,176,212,32,yellow)
    c.restore()
  }
  // The brown scenic route marker also appears on the old platform.
  rect(0,679,633,198,'#583724')
  frame(10,689,613,178,6,ivory,11)
  rect(34,752,156,13,ivory)
  for(let j=0;j<3;j++){
    c.save();c.translate(60+52*j,765)
    path('M-26 0H26V51H17V29A17 17 0 0 0 -17 29V51H-26Z',ivory)
    c.restore()
  }
  label('旧桂線　眼鏡橋',400,755,381,57)
  label('Katsura Railway Viaduct',401,819,364,31)
  rect(633,679,391,198,'#354038');frame(646,691,366,173,5,'#dbb773',4)
  label('桂線第三橋梁',828,753,326,46,'#ebce8e')
  label('明治四十一年　竣工',830,816,314,29,'#d7bb83')
  for(const dir of [-1,1]){
    c.save();c.translate(dir<0?175:525,950);c.scale(dir,1)
    rect(-175,-73,350,147,'#fffceb')
    for(const x of [-161,-53,55]){
      c.save();c.translate(x,0)
      path('M0 -64 H59 L102 0 59 64 H0 L43 0Z','#eb300d');c.restore()
    }
    c.restore()
  }
  rect(700,877,324,147,yellow)
  c.save();c.beginPath();c.rect(700,877,324,147);c.clip()
  for(let i=-1;i<7;i++){
    c.save();c.translate(700+70*i,877)
    path('M0 0H34L-49 147H-83Z',black);c.restore()
  }
  c.restore()
  const a=c.getImageData(0,0,1024,1024)
  for(let i=0;i<a.data.length;i+=4){
    const v=rng()*9-7
    a.data[i]+=v;a.data[i+1]+=v;a.data[i+2]+=v
  }
  c.putImageData(a,0,0)
  return sheet
}
