import {press} from './press'
import {trades} from '../sim/market'

// Every row holds a fascia, a blade sign, two shelf strips, a crest and
// a paper poster. Leave ink past each cut to protect the lower mips.
export function mizunoArt(){
  const {c,label,path,line,circle,frame,box,finish}=press(275840)
  const bone='#fff5d4',black='#19242a',vermillion='#d44327'
  const stock=[
    ['#202c62',bone,'#e74e31','涼 風 湯','銭　湯','SUZUKAZE    •    SINCE  1954','手ぶらでどうぞ　サウナ・水風呂','大人　五百円','ゆ'],
    ['#087f99','#ffffff','#6afbe7','AQUA  コインランドリー','洗濯乾燥','WASH    /    DRY','ふとん丸洗い　 大型乾燥機あり','24 H  OPEN','泡'],
    [bone,'#143349',vermillion,'鮮魚　魚 政','魚　政','UOMASA   •   水野市場','刺身　・　活魚　・　干物','朝獲れ直送','鯛'],
    ['#243457','#ffebbf','#f19356','小麦のパン屋　紺青堂','焼きたて','KONJŌDŌ    •    BOULANGERIE','焼きたて食パン　毎朝七時から','自家製酵母','麦'],
    ['#0b493e','#fffce1','#d7ea53','六輪堂 サイクル','自転車','ROKURINDO    /    BICYCLES','修理 ・ 空気入れ ・ レンタル','峠を走ろう','輪'],
    ['#e9dac3','#18473e','#a46c33','浅 葱 写 真 館','写真館','A S A G I      P O R T R A I T S','記念写真　七五三　証明写真','当日仕上げ','寫'],
    ['#c53b20',bone,'#fdda59','葉月堂　文房具','文房具','H A Z U K I D O','万年筆　和紙　画材　印鑑','学生割引','文'],
    ['#231923','#ffe6b9','#ff4368','原音　レコード','原　音','G E N • O N      R E C O R D S','レコード買取　　試聴できます','J A Z Z   45','音'],
    ['#294833','#ffe6ab','#d78b32','なつめ茶舗','銘　茶','NATSUME    /    SINCE 1918','桂峠の新茶が届きました','煎茶・抹茶','茶'],
    ['#ffe542','#132d54','#d21c21','うすい電器','電器店','U S U I    •    ステレオとテレビ','修理承ります　　水野町本店','大特価市','電'],
    ['#111e29','#f5f3e1','#eb431c','山崎モータース','車　検','YAMAZAKI     MOTOR    SERVICE','整備 ・ 車検 ・ タイヤ交換','PIT   SERVICE','整'],
    ['#fffbed','#c53724','#ec8e0b','ひなたマート','ひなた','H I N A T A    M A R T','おにぎり　お弁当　お惣菜','24 時間営業','陽'],
    ['#e4c588','#342923','#a32722','湖 畔 書 房','古 書','K O H A N    B O O K S','文学 ・ 美術 ・ 旅行書 ・ 地図','古本買取','本'],
    ['#f5ffea','#00755c','#ef4474','西通り 薬局','薬　局','N I S H I    P H A R M A C Y','全国の処方箋を受け付けます','健康相談','薬'],
    ['#24415d','#fff3de','#ed4136','理容 かすみ','理　容','KASUMI     /     BARBER  SHOP','カット ・ シェービング ・ 洗髪','予約優先','髪'],
    ['#ca451b','#fff3ea','#ffd560','白嶺 山道具店','登山用品','S H I R A N E      O U T F I T T E R S','登山靴　ザック　テント　山の地図','白滝登山会','峰'],
  ]
  function glyph(i:number,x:number,y:number,size:number){
    const [b,f,a]=stock[i]
    c.save();c.translate(x,y);c.scale(size/80,size/80)
    c.lineJoin='round';c.lineCap='round'
    if(i===0){
      line('M-32 5Q-53 30 0 30T32 5M-28 9Q-25 22 0 22T28 9',f,4)
      for(let j=0;j<3;j++){line('M-17 9C-32-8-7-9-18-29C1-8-24-9-17 9',f,2.3);c.translate(17,0)}
    }else if(i===1){
      circle(0,0,36,f);circle(0,0,31,b)
      path('M-27 0C-5-19 4 14 28-4Q24 26 0 26Q-23 25-27 0',a)
      circle(-14,-14,6,f);circle(6,-21,3,a);circle(14,-11,4,f)
    }else if(i===2){
      path('M-39 2Q-20-34 17-15L22-7 38-24 34 4 38 21 20 10Q-12 31-39 2Z',f)
      circle(-24,-3,4,b);line('M-12-14Q-4 1-13 13M-1-9Q6-1-1 8M9-8Q16-1 9 7',b,3)
    }else if(i===3){
      line('M0 29L0-24',f,2.6)
      for(let j=0;j<4;j++){
        path('M0 11Q19 11 21-3Q4-3 0 11 M0 11Q-19 11-21-3Q-4-3 0 11',f)
        c.translate(0,-10)
      }
      path('M0 12Q-10 6 0-3Q10 6 0 12',a)
    }else if(i===4){
      for(const x of [-22,22]){circle(x,12,16,f);circle(x,12,12,b)}
      line('M-22 12L-8-11 14-11 0 12H-22M0 12L-13-19H-19M22 12L10-24H20',a,3.9)
    }else if(i===5){
      for(let j=0;j<6;j++){
        path('M-7-35Q4-39 22-29L-5-12-13-1Z',f);c.rotate(Math.PI/3)
      }
      circle(0,0,7,a)
    }else if(i===6){
      path('M0-37L24 11 17 23H-17L-24 11Z M-16 27H16V34H-16Z',f)
      line('M0-29V5',b,3);circle(0,5,5,b)
    }else if(i===7){
      circle(0,0,37,f);circle(0,0,34,b)
      for(let j=0;j<3;j++){
        line('M-25 6Q-16 29 9 24M25-6Q16-29-9-24',f,1.8)
        c.scale(.84,.84)
      }
      circle(0,0,20,a);circle(0,0,4,b)
    }else if(i===8){
      path('M0 29Q-30-1 18-33Q35-2 0 29 M-3 27Q-43 21-34-13Q-15-12-3 27 M7 29Q19 5 37 6Q36 29 7 29',f)
      line('M1 27L13-15 M-3 27L-25-2',b,2.4)
    }else if(i===9){
      frame(-32,-23,64,50,f,5);line('M-14-34L-2-21 20-34',f,3.7)
      path('M7-16L-16 5H-2L-11 21 13-4H-3Z',a)
    }else if(i===10){
      for(let j=0;j<3;j++){
        path('M-34 21L-9-20H5L-19 21Z',j===0?a:f)
        c.translate(16,0)
      }
    }else if(i===11){
      circle(0,1,22,a)
      for(let j=0;j<10;j++){
        line('M0-27 V-34',f,5);c.rotate(Math.PI*.2)
      }
      line('M-11 2Q0 17 11 2',b,3.6)
    }else if(i===12){
      path('M-35-18Q-11-23-2-11V28Q-16 17-35 19Z M2-12Q16-23 35-18V19Q15 16 2 28Z',f)
      line('M3-16Q7-26 22-32V-24Q12-23 3-16',a,2)
    }else if(i===13){
      path('M-11-34H11V-11H34V11H11V34H-11V11H-34V-11H-11Z',f)
      circle(0,0,7,a)
    }else if(i===14){
      for(let j=0;j<2;j++){
        line('M-9 10Q-17 6 15-30L0 0-13 21',f,3.5)
        circle(-16,21,10,f);circle(-16,21,6,b)
        c.scale(-1,1)
      }
    }else{
      circle(18,-16,12,a)
      path('M-40 25L-7-31 11 0 21-12 40 25Z',f)
      path('M-19 1L-7-21 1-1-8-6-12 4Z',b)
    }
    c.restore()
  }

for(const [i,[b,f,a,title,vertical,english,sale,hours,seal]] of stock.entries()){
    if(!trades[i])throw Error('Unregistered shopfront')
    const old=[0,2,3,5,8,12,14].includes(i)
    const face=old?0:1
    c.save();c.translate(i%2*512,Math.floor(i/2)*128)
    box(0,0,512,128,b)
    if([1,9,10,11,13].includes(i)){
      box(0,0,422,6,a);box(0,74,422,6,a)
      if(i===11){box(0,6,422,4,f);box(0,70,422,4,f)}
    }
    if(i===5||i===12)frame(6,5,410,70,f,2)
    glyph(i,50,40,61)
    if(old&&i!==14){
      label(title,229,33,260,37,f,face)
      label(english,230,61,213,10,a,2)
      frame(374,24,28,32,a,2)
      label(seal,388,42,23,23,a,0)
    }else{
      label(title,249,35,307,39,f,face)
      label(english,250,62,232,11,f,2)
    }
    box(0,82,256,46,f)
    label(sale,128,104,235,22,b,face)
    const warm=[0,1,3,4,6,7,8,10,14,15].includes(i)
    box(258,82,164,46,a)
    label(hours,340,104,153,24,warm?black:bone,1)
    box(424,0,46,128,b)
    if(old)frame(427,3,40,122,f,1.5)
    const kanji=[...vertical.replace(/\s/g,'')]
    const dy=119/kanji.length
    kanji.forEach((v,j)=>label(v,447,7+(j+.5)*dy,31,Math.min(34,dy*.913),f,face))
    glyph(i,492,20,35)
    box(472,42,40,86,old?bone:b)
    const dark=old?black:f
    const focus=['湯上り','洗浄','鮮魚','食パン','修理','記念','筆記','新譜','新茶','特売','整備','弁当','文学','処方','散髪','登山']
    label(focus[i],492,55,36,11,dark)
    frame(477,64,30,39,old?vermillion:a,2)
    label(seal,492,85,24,28,old?vermillion:a,0)
    label('水野町',492,115,31,9,dark)
    c.restore()
  }
  return finish()
}
