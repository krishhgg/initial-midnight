import {random,TAU} from '../sim/math'

// Shop signs, the family camellia seal, delivery labels and lacquered
// name boards for the skiffs. The six ink colours repeat along the quay.
export function coveArt(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')!
  const rng=random(7172)
  const red='#a8321c',navy='#132832',blue='#1d4253',ivory='#f5eac7',gold='#d6ad5e',pink='#d9442d',jade='#224136'
  function rect(x:number,y:number,w:number,h:number,m:string){
    c.fillStyle=m;c.fillRect(x,y,w,h)
  }
  function mark(t:string,x:number,y:number,width:number,height:number,m:string,sans=false){
    c.fillStyle=m;c.textAlign='center';c.textBaseline='middle'
    c.font='800 '+height+'px '+(sans?'"Hiragino Sans",sans-serif':'"Hiragino Mincho ProN","Yu Mincho",Georgia,serif')
    c.fillText(t,x,y,width)
  }
  function shape(path:string,paint:string,edge?:string,width=3){
    const p=new Path2D(path)
    c.fillStyle=paint;c.fill(p)
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
  }
  function orb(x:number,y:number,r:number,m:string){
    c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=m;c.fill()
  }
  function seal(x:number,y:number,r:number,m:string,b:string,i:number){
    c.save();c.translate(x,y);c.scale(r*.01,r*.01)
    orb(0,0,98,m);orb(0,0,89,b)
    if(i===0){
      for(let k=0;k<5;k++){
        c.rotate(TAU/5)
        shape('M-4 -25 C-71 -52 -30 -88 -1 -73 Q33 -89 33 -61 Q29 -34 5 -25 Z',m)
        shape('M-2 -37 Q-6 -60 -16 -60 Q0 -61 3 -37 Z',b)
      }
      orb(0,0,21,m)
      for(let j=0;j<7;j++)orb(13*Math.sin(TAU*j/7),13*Math.cos(TAU*j/7),3,b)
    }else if(i===1){
      shape('M-55 39Q-22 -30 29 -33 L37 -52L47 -39L72 -42Q65 -10 43 -1 Q3 15 -29 18 L-33 48 L-42 29 L-64 46 Z',m)
      shape('M25 -34Q14 -10 36 0Q4 -7 25 -34Z',b)
      orb(45,-26,6,b)
      shape('M-76 8Q-57 -15 -39 -6Q-59 -8 -69 15Z M-6 46Q46 41 66 4Q58 42 -6 46 Z',m)
    }else{
      shape('M-71 8 Q-27 3 -19 -48 L25 -17 L41 -37 L76 14 L-2 12 L3 -1 L-19 -20L-37 7 Z M-68 19 Q-14 7 4 23 Q21 32 70 20 Q35 49 -3 36 Q-39 21 -68 33 Z M-47 41 Q-17 32 5 47 Q29 57 48 39 Q27 73 -6 57 Q-16 47 -47 51 Z',m)
    }
    c.restore()
  }
  const shops=[
    ['椿 浦 醸 造','酒  蔵',ivory,navy,0],
    ['魚 処　た き','お食事',blue,ivory,1],
    ['舟 宿　朝 凪','旅 館',navy,ivory,2],
    ['船 具　川 西','修 理',jade,ivory,2],
    ['つばき商店','食 料',red,ivory,0],
    ['藤 田 鮮 魚 店','直 売',ivory,blue,1],
    ['湖 畔　松 風','民 宿','#4a2920',ivory,2],
    ['椿 浦 船 着 場','遊覧船',ivory,navy,1],
  ] as const
  for(const [i,[name,kind,b,f,m]] of shops.entries()){
    c.save();c.translate(0,i*128)
    rect(0,0,640,128,b)
    if(i===3||i===0||i===5||i===7){
      c.strokeStyle=f;c.lineWidth=3.5;c.strokeRect(9,9,622,110)
    }
    seal(68,64,43,f,b,m)
    mark(name,337,64,392,69,f)
    rect(552,26,54,77,i===4?navy:pink)
    for(const [j,t] of [...kind.replace(/\s/g,'')].entries()){
      const h=72/kind.replace(/\s/g,'').length
      mark(t,579,29+h*(j+.5),43,h*.834,ivory)
    }
    c.restore()
  }
  for(const [i,t] of ['鮮魚直売','手打そば','地酒椿浦','舟屋の宿'].entries()){
    const b=[navy,red,ivory,jade][i],f=i===2?navy:ivory
    c.save();c.translate(640+i*96,0)
    rect(0,0,96,480,b);seal(48,51,35,f,b,i===0?1:i===3?2:0)
    for(const [k,v] of [...t].entries())mark(v,48,152+k*78,73,72,f)
    rect(14,103,68,1,f);rect(14,439,68,1,f)
    mark('椿　浦',48,456,68,17,f)
    c.restore()
  }
  for(const [i,t] of ['海 鳥 丸','つばき丸','浜 風 丸','あおい丸','漁 船','椿浦港','朝 市','氷'].entries()){
    const b=[navy,ivory,blue,ivory,jade,ivory,pink,blue][i]
    const f=b===ivory?navy:ivory
    const x=640+(i%2)*192,y=480+Math.floor(i/2)*64
    rect(x,y,192,64,b)
    mark(t,x+96,y+32,163,44,f)
  }
  // Fishermen's co-operative curtains, a hand stamp and the lot numbers.
  for(const i of [0,1]){
    const b=i?red:navy,y=736+i*106
    rect(640,y,384,106,b)
    seal(832,y+53,39,ivory,b,i?0:1)
    mark(i?'純 米':'椿 浦',721,y+53,109,46,ivory)
    mark(i?'地 酒':'鮮 魚',942,y+53,109,46,ivory)
    rect(651,y+95,362,2,i?gold:ivory)
  }
  for(let i=0;i<4;i++){
    const x=640+i*96
    rect(x,948,96,76,i===3?red:navy)
    if(i===3){mark('〒',x+48,986,68,54,ivory,true);continue}
    mark('椿 浦',x+49,966,73,18,ivory,true)
    mark(['31','45','72'][i],x+47,1000,61,33,ivory,true)
  }
  const frame=c.getImageData(0,0,1024,1024)
  const grain=frame.data
  for(let k=0;k<grain.length;k+=4){
    const x=(k/4)%1024,y=Math.floor(k/4096)
    const noise=(rng()-.54)*17+2.81*Math.sin(y*.38+x*.109)+1.4*Math.sin(y*.57)
    for(let j=0;j<3;j++)grain[k+j]+=noise
  }
  c.putImageData(frame,0,0)
  return canvas
}
