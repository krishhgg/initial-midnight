import {harumiSigns} from './harumi-art'
import {baySigns} from './bay-art'
import {pierSigns} from './park-art'
import {mizunoSigns} from "./mizuno-art"
import { instruments } from './instruments'
import tussock from './bakes/tussock_branch.webp'
import fronds from './bakes/fronds_branch.webp'
import panicle from './bakes/panicle_branch.webp'
import azalea from './bakes/azalea_branch.webp'
import bamboo from './bakes/bamboo_branch.webp'
import cedar from './bakes/cedar_branch.webp'
import sakura from './bakes/sakura_branch.webp'
import maple from './bakes/maple_branch.webp'
import ginkgo from './bakes/ginkgo_branch.webp'
import cedarNormal from './bakes/cedar_branch_normal.webp'
import mapleNormal from './bakes/maple_branch_normal.webp'
import ginkgoNormal from './bakes/ginkgo_branch_normal.webp'
import canopy from './bakes/trees.json'
const profiles=import.meta.glob<string>('./bakes/{cedar,maple,matsu,sakura}[0-9]{,_side}.webp',{eager:true,import:'default'})
import { random, TAU } from '../sim/math'
type Context=CanvasRenderingContext2D
function canvas(w:number,h=w){
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  return el.getContext('2d',{alpha:true})!
}
const gothic='"Hiragino Sans","Yu Gothic",sans-serif'
const brush='"Hiragino Mincho ProN","Yu Mincho",serif'
const bold='Impact,"Arial Black",sans-serif'

export function signs(){
  const c=canvas(2048,8192)
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const ink=(text:string,x:number,y:number,size:number,color:string,font=gothic,width=242)=>{
    c.fillStyle=color
    c.font='800 '+size+'px '+font
    c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y,width)
  }
  function start(i:number,bg?:string){
    c.setTransform(1,0,0,1,i%8*256,Math.floor(i/8)*128)
    if(bg)rect(0,0,256,128,bg)
  }
  const paper='#fff4d7',inkBlack='#1e2225',white='#f2f2ee',red='#d53526'
  for(let i=0;i<7;i++){
    start(i,'#eeeeda')
    c.strokeStyle='#436250';c.lineWidth=2;c.strokeRect(4,4,248,120)
    ink(['群馬 ５３','品川 ３３','練馬 ３３','栃木 ５５','横浜 ３３','湘南 ５０','静岡 ３０'][i],128,31,30,'#1f4332',gothic,152)
    ink('か',27,84,31,'#214532')
    ink(['３７-８６','６２-１８','３６-３２','７０-０４','０４-９１','１５-３９','５８-８０'][i],147,84,70,'#123627',bold,186)
  }
  baySigns(c,start,ink)
  harumiSigns(c)
  start(7,'#242b2b')
  ink('烏 峠 隧 道',128,52,80,'#f3d492',brush,211)
  ink('K A R A S U     T U N N E L',128,103,27,paper,gothic,162)
  const badges=['APEX  twin cam 16','TRUENO','RX-7','S K Y L I N E','GT-R','EVOLUTION IV','Silvia','ACURA','Supra']
  badges.forEach((b,i)=>{
    start(8+i)
    ink(b,128,66,90,'#171916',bold)
    ink(b,127,61,90,i===4?'#ee3f37':'#e4e0d7',bold)
  })
  for(const [i,name] of ['T O Y O T A','N I S S A N','MITSUBISHI','L A N C E R','S I L V I A','NSX','TRUENO','MAZDA','TWIN TURBO'].entries()){
    start(227+i)
    ink(name,129,69,104,'#161917',bold,241)
    ink(name,126,61,104,i===3||i===2?'#363535':'#dfded7',bold,241)
  }
  for(const [i,name] of ['K A S A N E','SPORT R','RADIAL'].entries()){
    start(236+i)
    ink(name,128,62,98,white,bold,247)
  }
  const names=[
    ['手打ちそば','木ノ下'],['温泉旅館','千代の湯'],['珈琲','アオイ'],['中華そば','本家 みずの'],['茶房','もみじ'],
    ['水野薬局','くすり'],['山口電器','ヤマグチ'],['精肉店','マルヤ'],['大衆酒場','日ノ出'],['生花店','山吹'],['モータース','カサネ'],
  ]
  const palette=['#1d3349','#9e1f1c','#165e50','#e7ae4d','#472f46','#0d6984','#bc3528','#efce52','#e83c21','#477550','#193a51']
  names.forEach(([sub,text],j)=>{
    const bg=palette[j],fg=j===7||j===3?inkBlack:paper
    start(17+j,bg)
    rect(7,8,242,3,fg);rect(7,117,242,3,fg)
    ink(sub,128,33,29,fg,gothic,124)
    ink(text,128,82,58,fg,j<5?brush:gothic,225)
    start(32+j,bg)
    c.save()
    c.scale(2.5,.5)
    for(const [i,ch] of [...sub].entries())ink(ch,51,255/sub.length*(i+.5),Math.min(60,227/sub.length),fg,gothic,83)
    c.restore()
  })
  start(30)
  rect(0,0,512,128,'#142132')
  rect(4,4,504,120,'#f9ead2')
  rect(8,8,496,112,'#142132')
  c.fillStyle='#ea4129'
  c.beginPath();c.arc(422,64,46,0,TAU);c.fill()
  c.save();c.transform(1,0,-.213,1,8,0)
  ink('KASANE',242,56,95,'#fffbeb',bold,399)
  c.restore()
  ink('重峠   自動車整備工場',210,105,21,'#ffbe66',gothic,268)
  start(62)
  rect(0,0,512,128,'#e9e4d2')
  rect(0,15,512,6,'#cc3024');rect(0,108,512,6,'#cc3024')
  ink('整 備 中',121,68,48,'#bc3222',gothic,199)
  ink('SERVICE   02',364,68,49,'#162734',bold,218)
  start(28,'#1e342d');ink('山 神 社',128,64,55,'#efc260',brush)
  start(29,'#172634');ink('重',128,38,47,'#f0b85c',brush);ink('峠',128,92,47,'#f0b85c',brush)
  for(let i=0;i<4;i++){
    start(43+i,[red,'#137f86','#314672','#d6b12b'][i])
    c.fillStyle='#fbbd39';c.beginPath();c.arc(75,41,33,0,TAU);c.fill()
    ink(['氷','夏','市','酒'][i],123,57,84,paper,brush)
    rect(13,91,230,25,paper);ink('水野町商店街',128,105,18,inkBlack)
  }
  start(47,red);ink('しずく',128,63,61,white)
  for(const [i,str] of ['感電注意','注意'].entries()){
    start(48+i,paper)
    for(let j=0;j<str.length;j++)ink(str[j],127,128/str.length*(j+.5),124/str.length,red)
  }
  for(let i=0;i<2;i++){
    start(50+i,'#fdf4d7')
    c.fillStyle=red;c.save()
    if(i){c.translate(256,0);c.scale(-1,1)}
    c.beginPath();c.moveTo(222,3);c.lineTo(111,3);c.lineTo(22,64);c.lineTo(111,125);c.lineTo(222,125);c.lineTo(135,64);c.closePath();c.fill()
    c.restore()
  }
  function diamond(){
    c.fillStyle='#fbb328';c.strokeStyle=inkBlack;c.lineWidth=5
    c.beginPath();c.moveTo(128,4);c.lineTo(249,64);c.lineTo(128,124);c.lineTo(7,64);c.closePath();c.fill();c.stroke()
    c.strokeStyle=inkBlack;c.lineJoin='round';c.lineWidth=11
  }
  for(const i of [52,55]){
    start(i);diamond()
    c.beginPath();c.moveTo(128,101)
    c.bezierCurveTo(i===52?12:233,68,i===52?225:20,60,128,31);c.stroke()
    ink(i===52?'↖':'↗',128,41,38,inkBlack)
  }
  start(53)
  c.beginPath();c.ellipse(128,64,123,59,0,0,TAU);c.fillStyle=white;c.fill()
  c.strokeStyle='#e03621';c.lineWidth=11;c.stroke()
  c.save();c.scale(1.88,1);ink('40',68,68,68,'#18334f',bold);c.restore()
  start(54);diamond();ink('落石',128,67,32,inkBlack)
  start(56,'#684631');ink('神社入口',128,64,48,paper)
  start(57,'#164e8a');ink('青湖',128,64,51,paper)
  const routes=[['水野市街','Mizuno','白滝','Shiro Falls'],['青湖','Lake Aoi','白滝','Shiro Falls'],['重峠','Kasane Pass','雲雀尾根','Hibari'],['市役所','City Hall','青湖','Lake Aoi']]
  for(const [i,[a,en,b,en2]] of routes.entries()){
    start(58+i,'#11519b');c.strokeStyle=white;c.lineWidth=3;c.strokeRect(4,4,248,120)
    ink(a,141,24,23,white,gothic,112);ink(en,141,44,13,white,gothic,121)
    ink(b,54,65,21,white,gothic,85);ink(en2,54,82,11,white,gothic,81)
    ink('↑',140,83,54,white);ink('←',110,80,41,white)
    c.beginPath();c.arc(217,76,18,0,TAU);c.stroke()
    ink(String([28,17,28,5][i]),217,77,19,white)
  }
  for(let i=0;i<2;i++){
    start(66+i,i?'#1a2831':'#ffd042')
    c.save()
    c.translate(128,64)
    c.rotate(-Math.PI*.5)
    c.scale(.25,2.27)
    ink(i?'FINISH':'KASANE',0,3,84,i?paper:'#14242e',bold,456)
    c.restore()
    for(let j=0;j<3;j++)rect(32,6+j*3,191,1.6,'#ef5629')
    rect(13,118,230,6,i?paper:'#14242e')
  }
  start(68,'#14242e')
  ink('FINISH',128,65,99,'#ffd042',bold,214)
  start(360,'#14242e')
  ink('START',128,64,94,'#ffd042',bold,203)
  start(361,'#14242e')
  ink('FINAL LAP',128,64,91,'#ffd042',bold,227)
  start(362,'#164d56')
  c.strokeStyle=paper;c.lineWidth=4;c.strokeRect(5,5,246,118)
  ink('雲 海 大 橋',128,47,46,paper,gothic,215)
  ink('UNKAI  BRIDGE',128,93,23,paper,bold,189)
  start(363,'#2a555e')
  ink('白 鷺 天 文 台',128,51,47,paper,gothic,218)
  ink('HAKURO OBSERVATORY',128,98,24,paper,bold,215)
  start(364,'#172f42')
  ink('HAKURO',129,64,87,paper,bold,211)
  start(365,'#0e303f')
  c.strokeStyle=paper;c.lineWidth=3;c.strokeRect(5,5,246,118)
  ink('白鷺天文台',128,38,43,paper,gothic,212)
  ink('OBSERVATORY',128,76,19,paper,bold,164)
  ink('▲   521 m',128,103,22,'#ffce70',bold,181)
  for(let i=0;i<3;i++){
    start(366+i,'#142830')
    ink(['速度計測','区間計測','ドリフト'][i],128,41,50,paper,gothic,223)
    ink(['SPEED   km/h','AVG   km/h','DRIFT   pts'][i],128,98,34,['#73ffcd','#98bcff','#ffcc3c'][i],bold,213)
  }
  for(let j=0;j<3;j++){
    start(69+j,'#f2f1e8')
    ink(['群馬 ４０','品川 ５０','練馬 ３００'][j],128,32,30,'#214638',gothic,181)
    ink(['１８-４７','０７-３９','６４-８１'][j],127,85,69,'#214638',bold,212)
  }
  // Four tiles per shopfront keep the lettering readable along the street.
  const storefronts=[
    ['くすり','水野薬局','処方せん受付','#1a645d','#f8fff4','＋'],
    ['家電','ヤマグチ電器','でんきの専門店','#205497','#f8fcf8','電'],
    ['創業昭和八年','マルヤ精肉店','国産和牛','#e9d48a','#601d16','肉'],
    ['炭火焼','酒場 日ノ出','生ビール','#a92423','#ffebaf','酒'],
    ['花と緑','山吹生花店','YAMABUKI','#eee7d7','#235832','花'],
    ['重峠','カサネモータース','整備・車検','#23354d','#f4f3eb','K'],
  ]
  storefronts.forEach(([sub,name,end,bg,fg,seal],i)=>{
    start(72+i*4)
    rect(0,0,1024,128,bg)
    rect(0,3,1024,4,fg);rect(0,121,1024,4,fg)
    c.fillStyle=fg;c.beginPath();c.ellipse(77,64,35,49,0,0,TAU);c.fill()
    ink(seal,77,68,69,bg,brush,57)
    ink(sub,203,64,48,fg,gothic,146)
    rect(292,21,2,86,fg)
    ink(name,555,66,81,fg,i===3?brush:gothic,433)
    rect(806,21,2,86,fg)
    ink(end,920,66,39,fg,gothic,162)
  })
  const blades=[
    ['酒','日ノ出酒場','#a82423','#fff2ca'],['湯','千代の湯','#12375c','#f3f2db'],
    ['麺','らーめん','#f3dc9a','#b62d19'],['花','山吹生花店','#efcfd0','#902742'],
    ['薬','水野薬局','#d9ede1','#176550'],['珈','喫茶アオイ','#063f42','#f8e2ae'],
    ['車','カサネ車検','#aa2148','#fff4dc'],['電','山口電器','#194482','#ffffff']
  ]
  blades.forEach(([seal,chars,bg,fg],i)=>{
    start(96+i)
    rect(0,0,256,512,bg)
    rect(8,4,240,504,fg);rect(15,8,226,496,bg)
    c.fillStyle=fg;c.beginPath();c.ellipse(128,71,85,46,0,0,TAU);c.fill()
    ink(seal,128,74,72,bg,brush,167)
    c.save()
    c.scale(1.94,1)
    for(let j=0;j<chars.length;j++)ink(chars[j],66,139+337*(j+.5)/chars.length,Math.min(77,301/chars.length),fg,i%3===0?brush:gothic,92)
    c.restore()
    rect(47,483,162,4,fg)
  })
  start(64);c.save();c.scale(1.5,1);ink('40',85,66,122,'#ffa722',bold,170);c.restore()
  start(65);ink('徐',128,32,58,white);ink('行',128,93,58,white)
  const freight=['HINODE','AOI','YUKI','NARUSE','SENKO','ISOBE']
  const cargoInk=['#f0e6cc','#f9fffd','#0c3551','#f7d890','#f0f7fb','#27374e']
  for(let i=0;i<6;i++){
    start(128+i)
    const fg=cargoInk[i]
    c.save();c.transform(1,0,-.087*i,1,4+5*i,0)
    ink(freight[i],128,61,72,fg,bold,206)
    c.restore()
    rect(18,98,223,5,fg);rect(18,19,113,4,fg)
    start(144+i)
    ink(['日ノ出運輸','青湖水運','雪運輸','鳴瀬商船','千光物産','磯辺倉庫'][i],128,47,55,fg)
    ink('J P    /    '+(37015+i*799)+'  4',128,96,22,fg,bold,176)
  }
  start(134,'#f5b72e')
  for(let i=-2;i<7;i++)path(c,[[64*i,128],[64*i+73,0],[64*i+104,0],[64*i+31,128]],'#1b2325')
  start(135,'#fef9de');rect(9,10,238,107,'#db3723');ink('立入禁止',129,65,54,white)
  start(136);rect(0,0,1024,128,'#133346');rect(8,6,1008,116,'#e7e7d9');rect(13,10,998,108,'#133346')
  ink('東埠頭',153,65,71,white,gothic,231)
  rect(312,22,4,84,'#edbd43')
  ink('A O I    D R I F T    Y A R D',648,61,65,white,bold,589)
  start(140);rect(0,0,1024,128,'#c5c9bd');rect(0,109,1024,16,'#51738b')
  ink('青 湖 港 運 株 式 会 社',493,58,76,'#182e45',gothic,851)
  start(150,'#14242e');ink('AOI  •  19',128,62,45,white,bold,215)
  start(151,'#d0ccbe');ink('東-04',128,66,64,'#1a2e3d')
  for(let i=0;i<4;i++){
    start(152+i,'#283944')
    ink('0'+(i+1),127,68,119,'#f4d179',bold,199)
  }
  start(156);ink('進入',128,65,89,white)
  start(157);ink('出口',128,65,89,white)
  start(158);ink('⇧',128,61,111,white)
  start(159);ink('徐 行',128,65,83,white)
  start(200,'#111e20')
  ink('特 急    水 野',128,46,59,'#ffa125',gothic)
  ink('LIMITED EXPRESS    MIZUNO',128,96,25,'#fba322',bold)
  start(201,'#ae1f28')
  ink('K O G A N E',128,56,48,'#ffe2a7',brush)
  ink('L I M I T E D    E X P R E S S',128,99,17,'#ffe2a7',bold)
  start(202,'#1f3040')
  ink('3',128,67,115,'#fff1db',bold)
  start(203,'#343639')
  ink('稲 穂 隧 道',128,51,69,'#e7dfb9',brush)
  ink('INAHO LINE',128,103,27,'#d7c596',bold)
  start(204,'#493125')
  ink('稲穂  直売所',128,47,62,'#ffefd1',brush)
  ink('I N A H O    F A R M',128,101,25,'#eea849',bold)
  start(205,'#e5d2a3')
  ink('柿',128,44,56,'#511f18',brush)
  ink('100円',128,96,38,'#b72f29',bold)
  start(206,'#982c16')
  ink('ゆ',128,65,116,'#ffebbd',brush)
  for(const [i,name] of ['松 風 館','湯ノ木荘','山 の 宿','旅館   千鳥'].entries()){
    start(207+i,'#322520')
    ink(name,128,64,92,'#efcf8c',brush)
  }
  for(const [i,name] of ['松風旅館','湯ノ木荘','黄金の湯','千鳥温泉'].entries()){
    Array.from(name).forEach((char,j)=>{
      start(211+4*i+j,i%2?'#272831':'#9c2216')
      ink(char,128,63,107,'#ffd283',brush)
    })
  }
  // Sora Motors, using lacquer-red fascia boards and green service signs.
  start(239,'#d32716')
  for(let j=0;j<3;j++){
    c.fillStyle=j===1?'#ffb92e':'#fffdf5'
    c.beginPath();c.moveTo(11,26+24*j);c.lineTo(63,26+24*j);c.lineTo(48,45+24*j);c.lineTo(17,45+24*j);c.fill()
  }
  ink('SORA',154,63,88,'#fffef7',bold,177)
  start(240)
  rect(0,0,256,384,'#eff0e8')
  for(const [j,b] of ['レギュラー','ハイオク','軽　油'].entries()){
    const hue=['#f43729','#ffc539','#35e594'][j],y=j*126
    rect(7,y+5,242,119,'#10161b')
    ink(b,128,y+31,31,hue)
    ink(['１６８','１７９','１４６'][j],123,y+84,59,hue,bold,205)
  }
  for(let j=0;j<4;j++){
    start(241+j,'#243239')
    rect(1,1,83,126,'#d22712')
    ink(String(j+1),42,61,98,white,bold,67)
    ink('セルフ',169,47,36,white,gothic,145)
    ink('SELF',169,89,27,'#ffa725',bold,144)
  }
  start(245,'#162026')
  rect(9,9,238,75,'#c0c9a5')
  ink('0.00   L',124,46,53,'#273123',bold,194)
  ink('給油・精算',125,105,26,'#efeee5')
  start(246,'#ffdc47')
  ink('火気厳禁',128,42,65,'#a12115')
  ink('安全確認',128,94,42,inkBlack)
  start(247,'#00816d')
  ink('２４時間営業',128,63,77,white)
  start(249)
  rect(0,0,1024,128,'#18323a')
  ink('SORA MART',228,63,109,white,bold,407)
  ink('空 商 店',568,63,71,'#f2c633',gothic,203)
  ink('珈琲   軽食   お土産',852,67,47,white,gothic,292)
  for(const [i,name] of ['現金・カード','タイヤ交換','車検整備'].entries()){
    start(253+i,i===1?'#af250d':'#273236')
    ink(name,128,62,88,white)
  }
  mizunoSigns(c)
  pierSigns(c)
  instruments(c)
  return c.canvas
}

const path=(c:Context,points:number[][],fill:string)=>{
  c.fillStyle=fill;c.beginPath()
  points.forEach(([x,y])=>c.lineTo(x,y))
  c.closePath();c.fill()
}
async function leaves(url:string){
  const img=new Image()
  img.src=url
  await img.decode()
  const c=canvas(512)
  c.imageSmoothingQuality='high'
  c.drawImage(img,0,0,512,512)
  return c.canvas
}
function petalCarpet(){
  const c=canvas(512),rng=random(883413)
  const colors=['#ff9fad','#ffcada','#fecccb','#ffc586','#ffdfa4']
  c.fillStyle='#000';c.fillRect(0,0,512,512)
  const petal=new Path2D('M0 4 Q-4 0 -1 -4 L0 -3 L1 -4 Q4 0 0 4')
  for(let j=0;j<6518;j++){
    const x=rng()*512,y=rng()*512
    const k=.643+rng()*.902
    const a=rng()*TAU,s=Math.sin(a),t=Math.cos(a)
    c.fillStyle=colors[Math.floor(rng()*colors.length)]
    const xs=x<9?[0,512]:x>503?[0,-512]:[0]
    const ys=y<9?[0,512]:y>503?[0,-512]:[0]
    for(const u of xs)for(const v of ys){
      c.setTransform(k*t,k*s,-k*s,k*t,x+u,y+v)
      c.fill(petal)
    }
  }
  return c.canvas
}
export async function foliage(){
  const trees=Object.keys(canopy).map(name=>leaves(profiles['./bakes/'+name+'.webp']))
  const sides=Object.keys(canopy).map(name=>leaves(profiles['./bakes/'+name+'_side.webp']))
  trees.splice(11,0,leaves(sakura))
  return Promise.all([leaves(cedar),leaves(maple),leaves(tussock),leaves(fronds),...trees,petalCarpet(),
    leaves(ginkgo),leaves(cedarNormal),leaves(mapleNormal),leaves(ginkgoNormal),...sides,leaves(panicle),leaves(azalea),leaves(bamboo)])
}

// A wrapped, four-channel material map. Octaves stop below the texel spacing.
