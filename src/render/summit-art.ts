import {random,TAU} from '../sim/math'

// Printed strips for the old pass. Preserve a narrow fabric margin on
// each edge so atlas filtering never pulls the letters off the fly.
export function summitArt(){
  const page=document.createElement('canvas')
  page.width=page.height=1024
  const c=page.getContext('2d')!
  const ink='#291f15',paper='#fff0ca',gold='#f1c473'
  const rng=random(94993)
  const paint=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  const text=(s:string,x:number,y:number,size:number,w:number,color:string)=>{
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=color;c.font='800 '+size+'px "Hiragino Mincho ProN","Yu Mincho",serif'
    c.fillText(s,x,y,w)
  }
  const seal=(x:number,y:number,r:number,fg:string,bg:string)=>{
    c.save()
    c.translate(x,y);c.scale(r,r)
    c.lineWidth=.052;c.strokeStyle=fg
    c.beginPath();c.arc(0,0,.952,0,TAU);c.stroke()
    for(let i=0;i<8;i++){
      c.rotate(TAU/8)
      c.beginPath()
      c.moveTo(0,.852);c.quadraticCurveTo(.331,.471,0,.166)
      c.quadraticCurveTo(-.331,.471,0,.852)
      c.fillStyle=fg;c.fill()
    }
    c.beginPath();c.arc(0,0,.245,0,TAU)
    c.fillStyle=bg;c.fill();c.stroke()
    c.beginPath();c.arc(0,0,.128,0,TAU)
    c.fillStyle=fg;c.fill();c.restore()
  }
  for(let i=0;i<2;i++){
    c.save();c.translate(256*i,0)
    const bg=i?'#b4180d':'#c02215'
    paint(0,0,256,768,bg)
    for(const x of [18,230])paint(x,16,6,736,gold)
    for(const x of [29,223])paint(x,29,3,712,paper)
    for(const y of [22,731])paint(31,y,194,4,gold)
    seal(128,105,62,paper,bg)
    const name=i?'交通安全':'六地蔵尊'
    for(let j=0;j<name.length;j++)text(name[j],128,245+j*119,114,154,paper)
    text('七 瀬 峠',127,694,33,143,gold)
    for(let k=0;k<1264;k++){
      paint(4+248*rng(),7+748*rng(),1+.862*rng(),.53+3.09*rng(),'rgba(243,221,194,.109)')
    }
    c.restore()
  }
  paint(512,0,512,144,ink)
  paint(519,7,498,130,gold)
  paint(523,11,490,122,ink)
  for(let i=0;i<187;i++)paint(526,11+121*rng(),482,.677,'rgba(135,95,51,.177)')
  seal(568,72,34,gold,ink)
  seal(968,72,34,gold,ink)
  text('六地蔵堂',768,76,91,323,gold)
  for(const [i,[title,reading]] of [['茜 橋','あ か ね ば し'],['双 葉 橋','ふ た ば ば し']].entries()){
    const y=152+i*150
    const bg=i?'#373834':'#183930',fg=i?'#dbd2b2':'#e6bd7b'
    paint(516,y-2,504,142,bg);paint(524,y+4,488,130,fg);paint(528,y+8,480,122,bg)
    for(let j=0;j<870;j++)paint(532+465*rng(),y+8+rng()*120,4,2,'rgba(212,237,204,.113)')
    seal(577,y+69,33,fg,bg);seal(960,y+69,33,fg,bg)
    text(title,768,y+55,78,273,fg)
    text(reading,768,y+110,25,213,fg)
  }
  // Hoshino's mark is a five-point star above the three rafters of
  // the old timber sheds. Keep the small enamel badges legible on a cab.
  const pine='#154039',cream='#f6ebd3',orange='#ffbc43',coal='#20251e'
  function stencil(label:string,x:number,y:number,size:number,w:number,tint:string){
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=tint;c.font='900 '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
    c.fillText(label,x,y,w)
  }
  function rafters(x:number,y:number,r:number){
    c.save()
    c.translate(x,y);c.scale(r,r)
    c.lineWidth=.064;c.strokeStyle=cream
    c.beginPath();c.arc(0,0,.938,0,TAU);c.stroke()
    c.fillStyle=cream
    for(let j=0;j<3;j++){
      const w=.72-j*.126,z=.228+j*.161
      c.beginPath();c.moveTo(-w,z);c.lineTo(0,z-w*.776)
      c.lineTo(w,z);c.lineTo(w-.238,z)
      c.lineTo(0,z-(w-.238)*.776);c.lineTo(.238-w,z);c.fill()
    }
    stencil('★',0,-.621,.427,.475,orange)
    c.restore()
  }
  paint(514,461,506,141,pine)
  for(const y of [471,588])paint(525,y,485,4,cream)
  rafters(587,531,49)
  stencil('星野製材所',818,523,68,333,cream)
  stencil('H O S H I N O   T I M B E R',817,570,21,312,orange)
  for(const [i,title] of ['原木搬入','製品出荷'].entries()){
    const y=615+i*81
    paint(517,y,352,75,pine);paint(521,y+5,78,65,orange)
    stencil('0'+(i+1),560,y+39,46,66,pine)
    stencil(title,730,y+41,48,239,cream)
  }
  paint(2,774,508,91,cream)
  for(const y of [782,854])paint(10,y,492,3,pine)
  stencil('安   全',126,825,60,219,pine)
  stencil('第   一',384,825,60,222,pine)
  paint(227,812,57,17,'#137440');paint(247,792,17,57,'#137440')
  // Yellow warning triangle with hook and suspended load.
  paint(874,617,140,141,cream)
  c.lineJoin='round';c.lineWidth=8;c.strokeStyle=coal;c.fillStyle=orange
  c.beginPath();c.moveTo(943,634);c.lineTo(887,738);c.lineTo(1001,738);c.closePath();c.stroke();c.fill()
  c.lineWidth=4;c.beginPath();c.moveTo(943,652);c.lineTo(943,673)
  c.arc(942,681,8,-1.45,3.02);c.stroke()
  for(const d of [-24,24]){
    c.beginPath();c.moveTo(942,689);c.lineTo(942+d,707);c.stroke()
  }
  paint(911,706,64,17,coal)
  paint(2,874,508,71,pine)
  stencil('星野製材   定格荷重   2.8 t',256,912,40,466,cream)
  paint(2,948,508,74,pine)
  stencil('搬 入 受 付    •    CHECK-IN',256,988,48,467,cream)
  paint(516,781,343,172,cream);paint(525,791,324,51,'#a33929')
  stencil('構 内 最 徐 行',686,818,40,299,cream)
  stencil('出入口につき',686,868,32,277,coal)
  stencil('左右確認',686,918,47,265,pine)
  paint(867,797,154,82,cream)
  stencil('七 瀬   1 0 0',944,818,17,127,pine)
  stencil('さ  16-87',944,852,38,132,pine)
  return page
}
