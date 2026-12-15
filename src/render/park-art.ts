export function pierSigns(c:CanvasRenderingContext2D){
  const paper='#ffecd1',red='#c43c2f',teal='#12455a',gold='#edb858'
  function base(tile:number,bg:string,w=256){
    c.setTransform(1,0,0,1,tile%8*256,Math.floor(tile/8)*128)
    c.fillStyle=bg;c.fillRect(0,0,w,128)
    c.fillStyle=paper;c.fillRect(6,7,w-12,114)
    c.fillStyle=bg;c.fillRect(10,11,w-20,106)
  }
  function label(t:string,x:number,y:number,size:number,width:number,color=paper,face='"Hiragino Sans", "Yu Gothic", sans-serif'){
    c.font='900 '+size+'px '+face
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=color;c.fillText(t,x,y,width)
  }
  function wheel(x:number,y:number,r:number){
    c.strokeStyle=gold;c.lineWidth=3
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r
      c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(px,py);c.stroke()
      c.fillStyle=[paper,red,gold][j%3]
      c.fillRect(px-3.8,py-4,8,9)
    }
    c.lineWidth=4;c.beginPath();c.moveTo(x-r*.42,y+r*1.23);c.lineTo(x,y);c.lineTo(x+.42*r,y+r*1.23);c.stroke()
  }
  base(344,teal,512)
  wheel(67,57,38)
  label('青湖遊園地',283,47,62,338)
  label('A O I    •    L A K E S I D E   P A R K',292,97,21,348,gold)
  base(346,teal)
  label('AOI',133,68,112,193,gold,'Impact,sans-serif')
  base(347,red)
  label('観覧車',127,39,43,225)
  label('¥ 600',127,88,51,218)
  base(348,red,512)
  label('きっぷ売場',208,64,74,333)
  label('TICKETS',424,65,41,113,paper,'Impact,sans-serif')
  base(350,teal,512)
  label('花火大会',195,62,76,304)
  label('青湖',405,64,61,131,gold)
  for(const [i,[name,bg,seal]] of [['たこ焼き','#9f2a1d','本場'],['やきとり','#144645','炭火'],
    ['かき氷','#d06e23','天然'],['わたあめ','#834763','名物']].entries()){
    base(352+i*2,bg,512)
    label(name,229,66,88,376)
    c.fillStyle=red;c.fillRect(424,24,59,81)
    label(seal[0],453,44,34,53);label(seal[1],453,84,34,53)
  }
  c.resetTransform()
}
