import { random,TAU } from '../sim/math'

// A 64 metre run of asphalt in road coordinates. The channels describe
// cracks in the binder, shiny hot sealant and asphalt replaced by road crews.
export function paving(){
  const el=document.createElement('canvas')
  el.width=1024;el.height=4096
  const c=el.getContext('2d',{alpha:false})!
  const rng=random(86492)
  const randomRange=(a:number,b:number)=>a+(b-a)*rng()
  c.fillStyle='#000';c.fillRect(0,0,el.width,el.height)
  c.lineJoin='round';c.lineCap='round'
  c.globalCompositeOperation='lighter'
  function stroke(color:string,width:number){
    c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  // Saw-cut patches with a strip of bitumen sealing the perimeter.
  for(let j=0;j<19;j++){
    const x=randomRange(133,868)
    const y=randomRange(260,3836)
    const w=randomRange(29,128),h=randomRange(38,221)
    c.save();c.translate(x,y);c.rotate(randomRange(-.15,.15))
    c.beginPath();c.rect(-w*.5,-h*.5,w,h)
    c.fillStyle=j%3===1?'#000096':'#000051';c.fill()
    stroke('#092317',5.8);stroke('#0f610a',1.98)
    c.restore()
  }
  // Some long seals run parallel to the wheel tracks and others relieve
  // transverse cracks. Shorter fissures branch from both.
  function crack(x:number,y:number,theta:number,length:number,size:number,sealed:boolean,level:number){
    const branch:number[][]=[]
    const step=3.6+level
    const heading=theta
    c.beginPath();c.moveTo(x,y)
    for(let d=0;d<length;d+=step){
      if(y<48||y>4048||x<21||x>1003)break
      const angle=theta+randomRange(-.721,.721)
      const l=step*randomRange(.84,1.374)
      x+=l*Math.sin(angle);y+=l*Math.cos(angle)
      theta+=(heading-theta)*.197+randomRange(-.32,.32)
      c.lineTo(x,y)
      if(rng()<.047&&level<2)branch.push([x,y,theta+(rng()<.5?-1:1)*randomRange(.839,1.93),length*randomRange(.09,.397)])
    }
    stroke('#2b0703',size*2.38)
    if(sealed){stroke('#159d03',size*1.311);stroke('#423208',size*.59)}
    else stroke('#a70000',size*.622)
    for(const [u,v,a,n] of branch)crack(u,v,a,n,size*.646,false,level+1)
  }
  for(let j=0;j<38;j++){
    const seam=j%6===0
    const theta=seam?(j%4?1.564:.035):rng()*TAU
    const y=rng()*3570+184,x=seam?randomRange(109,596):randomRange(148,859)
    crack(x,y,theta,seam?randomRange(231,557):randomRange(19,198),seam?randomRange(1.9,3.08):randomRange(.74,1.94),seam||rng()<.176,0)
  }
  for(let j=0;j<31;j++){
    const x=randomRange(139,878),y=randomRange(69,4025)
    for(let i=0;i<41;i++){
      const radius=randomRange(.252,4.32)
      c.beginPath();c.arc(x+randomRange(-49,49)*rng(),y+randomRange(-58,58)*rng(),radius,0,TAU)
      c.fillStyle=rng()<.9?'#430009':'#601706';c.fill()
    }
  }
  return el
}
