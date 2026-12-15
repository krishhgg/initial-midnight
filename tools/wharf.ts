import {helix,court,quay,docks,shiosai,elevation,slip} from '../src/sim/roads'
import {pedestals} from '../src/render/mio'
import {inMeet} from '../src/sim/meet'

const piers=pedestals.map(s=>helix.at(s))
if(process.env.COLUMNS)for(const {x,y,z,s} of piers)console.log([s,x,z,y].map(a=>a.toFixed(1)).join(' '))
function ground(x:number,z:number){
  if(inMeet(x,z,1))return '#'
  const p=piers.find(p=>Math.abs(p.x-x)<5.1&&Math.abs(p.z-z)<5.1)
  if(p)return 'X'
  if([court,docks,quay,shiosai,slip].some(r=>r.project(x,z).edge<4))return '+'
  const r=helix.project(x,z)
  if(r.edge<3)return r.y<19?'=':'^'
  const h=elevation(x,z)
  return h<5?'~':h<11.117?'.':h>12.001?'@':' '
}
for(let z=500;z<1100;z+=10){
  let row=''
  for(let x=1150;x<=2010;x+=10){
    const g=ground(x,z)
    row+=(x%100===0&&z%50===0&&g===' '?String((x-1000)/100):g)
  }
  console.log(z,row)
}
