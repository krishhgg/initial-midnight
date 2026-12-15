import {TAU} from '../sim/math'
import {press} from './press'

// Handbills and printed paper used both on the shopping street and
// in the waiting room at the Tsubaki landing.
export function hamabeArt(){
  const {c,rng,ivory,navy,sea,ink,red,ochre,blue,box,circle,path,line,frame,label,finish}=press(427)
  box(0,0,256,384,'#203133');frame(10,11,236,362,ochre,2.1)
  label('本日のおすすめ',128,42,198,25,ivory)
  box(19,66,218,2,ochre)
  for(const [i,[name,price]] of [
    ['ざるそば','850'],['山菜そば','980'],['にしんそば','1,150'],['天ぷらそば','1,250'],['焼魚定食','1,300'],['抹茶アイス','480'],
  ].entries()){
    const y=94+39*i
    label(name,26,y,123,21,i===2?ochre:ivory,0,'left')
    label('¥'+price,228,y+1,72,21,i===2?ochre:ivory,2,'right')
    box(27,y+18,204,1,'#54706c')
  }
  label('手 打 ち　た き',128,340,175,24,ochre)
  c.save();c.translate(256,0)
  box(0,0,256,384,ivory)
  box(11,11,234,316,'#ebb981')
  circle(87,104,54,'#df4b2e')
  path('M11 156L44 139L59 139L88 112L115 134L136 128L180 166L229 153L245 175L245 199H11Z','#9e7362')
  path('M11 116L40 124L79 161L84 157L120 166L177 196H11Z',blue)
  path('M245 101L222 133L209 138L187 160L152 174L137 196H245Z',navy)
  box(11,194,234,133,sea)
  for(let i=0;i<77;i++)box(17+rng()*196,201+rng()*121,4+22*rng(),.8+rng()*2,i%5?blue:ochre)
  for(let i=0;i<9;i++){
    c.save();c.translate(20+26*i,203+8*Math.sin(i*.52));c.scale(.8+rng()*.26,.8+rng()*.46)
    box(-8,-17,21,21,navy)
    path('M-9 -16L2 -26L15 -16Z',ink)
    box(-6,-15,16,6,ochre);box(-3,-8,1,7,sea)
    for(let j=0;j<3;j++)box(-6+j*6,-14,3,4,red)
    c.restore()
  }
  path('M56 266L123 293L213 257L202 274L125 310L65 277Z',ivory)
  path('M87 273L98 241L158 233L178 272L125 292Z',ink)
  path('M96 250L123 254L161 243L167 254L122 269L92 262Z',ochre)
  line('M121 235V190 M104 205L142 201',ivory,3)
  line('M57 280L124 308L208 273',red,5)
  for(const [j,t] of [...'椿浦へ'].entries())label(t,200,45+j*43,44,41,navy)
  label('水 鏡 の 舟 屋',126,353,219,29,navy)
  c.restore()
  c.save();c.translate(512,0)
  box(0,0,256,384,'#193c46');frame(11,10,234,364,ivory,3)
  label('夏 の 夕 涼 み',128,43,203,27)
  for(const [x,y,r,m] of [[84,136,68,ochre],[183,156,51,'#e36245'],[141,221,42,ivory]] as const){
    c.save();c.translate(x,y)
    for(let i=0;i<31;i++){
      c.rotate(TAU/31)
      for(let j=2;j<12;j++)circle(0,r*j/12+rng()*3,j*.122+.46,m)
    }
    c.restore()
  }
  path('M14 264L40 244L69 261L121 266L188 254L239 227V280H14Z','#0c272e')
  for(let j=0;j<28;j++)box(20+j*7.7,269-rng()*6,4,5,j%4?ivory:red)
  label('椿浦  灯籠まつり',128,303,211,29)
  label('八月十六日　夜七時',128,345,194,21,ochre)
  c.restore()
  c.save();c.translate(768,0)
  box(0,0,256,384,'#f3e2b9');frame(8,8,240,368,red,5)
  box(16,15,224,81,red);label('朝   市',128,54,203,58)
  path('M47 212Q76 146 156 142L188 120L202 136L225 139Q204 192 149 210Q111 223 67 211L59 249L44 228L18 248Z',sea)
  circle(192,154,8,ivory);circle(193,154,4,ink)
  path('M153 149Q140 176 174 181Q128 180 153 149ZM126 169Q105 194 84 203L91 182Z',ivory)
  label('湖 の 幸 ・ 旬 の 菜',128,285,205,25,navy)
  label('毎週日曜  7時 ～ 10時',128,324,201,20,red,1)
  label('椿浦漁業協同組合',128,352,187,17,ink)
  c.restore()
  box(0,384,512,128,red)
  label('手打ち',100,447,153,48)
  circle(256,448,43,ivory);circle(256,448,40,red)
  line('M236 410L266 454M250 406L272 444',ivory,4)
  path('M222 444H290Q288 468 269 473L271 478H242L243 473Q226 469 222 444Z',ivory)
  label('そ ば',410,447,136,51)
  box(512,384,512,128,navy);frame(521,393,494,110,ivory)
  label('椿 浦　漁 業 協 同 組 合',768,446,465,46)
  box(0,512,512,256,ivory);frame(6,519,500,242,sea,4)
  box(10,522,494,54,sea);label('湖 上 遊 覧 船　発 着 時 刻',257,549,423,34)
  for(let row=0;row<3;row++)for(let x=0;x<5;x++){
    const i=x+row*5
    const u=x*95+67,v=605+43*row
    frame(u-48,v-20,96,41,navy,1.3)
    label((9+Math.floor(i/2))+':'+(i%2?'30':'00'),u,v,82,26,i===14?red:navy,1)
  }
  label('一周約 三十分　　大人 1,200円　　小人 600円',256,737,456,20,navy,1)
  box(512,512,512,256,'#c4cd93')
  path('M512 658L604 621L641 661L761 685L834 668L977 637L1024 651V768H512Z',blue)
  line('M512 626L605 608L639 641L758 669L876 638L995 621L1024 629',ivory,15)
  line('M683 651L687 589L739 576L847 599L868 638',ivory,10)
  line('M623 664Q697 748 842 733Q930 718 942 661',ochre,4)
  box(512,512,512,44,navy);label('舟 屋 散 策　 椿 浦 案 内 図',769,534,469,27)
  for(const [i,[x,y,name]] of ([[601,605,'酒蔵'],[703,648,'朝市'],[757,677,'現在地'],[859,641,'民宿'],[962,625,'茶畑'],[779,588,'神社']] as const).entries()){
    circle(x,y,9,i===2?red:navy);circle(x,y,4,ivory)
    label(name,x,y+(i===2?25:-21),70,19,i===2?ivory:navy,1)
  }
  for(const [i,name] of ['遊 覧 船　の り ば','漁 師 の 朝 市','椿 浦 神 社','切　符　売　場','湖 畔　駐 車 場','観 光 案 内 所','三 番 桟 橋','椿 浦 商 店 会'].entries()){
    const u=(i%2)*512,v=768+64*Math.floor(i/2)
    const shade=[navy,red,'#4f3224',blue,sea,navy,red,navy][i]
    box(u,v,512,64,shade)
    label(name,u+256,v+32,459,44,ivory,1)
  }
  return finish()
}
