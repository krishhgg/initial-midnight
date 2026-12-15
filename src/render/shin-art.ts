// The fascia, projecting lightbox and illustrated price card all refer to
// the same tenant. Artwork is baked once so glyphs stay identical offline.
type Tenant=[string,string,string,string,string,string,string,string,string]
const traders:Tenant[]=[
  ['炭火焼　小春','KOHARU','やきとり','炭火串焼き','ねぎま  つくね','180','#b22713','#fff0bd','#27181a'],
  ['とんこつ 三日月','MIKAZUKI','らあめん','濃厚豚骨','味玉らあめん','980','#f4bf21','#18131a','#cb2821'],
  ['鮨　月　　波','TSUKINAMI','江戸前鮨','本日の握り','おまかせ 十貫','2,900','#172947','#efe1bb','#c1884a'],
  ['喫茶　朱音','COFFEE AKANE','喫　茶','深煎り珈琲','季節のケーキセット','780','#251833','#f4b696','#ee4244'],
  ['白　梅　庵','HAKUBAI','手打そば','新そば入荷','二八せいろ','810','#efe8cc','#142d2a','#b42720'],
  ['餃子の文太','BUNTA GYOZA','焼餃子','羽根つき','自家製焼餃子　六個','420','#cb332c','#fffdf0','#24282b'],
  ['たこ焼　浜や','HAMA-YA','たこ焼','あつあつ','かつおと青のり','560','#2d1843','#ffba22','#f25530'],
  ['甘味処　なでしこ','NADESHIKO','甘味処','和の味','抹茶白玉あんみつ','750','#eaaab9','#611033','#f9efe5'],
  ['水色レコード','MIZUIRO','レコード','新譜入荷','下取り 買い取り','12:00','#0562aa','#fcf2db','#61fcd4'],
  ['プラズマ電器','PLASMA','電器店','週末特価','新型ミニコンポ','29,800','#feee37','#ce1722','#243679'],
  ['歌の広場　星空','HOSHIZORA','カラオケ','歌い放題','朝までフリータイム','1,500','#4c1756','#ff85ca','#5df5fc'],
  ['アトラス　ゲーム','ATLAS','ゲーム','新 入 荷','対戦 アーケード','100','#19243b','#66ffdb','#f44381'],
  ['宝石　澪','MIO JEWELS','宝石店','真珠展','一粒の海','10:30','#142132','#ebcc88','#e0f8ff'],
  ['靴 の お お と り','OTORI','靴専門店','新作入荷','革靴のお手入れ','2,400','#f5eed1','#0a366e','#de3c21'],
  ['さつき眼鏡','SATSUKI','メガネ','検眼無料','薄型レンズつき','8,800','#f9f9ea','#9c222d','#1f303e'],
  ['文具の正木','MASAKI','文房具','春の新色','万年筆とインク','1,200','#1a4d40','#f2ffbb','#f99331'],
  ['南　港　郵　便　局','NANKO POST','郵便局','小包受付','切手 はがき 貯金','9:00','#df501c','#fffce1','#762223'],
  ['２４　　ニコマート','NIKO MART','二十四時','毎日お得','炭火焼おにぎり','130','#087663','#f9fff3','#ff8c11'],
  ['美容室　スズラン','SUZURAN','美容室','予約受付中','カット ＋ シャンプー','3,500','#302836','#eecdc5','#ff5073'],
  ['桜　ロッジ','SAKURA LODGE','ホテル','空室あり','朝食つき','7,500','#791543','#ffd4a7','#ff705c'],
  ['金 丸 自 動 車','KANEMARU','自動車','整備受付','タイヤ交換 一本','1,200','#193571','#ffffff','#e54c2e'],
  ['夕凪クリーニング','YUNAGI','白 洋 舎','当日仕上げ','ワイシャツ 一枚','230','#cee6ef','#043983','#e93d67'],
  ['みどり不動産','MIDORI','賃貸物件','物件情報','駅から徒歩 三分','63,000','#13498a','#ffee2d','#f7feee'],
  ['木の実菓子店','KONOMI','洋菓子','季節限定','いちごのタルト','620','#692525','#ffefd1','#eea249']
]
const avenues=[
  ['仲 見 世 通 り','NAKAMISE'],['すずらん通り','SUZURAN'],['北　埠　頭','NORTH PIER'],['星 野 通 り','HOSHINO'],
  ['すみれ横丁','SUMIRE YOKOCHO'],['あ か ね 通 り','AKANE'],['いちょう通り','GINKGO'],['新　町','SHINMACHI']
]
const jp='"Hiragino Sans","Yu Gothic",sans-serif'
const mincho='"Hiragino Mincho ProN","Yu Mincho",serif'
const latin='"Helvetica Neue",Arial,sans-serif'
const fat='"Arial Black","Avenir Next",sans-serif'
export function arcadeArt(){
  const sheets=Array.from({length:4},()=>{
    const c=document.createElement('canvas')
    c.width=c.height=1024
    return c
  })
  let ctx=sheets[0].getContext('2d')!
  function box(x:number,y:number,w:number,h:number,col:string){
    ctx.fillStyle=col;ctx.fillRect(x,y,w,h)
  }
  function circle(x:number,y:number,r:number,c:string){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
  }
  function text(value:string,x:number,y:number,f:number,w:number,c:string,font=jp,weight=800){
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillStyle=c;ctx.font=weight+' '+f+'px '+font;ctx.fillText(value,x,y,w)
  }
  function line(color:string,w:number,...coords:number[]){
    ctx.lineWidth=w;ctx.strokeStyle=color;ctx.beginPath()
    ctx.moveTo(coords[0],coords[1])
    for(let i=2;i<coords.length;i+=2)ctx.lineTo(coords[i],coords[i+1])
    ctx.stroke()
  }
  function polygon(c:string,...coords:number[]){
    ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(coords[0],coords[1])
    for(let i=2;i<coords.length;i+=2)ctx.lineTo(coords[i],coords[i+1])
    ctx.closePath();ctx.fill()
  }
  function set(index:number,x:number,y:number,w:number,h:number,c:string){
    ctx.restore()
    ctx=sheets[index].getContext('2d')!
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
    ctx.lineCap='round';ctx.lineJoin='round'
    box(0,0,w,h,c)
  }
  function seal(i:number,x:number,y:number,r:number){
    const [name,,,,,,bg,fg,a]=traders[i]
    ctx.save();ctx.translate(x,y);ctx.scale(r/50,r/50)
    circle(0,0,48,fg);circle(0,0,44,bg)
    switch(i){
      case 0:case 5:
        for(const u of [-1,1]){
          ctx.save();ctx.rotate(.436*u)
          line(fg,4,u*12,-28,u*12,36)
          for(let j=0;j<3;j++){
            circle(u*12,j*17-22,9,fg);circle(u*12+3,j*17-24,3,a)
          }
          ctx.restore()
        }
        break
      case 1:case 3:case 4:case 23:
        ctx.beginPath();ctx.arc(0,3,32,0,Math.PI);ctx.fillStyle=fg;ctx.fill()
        for(let j=-1;j<2;j++){
          ctx.beginPath();ctx.moveTo(j*14,-5);ctx.bezierCurveTo(11+j*14,-14,j*14-12,-19,j*14+2,-32)
          ctx.strokeStyle=fg;ctx.lineWidth=5;ctx.stroke()
        }
        line(a,4,-23,14,23,14)
        break
      case 2:
        polygon(fg,-32,-20,-32,20,-11,6,14,16,29,9,36,0,28,-12,7,-17,-13,-6)
        circle(19,-4,5,bg)
        line(a,4,-6,-3,6,4)
        break
      case 6:
        circle(0,-9,24,a);circle(0,-9,18,fg)
        for(const x of [-7,7])circle(x,-10,4,bg)
        for(let j=-2;j<3;j++)line(fg,5,j*7,4,j*12,19,j*14,14)
        circle(0,2,5,a);break
      case 8:case 20:
        circle(0,0,37,fg);circle(0,0,32,bg)
        for(const h of [0,1,2,3,4,5]){
          ctx.rotate(Math.PI/3)
          if(i===8)line(fg,3,0,14,0,h%2===0?32:25)
          else polygon(fg,-3,-7,-6,-31,5,-31,3,-7)
        }
        circle(0,0,11,a);circle(0,0,4,bg);break
      case 9:
        polygon(fg,1,-37,-26,6,-6,6,-13,37,24,-7,7,-7,19,-37)
        break
      case 10:case 11:
        for(const t of [-1,1]){
          circle(t*14,16,9,fg)
          line(fg,6,t*14+6,16,t*14+6,-21,20,-26)
        }
        break
      case 12:
        polygon(fg,-33,-7,-21,-22,21,-22,33,-7,0,34)
        line(bg,3,-30,-7,30,-7);line(a,3,-13,-22,-20,-7,0,31,20,-7,9,-22)
        break
      case 14:
        for(const u of [-1,1]){circle(19*u,0,16,fg);circle(19*u,0,11,bg)}
        line(fg,4,-6,-1,0,-6,6,-1);break
      case 7:case 18:case 19:
        for(let j=0;j<5;j++){
          ctx.rotate(Math.PI*.4);ctx.fillStyle=fg;ctx.beginPath();ctx.ellipse(0,21,9,16,0,0,Math.PI*2);ctx.fill()
        }
        circle(0,0,8,a);break
      default:
        text(i===16?'〒':i===17?'24':name[0],0,4,i===17?41:52,64,fg,i===17?fat:jp,900)
    }
    ctx.restore()
  }
  for(const [i,[name,en,blade,ad,item,price,bg,fg,accent]] of traders.entries()){
    const classic=i<8||i===12||i===19||i===23
    const font=classic?mincho:jp
    set(0,(i%2)*512,Math.floor(i/2)*80,512,80,bg)
    const lining=i===16||i===17||i===20
    if(lining){
      for(const y of [6,70])box(0,y,512,4,accent)
      box(16,76,480,4,fg)
    }else if(i%4===1||i%4===0){
      for(let j=-1;j<11;j++)polygon(accent,514-j*8,28,514-j*8+5,28,502-j*8+5,59,502-j*8,59)
    }
    seal(i,44,40,33)
    text(name,239,43,51,295,fg,font,900)
    if(i%4===0||i%4===1)box(393,28,113,31,bg)
    text(en,449,39,20,105,fg,classic?latin:fat,800)
    box(402,57,95,2,accent)
    set(1,i%8*128,Math.floor(i/8)*336,128,336,bg)
    if(i%3===0){
      box(4,4,120,328,accent)
      box(8,8,112,320,bg)
    }else{
      for(const x of [6,119])box(x,0,3,336,accent)
    }
    if(i%4===2){
      ctx.fillStyle='#ffffff12'
      for(let j=-2;j<11;j++)polygon('#ffffff13',0,j*39,0,j*39+14,128,j*39+46,128,j*39+32)
    }
    seal(i,64,52,39)
    const chars=[...blade].filter(c=>c!==' '&&c!=='　')
    for(const [k,c] of chars.entries()){
      ctx.save()
      ctx.translate(64,103+191*(k+.5)/chars.length)
      if(c==='ー')ctx.rotate(Math.PI*.5)
      text(c,0,0,Math.min(79,174/chars.length),89,fg,font,900)
      ctx.restore()
    }
    box(18,299,92,22,fg)
    text(en,64,311,14,88,bg,fat)
    set(2,(i%6)*170,Math.floor(i/6)*224,170,224,bg)
    box(5,5,160,214,fg);box(7,7,156,210,bg)
    text(ad,85,31,26,144,fg,font,900)
    box(50,51,70,3,accent)
    seal(i,85,95,37)
    text(item,85,151,18,142,fg,font,700)
    const amount=price.includes(':')?'OPEN '+price:'¥ '+price
    box(13,171,144,36,fg);text(amount,85,191,27,130,bg,fat)
  }
  for(const [i,[kanji,en]] of avenues.entries()){
    const c=['#612213','#215854','#172033','#243455','#751346','#b42c23','#50461c','#202652'][i]
    set(2,(i%4)*256,896+Math.floor(i/4)*64,256,64,'#fffae3')
    for(const s of [-1,1])for(let k=0;k<3;k++){
      const x=128+s*(123-6*k)
      line(k===0?c:k===1?'#f26929':'#e99d24',4,x,9,x-s*8,32,x,55)
    }
    text(kanji,128,25,31,191,c,jp,900)
    text(en,128,49,16,183,c,latin,800)
  }

// Eight large-format prints, including the ferry timetable, a hill climb
  // poster and the illustrated autumn travel campaign.
  const midnight='#0d1b36',cream='#fcf0dd'
  for(let i=0;i<8;i++){
    const background=['#f2debd','#dc371d','#1638a5','#120e27','#e3c2a1','#3bcad0','#504673','#231814'][i]
    set(3,i%4*256,Math.floor(i/4)*512,256,512,background)
    if(i===0){
      const c='#254764'
      circle(166,188,74,'#e2553a')
      polygon(c,-4,319,31,290,88,222,116,219,201,292,258,314,258,525,-4,525)
      polygon(cream,53,263,88,222,116,219,158,256,123,242,134,264,101,239,75,261,80,239)
      for(const v of [21,27,49,135,151,210,224,255]){
        for(let j=0;j<4;j++)polygon(midnight,v-21-j*4,306+j*26,v,221+j*26+13*Math.sin(v),v+21+j*4,306+j*26)
      }
      text('秋、山へ。',132,57,46,220,midnight,mincho)
      text('朝 日 高 原',128,439,44,193,cream,mincho)
      text('ASAHI HIGHLANDS',128,477,17,191,cream,latin)
    }else if(i===1){
      for(let k=0;k<11;k++)box(-2,k*18+194,240-k*16,4,'#ffb928')
      ctx.save();ctx.translate(176,216);ctx.rotate(-.176)
      circle(0,0,119,'#120e22')
      for(let j=0;j<24;j++){circle(0,0,115-3*j,j%2===0?'#362237':'#161423')}
      circle(0,0,45,'#f2c147');circle(0,0,33,'#eb492a');circle(0,0,6,cream)
      ctx.restore()
      text('JAZZ',128,63,88,210,cream,fat)
      text('★  金曜の夜  ★',100,367,23,180,cream)
      text('UMEKITA',128,414,49,216,cream,fat)
      text('VINYL  •  LIVE',128,463,25,214,cream,fat)
    }else if(i===2){
      for(let j=0;j<10;j++)line('#307fff',4+1.12*j,-40,186+j*23,305,53+j*23)
      polygon(cream,21,260,51,249,97,206,157,201,204,233,230,233,232,277,212,292,28,292)
      polygon(midnight,68,248,100,212,123,212,121,247)
      polygon(midnight,132,212,156,210,193,238,130,246)
      line('#f84427',11,20,269,231,253);box(201,211,32,9,cream);box(215,215,7,31,cream)
      for(const u of [69,190]){
        circle(u,284,26,midnight);circle(u,284,16,'#ffca51')
        circle(u,284,12,midnight)
        for(let k=0;k<5;k++){
          line('#ffca51',3,u,284,u+13*Math.cos(k*1.257),284+13*Math.sin(k*1.257))
        }
      }
      text('走り屋',128,67,68,219,cream)
      text('ナイトグランプリ',128,129,32,216,'#ffcc2a')
      text('NANKO',128,374,66,214,cream,fat)
      text('S P R I N T',128,425,38,211,cream,fat)
      text('南港　市街地コース',128,475,23,213,'#ffcc2a')
    }else if(i===3){
      for(let j=0;j<11;j++){
        circle(128,239,151-j*12,j%2===0?'#331b54':'#69369b')
      }
      ctx.save();ctx.translate(120,221);ctx.rotate(-.289)
      const green='#25e4d8'
      polygon(green,-17,-108,17,-108,20,-38,39,-22,40,101,30,112,-30,112,-40,101,-39,-22,-20,-38)
      box(-21,-115,42,11,cream);box(-39,16,78,61,midnight)
      text('澄',0,51,45,70,cream,mincho)
      line('#ffffff8a',7,-20,-19,-27,-11,-27,2)
      ctx.restore()
      for(let k=0;k<34;k++)circle((61*k+58)%252,125+(k*97)%238,1.83+k%6,'#e3fffd6e')
      text('透明な夏。',136,61,52,231,cream,mincho)
      text('SUMI',128,409,73,200,'#69fff5',fat)
      text('天然炭酸水',128,466,32,174,cream)
    }else if(i===4){
      for(let j=0;j<14;j++){
        ctx.save();ctx.translate(128,240);ctx.rotate(j*.449)
        polygon('#f9cc72',0,0,500,-40,500,38);ctx.restore()
      }
      const bowl='#841b24'
      ctx.beginPath();ctx.arc(128,246,108,0,Math.PI)
      ctx.fillStyle=bowl;ctx.fill()
      ctx.beginPath();ctx.ellipse(128,246,108,39,0,0,6.283);ctx.fillStyle=cream;ctx.fill()
      ctx.beginPath();ctx.ellipse(128,245,101,33,0,0,6.283);ctx.fillStyle='#b15826';ctx.fill()
      for(let j=0;j<19;j++){
        const u=93+(j*6.4)%63
        line('#fdd593',3,u,114+j%4,u-4,154,u+8,183,u,216,u-5,242,102+58*Math.sin(j),253)
      }
      for(const v of [107,124])line(midnight,5,94,v+10,238,v-28)
      for(const x of [165,188]){circle(x,242,16,cream);circle(x,242,10,'#ffa127')}
      text('麺',128,311,37,67,cream,mincho)
      text('深夜食堂',128,50,51,207,bowl,mincho)
      text('本日開店',128,417,52,210,bowl,jp)
      text('営業時間  夕方六時より',128,466,22,212,midnight)
    }else if(i===5){
      const blue='#07427f'
      for(let j=0;j<6;j++)polygon(cream,-15,311+26*j,121,284+26*j,274,309+26*j,115,290+26*j)
      circle(70,173,47,'#ffeea1')
      box(119,153,47,49,blue);box(119,162,47,7,'#ef523b')
      box(60,194,158,61,cream);box(80,178,66,17,cream)
      for(let k=0;k<10;k++)box(66+15*k,202,9,13,blue)
      polygon(blue,3,218,89,234,243,221,213,282,67,282)
      line('#d04b27',7,70,273,214,273)
      text('船の旅',124,47,56,219,cream,mincho)
      text('青湖クルーズ',128,94,27,181,blue,mincho)
      box(0,368,256,144,blue);text('海上バス',128,416,42,222,cream)
      text('NANKO  FERRY',128,466,26,216,cream,latin)
    }else if(i===6){
      for(let j=0;j<28;j++){
        const x=(j*149+71)%242,y=j*81%340+6
        line('#da8b9b',2,x-4,y,x+4,y);line('#fec996',3,x,y-4,x,y+4)
      }
      for(let j=0;j<3;j++){
        ctx.save();ctx.translate(118+j*42,116-j*19);ctx.rotate(.32+j*.58)
        for(let k=0;k<14;k++){
          ctx.rotate(.449)
          ctx.fillStyle=j%2===0?'#f9b7c0':'#ee5865';ctx.beginPath()
          ctx.ellipse(15,0,15,4,0,0,6.283);ctx.fill()
        }
        circle(0,0,11,'#ffd55c');ctx.restore()
      }
      const orange='#ec675a'
      for(let j=0;j<6;j++)box(0,210+j*25,256,25,['#8a699a','#ba7ba7','#df83a5','#ef9097','#f8b08c','#ffe2aa'][j])
      circle(78,297,29,cream)
      for(let i=0;i<18;i++){
        const h=17+((i*29)%64);box(i*16,360-h,17,h,midnight)
        for(let j=0;j<h-14;j+=11)box(i*16+3,370-h+j,4,6,j%3===0?orange:'#988a81')
      }
      box(0,356,256,156,midnight)
      text('港の花火',128,409,52,221,cream,mincho)
      text('SUMMER   FESTIVAL',128,460,18,209,'#feaa72',fat)
    }else{
      circle(128,206,113,'#9e3426')
      polygon(cream,38,182,39,105,99,144,164,136,217,102,214,215)
      circle(127,217,88,cream)
      polygon('#c58346',45,112,83,140,53,181)
      circle(154,173,38,'#272633')
      for(const s of [-1,1]){
        const x=128+s*32
        line('#47362a',7,x-12,221,x,212,x+14,220)
        for(const k of [-1,1])line('#47362a',3,128+s*47,244,128+s*99,244+k*11)
      }
      polygon('#c55337',118,235,138,235,127,247)
      text('福',128,295,45,76,midnight,mincho)
      text('招き猫市',128,50,46,218,cream,mincho)
      text('幸運を',128,379,54,210,'#e79f4b',mincho)
      text('あなたに',128,438,48,209,cream,mincho)
      text('すみれ横丁',128,485,20,152,cream)
    }
  }
  ctx.restore()
  return sheets
}
