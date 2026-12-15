import {random} from '../sim/math'

// Enamel motorway signs, the low-resolution warning matrix, highway
// services and the restaurant share one sheet. Insets match the UV borders.
export function mioArt(){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=1024
  const c=sheet.getContext('2d')!
  const rng=random(591143)
  const milk='#fffef0',cream='#ffe2a3',green='#056348'
  function box(x:number,y:number,w:number,h:number,col:string){
    c.fillStyle=col;c.fillRect(x,y,w,h)
  }
  function word(label:string,x:number,y:number,w:number,h:number,col:string,bold=800,face='Arial'){
    c.fillStyle=col;c.textAlign='center';c.textBaseline='middle'
    c.font=bold+' '+h+'px '+face+',"Hiragino Sans","Yu Gothic",sans-serif'
    c.fillText(label,x,y,w)
  }
  function arrow(x:number,y:number,a:number,scale:number,col=milk){
    c.save()
    c.translate(x,y);c.rotate(a);c.scale(scale,scale)
    c.beginPath()
    for(const [u,v] of [[0,-68],[42,-18],[22,-18],[10,-33],[10,61],[-10,61],[-10,-33],[-22,-18],[-42,-18]])c.lineTo(u,v)
    c.closePath();c.fillStyle=col;c.fill()
    c.restore()
  }
  function shield(x:number,y:number,r:number,label:string){
    c.strokeStyle=milk;c.lineWidth=4
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()
    word(label,x,y+.041*r,1.73*r,1.5*r,milk)
  }
  box(0,0,1024,1024,green)
  for(let i=0;i<4;i++){
    c.save();c.translate(i%2*512,192*Math.floor(i/2))
    c.strokeStyle=milk;c.lineWidth=6
    c.beginPath();c.roundRect(9,8,494,176,10);c.stroke()
    if(i===0){
      shield(68,93,40,'B')
      word('潮騒湾岸線',267,74,263,72,milk,700)
      word('SHIOSAI EXPWY',267,139,266,37,milk,700)
      arrow(455,98,0,1.04)
    }else if(i===1){
      box(29,26,127,137,milk);box(35,32,115,125,'#115ca0')
      word('P',94,100,117,127,milk)
      word('澪',296,66,129,88,milk)
      word('Mio',296,144,187,54,milk,500)
      arrow(442,99,0,1.094)
    }else if(i===2){
      arrow(75,96,-Math.PI/2,.708)
      word('東埠頭',283,77,284,84,milk)
      word('East Docks',283,149,309,47,milk,500)
    }else{
      box(254,22,4,148,milk)
      for(let j=0;j<2;j++){
        const x=129+j*250
        arrow(x,45,j?Math.PI/2:-Math.PI/2,.563)
        word(j?'潮騒大橋':'霧　峠',x,101,204,57,milk,600)
        word(j?'Shiosai Bridge':'Kiri Pass',x,155,204,31,milk,500)
      }
    }
    c.restore()
  }
  box(0,384,1024,108,'#121817')
  for(let i=0;i<2;i++){
    const u=i*512
    word(i?'この先　合流注意':'急カーブ　減速',u+260,439,475,73,i?'#ffb215':'#fb752e')
  }
  for(let i=0;i<1024;i+=4)box(i,384,1,108,'rgba(21,16,13,.7)')
  for(let i=385;i<490;i+=4)box(0,i,1024,1,'rgba(21,16,13,.7)')
  box(0,492,512,106,'#671315')
  box(7,498,496,94,'#a02b11')
  word('港 の 台 所',79,525,107,20,cream)
  word('澪食堂',70,568,99,30,milk)
  word('み お 亭',303,547,321,84,milk,700,'"Hiragino Mincho ProN"')
  box(512,492,512,106,'#fffdee')
  for(const y of [500,580])box(512,y,512,8,'#007b72')
  box(525,519,61,49,'#ff5122')
  word('24',555,546,52,40,milk)
  word('海風マート',806,548,407,68,'#046365')
  box(0,598,512,108,'#17212a')
  c.save();c.translate(34,607);c.transform(1,0,-.143,1,0,0)
  for(let i=0;i<3;i++)box(i*17,8,12,73,i?'#f85b2a':'#ffbc29')
  word('MIO',148,49,183,93,milk,1000)
  word('MOTOR CLUB',343,51,199,53,milk,900)
  c.restore()
  box(512,598,512,108,'#044459')
  word('澪 パーキングエリア',770,635,488,54,milk)
  word('M I O    P A R K I N G    A R E A',770,686,476,24,'#84e5d7')
  const rows=[
    ['珈琲　海峡','豆挽き珈琲','#322021','#fff3cc'],
    ['湾岸ピット','車両整備','#194a6d','#c8edff'],
    ['とれたて海鮮丼','炭火焼  牛たん','#f6d174','#78221c'],
    ['高速情報','INFORMATION','#024f5d','#ffffff'],
  ]
  for(const [i,row] of rows.entries()){
    const x=i%2*512,y=706+84*Math.floor(i/2)
    box(x,y,512,84,row[2])
    box(x+337,y+12,2,62,row[3])
    word(row[0],x+164,y+46,292,57,row[3])
    word(row[1],x+426,y+45,149,30,row[3])
  }
  for(const [i,name] of ['徐行','出口','入口','大型','止まれ','進入禁止','澪','P'].entries()){
    const x=i*128
    box(x,874,128,150,i>=6?'#005b61':'#151519')
    c.save();c.translate(x+63,946);c.scale(1,1.58)
    word(name,0,4,117,i<6?64:76,milk)
    c.restore()
  }
  for(let i=0;i<5100;i++)box(rng()*1024,rng()*871,rng()*3.2,1.09*rng(),'rgba(46,34,16,.194)')
  return sheet
}
