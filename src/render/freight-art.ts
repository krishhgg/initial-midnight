// Paint at 256 by 128 per plate. The freight sheds and the cars crossing
// the wharf share the same local typefaces and harbour registration district.
export function freightArt(){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=1024
  const c=sheet.getContext('2d')!
  const white='#f5f5ec',sea='#094639',red='#bd262c',navy='#102e4a'
  function fill(x:number,y:number,w:number,h:number,col:string){
    c.fillStyle=col;c.fillRect(x,y,w,h)
  }
  function base(i:number,col:string){
    c.setTransform(1,0,0,1,i%4*256,Math.floor(i/4)*128)
    fill(0,0,256,128,col)
  }
  function text(s:string,x:number,y:number,w:number,h:number,col:string,weight=800){
    c.fillStyle=col;c.textBaseline='middle';c.textAlign='center'
    c.font=weight+' '+h+'px "Helvetica Neue","Hiragino Sans","Yu Gothic",sans-serif'
    c.fillText(s,x,y,w)
  }
  for(const [i,reg] of ['８０-２９','２５-０４','・・３８','６２-１４','３２-７６','１５-０３','４１-５３'].entries()){
    const ink=i===2?white:i<2?'#111b1b':sea
    base(i,i===2?sea:i<2?'#f5bb2a':white)
    c.strokeStyle=ink;c.lineWidth=2;c.beginPath();c.roundRect(5,5,246,118,7);c.stroke()
    text(['横浜 ４８０','群馬 ４０','品川 ５００','相模 ５５','練馬 ３３０','横浜 ５０１','湘南 ３４１'][i],128,30,159,29,ink,700)
    text('なとあむりれつ'[i],27,84,26,28,ink,700)
    text(reg,143,84,181,73,ink)
    for(const x of [39,217]){
      c.fillStyle='#575451';c.beginPath();c.arc(x,27,6.7,0,Math.PI*2);c.fill()
      c.fillStyle='#a09687';c.beginPath();c.arc(x,25,5.3,0,Math.PI*2);c.fill()
    }
  }
  base(7,'#ffedaf')
  text('みずの',128,69,215,85,navy)
  base(8,'#fff1d4')
  for(const y of [8,113])fill(7,y,242,6,navy)
  text('水 野 交 通',128,52,211,49,navy)
  text('MIZUNO TAXI',128,93,216,26,navy)
  base(9,'#221012');text('空 車',128,68,196,85,'#ff5d30')
  base(10,'#dbb484')
  text('稲穂',48,66,71,42,'#634523')
  text('高原野菜',164,49,141,47,'#355b27');text('青果部　L　12 kg',164,93,142,20,'#62422b')
  base(11,'#f1f0d5')
  text('澪急便',133,53,209,62,navy)
  text('M I O   E X P R E S S',135,98,211,21,red)
  base(12,navy);text('TOURING',128,64,210,49,white)
  base(13,'#222327');text('4WD',129,63,207,78,'#f4d091')
  const shippers=[
    ['澪 港 運 株 式 会 社','MIO  PORT  TRANSPORT',navy],
    ['北 浜 水 産 冷 蔵','KITAHAMA COLD STORAGE','#156163'],
    ['東 湾 物 流 セ ン タ ー','TOWAN  LOGISTICS',red],
    ['水 野 自 動 車 輸 送','MIZUNO MOTOR TRANSIT','#63402e'],
    ['SHIOSAI','OCEAN  LINES',navy],['航 洋 丸','KOYO MARU','#172234'],
    ['み な と 自 動 車','MINATO  CARRIER','#2e465b'],
  ]
  for(const [j,[jp,en,col]] of shippers.entries()){
    base(j+14,col)
    fill(6,7,244,5,white);fill(6,115,244,5,white)
    text(jp,128,54,227,65,white)
    text(en,128,96,211,19,white,700)
  }
  for(const [i,code] of ['A','B','C','D'].entries()){
    base(21+i,navy);text(code,89,69,103,117,white)
    text('澪港',191,49,91,39,white);text('MIO',191,94,91,32,white)
  }
  for(let j=0;j<6;j++){
    base(25+j,'#eec130')
    text('搬入口',62,66,93,29,navy);text('0'+(j+1),179,67,116,89,navy)
  }
  base(31,'#ffdf80');text('立 入 禁 止',126,47,217,44,'#932525')
  text('KEEP OUT',126,96,207,35,'#30151a')
  return sheet
}
