import {random} from '../sim/math'

// Coordinates are pixels on a 1024 square sheet. Gutters keep lettering
// separate at the lower mip levels used for long approaches.
export function civilArt(){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=1024
  const c=sheet.getContext('2d')!
  const rng=random(84356)
  const box=(x:number,y:number,w:number,h:number,tint:string)=>{
    c.fillStyle=tint;c.fillRect(x,y,w,h)
  }
  function word(name:string,x:number,y:number,w:number,size:number,color:string,weight=800){
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    c.font=weight+' '+size+'px "Hiragino Sans","Yu Gothic",Arial,sans-serif'
    c.fillText(name,x,y,w)
  }
  const paper='#ffffe9',bronze='#443f33'
  box(0,0,1024,1024,bronze)
  box(6,5,816,118,'#b6a982');box(11,10,806,108,'#342f27')
  box(466,21,2,86,'#b6a982')
  for(const [i,ch] of [...'七瀬洞門'].entries()){
    word(ch,77+109*i,68,104,99,'#15120d')
    word(ch,74+109*i,65,104,99,'#ebdebb')
  }
  word('NANASE',643,41,312,46,paper)
  word('GALLERY     120 m',643,94,289,32,paper)
  box(0,130,130,132,paper)
  box(5,136,118,119,'#c72311')
  for(const [i,ch] of [...'消火栓'].entries())word(ch,64,156+39*i,62,37,paper)
  box(130,130,512,96,'#bbfbd8');box(135,135,501,86,'#135132')
  word('非常口   EXIT',371,183,369,72,'#e5fff2')
  for(const [i,j] of [[146,0],[596,1]]){
    c.save();c.translate(i,178);c.scale(j?1:-1,1)
    c.fillStyle='#e5fff2'
    c.beginPath()
    for(const [x,y] of [[-26,-9],[1,-9],[1,-25],[31,0],[1,25],[1,9],[-26,9]])c.lineTo(x,y)
    c.fill();c.restore()
  }
  for(let i=0;i<4613;i++)box(rng()*1024,rng()*266,rng()*4,.416+rng()*1.771,'rgba(83,54,32,.166)')
  const shops=[
    ['栄 食 堂','らーめん','定食','本日の日替り','焼魚定食','#f5d5a5','#23211e','#b6301f'],
    ['榎本モータース','車検・整備','整備','タイヤ交換','オイル交換','#121921','#e7f5f7','#ff4424'],
    ['中 村 青 果','旬の野菜','青果','朝市開催','特売日','#eae4af','#20422c','#ce3e1b'],
    ['珈琲　木陰','自家焙煎','喫茶','本日の珈琲','喫茶 木陰','#3c2f2b','#f8deb0','#ddb163'],
    ['栄 坂 温 泉','天然の湯','ゆ','露天風呂','営業中','#172c3c','#fffde2','#d99463'],
    ['コインランドリー梢','大型乾燥機','洗濯','ふとん丸洗い','２４時間','#0f6597','#ffffff','#58e3c3'],
    ['すみれ薬局','処方せん','くすり','栄養相談','受付中','#f3fcf7','#197054','#de373c'],
    ['松本酒店','地酒専門','お酒','新酒入荷','日本酒','#8f231e','#fff8cd','#f7b554']
  ]
  for(const [i,[name,side,flag,poster,line,bg,ink,accent]] of shops.entries()){
    const x=i%2*512,y=272+Math.floor(i/2)*112
    box(x,y,512,112,bg)
    box(x+10,y+7,492,4,accent)
    box(x+10,y+101,492,4,accent)
    if(i===1||i===5){
      for(let k=0;k<3;k++){
        c.save();c.translate(x+25+k*12,y+27);c.transform(1,0,-.31,1,0,0)
        box(0,0,8,57,accent);c.restore()
      }
      word(name,x+242,y+60,348,55,ink)
      word(side,x+461,y+59,77,29,accent)
    }else{
      if(i===6){
        box(x+20,y+47,48,19,accent);box(x+34,y+32,18,49,accent)
      }else{
        c.strokeStyle=accent;c.lineWidth=4
        c.beginPath();c.arc(x+47,y+56,29,0,Math.PI*2);c.stroke()
        word(flag[0],x+47,y+59,44,40,accent)
      }
      word(name,x+233,y+58,285,68,ink)
      word(side,x+440,y+57,107,25,ink)
    }
    const u=128*i
    box(u,726,59,216,bg)
    box(u+5,730,49,5,accent)
    box(u+5,930,49,6,accent)
    const step=155/flag.length
    for(let k=0;k<flag.length;k++)word(flag[k],u+29,837+(k-(flag.length-1)/2)*step,48,53,ink)
    box(u+64,726,64,216,accent)
    box(u+67,729,58,32,bg)
    word(line,u+96,746,51,19,ink)
    for(let k=0;k<poster.length;k++){
      const contrast=i===1||i===2||i===6||i===0?paper:bg
      word(poster[k],u+96,779+k*(140/poster.length),49,Math.min(37,143/poster.length),contrast)
    }
    box(u+69,922,53,8,ink)
  }
  box(656,132,118,119,paper)
  c.beginPath();c.arc(715,191,52,0,2*Math.PI)
  c.lineWidth=11;c.strokeStyle='#bf1b1a';c.stroke()
  word('40',715,194,77,52,'#133461')
  box(788,132,109,119,'#154588')
  for(const [i,ch] of [...'栄坂'].entries())word(ch,842,162+i*54,89,49,paper)
  box(904,132,118,119,'#235236')
  for(const [i,ch] of [...'梢町'].entries())word(ch,963,162+i*54,89,49,paper)
  box(0,950,1024,74,'#121211')
  for(const [i,name] of ['40','減速','止まれ','交差点注意','横断歩道'].entries()){
    word(name,102+204*i,989,192,61,'#ffffff')
  }
  for(let i=0;i<15260;i++)box(rng()*1024,272+rng()*670,rng()*2.4,rng()*4,'rgba(38,31,21,.126)')
  return sheet
}
