import {random,TAU} from '../sim/math'

export function press(seed:number){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=1024
  const c=sheet.getContext('2d')!,rng=random(seed)
  const ivory='#fff1cc',navy='#142e37',sea='#256579',ink='#202626',red='#b73825',ochre='#dcb868',blue='#326983'
  const box=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  function circle(x:number,y:number,r:number,m:string){
    c.fillStyle=m;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  }
  function path(d:string,col:string){c.fillStyle=col;c.fill(new Path2D(d))}
  function line(d:string,col:string,w=2){c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(d))}
  function frame(x:number,y:number,w:number,h:number,col:string,d=2){
    c.strokeStyle=col;c.lineWidth=d;c.strokeRect(x+d/2,y+d/2,w-d,h-d)
  }
  function label(t:string,x:number,y:number,w:number,h:number,col=ivory,k=0,i:CanvasTextAlign='center'){
    c.textBaseline='middle';c.textAlign=i
    const face=['"Hiragino Mincho ProN","Yu Mincho",Georgia,serif','"Hiragino Sans","Yu Gothic",Arial,sans-serif','Georgia,serif'][k]
    c.font='800 '+h+'px '+face
    c.fillStyle=col;c.fillText(t,x,y,w)
  }
  function finish(){
    const pixels=c.getImageData(0,0,1024,1024)
    for(let i=0;i<pixels.data.length;i+=4){
      const d=(rng()-.625)*23
      for(let j=0;j<3;j++)pixels.data[i+j]+=d
    }
    c.putImageData(pixels,0,0)
    return sheet
  }
  return {c,rng,ivory,navy,sea,ink,red,ochre,blue,box,circle,path,line,frame,label,finish}
}
