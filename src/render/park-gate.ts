import {parking,deckY} from '../sim/parking'
import {Geometry,transform,white,type Surface,type World} from './mesh'
import {picture,signCase} from './park-signs'
import {lod} from './park-kit'

const {edge,north,front,slot,base,top}=parking
const pearl:Surface=[0xe6e6de,208,.512,.187]
const zinc:Surface=[0xabafa9,208,.409,.487]
const asphalt:Surface=[0x4e5553,207,.793]
const green:Surface=[0x155954,208,.407,.124]
const midnight:Surface=[0x273f47,208,.484,.311]
const sand:Surface=[0xe6b746,206,.427,.109]
const lime:Surface=[0x92ffae,209,.237,.117,1.025]
const cold:Surface=[0xf2ebe1,209,.22,.104,1.048]
const post:Surface=[0x424441,166,.531,.359]
const red:Surface=[0xc93f12,208,.297,.185]
const led:Surface=[0xff5c2a,209,.344,.112,2.751]
const west=-Math.PI*.5

function guidePylon(w:World){
  const o=new Geometry()
  const x=1735.86,z=499.69
  o.box([x,base+.351,z],1.571,.767,3.387,asphalt)
  for(const s of [-1,1]){
    const q=z+s*.794
    o.box([x,base+4.347,q],.614,8.527,.474,midnight)
    o.box([x,base+.789,q],.936,.156,.783,zinc)
    for(let j=0;j<3;j++){
      o.box([x,base+1.001+j*.358,q],.641,.145,.498,sand)
    }
  }
  o.box([x,base+6.79,z],1.474,7.316,3.189,midnight)
  o.box([x-.76,base+6.722,z],.173,6.904,2.935,green)
  o.box([x-.844,base+4.384,z],.086,1.113,2.341,post)
  picture(o,6,x-.858,base+8.756,z,2.747,2.736,west,.827)
  picture(o,24,x-.861,base+6.531,z,2.691,.832,west,.526)
  picture(o,31,x-.869,base+4.868,z,1.793,1.421,west,.372)
  for(const s of [-1,1]){
    const q=z+s*1.623
    const yaw=s>0?0:Math.PI
    picture(o,6,x,base+9.167,q,1.414,1.559,yaw,.616)
    picture(o,19,x,base+7.562,q,1.381,.681,yaw,.718)
    // The direction of an approach arrow reverses on the south face.
    picture(o,s>0?36:37,x,base+6.316,q,1.381,.894,yaw,.823)
    o.box([x,base+4.652,q],1.282,.666,.111,post)
    for(const i of [-1,0,1]){
      o.tube([x+.365*i,base+4.657,q],[x+.365*i,base+4.657,q+s*.119],.098,lime,10)
    }
  }
  o.box([x,base+10.556,z],1.634,.16,3.311,pearl)
  o.box([x,base+10.673,z],1.421,.073,3.136,green)
  w.register('park/streetPylon',o,981)
  w.light([x-1.066,base+5.827,z],[.17,.547,.824],7.239,true)
}
function marquee(w:World){
  const o=new Geometry()
  const x=edge-.846,pz=500.078
  // A tall projecting blade is visible above cars waiting at the crossing.
  o.box([x,base+15.411,pz],1.487,23.142,4.676,green)
  o.box([x-.781,base+15.391,pz],.113,23.142,4.442,pearl)
  for(const s of [-1,1]){
    o.box([x-.962,base+15.469,pz+s*2.247],.389,23.249,.179,midnight)
    o.box([x-1.173,base+15.441,pz+s*2.247],.073,22.524,.091,cold)
    for(let j=0;j<5;j++)o.box([x-.863,base+4.643+j*4.79,pz+s*2.136],.639,.117,.317,zinc)
  }
  picture(o,6,x-.881,top+.708,pz,3.861,3.817,west,.649)
  for(let i=0;i<4;i++){
    const y=deckY(i+1)+1.607
    signCase(o,i+1,x-.969,y,pz,3.496,3.461,west,.309)
  }
  o.box([x,top+3.064,pz],1.841,.116,4.886,zinc)
  for(const u of [x-1.118,x+.294])for(const v of [pz-2.031,pz+2.031]){
    o.tube([u,top+3.083,v],[u,top+3.31,v],.069,post,8)
    o.tube([u,top+3.31,v],[u,top+3.453,v],.084,led,8)
  }
  w.register('park/blade',o,1326)
}

export function gatehouse(w:World){
  guidePylon(w)
  marquee(w)
  lod(w,'parkAwning',transform(edge-.381,base,north,west),112,581)
  lod(w,'parkBooth',transform(1739.53,base,496.491,Math.PI),63,267)
  w.add('parkHour',transform(1741.301,base+2.279,497.718,Math.PI),27)
  w.add('parkMinute',transform(1741.301,base+2.279,497.702,Math.PI),27)
  // The attendant and the open service window face towards the car.
  w.add('localMill1',transform(1739.481,base+.279,496.053,-2.797,1.006),61,white,[12,2.184,0,2])
  for(const s of [-1,1]){
    const pz=s===1?slot+.472:front-.477
    lod(w,'parkArm',transform(1735.971,base,pz,west),65,178)
    w.light([1738.562,base+3.527,north+s*3.931],[.987,.879,.714],6.134,true)
  }
  w.light([1739.513,base+2.652,495.342],[1,.607,.319],4.657)
  w.light([1734.684,base+4.321,482.474],[.359,.854,.626],7.289)
  w.light([1734.684,base+4.321,491.183],[.959,.336,.179],6.151)
  const o=new Geometry()
  // Height bar suspended from the canopy, padded bollards and a catch drain.
  for(const pz of [480.1,493.595])o.tube([1738.093,base+3.172,pz],[1738.093,base+3.97,pz],.012,zinc,6)
  for(let j=0;j<45;j++){
    const v=480.094+j*.3
    o.tube([1738.093,base+3.142,v],[1738.093,base+3.142,v+.301],.073,j%2?sand:post,8)
  }
  signCase(o,31,1738.009,base+3.309,north,1.495,.773,west,.217)
  for(const pz of [front-.196,slot+.197]){
    const x=1733.279
    o.tube([x,12.022,pz],[x,13.286,pz],.109,red,10)
    for(let i=0;i<3;i++){
      const y=base+.813+i*.151
      o.tube([x,y,pz],[x,y+.066,pz],.112,pearl,10)
    }
    o.box([x,base+1.306,pz],.219,.057,.212,post)
    o.box([x,base+1.367,pz],.146,.086,.153,led)
  }
  for(const x of [1733.708,1745.986]){
    o.box([x,base+.009,north],.293,.016,15.48,post)
    for(let i=0;i<86;i++){
      const pz=front+.091+i*.18
      o.box([x,base+.018,pz],.281,.009,.053,zinc)
    }
  }
  w.register('park/booth',o,198)
}
