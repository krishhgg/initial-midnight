import {switchbacks} from '../sim/nanase'
import {random} from '../sim/math'

// Split each face into enamel, borders and separate printed colour coats.
// The last row also supplies the white paint masks stencilled on the road.
export function passArt(){
  const page=document.createElement('canvas')
  page.width=page.height=1024
  const c=page.getContext('2d')!
  const paper='#fffbe7',charcoal='#131d24',lemon='#ffb810',blue='#125977'
  const rng=random(17113)
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  function word(s:string,x:number,y:number,size:number,ink:string,width=249,weight=800){
    c.fillStyle=ink
    c.font=weight+' '+size+'px "Hiragino Sans","Yu Gothic",Arial,sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.fillText(s,x,y,width)
  }
  function circle(x:number,y:number,r:number,ink:string){
    c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function path(points:number[][],ink:string){
    c.fillStyle=ink;c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    c.closePath();c.fill()
  }
  for(let id=0;id<16;id++){
    c.save()
    c.translate(id%4*256,Math.floor(id/4)*256)
    c.beginPath();c.rect(0,0,256,256);c.clip()
    if(id<7){
      const bend=switchbacks[id]
      rect(0,0,256,256,paper);rect(3,3,250,250,blue);rect(9,9,238,192,paper)
      rect(13,14,230,44,blue)
      word('七　瀬　峠',128,37,34,paper,207)
      circle(79,130,63,'#cb3524');circle(79,130,53,paper)
      word(String(id+1),79,134,94,charcoal,90,900)
      word('カーブ',192,98,32,blue,90)
      rect(147,122,89,3,blue)
      word('R'+Math.round(bend.radius),193,156,48,charcoal,86)
      word('NANASE    PASS',128,227,25,paper,211)
    }else if(id===7){
      rect(0,0,256,256,'#133c64')
      rect(5,5,246,246,paper);rect(10,10,236,236,'#173f71')
      word('県　道',128,41,37,paper)
      word('74',128,127,153,paper,198,900)
      word('七 瀬 峠',128,218,39,paper)
    }else if(id<10){
      rect(0,0,256,256,lemon)
      rect(4,4,248,248,charcoal);rect(13,14,230,228,lemon)
      if(id===8){c.translate(256,0);c.scale(-1,1)}
      c.beginPath();c.lineWidth=28;c.strokeStyle=charcoal
      c.moveTo(66,217);c.lineTo(66,115)
      c.arc(126,115,60,Math.PI,2*Math.PI)
      c.lineTo(186,149);c.stroke()
      path([[139,145],[233,145],[186,221]],charcoal)
    }else if(id<12){
      rect(0,0,256,256,paper)
      if(id===10){c.translate(256,0);c.scale(-1,1)}
      path([[15,0],[141,0],[247,128],[141,256],[15,256],[119,128]],'#df2f1d')
    }else if(id===12){
      rect(0,0,256,256,'#000')
      for(const [j,ch] of [...'速度落せ'].entries())word(ch,64+(j%2)*128,68+Math.floor(j/2)*128,109,'#fff',117,900)
    }else if(id===13){
      rect(0,0,256,256,lemon)
      rect(0,122,256,8,charcoal);rect(0,130,256,126,paper)
      word('急カーブ',128,65,88,'#b32013',236,900)
      word('減 速',128,200,100,charcoal,231,900)
    }else if(id===14){
      rect(0,0,256,256,'#802719')
      rect(4,5,248,246,paper);rect(8,11,240,234,'#872d1e')
      word('七 瀬 茶 屋',128,101,109,paper,220,900)
      rect(16,163,224,3,paper);word('NANASE    TEA HOUSE',128,204,35,paper,208,700)
    }else{
      rect(0,0,256,256,'#36352b')
      rect(4,4,248,248,'#f5ca82')
      for(let i=0;i<3;i++)word('甘酒屋'[i],128,50+80*i,78,'#421e16')
    }
    if(id!==12)for(let j=0;j<477;j++){
      rect(256*rng(),256*rng(),.42+rng()*3.6,rng()*1.7,'rgba(45,42,24,.114)')
    }
    c.restore()
  }
  return page
}
