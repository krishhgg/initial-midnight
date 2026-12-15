import {Camera} from '../src/render/camera'
import {DeckSight} from '../src/render/park-sight'
import {Sphere,Vector3} from 'three'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {cars} from '../src/sim/cars'
import {Vehicle,idle} from '../src/sim/dynamics'
import {parking,flightStart,deckY,parkingBoundary,rise,rampGrade,plantIslands} from '../src/sim/parking'
import {parkingContact,parkingRoad,skyDeck,downRamp,rooftopPoint} from '../src/sim/parking-road'
import {bayGate,nanko,shiosai} from '../src/sim/roads'
import {overhead} from '../src/sim/canopies'
import {surfaceAt} from '../src/sim/yard'
import {contact,resolveWalls} from '../src/sim/race'
import {directions,Navigation,pin} from '../src/sim/navigation'
import {spawnSites} from '../src/sim/session'
import {underCover,enclosure,surfaceWater} from '../src/sim/tunnel'
import {distance} from '../src/sim/math'

const {west,east,gate,base,north,south,front,slot,lip,half,stairs,straight,turn,loop,top,storey}=parking
const site=spawnSites.find(o=>o.road===parkingRoad)!
test('Nanko has five eased ramps, nine bends and a single departure from Bay Gate',()=>{
  assert.equal(parkingRoad.at(0).x,bayGate.points[26].x)
  assert.equal(parkingRoad.at(0).z,bayGate.points[26].z)
  assert.ok(Math.abs(bayGate.points[29].z-front)<1e-8)
  assert.ok(Math.abs(bayGate.points[23].z-slot)<1e-8)
  for(let x=west-.4;x<east+.5;x+=.076){
    assert.ok(Math.abs((rise(x+.0001)-rise(x-.0001))/.0002-rampGrade(x))<1e-6)
    assert.ok(rampGrade(x)<=.068)
  }
  for(let i=0;i<stairs;i++){
    const s=flightStart(i)
    assert.equal(parkingRoad.at(s).y,deckY(i))
    assert.equal(parkingRoad.at(s+straight).y,deckY(i+1))
    assert.ok(Math.abs(parkingRoad.at(s+straight+turn*.5).bend-1/parking.radius)<.00001)
  }
  assert.equal(parkingRoad.at(parkingRoad.length).y,top)
  for(const r of [nanko,shiosai]){
    for(const p of r.points)if(p.x>gate&&p.z>411)assert.notEqual(surfaceAt(p.x,p.z,p.y)?.road,parkingRoad)
  }
})
test('axles and route projections hold their own level on every landing and ramp',()=>{
  for(let s=9;s<parkingRoad.length;s+=.227){
    for(const d of [-7,-5,0,5,7]){
      const p=parkingRoad.at(s,d)
      const q=surfaceAt(p.x,p.z,p.y+.1*Math.sin(s))
      assert.ok(q?.road===parkingRoad)
      assert.ok(Math.abs(q.s-s)<1e-6&&Math.abs(p.y-q.y)<1e-6&&Math.abs(d-q.offset)<1e-6)
      assert.ok(q.edge<.98)
    }
  }
  for(const r of [skyDeck,downRamp]){
    for(let s=.5;s<r.length;s+=.47){
      const p=r.at(s,3.43)
      const q=r.along(p.x,p.z,s-.31)
      assert.ok(Math.abs(q.s-s)<.23)
      assert.ok(Math.abs(q.d-3.43)<.03)
    }
  }
})
test('a route to the roof passes through all five floors, and can be driven back down',()=>{
  assert.ok(site&&site.s===rooftopPoint)
  const ramp=pin(1800,518)
  const junction={road:bayGate,s:bayGate.points[26].s}
  assert.equal(ramp.road,parkingRoad)
  for(const [a,b] of [[junction,ramp],[ramp,junction]]){
    const r=directions(a,b)
    assert.ok(Math.abs(r.length-rooftopPoint)<.001)
    assert.equal(r.parts.length,1)
    const car=new Vehicle(cars[4])
    const nav=new Navigation({...b,name:'Nanko'},r.at(0))
    let arrived=false
    for(let d=0;d<r.length;d+=1.54){
      car.place(r.at(d))
      arrived=nav.step(car,.05)
      assert.equal(arrived,r.length-d<14)
      if(!arrived)assert.ok(Math.abs(nav.remaining-(r.length-d))<.38)
    }
    assert.equal(arrived,true)
  }
})
test('vertical separation isolates contacts, rainfall and enclosure',()=>{
  const a=new Vehicle(cars[2]),b=new Vehicle(cars[0])
  for(let i=0;i<stairs;i++){
    const s=flightStart(i)+46
    const p=parkingRoad.at(s)
    a.place(p)
    const dry=i===stairs-1?0:1
    assert.equal(overhead(p.x,p.y,p.z),dry)
    assert.equal(surfaceWater(1,a.road),1-dry)
    assert.ok(Math.abs(enclosure(a.road)-.871*dry)<.001)
    if(i===stairs-1)continue
    b.place(parkingRoad.at(s+loop))
    assert.ok(distance(a,b)<1e-6&&Math.abs(b.y-a.y-storey)<1e-6)
    assert.equal(contact(a,b),false)
  }
  assert.equal(overhead(1800,top,south),0)
  assert.equal(overhead(1800,base+storey,south),1)
})
test('free driving is possible on the roof, with solid ramp curb, plant rooms and perimeter',()=>{
  const v=new Vehicle(cars[5])
  for(const x of [1774,1791,1838,1862])for(const z of [498,506,516,530]){
    const p=surfaceAt(x,z,top)
    assert.ok(p?.road===parkingRoad&&p.y===top&&p.edge<0)
  }
  for(const [x,z,h] of [[1800,slot+lip+.41,top],[1800,slot-.4,deckY(2)+rise(1800)],
    [1800,front+.4,deckY(1)+rise(1800)],[gate+3,north+half-.32,base],
    ...plantIslands.map(([,b,c,d])=>[c+.45,(b+d)*.5,top])]){
    v.place({...parkingRoad.at(10),x,z,y:h,a:0})
    const q=parkingBoundary(v.x,v.z,v.y)!
    for(let step=0;step<45;step++){v.step(idle,0);resolveWalls(v)}
    assert.ok(parkingBoundary(v.x,v.z,v.y)!.clearance>q.clearance+.19,JSON.stringify([x,z,h,q,[v.x,v.z,v.y],parkingBoundary(v.x,v.z,v.y)]))
    assert.ok(Math.abs(v.y-h)<.28)
  }
})

test('chase and long photo orbits stay under the beams and on the car side of the parapet',()=>{
  const cam=new Camera()
  const v=new Vehicle(cars[6])
  let count=0
  for(let s=9.1;s<parking.length;s+=7.623)for(const d of [-6.42,0,6.42]){
    for(let k=0;k<24;k++)for(let mode=0;mode<3;mode++){
      const photo=mode!==0
      const p=parkingRoad.at(s,d)
      v.place(p)
      if(photo){
        cam.orbit=k*Math.PI/12+.103
        cam.tilt=mode===1?.834:-.187
        cam.zoom=mode===1?2.492:2.166
        cam.display(v,0)
      }else{
        v.a+=k*Math.PI/12
        cam.chase(v,1/60,false,true)
      }
      const eye=cam.camera.position
      count++
      const problem=(kind:string,n:number,x:number,y:number,z:number)=>{
        const key=(photo?'photo ':'chase ')+kind
        assert.fail(key+' at '+[s,d,k,mode,p.x,p.y,p.z,x,y,z,n].map(a=>a.toFixed(2)).join(' '))
  
      }
      for(let i=1;i<=16;i++){
        const t=i/16
        const x=v.x+(eye.x-v.x)*t,z=v.z+(eye.z-v.z)*t
        const y=v.y+.76+(eye.y-v.y-.76)*t
        const contact=parkingContact(x,z,v.y)
        if(!contact){if(x>=parking.gate+.2&&v.y<35.95)problem('escape',t,x,y,z);continue}
        const h=contact.y
        const gap=y-h
        const r=parkingBoundary(x,z,v.y)
        if(gap<.113)problem('below',-gap,x,y,z)
        if(underCover(parkingRoad,contact.s)&&gap>2.811)problem('soffit',gap,x,y,z)
        if(r&&r.clearance<.125&&(y<38.312||underCover(parkingRoad,p.s)))problem('wall',-r.clearance,x,y,z)
      }
    }
  }
  assert.ok(count>40000)
})

test('deck visibility leaves a clear view across landings, along each ramp and through the stairwell',()=>{
  const sight=new DeckSight()
  const point=(x:number,y:number,z:number,r=.11)=>new Sphere(new Vector3(x,y,z),r)
  const inside=(x:number,y:number,z:number)=>{
    const eye=new Vector3(x,y,z)
    assert.ok(sight.prepare(eye,eye))
  }
  for(let k=0;k<stairs;k++){
    const eye=deckY(k)+rise(1800)+1.4
    inside(1800,eye,north)
    assert.equal(sight.hidden(point(1800,eye,south)),eye<top)
    assert.equal(sight.hidden(point(1800,eye,front-34)),false)
    assert.equal(sight.hidden(point(1839,deckY(k)+rise(1839)+1.339,north)),false)
    if(k>0)assert.equal(sight.hidden(point(1800,eye-storey,north)),true)
    if(k<stairs-1)assert.equal(sight.hidden(point(1800,eye+storey,north)),true)
  }
  inside(1765.5,18.33,501.11)
  assert.equal(sight.hidden(point(1765.5,24.557,501.11)),false)
  inside(1812.42,19.132,south)
  assert.equal(sight.hidden(point(1812.42,24.708,south)),true)
  assert.equal(sight.hidden(point(1812.42,21.6,south,1.937)),false)
  assert.equal(sight.hidden(point(1813.13,19.622,578,1)),false)
})
