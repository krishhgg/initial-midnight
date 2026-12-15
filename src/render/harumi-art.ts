// Each shop owns a fascia, a double-sided projecting sign and a small poster.
// The symbol is repeated on its merchandise and the signs above the entrance.
export const tenants=[
 ['渚 自 転 車','NAGISA CYCLES','自転車','修理受付中','#0c313b','#5de0d2','#f8f1d7'],
 ['みなと薬局','MINATO','くすり','処方せん','#e4f8ed','#028266','#f84536'],
 ['六弦堂','ROKUGEN MUSIC','楽器店','生徒募集','#320c20','#fb6f8d','#fff1cc'],
 ['銀 星 銀 行','GINSEI BANK','銀行','両替・預金','#073257','#d8fffb','#47dbfd'],
 ['梅北カメラ','UMEKITA CAMERA','カメラ','写真現像','#f3c11d','#1a1d20','#b22c14'],
 ['屋台の味　弦','GEN SOBA','中華そば','新作・塩そば','#bd271c','#ffedb6','#211611'],
 ['月のカレー','TSUKI','洋食','大盛無料','#33152b','#ffb417','#faeeda'],
 ['海風文庫','UMIKAZE','書店','本日発売','#eeecda','#143454','#ca5436'],
 ['蒼い喫茶店','AOTO COFFEE','珈琲','自家焙煎','#1f333a','#e1ac6b','#fff4ce'],
 ['花のみやこ','MIYAKO FLORIST','生花','花束承ります','#fff7e4','#cd3566','#066559'],
 ['潮 の 湯','SHIO BATHS','湯処','日帰り入浴','#15365e','#81e5ff','#f8f5dc'],
 ['松 家 弁 当','MATSU KITCHEN','弁当','出来たて','#006359','#ffebbd','#ff7631'],
 ['豆腐料理　松月','SHOGETSU','豆腐','手作り豆腐','#ede4c9','#3d2a22','#c32926'],
 ['小麦市場','KOMUGI BAKERY','パン','焼きたて','#702615','#f5c67b','#fdf9e9'],
 ['旅館　さやか','SAYAKA INN','旅館','本日空室','#303334','#fae1b6','#f05a49'],
 ['電脳楽園','PARADISE','遊技場','年中無休','#250d55','#fc4d8c','#6cfcff']
] as const
export const bladeTile=(i:number)=>432+(i%8)+(i>7?24:0)
export function harumiSigns(c:CanvasRenderingContext2D){
  const sans='"Hiragino Sans","Yu Gothic",sans-serif'
  const serif='"Hiragino Mincho ProN","Yu Mincho",serif'
  const latin='"Arial Black","Avenir Next",sans-serif'
  function panel(id:number,w:number,h:number,color:string){
    c.setTransform(1,0,0,1,id%8*256,Math.floor(id/8)*128)
    c.fillStyle=color;c.fillRect(0,0,w,h)
  }
  function text(s:string,x:number,y:number,px:number,w:number,color:string,font=sans){
    c.fillStyle=color;c.font='900 '+px+'px '+font;c.textAlign='center'
    c.textBaseline='middle';c.fillText(s,x,y,w)
  }
  function medallion(x:number,y:number,r:number,i:number,fill:string,bg:string,highlight:string){
    c.save()
    c.translate(x,y);c.scale(r,r)
    c.fillStyle=fill;c.strokeStyle=fill;c.lineWidth=.093;c.lineCap='round';c.lineJoin='round'
    const ring=(x:number,y:number,r:number,solid=false)=>{
      c.beginPath();c.arc(x,y,r,0,Math.PI*2)
      if(solid)c.fill()
      else c.stroke()
    }
    if(i===0){
      ring(-.57,.19,.385);ring(.57,.19,.385)
      c.beginPath();c.moveTo(-.57,.19);c.lineTo(-.18,-.32);c.lineTo(.41,-.32);c.lineTo(.08,.19);c.closePath()
      c.moveTo(.08,.19);c.lineTo(-.26,-.512);c.lineTo(-.41,-.512);c.moveTo(.57,.19);c.lineTo(.313,-.618);c.lineTo(.493,-.618);c.stroke()
    }else if(i===1){
      c.fillRect(-.303,-.891,.606,1.782);c.fillRect(-.891,-.308,1.782,.616)
      c.fillStyle=highlight;c.beginPath();c.ellipse(.524,.574,.41,.216,-.68,0,2*Math.PI);c.fill()
    }else if(i===2||i===8||i===15){
      ring(0,0,.922)
      if(i===2){
        c.beginPath();c.ellipse(-.233,.352,.287,.176,-.45,0,Math.PI*2);c.fill()
        c.fillRect(-.045,-.544,.109,.861);c.fillRect(.049,-.535,.372,.202)
      }else if(i===8){
        c.beginPath();c.ellipse(.343,.136,.248,.161,0,0,2*Math.PI);c.stroke()
        c.fillRect(-.483,-.021,.807,.448)
        for(const x of [-.314,-.037,.24]){c.beginPath();c.moveTo(x,-.192);c.bezierCurveTo(x-.19,-.388,x+.16,-.418,x,-.601);c.stroke()}
      }else{for(let j=0;j<4;j++){c.rotate(Math.PI*.5);c.fillRect(.047,.047,.401,.401)}}
    }else if(i===3||i===9||i===11||i===14){
      const count=3+i%7
      for(let j=0;j<count;j++){
        c.rotate(Math.PI*2/count);c.beginPath();c.moveTo(0,-.936)
        c.quadraticCurveTo(.522,-.528,0,-.087);c.quadraticCurveTo(-.576,-.501,0,-.936)
        c.fill()
      }
      c.fillStyle=highlight;ring(0,0,.172,true)
    }else if(i===4){
      c.fillRect(-.9,-.51,1.8,1.12);c.fillRect(-.458,-.749,.546,.358)
      c.fillStyle=bg;ring(0,.066,.449,true);c.fillStyle=highlight;ring(0,.066,.344,true)
      c.fillStyle=fill;ring(0,.066,.236,true)
    }else if(i===5||i===6||i===10){
      c.beginPath();c.arc(0,.075,.805,0,Math.PI);c.fill()
      for(let j=-1;j<2;j++){
        c.beginPath();c.moveTo(.41*j,-.13);c.bezierCurveTo(.41*j+.424,-.46,.41*j-.392,-.52,.41*j,-.856);c.stroke()
      }
    }else{
      c.rotate(Math.PI*.25);c.strokeRect(-.591,-.59,1.18,1.18)
      c.fillStyle=highlight;c.fillRect(-.396,-.399,.792,.798)
      c.fillStyle=bg;c.fillRect(-.12,-.4,.24,.8);c.fillRect(-.4,-.12,.8,.24)
    }
    c.restore()
  }
  c.save()
  for(const [i,[name,roman,blade,special,bg,fg,accent]] of tenants.entries()){
    const traditional=[5,7,8,10,12,13,14].includes(i)
    const jp=traditional?serif:sans
    panel(400+i*2,512,128,bg)
    medallion(61,66,48,i,fg,bg,accent)
    c.fillStyle=accent
    if(i%2)c.fillRect(0,118,512,6)
    else {c.fillRect(117,14,4,97);c.fillRect(493,14,4,97)}
    text(name,308,47,64,342,fg,jp)
    text(roman.split('').join(' '),309,96,21,349,i%3?fg:accent,latin)
    panel(bladeTile(i),256,384,bg)
    c.strokeStyle=fg;c.lineWidth=7;c.strokeRect(9,8,238,368)
    c.save();c.scale(1,.51)
    medallion(128,116,85,i,fg,bg,accent)
    c.restore()
    const dy=222/blade.length
    for(let j=0;j<blade.length;j++){
      c.save();c.translate(131,112+dy*(j+.5));c.scale(1,.483)
      text(blade[j],0,0,Math.min(152,dy*1.843),175,fg,jp);c.restore()
    }
    c.fillStyle=accent;c.fillRect(48,348,160,10)
    panel(480+i,256,128,fg)
    c.fillStyle=bg;c.fillRect(0,84,256,44)
    text(special,128,45,42,228,bg,jp)
    text(roman,128,106,23,226,fg,latin)
  }
  c.restore()
}
