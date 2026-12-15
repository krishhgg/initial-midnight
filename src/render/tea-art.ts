import {random,TAU} from '../sim/math'

export function teaArt(){
  const out=document.createElement('canvas')
  out.width=out.height=1024
  const c=out.getContext('2d')!
  const green='#104534',dark='#1c3228',cream='#fff3cd',gold='#d7b465',red='#af3121',snow='#fdfbec'
  const rng=random(79653)
  function box(x:number,y:number,w:number,h:number,col:string){
    c.fillStyle=col;c.fillRect(x,y,w,h)
  }
  function print(str:string,x:number,y:number,w:number,h:number,col:string,style=0){
    c.fillStyle=col;c.textAlign='center';c.textBaseline='middle'
    const font=['"Hiragino Mincho ProN","Yu Mincho",serif','"Hiragino Sans",sans-serif','Georgia,serif'][style]
    c.font='800 '+h+'px '+font
    c.fillText(str,x,y,w)
  }
  function stroke(d:string,col:string,w:number){
    c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.strokeStyle=col;c.stroke(new Path2D(d))
  }
  function edge(x:number,y:number,w:number,h:number,col:string,thick=3){
    c.strokeStyle=col;c.lineWidth=thick;c.strokeRect(x+thick/2,y+thick/2,w-thick,h-thick)
  }
  function crest(x:number,y:number,r:number,col:string){
    c.save();c.translate(x,y);c.scale(r/100,r/100)
    c.strokeStyle=col
    for(const s of [95,87]){c.lineWidth=s===95?5:2;c.beginPath();c.arc(0,0,s,0,TAU);c.stroke()}
    for(let k=0;k<3;k++){
      c.rotate(TAU/3)
      for(const s of [1,-1]){
        c.save();c.scale(s,1)
        c.fillStyle=col
        c.fill(new Path2D('M0 -72 Q46 -47 11 -7 L4 -49 L3 -11 L-1 -13Z'))
        stroke('M6 -8 Q43 -6 41 -48 M41 -48 l6 4',col,4.2)
        c.restore()
      }
    }
    c.beginPath();c.arc(0,0,6,0,TAU);c.fill()
    c.restore()
  }
  box(0,0,1024,208,dark)
  edge(11,11,1002,186,gold,4);edge(21,21,982,166,gold,1.7)
  crest(123,104,71,cream)
  print('佐 用 製 茶 所',568,92,663,99,cream,0)
  print('S A Y O      T E A      W O R K S',567,161,562,25,gold,2)
  box(919,51,58,106,red)
  print('謹',948,81,47,44,snow);print('製',948,130,47,42,snow)
  box(0,208,670,172,cream)
  edge(8,216,654,155,green,5)
  print('山 の 茶 寮',330,290,562,110,dark)
  print('峠',61,292,29,33,red)
  box(670,208,354,172,'#8a281c')
  edge(683,220,328,148,gold,4)
  print('新 茶',848,293,297,104,snow)
  for(let i=0;i<3;i++){
    c.save()
    c.translate(i*128,384)
    const main=[green,'#a73c25',snow][i]
    const alt=[cream,snow,green][i]
    box(0,0,128,640,main)
    crest(64,67,47,alt)
    box(15,127,98,2,alt)
    const text=['新茶入荷','抹茶ソフト','煎茶直売'][i]
    for(let j=0;j<text.length;j++){
      const pitch=413/text.length
      print(text[j],64,151+pitch*(j+.513),97,pitch*.878,alt)
    }
    box(17,583,94,2,alt)
    print('佐 用',64,609,97,27,alt)
    c.restore()
  }
  box(384,384,640,218,green)
  crest(704,495,83,cream)
  print('佐',454,496,113,116,snow)
  print('用',567,496,113,116,snow)
  print('銘',840,496,113,116,snow)
  print('茶',948,496,118,123,snow)
  box(384,602,296,195,'#477341')
  crest(446,704,54,cream)
  print('桂の露',580,679,155,51,snow)
  print('特選煎茶',579,742,143,27,cream)
  box(384,797,296,227,cream)
  edge(397,810,272,201,red,6)
  print('作業中',531,866,247,63,red,1)
  print('足元注意',531,956,241,49,dark,1)
  box(680,602,344,422,'#ede4c3')
  edge(691,613,322,399,dark,4)
  print('お品書き',851,665,248,46,green,0)
  box(715,707,274,2,dark)
  for(const [i,[title,price]] of [['煎茶','四百円'],['玉露','六百円'],['抹茶','五百円'],['大福','二百円'],['団子','三百円']].entries()){
    print(title,764,746+i*52,115,32,dark)
    print(price,920,746+i*52,126,30,dark)
  }
  const a=c.getImageData(0,0,1024,1024)
  for(let i=0;i<a.data.length;i+=4){
    const f=rng()*12-7
    a.data[i]+=f;a.data[i+1]+=f;a.data[i+2]+=f
  }
  c.putImageData(a,0,0)
  return out
}
