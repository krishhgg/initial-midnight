import {press} from './press'

// Wrappers face the glass. The left and right edges roll out of view.
export function drinksArt(){
  const {c,rng,box,circle,path,line,frame,label,ink,finish}=press(75043)
  const white='#fffcf2',mint='#bdf3d9',paper='#fff1cc',bronze='#e0ba6a',ruby='#cf3026',black='#131619'
  function drop(x:number,y:number,r:number,color:string){
    c.save();c.translate(x,y);c.scale(r,r)
    path('M0 -1.55Q-.06 -1.25 -.82 -.25Q-1.16 .3 -.72 .82Q-.07 1.43 .66 .85Q1.26 .3 .63 -.55Z',color)
    c.restore()
  }
  function peak(x:number,y:number,r:number,snow:string,color:string){
    c.save();c.translate(x,y);c.scale(r,r)
    path('M-85 42L-27 15L-12 -4L6 -5L24 17L67 37L93 49H-85Z',color)
    path('M-28 16L-12 -4L6 -5L24 17L12 13L17 22L-4 8L-2 13L-7 10L-18 19L-17 13Z',snow)
    c.restore()
  }
  const bottles=[
    ['雫','天然水','#269ac6','#125b89',white],['凪','緑　茶','#88b840','#155237',paper],
    ['柚子','S P A R K','#f2b12a','#f57213','#345338'],['ラムネ','SODA','#53dae8','#0968b7',white],
    ['DARK','DRIP / 01',black,'#4d372a',bronze],['Café','MILK & COFFEE','#dba05b','#602c1e',paper],
    ['珈琲','焙煎','#961f22','#3b2126',paper],['りんご','100 %','#f5eee4','#d72b20','#ab2723'],
    ['強炭酸','DRY','#212b47','#1462ba',white],['凛','スポーツ','#384cb8','#f5f1de',white],
    ['桃','もも水','#ffd4d5','#c02150','#9d1146'],['麦茶','むぎ','#eda33b','#952a21','#6a2822'],
    ['スープ','CORN','#f9ce29','#eb6226','#7d3321'],['茶房','濃い抹茶','#2b6850','#0a2819','#eff2a1'],
    ['生姜','HOT','#8e1b1e','#db8925',paper],['ZERO','COLA','#ad1822','#221925',white],
  ]
  for(const [i,[brand,sub,field,accent,fg]] of bottles.entries()){
    c.save();c.translate(i%4*192,Math.floor(i/4)*128);c.beginPath();c.rect(0,0,192,128);c.clip()
    box(0,0,192,128,field)
    const latin=[4,5,15].includes(i)
    for(let j=0;j<13;j++)box(0,6+j*9,192,2,white+'17')
    if([0,8,9].includes(i)){
      peak(93,26,1.6,white,accent)
      for(let j=0;j<5;j++)line(`M0 ${82+j*8}q52 ${j*3-29} 115 -12t101 -14`,i===9?field:mint,4)
      box(35,17,122,71,field+'ad')
    }else if([1,11,13].includes(i)){
      for(let j=0;j<19;j++){
        c.save();c.translate(rng()*192,rng()*128);c.rotate(2*rng()-1)
        path('M-30 8Q-16 -19 26 -8Q17 11 -30 8',j%3?accent+'82':paper+'79')
        line('M-28 8L19 -4',paper+'93');c.restore()
      }
      circle(96,52,50,field);circle(96,52,45,accent);circle(96,52,41,field)
    }else if([2,7,10,12].includes(i)){
      for(const [x,y] of [[20,24],[54,90],[171,68],[137,39]]){
        circle(x,y,32,accent);circle(x-5,y+4,26,field+'4d')
        c.save();c.translate(x,y);path('M2 -27Q3 -49 31 -46Q18 -24 2 -27','#578230')
        line('M-21 -3Q-21 -13 -12 -16',white+'cf',5);c.restore()
      }
      box(31,25,130,56,field+'d6')
    }else if(latin||i===6||i===14){
      for(let j=1;j<9;j++)line(`M0 ${125-j*10}L192 ${91-j*10}`,accent,6)
      c.save();c.translate(96,53);c.rotate(-.16)
      box(-100,-38,200,76,accent);box(-100,-31,200,62,field)
      box(-100,-32,200,3,bronze);box(-100,31,200,3,bronze)
      if(latin)label(brand,0,2,123,49,fg,2)
      c.restore()
    }else{
      for(let j=0;j<86;j++){
        const x=192*rng(),y=128*rng(),r=1+rng()*8
        circle(x,y,r,white);circle(x,y,r*.686,field)
      }
      c.save();c.translate(95,54);c.rotate(-.134);box(-115,-28,230,56,accent);c.restore()
    }
    if(!latin)label(brand,96,55,113,brand.length>2?41:brand.length===1?72:55,fg,i%3===0?1:0)
    box(33,91,126,29,i===9?black:accent)
    label(sub,96,107,101,18,i===4?bronze:white,1)
    if(i===1||i===13)box(133,53,17,36,ruby)
    if(i===6||i===4)label('KASANE',96,13,63,11,bronze,1)
    c.restore()
  }

  // Mineral water campaign on the cooler sides and the apron below the glass.
  for(const [x,y,w,h] of [[770,2,252,508],[2,518,458,221]]){
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x+w/2,y)
    const sky=c.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,'#083e74');sky.addColorStop(.42,'#2198bb');sky.addColorStop(.76,'#a8f1e2');sky.addColorStop(1,'#26889d')
    c.fillStyle=sky;c.fillRect(-w/2,0,w,h)
    const tall=h>w
    peak(tall?22:117,h*.48,3.07,'#eafeff','#38768f');peak(tall?121:-117,h*.597,2.31,'#cee6dc','#206a73')
    for(let j=0;j<6;j++)line(`M-239 ${h*.64+j*h*.067}q86 -28 198 -10t282 -4`,['#27607d','#3ea8c6','#88e1df','#ffffff'][j%4],17)
    for(let i=0;i<46;i++)circle(w*(rng()-.5),rng()*h,1+rng()*3,white+'8c')
    const x0=tall?0:-121
    drop(x0,tall?103:77,tall?47:34,white)
    drop(x0,tall?112:81,tall?35:25,'#318da9')
    label('雫',x0,tall?118:86,52,tall?54:41,white)
    label('S H I Z U K U',x0,tall?192:149,tall?205:155,tall?25:19,white,2)
    if(tall){
      box(-98,358,196,100,'#114664d1');label('山の天然水',0,393,173,31,white)
      label('かさねの恵み',0,435,132,18,mint)
    }else{
      label('かさね天然水',70,50,239,35,white)
      label('山から、ひとしずく。',70,94,203,21,white)
    }
    c.restore()
  }
  box(470,518,254,222,'#292b2e')
  frame(480,528,234,202,'#a5ada9',3)
  label('電子マネー',597,556,201,24,white,1)
  circle(567,621,41,'#38868b')
  label('IC',566,624,55,40,white,1)
  for(let i=0;i<3;i++)line(`M${611+i*13} ${605-i*10}q${15+i*11} ${15+i*10} 0 ${30+i*20}`,mint,6)
  label('ここにタッチ',597,699,198,22,mint,1)

  box(732,518,288,104,black);label('販売中',811,545,115,27,'#ff8334',1)
  label('おつり',805,592,95,19,white,1);label('10   50   100   500',932,594,151,17,white,1)
  label('0 円',963,545,71,29,'#ff6236',1)
  box(732,630,288,110,white);frame(737,635,278,100,ruby,4)
  label('故障・お問い合わせ',877,662,238,24,ruby,1)
  label('管理番号  KSN - 041',877,705,234,22,black,1)
  const captions=['取 出 口','おつり・返却口','千円札','硬貨投入口','空き容器']
  for(const [i,word] of captions.entries()){
    const x=2+i*204
    box(x,747,199,84,i===4?'#146949':black);label(word,x+100,774,184,31,white,1)
    label(['PUSH  /  OPEN','CHANGE','1,000 円','COINS','缶・ペットボトル'][i],x+100,811,165,19,i===4?mint:bronze,1)
  }
  for(let i=0;i<12;i++){
    const x=6+(i%6)*169,y=i<6?841:933
    const tag=i<6?'#0670d8':'#e63625'
    box(x,y,158,84,white);box(x,y,158,33,tag)
    label(i<6?'つめた〜い':'あたたか〜い',x+79,y+19,132,22,white,1)
    label(String(100+(i%6)*10),x+72,y+61,92,46,ink,1)
    label('円',x+134,y+68,21,24,ink,1)
  }
  return finish()
}
