import {random} from '../sim/math'

export function routesArt(){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=1024
  const c=sheet.getContext('2d')!
  const white='#fffef3',navy='#0b4379',blue='#005698',green='#05674d'
  const rng=random(716338)
  const box=(x:number,y:number,w:number,h:number,t:string)=>{c.fillStyle=t;c.fillRect(x,y,w,h)}
  function text(s:string,x:number,y:number,w:number,h:number,col=white,bold=700){
    c.fillStyle=col
    c.font=bold+' '+h+'px Arial,"Hiragino Sans","Yu Gothic",sans-serif'
    c.textBaseline='middle'
    c.textAlign='center'
    c.fillText(s,x,y,w)
  }
  function arrow(x:number,y:number,dir:number,scale:number,color=white){
    c.save()
    c.translate(x,y);c.rotate(dir*Math.PI*.5);c.scale(scale,scale)
    c.fillStyle=color;c.beginPath()
    c.moveTo(0,-56)
    for(const [u,v] of [[38,-8],[21,-8],[9,-24],[9,57],[-9,57],[-9,-24],[-21,-8],[-38,-8]])c.lineTo(u,v)
    c.closePath();c.fill()
    c.restore()
  }
  const boards:[string,string,number,string,string][]=[
    ['澪 パーキング','MIO MOTOR CLUB',-1,blue,'P'],['澪 パーキング','MIO MOTOR CLUB',1,blue,'P'],
    ['澪 パーキング','MIO MOTOR CLUB',0,green,'P'],['澪 パーキング','MIO MOTOR CLUB',1,green,'P'],
    ['東 埠 頭','East Docks',0,navy,'港'],['潮 騒 湾 岸 線','Shiosai Expressway',0,green,'B'],
    ['潮 騒 湾 岸 線','Shiosai Expressway',-1,green,'B'],['東 埠 頭','East Docks',1,navy,'港'],
    ['南　港','Nanko',0,navy,'港'],['み な と','Minato',-1,navy,'港'],
  ]
  for(const [i,[jp,en,dir,col,icon]] of boards.entries()){
    c.save()
    c.translate(i%2*512,Math.floor(i/2)*176)
    box(0,0,512,176,col)
    c.beginPath();c.roundRect(9,9,494,158,10)
    c.lineWidth=5;c.strokeStyle=white;c.stroke()
    const left=dir<0,px=left?439:73
    arrow(left?71:442,88,dir,.83)
    const mid=left?250:262
    if(icon==='P'){
      box(px-47,34,94,109,white)
      box(px-41,40,82,97,navy)
      text('P',px,97,79,98,white,800)
    }else if(icon==='港'){
      c.strokeStyle=white;c.lineWidth=7
      c.beginPath();c.arc(px,49,10,0,2*Math.PI);c.stroke()
      c.beginPath();c.moveTo(px-24,72);c.lineTo(px+24,72);c.moveTo(px,58);c.lineTo(px,132);c.stroke()
      c.beginPath();c.arc(px,88,42,.07,Math.PI-.07);c.stroke()
      for(const d of [-1,1])arrow(px+d*42,94,0,.31)
    }else{
      c.strokeStyle=white;c.lineWidth=5
      c.beginPath();c.arc(px,86,39,0,Math.PI*2);c.stroke()
      text(icon,px,92,59,65)
    }
    text(jp,mid,68,249,jp.length>4?61:76,white,600)
    text(en,mid,130,256,i<=3?39:41,white,700)
    c.restore()
  }
  for(let j=0;j<8;j++){
    const x=128*j
    box(x,880,128,144,navy)
    box(x+7,886,114,4,white)
    box(x+7,1014,114,4,white)
    if(j<3)text('ABC'[j],x+64,960,89,124)
    else text('0'+(j-2),x+64,957,105,94)
  }
  for(let j=0;j<7811;j++){
    const x=rng()*1024,y=rng()*1024
    box(x,y,rng()*2.8,rng()*1.91,'rgba(32,26,18,.123)')
  }
  return sheet
}
