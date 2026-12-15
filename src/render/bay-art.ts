type Paint=(text:string,x:number,y:number,size:number,color:string,font?:string,width?:number)=>void
export function baySigns(c:CanvasRenderingContext2D,tile:(n:number,bg?:string)=>void,ink:Paint){
 const white='#f3faed',green='#0c634f',type='"Arial Narrow","Helvetica Neue",sans-serif'
 tile(396,'#231820')
 c.fillStyle='#231820';c.fillRect(0,0,512,128)
 ink('ひ か り タ ワ ー',256,43,54,'#ffa660',undefined,472)
 ink('H I K A R I   •   O B S E R V A T O R Y',256,96,25,white,type,406)
 tile(496,'#071718')
 ink('南 港 み な と',128,61,47,'#ffbd24',undefined,222)
 tile(497,'#f4f6f7')
 ink('NAGI',128,61,68,'#065677',type)
 for(const [i,[jp,en]] of [['晴海ふ頭','HARUMI PIER'],['みなと','MINATO'],['海浜公園','SEASIDE PARK'],['梅 北','UMEKITA']].entries()){
   tile(498+i,'#f8faf2')
   c.fillStyle='#047478';c.fillRect(0,76,256,52)
   c.beginPath();c.arc(36,38,28,0,2*Math.PI);c.fill()
   ink('0'+(i+1),36,38,31,white,type,41)
   ink(jp,156,38,45,'#022635',undefined,164)
   ink(en,128,104,27,white,type,212)
 }
 tile(502,'#fff8e8')
 ink('紅 葉 丸',128,62,89,'#0b303b',undefined,201)
 const firms=[
   ['リバータワー','RIVER TOWER','#0b2530','#57d4ff'],['富士海運','FUJI MARINE','#f7ebd4','#184775'],
   ['青葉ホテル','HOTEL AOBA','#232531','#dab474'],['東都証券','TOHTO FINANCE','#0b263f','#f8ac4b'],
   ['アサノ不動産','ASANO','#e3f3fb','#1c5973'],['光の丘','HIKARI HILLS','#2d4648','#f7fcff'],
   ['北浜放送','KITAHAMA','#173658','#86ddfd'],['みなと銀行','MINATO BANK','#451528','#ffbfc2'],
   ['南港中央ビル','NANKO CENTER','#2b2b29','#d7c49d'],['都市開発','HARUMI PLAZA','#272323','#ffc87d'],
   ['キリン草','KIRINSOU','#571126','#fff0ed'],['楓商事','KAEDE TRADE','#f4f1ec','#882a2a'],
 ]
 for(const [i,[kanji,name,bg,fg]] of firms.entries()){
   tile(i+384,bg)
   c.save()
   c.translate(40,61)
   c.fillStyle=fg
   for(let j=0;j<3+i%6;j++){
     c.rotate(Math.PI*2/(3+i%6))
     c.beginPath();c.moveTo(0,1);c.lineTo(11,12);c.lineTo(0,32);c.lineTo(-4,16);c.closePath();c.fill()
   }
   c.restore()
   ink(kanji,160,48,39,fg,undefined,168)
   ink(name,160,87,22,fg,type,157)
 }
 const panel=(id:number,bg:string)=>{
   tile(id,bg)
   c.strokeStyle=white;c.lineWidth=2.5;c.beginPath();c.roundRect(5,5,246,118,7);c.stroke()
 }
 for(const [i,[jp,en]] of [['潮 騒 大 橋','SHIOSAI  BRIDGE'],['み な と ト ン ネ ル','MINATO  TUNNEL']].entries()){
   panel(369+i,'#144052')
   ink(jp,128,48,43,white)
   ink(en,128,92,23,white,type,196)
 }
 for(const [i,[jp,en,number,arrow,lower]] of [
    ['湾岸線','Bayshore','B4','↑','本線  THROUGH'],
    ['東 埠 頭','East Docks','12','↗','出口  EXIT  400m'],
    ['南 港','Nanko','11','↖','出口  EXIT  200m'],
    ['みなと','Minato','B4','↑','トンネル   390m'],
    ['霧 峠','Kiri Pass','14','↗','出口  EXIT  500m'],
    ['青 湖','Lake Aoi','B4','↑','水野   Mizuno'],
    ['晴 海','Harumi','B4','↑','湾岸線  BAYSHORE'],
    ['紅 葉 谷','Momiji','14','↖','出口  EXIT  300m'],
    ['潮 騒 橋','Shiosai','B4','↑','横風注意   WIND'],
    ['南 港','Nanko','11','↗','出口  EXIT  300m'],
 ].entries()){
   panel(i+371,green)
   c.fillStyle=white;c.beginPath();c.roundRect(14,17,47,45,number==='B4'?12:3);c.fill()
   ink(number,37.5,42,31,green,type,40)
   ink(jp,134,36,41,white,undefined,128)
   ink(en,134,69,20,white,type,131)
   ink(arrow,223,53,49,white,undefined,45)
   c.fillStyle=white;c.fillRect(11,85,234,2)
   ink(lower,128,105,21,white,undefined,219)
 }
 panel(381,'#075649');ink('非 常 口',128,44,42,white);ink('←  EXIT   150m',128,88,29,white,type)
 tile(382,'#181f22');ink('速度注意',128,41,47,'#ffb342');ink('REDUCE  SPEED',128,89,24,'#ffc86d',type)
 tile(383,'#251f1e');ink('横風注意',128,41,47,'#ff9f21');ink('CROSSWIND',128,89,27,'#ffbe55',type)
}
