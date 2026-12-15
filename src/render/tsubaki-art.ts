import {TAU} from '../sim/math'
import {press} from './press'

// The frame on the gate, bus stops, cast-iron street covers and noren
// share the village camellia. Letterforms are baked along with the art.
export function tsubakiArt(){
  const {c,ivory,navy,sea,ink,red,blue,box,circle,path,line,frame,label,finish}=press(181712)
  const copper='#b99561',coal='#282e2c',black='#171c1c',iron='#9c9786'
  function bloom(x:number,y:number,r:number,m:string,centre:string){
    c.save();c.translate(x,y);c.scale(r/100,r/100)
    for(let i=0;i<5;i++){
      path('M0 8Q-70 -13 -49 -68Q-42 -91 -18 -94L0 -88L16 -96Q48 -89 54 -62Q65 -21 0 8Z',m)
      c.rotate(TAU/5)
    }
    circle(0,0,40,centre);circle(0,0,34,m)
    for(let i=0;i<9;i++){
      c.rotate(TAU/9);box(-2,-25,4,17,centre);circle(0,-24,4,centre)
    }
    circle(0,0,8,centre)
    c.restore()
  }
  // Cloisonné cover. Bright ridges separate the darker enamel cells.
  box(0,0,512,512,coal)
  circle(256,256,250,'#717372')
  circle(256,256,241,black)
  circle(256,256,232,iron)
  circle(256,256,221,coal)
  c.save()
  c.beginPath();c.arc(256,256,214,0,TAU);c.clip()
  box(40,40,432,432,'#42616b')
  circle(347,158,57,iron);circle(347,158,50,'#a8663d')
  const mountain='M0 292L94 245L154 202L201 138L249 137L279 184L386 268L518 288V521H0Z'
  path(mountain,'#293738');line(mountain,iron,8)
  path('M147 210L201 138L249 137L302 209L266 192L270 219L240 186L223 231L214 175L196 198L194 174Z','#b6b4a3')
  path('M0 229L89 244L183 288L254 266L354 270L448 224L512 210V483H0Z','#354f3b')
  line('M0 229L89 244L183 288L254 266L354 270L448 224L512 210',iron,7)
  box(0,294,512,192,'#234450')
  for(let i=0;i<6;i++){
    const x=(i-1)*112
    for(let j=0;j<4;j++){
      const u=x+(j%2)*56,v=347+j*35
      for(let k=0;k<3;k++){
        c.beginPath()
        const r=51-12*k
        c.arc(u,v,r,Math.PI,TAU)
        c.strokeStyle=iron;c.lineWidth=5;c.stroke()
      }
    }
  }
  for(const [x,y,a] of [[143,292,-.33],[301,276,.148],[406,306,-.17]]){
    c.save();c.translate(x,y);c.rotate(a)
    path('M-55 0Q-47 -41 -19 -43L17 -8L65 -57L47 15Z','#31462c')
    line('M-55 0Q-47 -41 -19 -43L17 -8L65 -57L47 15',iron,5)
    bloom(0,0,36,iron,'#813d31');bloom(0,0,28,'#813d31',copper)
    c.restore()
  }
  c.restore()
  for(let j=0;j<36;j++){
    c.save();c.translate(256,256);c.rotate(j*TAU/36)
    box(-5,-240,10,8,'#5b5d59')
    c.restore()
  }
  box(154,364,204,57,coal)
  frame(154,364,204,57,iron,6)
  label('椿　浦',256,392,161,37,'#c7bfab',1)
  // Vertical cedar tablet.
  box(512,0,192,512,'#392721')
  frame(518,8,180,496,'#644331',12)
  frame(536,26,144,460,copper,4)
  bloom(608,66,27,copper,ink)
  for(const [i,t] of [...'椿浦神社'].entries()){
    label(t,611,149+i*86,101,84,black)
    label(t,608,146+i*86,101,84,'#d8b572')
  }
  bloom(608,452,24,copper,ink)
  // Printed route plate. The harbour bus connects the tea terraces to
  // the eastern town, with a few late services during the lantern festival.
  box(704,0,320,512,'#f8ecd0')
  frame(710,8,307,496,sea,4)
  box(716,14,295,78,sea)
  label('椿 浦　Tsubaki',864,55,267,39,ivory,1)
  label('水野駅・茶畑 方面',864,119,252,26,ink,1)
  line('M745 159H978',sea,7)
  for(const [i,t] of ['椿浦','滝口','佐用','水野'].entries()){
    const x=745+i*78
    circle(x,159,12,i?sea:red);circle(x,159,6,ivory)
    label(t,x,190,56,19,navy,1)
  }
  for(let i=0;i<13;i++){
    const v=215+i*20
    box(723,v,277,20,i%2?'#ded6c3':'#eee8db')
    label(String(i+7),749,v+10,44,18,blue,1)
    label(i===12?'12　35':i%3?'12　35　55':'05　28　45',876,v+10,181,17,ink,1)
  }
  label('椿浦交通　湖岸線  05',864,486,278,19,sea,1)
  const banners=[
    ['朝市',red,ivory],['遊覧船',sea,ivory],['新そば',ivory,ink],['地酒',navy,ivory],
    ['鮮魚',blue,ivory],['舟屋の宿','#803622',ivory],['手仕事',ivory,red],['奉納','#ad2b19',ivory],
  ]
  for(const [j,[name,bg,fg]] of banners.entries()){
    const x=j*128+64
    box(x-64,512,128,512,bg)
    frame(x-57,520,114,497,fg,3)
    bloom(x,582,37,fg,bg)
    const n=name.length
    for(let i=0;i<n;i++)label(name[i],x,636+(i+.5)*290/n,95,Math.min(110,308/n),fg)
    box(x-41,937,82,2,fg)
    label(j===7?'椿浦神社':'椿　浦',x,974,94,24,fg)
  }
  return finish()
}
