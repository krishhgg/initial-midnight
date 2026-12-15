import {press} from './press'

export function trackside(){
  const {c,box,circle,path,line,label,frame,finish}=press(59285921)
  const canvas='#fff6e8',kumquat='#ffc527',red='#e83723',carbon='#161e22'
  const designs=[
    [red,canvas,'七瀬峠走行会','NANASE    /    HILLCLIMB','七瀬峠','N A N A S E'],
    ['#035960',canvas,'桂峠倶楽部','KATSURA    /    MOTOR CLUB','桂峠','K A T S U R A'],
    [canvas,'#113289','白滝自動車','SHIRO    MOTOR    WORKS','白滝自動車','S H I R O'],
    [carbon,kumquat,'重峠写真部','KASANE    /    PHOTO CLUB','写真部','K A S A N E'],
  ]
  const speed=(t:string,x:number,y:number,w:number,h:number,color:string)=>{
    c.save();c.translate(x,y);c.transform(1,0,-.167,1,0,0)
    c.font='1000 '+h+'px "Avenir Next Condensed","Arial Narrow",sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(t,0,0,w);c.restore()
  }
  function mon(i:number,x:number,y:number,w:number){
    const [bg,fg]=designs[i]
    c.save();c.translate(x,y);c.scale(w*.01,w*.01)
    circle(0,0,48,fg);circle(0,0,43,bg)
    if(i===3){
      for(let j=0;j<6;j++){
        path('M-33 -15Q-23 -35 5 -36L-14 -9L-15 15Z',fg);c.rotate(Math.PI/3)
      }
      circle(0,0,8,fg)
    }else{
      if(i===0)circle(13,-16,11,fg)
      path('M-39 8L-8 -28 6 0 18 -8 38 8 13 5 8 15 -10 -10 -20 5Z',fg)
      for(let j=0;j<3;j++){
        c.translate(0,5.8)
        line('M-29 9Q-18 1 -6 9T17 9L27 5',fg,3.3)
      }
    }
    c.restore()
  }
  for(const [i,[bg,fg,title,subtitle,vertical,place]] of designs.entries()){
    c.save();c.translate(0,i*136)
    box(0,0,1024,136,bg)
    frame(11,10,1002,116,fg,2)
    mon(i,109,68,102)
    label(title,472,53,542,71,fg,i<2?0:1)
    speed(subtitle,473,104,449,25,fg)
    for(let j=0;j<6;j++){
      c.save();c.translate(787+j*33,21)
      path('M27 0L54 0 17 92 -10 92Z',fg);c.restore()
    }
    for(const x of [21,1003])for(const y of [22,114]){
      circle(x,y,5,'#8d887a');circle(x,y,3,carbon)
    }
    c.restore()
    for(let k=0;k<2;k++){
      c.save();c.translate((i+4*k)*128,544)
      box(0,0,128,480,k?fg:bg)
      const ink=k?bg:fg
      frame(9,9,110,462,ink,2)
      if(!k)mon(i,64,67,87)
      else{
        box(17,18,94,72,ink)
        speed('0'+[7,4,3,9][i],63,53,80,69,fg)
        speed('KASANE',64,111,84,19,bg)
      }
      const s=k?['競技中','峠走行会','整備班','撮影中'][i]:vertical
      for(const [j,glyph] of [...s].entries()){
        label(glyph,64,132+269*(.5+j)/s.length,84,Math.min(73,256/s.length),ink,i<2?0:1)
      }
      box(18,415,92,2,ink)
      speed(k?'COURSE':place,64,443,93,22,ink)
      c.restore()
    }
  }
  return finish()
}
