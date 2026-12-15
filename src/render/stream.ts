import {tree} from './trees'
import {random,TAU,noise} from '../sim/math'
import {brookX,brookY,halfStream,fallPoint,plunge} from '../sim/brook'
import {nearest} from '../sim/roads'
import {Geometry,transform,type World,type Shape,type Surface} from './mesh'
import {cascades} from './shiro'

export function headwater(world:World){
  const flow=new Geometry(),water:Surface=[0x38595a,12,.173,0]
  // Cross sections curve along the thalweg. Carry the grade through the
  // seam between reaches instead of putting a sharp fold in the normals.
  const n=16
  for(let j=0;j<=1014;j++){
    const z=-222+j*.5,y=brookY(z)
    const x=brookX(z),width=halfStream(z)+3.45
    const slope=(brookY(z-.5)-brookY(z+.5))
    const normal:Shape=[0,1/Math.hypot(1,slope),slope/Math.hypot(1,slope)]
    for(let i=0;i<=n;i++){
      const east=x+(2*i/n-1)*width
      const k=flow.vertex([east,y,z],normal,water,east,z)
      if(i&&j)flow.face(k-n-2,k-n-1,k,k-1)
    }
  }
  world.register('nanaseStream',flow,691,false)
  cascadesAtBend(world)
  riverStones(world)
  gorgeVegetation(world)
}

function cascadesAtBend(world:World){
  const rng=random(5103387)
  const boulder=(u:number,w:number,top:number,width:number,length:number,height:number,cover=false)=>{
    const p=fallPoint(u,w),t=.594+rng()*.422
    const yaw=.987+rng()*.61-.305
    const foot=top-height
    world.add('basalt'+Math.floor(rng()*6),transform(p.x,foot,p.z,yaw,[width,height,length]),411,[t,t,t])
    if(cover&&rng()>.33){
      const size=.96+2.13*rng(),shade=.773+.215*rng()
      world.add('azalea'+Math.floor(rng()*4),transform(p.x,top-.28-height*.036,p.z,yaw,[size,size*.894,size]),
        265,[shade*.951,shade,shade*.792],[1,rng()*TAU,0,0])
    }
  }
  // The first fan lands on an exposed ledge. A narrow tongue to the
  // north and three shorter sills to the south divide the lower curtain.
  for(let w=-16;w<=16;w+=3.31){
    const wall=Math.abs(w)>7
    boulder(30.89+rng()*1.37,w,wall?133+rng()*4.8:129.38+rng()*.667,3.72,5.17,18.512,wall)
    boulder(24.43+rng()*2.47,w,wall?121+rng()*7:112.72+rng()*4.51,4.14,5.371,19.527,wall)
    boulder(16.627+rng(),w,wall?107+rng()*9:103.73+rng()*.57,4.7,5.744,18.795,wall)
    if(wall)boulder(8.314+rng()*4.3,w,90.617+10.47*rng(),4.37,5.61,10.793,true)
  }
  for(let i=0;i<32;i++){
    const u=3+rng()*37.391,w=(13.301+rng()*11.34)*(i%2===0?1:-1)
    const p=fallPoint(u,w)
    const h=world.ground!(p.x,p.z)!.y
    const rise=3+rng()*6.513
    boulder(u,w,h+rise,2.04+rng()*3.58,3.8+rng()*4.417,rise*1.753,true)
  }
  boulder(11.3,-5.46,100.317,2.716,4.421,14.712)
  boulder(9.33,3.498,97.642,2.398,3.323,12.977)
  boulder(5.87,6.264,92.85,3.142,2.11,8.713)
  boulder(9.385,6.119,97.48,2.953,3.235,12.872)
  boulder(9.173,9.713,99.975,2.779,3.512,14.33,true)
  boulder(1.74,-10.91,93.826,4.419,4.752,10.187,true)
  boulder(7.965,-1.137,94.186,2.163,2.872,10.5)
  boulder(19.61,2.197,106.793,2.418,3.645,14.232)
  boulder(24.872,-3.368,114.47,1.251,3.216,15.235)
  const {chute,finish}=cascades(world,'nanaseFalls','nanaseSpray',plunge.x,plunge.z,-plunge.dz,plunge.dx)
  chute(-3.06,-27.84,130.447,2.926,27.217,11.382,-1.207,104.36,13)
  chute(-.96,-27.753,130.384,3.713,27.39,12.72,.836,104.36,13)
  chute(3.1,-27.961,130.431,1.661,27.39,10.421,1.953,104.36,13)
  chute(-5.713,-12.914,104.492,2.792,19.14,10.756,-2.13,plunge.y,12)
  chute(-2.357,-13.712,104.47,3.973,18.723,13.64,-.32,plunge.y,12)
  chute(1.35,-13.81,104.41,2.159,18.684,12.961,1.374,plunge.y,12)
  chute(4.718,-13.874,104.396,2.712,7.28,6.423,1.297,97.69,12)
  chute(5.661,-7.167,97.742,1.482,11.886,8.2,.911,plunge.y,3)
  chute(-4.39,-8.731,100.317,1.296,14.814,10.367,.783,plunge.y,3)
  finish()
}

function riverStones(world:World){
  const rand=random(947103)
  for(let z=-200;z<273;z+=.984+rand()*1.517){
    const center=brookX(z),level=brookY(z),width=halfStream(z)
    for(const side of [-1,1]){
      const t=rand(),radius=.261+rand()**2*1.522
      const x=center+side*width*(t<.24?.231+rand()*.529:.704+rand()*.531)
      const bed=world.ground!(x,z)!.y
      const scale=Math.max(radius,Math.min(2.7,level-bed)*.32)
      const k=.683+.313*rand()
      if(bed<level+1.246){
        const y=Math.max(bed-.28,level-.83*scale)
        world.add('rock'+Math.floor(rand()*4),transform(x,y,z,TAU*rand(),[scale,scale*(.677+rand()*.768),scale*(.825+rand()*.483)],.277*rand(),.392*(rand()-.5)),
          scale>.89?248:166,[k,k,k])
      }
      const d=width+rand()*3.251
      const bank=center+d*side
      const ground=world.ground!(bank,z)!.y
      if(ground<level-.295||ground>level+2.136||(nearest(bank,z)?.edge??66)<4.71)continue
      if(ground<level+.49){
        const size=.853+.491*rand()
        world.add('reedBed'+Math.floor(rand()*3),transform(bank,ground-.115,z,1.57+.641*(rand()-.5),[size,size*1.542,size]),
          184,[k,k,.937*k],[42,TAU*rand(),184,size],false)
      }else if(rand()>.447){
        const size=.539+1.435*rand()
        world.add('azalea'+Math.floor(rand()*4),transform(bank,ground-.22,z,TAU*rand(),[size,.743*size,size]),200,
          [k,k,.913*k],[1,TAU*rand(),0,0])
      }
    }
  }
}

function gorgeVegetation(world:World){
  // Tuck the lower edge of each colony into the terrain triangle.
  // Allow low ferns to grow under both decks, leaving the arch visible.
  const rand=random(914482)
  for(let z=-208;z<264;z+=.382+rand()*.936){
    for(const side of [-1,1]){
      const count=(z< -155||z> -66&&z<82)?8:2
      for(let k=0;k<count;k++){
        const v=z+.938*(rand()-.5)
        const bank=rand()**1.47*20+.123
        const x=brookX(v)+side*(halfStream(v)+bank)
        const g=world.ground!(x,v)!
        const near=nearest(x,v)
        const separation=near?.edge??48
        const headroom=near?near.y-g.y:0
        if(x>144&&v< -155||separation<2.73&&headroom<4.392)continue
        const level=brookY(v),h=g.y-level
        if(h<-.367)continue
        const patch=noise(x*.227,z*.248)*1.581-.774
        const tone=.617+.279*rand()
        const yaw=rand()*TAU
        if((h<.213||rand()<.13+patch*.197)&&separation>2.817&&bank<11){
          const size=.271+(rand()**2)*Math.min(2.417,separation*.37)
          world.add('rock'+Math.floor(rand()*4),transform(x,g.y-.123*size,v,yaw,[size,.738*size,size*(.689+rand()*.588)],.39*(rand()-.5),.346*(rand()-.5)),169,
            [tone,tone,tone*.944],undefined,true,0,size>.72)
          continue
        }
        if(h<-.12||patch<-.63||rand()<.384)continue
        const fern=rand()<.582
        const sp=fern?rand()>.264?'bracken':'sasa':rand()>.664?'susuki':'azalea'
        const id=sp==='azalea'&&patch<-.297?2:Math.floor(rand()*2)
        const f=(.616+rand()*1.338)*(1+.34*patch)
        const size=Math.min(f,separation<2.74?.821:2.11)
        const slope=Math.hypot(g.dx,g.dz)
        const sink=.117+Math.min(.34,slope*.198)*size
        world.add(sp+id,transform(x,g.y-sink,v,yaw,[size,size*(.817+rand()*.358),size]),fern?82:172,
          [tone,.16+tone,tone*.967],[1,rand()*TAU,0,0],!fern,0,!fern)
      }
    }
  }
  const clumps=[[-.414,2.72,117,-202],[.91,1.5,113,-209],[.173,2.18,93,-213],[.33,1.82,133,-222],[.562,1.26,120,-213],
    [.633,2.157,119,-159],[.963,1.327,110,-178],[.256,2.014,56,-21],[.054,2.719,96,14],[.847,1.94,114,9],
    [.348,2.163,112,-14],[.09,1.786,104,-49],[.678,1.822,53,19],[.191,1.766,50,53]]
  for(const [species,h,x,z] of clumps){
    const y=world.ground!(x,z)!.y-.32
    if((nearest(x,z)?.edge??40)<3.81)continue
    const stem=species<.24?'maple1':species<.63?'maple2':species<.76?'maple0':'cedar1'
    const size=.388*h
    tree(world,stem,x,y,z,rand()*TAU,[size,size*(species>.76?1:.829),size],[.812,.858,.794])
  }
}
