import {press} from './press'
import {TAU} from '../sim/math'
import {deckName} from '../sim/parking'

export const floorColors=['#f2b534','#159e91','#bf3e63','#2a69a5','#dc5c29','#365e74']
export function lotTile(id:number){
  if(id<16)return [id%8*128,Math.floor(id/8)*128,128,128] as const
  if(id<24)return [id%4*256,id<20?256:352,256,96] as const
  if(id<26)return [id%2*512,448,512,144] as const
  if(id<30)return [(id-26)*256,592,256,192] as const
  if(id<38)return [(id-30)*128,784,128,128] as const
  return [(id-38)*64,912,64,112] as const
}

export function parkingArt(){
  const {c,box,circle,path,line,frame,label,finish}=press(97223)
  const paper='#faf9ee',blue='#1267a4',slate='#152836',amber='#ffb914',red='#d6261f'
  const write=(name:string,x:number,y:number,w:number,h:number,color=paper)=>label(name,x,y,w,h,color,1)
  function tile(id:number,bg:string,draw:()=>void){
    const [x,y,w,h]=lotTile(id)
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
    box(0,0,w,h,bg);draw();c.restore()
  }
  function arrow(x:number,y:number,size:number,a:number,color=paper){
    c.save();c.translate(x,y);c.rotate(a);c.scale(size/100,size/100)
    path('M-10 50V-14L-34 9L-48 -6L0 -53L48 -6L34 9L10 -14V50Z',color)
    c.restore()
  }
  function pier(x:number,y:number,s:number,m:string){
    c.save();c.translate(x,y);c.scale(s,s)
    path('M0 74V16H13L30 43V16H43V74H31L13 46V74Z',m)
    path('M49 16H87V53H62V74H49ZM62 28V41H75V28Z',m)
    for(let k=0;k<2;k++){
      c.translate(0,12)
      line('M0 70Q11 62 22 70T44 70T66 70T88 70',m,4)
    }
    c.restore()
  }
  for(let i=0;i<6;i++){
    tile(i,floorColors[i],()=>{
      const text=i?paper:slate
      write(deckName(i),64,62,102,82,text)
      write('N A N K O',64,107,89,13,text)
    })
  }
  tile(6,blue,()=>{frame(5,5,118,118,paper,4);write('P',64,64,99,107)})
  tile(7,paper,()=>{circle(64,64,58,red);circle(64,64,47,paper);write('10',64,65,81,57,slate)})
  tile(8,'#134456',()=>{arrow(64,45,57,0);write('上 り',64,99,97,33)})
  tile(9,amber,()=>{arrow(64,45,57,0,slate);write('出 口',64,99,94,33,slate)})
  tile(10,red,()=>{write('徐',64,38,77,50);write('行',64,88,77,51)})
  tile(11,red,()=>{circle(64,64,56,paper);circle(64,64,51,red);box(22,54,84,20,paper)})
  tile(12,'#175f5f',()=>{
    path('M17 87H36V72H55V57H74V42H93V27H111V102H17Z',paper)
    arrow(45,36,47,TAU/8)
  })
  tile(13,slate,()=>{
    arrow(48,24,24,0);arrow(80,24,24,Math.PI)
    frame(22,45,84,69,paper,5)
    for(const x of [42,64,86]){
      circle(x,61,6,paper);box(x-8,69,16,17,paper)
      for(const s of [-6,1])box(x+s,83,5,19,paper)
    }
  })
  tile(14,red,()=>{write('消火栓',64,52,108,47);write('HYDRANT',64,89,97,16)})
  tile(15,paper,()=>{
    c.save();c.translate(64,46);c.rotate(-.24)
    box(-32,-17,68,29,slate);path('M-33 -12L-45 -21V16L-33 8Z',slate)
    c.restore();box(82,59,8,15,slate);box(82,69,28,7,slate);box(107,51,6,32,slate)
    write('防犯カメラ',64,97,109,19,slate)
  })
  const longSigns=[
    ['屋 上 へ','TO ROOF',0],['出 口','EXIT',0],
    ['中央階段','STAIRS',-1],['入 口','ENTRANCE',0],
    ['急カーブ','SHARP TURN',1],['急カーブ','SHARP TURN',-1],
    ['事前精算機','PAY STATION',1],['出 口','EXIT',0]
  ] as const
  longSigns.forEach(([jp,en,dir],i)=>{
    const tint=i===1||i===7?amber:i===4||i===5?'#b9311b':i===2?'#236e62':slate
    tile(16+i,tint,()=>{
      const m=tint===amber?slate:paper
      const x=i===7?128:dir>0?95:163
      write(jp,x,39,151,38,m)
      write(en,x,75,151,16,m)
      if(i!==7)arrow(dir>0?211:45,49,59,dir*Math.PI*.5,m)
    })
  })
  for(const i of [0,1])tile(24+i,i?slate:paper,()=>{
    const tint=i?paper:slate
    pier(18,5,1.177,i?'#49dacc':'#207974')
    write('南港立体駐車場',314,57,363,55,tint)
    write('N A N K O     P A R K I N G',314,108,349,22,tint)
  })

// Each return bend has a different port print. The foreground and
  // overlapping inks are drawn at the scale of the long lobby panels.
  const captions=['南 港','椿 浦','白 鷺','潮 騒']
  const roman=['NANKO','TSUBAKI','HAKURO','SHIOSAI']
  for(let k=0;k<4;k++)tile(k+26,floorColors[k+1],()=>{
    const shade=['#08655f','#752549','#173b6e','#872e16'][k]
    const light=['#77ddbf','#f59198','#79c8dc','#f8c749'][k]
    circle(189,62,41,k===1?light:paper)
    if(k===0){
      for(let i=0;i<9;i++){
        c.save();c.translate(0,i*14)
        const w='M-10 78Q10 67 30 78T70 78T110 78T150 78T190 78T230 78T270 78'
        path(w+'V95H-10Z',i%2?shade:light);line(w,paper,3);c.restore()
      }
      path('M99 109L229 109L207 126H116ZM153 63L122 101H153ZM161 33L162 102H211Z',paper)
    }else if(k===1){
      line('M266 78Q182 75 129 130T21 178M160 109Q132 104 128 83',shade,6)
      for(const [x,y,r] of [[176,82,40],[218,115,31],[123,125,45],[236,58,23],[78,148,18]]){
        c.save();c.translate(x,y);c.scale(r/24,r/24)
        for(let j=0;j<5;j++){
          c.rotate(TAU/5)
          path('M0 0Q-23 -16 -5 -23L0 -19L3 -24Q20 -13 0 0Z',paper)
        }
        circle(0,0,5,shade)
        for(let j=0;j<7;j++){c.rotate(TAU/7);box(-1,4,2,6,amber)}
        c.restore()
      }
    }else if(k===2){
      path('M0 87L49 71L132 92L215 57L258 70V190H0Z',light)
      path('M24 156L87 110L129 37L202 118L261 166H24Z',paper)
      path('M20 150L108 76L97 102L126 73L132 87L166 93L166 78L242 135L275 175H0Z',shade)
      path('M77 139L124 100L110 122L170 110L132 136L70 148Z',light)
      path('M0 132L38 121L104 146L174 137L233 116L260 127L260 171H0Z',shade)
    }else{
      path('M0 110L92 93L231 122L265 112V176H0Z',light)
      path('M27 113H117L194 125H270V170H0Z',shade)
      line('M100 120L121 80H202L221 132M92 68H250M137 45H193L222 69M137 45L100 68M122 66V84M189 44V84',shade,6)
      for(let i=0;i<10;i++)box(i*29,141+9*(i%2),23,4,paper)
    }
    box(0,163,256,30,shade)
    write(captions[k],57,41,92,33)
    write(roman[k],57,71,91,14)
    write('N A N K O',50,178,78,11); write('PORT SERIES   /   0'+(k+1),180,178,132,11)
  })
  tile(30,'#d5d7cf',()=>{
    write('駐車券',64,15,77,16,slate)
    box(17,31,94,43,slate);write('券をお取りください',64,52,88,14,'#81d9a4')
    box(22,82,84,13,'#1c2b2c');box(31,85,68,5,amber)
    circle(40,111,9,red);circle(78,111,9,'#358774');circle(108,111,9,slate)
  })
  tile(31,paper,()=>{
    write('高さ制限',64,37,108,23,red);write('2.8 m',64,84,97,43,slate)
    for(let i=0;i<9;i++){box(i*16,5,8,9,amber);box(i*16,113,8,9,amber)}
  })
  tile(32,'#1d8b5c',()=>{write('非常口',64,48,113,31);arrow(64,92,35,-Math.PI/2)})
  tile(33,blue,()=>{circle(46,23,10,paper);line('M46 37L52 69H81L97 102L109 97M51 49H78M36 55A31 31 0 1 0 82 92',paper,9)})
  tile(34,paper,()=>{frame(6,6,116,116,red,5);write('注意',64,44,94,37,red);write('歩行者優先',64,86,98,18,slate)})
  tile(35,amber,()=>{write('出口精算',64,43,112,25,slate);write('24 H',64,86,111,40,slate)})
  for(let i=0;i<2;i++)tile(36+i,slate,()=>{
    for(let j=0;j<3;j++)arrow(27+j*37,64,41,Math.PI*(i?-.5:.5),'#ffa143')
  })
  for(let j=0;j<16;j++)tile(38+j,'#354048',()=>{
    write(String(1+j).padStart(2,'0'),32,56,51,59)
    box(8,91,48,3,'#8f9a94')
  })
  return finish()
}
