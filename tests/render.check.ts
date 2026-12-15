import { gunzipSync } from 'node:zlib'
import { clearance, depthAt, moor } from '../src/render/soundings'
import { timber,timberPoint,millHeight } from '../src/sim/timber'
import { nanase } from '../src/sim/roads'
import { withinCove } from '../src/sim/cove'
import {doorMargin} from '../tools/arm-check'
import {seat} from '../src/sim/seat'
import { pipeClearance } from '../tools/exhaust-check'
import { deckClearance } from '../tools/deck-clearance'
import { footpaths } from '../tools/footpath-check'
import { blockedLetters } from '../tools/frontage-check'
import { premises,trades } from '../src/sim/market'
import { checkLookouts } from '../tools/lookout-check'
import { surfaceAt } from '../src/sim/yard'
import { railClearance } from '../src/sim/valley'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { Geometry,geometryPages,World,library } from '../src/render/mesh'
import { terrain } from '../src/render/terrain'
import { forestBatch } from '../src/render/draw'
import { divideBody,hoodDepth,hoodIndices,insideBody } from '../src/render/saloon'
import { Flock,flight,flightTime,startle } from '../src/render/birds'
import { hoofCenters } from '../src/render/sika'
import { streets } from '../src/render/streets'
import { place } from '../src/render/place'
import { Neighborhood } from '../src/render/visibility'
import { Understory } from '../src/render/understory'
import { coating } from '../src/render/coatings'
import { optics } from '../src/render/headlights'
import { paintOptions } from '../src/sim/session'
import { Camera, paintRGB } from '../src/render/camera'
import {sectors,skyline} from '../src/render/cityglass'
import {gallery,galleryHeight,gallerySite} from '../src/sim/nanase'
import {spans,brookX,brookY} from '../src/sim/brook'
import {ribs} from '../src/sim/rockface'
import {housing,yardPoint} from '../src/sim/houses'
import { roads, nearest, riverX, riverY, elevation } from '../src/sim/roads'
import { cars } from '../src/sim/cars'
import { Vehicle } from '../src/sim/dynamics'

test('factory finishes and each selectable paint preserve their coating when uploaded', ()=>{
  const choices=[...cars.map(c=>c.paint),...paintOptions]
  const samples=choices.map(color=>coating(paintRGB(color)))
  assert.equal(new Set(samples).size,choices.length)
  assert.ok(samples.every(d=>d!==.318&&Math.abs(d)<=1))
  assert.ok(coating(paintRGB(cars[2].paint))>coating(paintRGB(cars[0].paint)))
  assert.ok(coating(paintRGB(paintOptions[0]))<0)
})

test('model library and scene stay valid after rebuilding all road furniture', async ()=>{
  Object.assign(globalThis,{window:{KASANE_MESH:readFileSync('./public/kasane.mesh').toString('base64')}})
  const world=new World(await library())
  Reflect.deleteProperty(globalThis,'window')
  for(const c of cars){
    const mesh=world.meshes.get(c.id)!
    let saved=0
    for(const body of [mesh,world.meshes.get(c.id+'_lite')!]){
      const offset=17,end=offset+body.indices.length
      const output=new Uint32Array(end+1).fill(0xffffffff)
      const {glass,seats}=divideBody(body,output,offset,2,true)
      saved+=body===mesh?seats:-seats
      assert.ok(glass>700&&seats>1800)
      assert.equal(output[offset-1],0xffffffff)
      assert.equal(output[end],0xffffffff)
      const next=[offset,end-seats-glass,end-glass]
      for(let j=0;j<body.indices.length;j+=3){
        const kind=body.vertices[body.indices[j]*32+19]
        const layer=insideBody(kind)?1:kind===2||kind===63||kind===121||kind===137?2:0
        const start=next[layer]
        for(let v=0;v<3;v++)if(output[start+v]!==body.indices[j+v])assert.fail(body.name+' changed source face '+j/3)
        next[layer]+=3
      }
      assert.deepEqual(next,[end-seats-glass,end-glass,end])
      if(body===mesh){
        const sorted=output.subarray(offset,end)
        const high=sorted.subarray(0,sorted.length-glass-seats)
        assert.ok(body.shell&&body.shell.length<high.length*.54)
        const size=mesh.vertices.byteLength/32
        const boundaries=(faces:Uint32Array)=>{
          const edges=new Set<number>()
          function toggle(a:number,b:number){
            const key=Math.min(a,b)*size+Math.max(a,b)
            if(!edges.delete(key))edges.add(key)
          }
          for(let j=0;j<faces.length;j+=3){
            const a=faces[j],b=faces[j+1],c=faces[j+2]
            if(a>=size||b>=size||c>=size||a===b||a===c||b===c)assert.fail(body.name+' invalid triangle')
            toggle(a,b);toggle(b,c);toggle(c,a)
          }
          return edges
        }
        const before=boundaries(high),after=boundaries(body.shell)
        assert.equal(before.size,after.size,c.id+' count of exposed edges')
        for(const e of before)if(!after.has(e))assert.fail(c.id+' shifted a seam at '+e)
        const cut=hoodIndices(c,mesh,sorted,sorted.length-glass)
        const p=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.byteLength/4)
        let cursor=0
        for(let i=0;i<sorted.length;i+=3){
          const a=sorted[i],b=sorted[i+1],d=sorted[i+2]
          const front=Math.min(p[a*8+2],p[b*8+2],p[d*8+2])
          if(front> -hoodDepth(c)+.001||mesh.vertices[a*32+19]===2)continue
          if(cut.output[cursor]!==a||cut.output[cursor+1]!==b||cut.output[cursor+2]!==d)assert.fail(c.id+' missing hood face '+i/3)
          assert.equal(cursor<cut.size,i<sorted.length-glass)
          cursor+=3
        }
        assert.equal(cursor,cut.size+cut.glass)
        assert.ok(cut.size>5000&&cursor<.53*sorted.length)
      }
    }
    assert.ok(saved>mesh.indices.length*.171,c.id+' middle level misses the expected reduction')
    for(const outlet of pipeClearance(mesh,c)){
      const which=c.id+' tailpipe at '+outlet.x
      assert.deepEqual(outlet.hits,{},which+' intersects another panel')
      assert.ok(Math.max(Math.abs(outlet.cap+.109),Math.abs(outlet.deep+.109))<.00005,which+' bore depth')
      assert.ok(outlet.min>.755&&outlet.min<.81,which+' inner wall')
    }
    assert.ok(mesh.indices.length>50000)
    for(const part of ['_wheel','_brake','_dash','_steering','_arms']){
      assert.ok(world.meshes.has(c.id+part),c.id+' missing '+part)
    }
    for(const name of [c.id,c.id+'_wheel']){
      const small=world.meshes.get(name+'_lite')!,high=world.meshes.get(name)!
      assert.ok(small.indices.length<high.indices.length*.24)
      assert.ok(Math.abs(small.bounds.radius-high.bounds.radius)<.041,'distant silhouette '+name)
    }
    const wheel=world.meshes.get(c.id+'_wheel')!.vertices
    const remote=world.meshes.get(c.id+'_wheel_far')!
    const caliper=world.meshes.get(c.id+'_brake_lite')!
    assert.ok(remote.indices.length<world.meshes.get(c.id+'_wheel_lite')!.indices.length*.4)
    assert.ok(caliper.indices.length<world.meshes.get(c.id+'_brake')!.indices.length*.14)
    assert.ok(Math.abs(remote.bounds.radius-world.meshes.get(c.id+'_wheel')!.bounds.radius)<.008)
    const contour=new DataView(remote.vertices.buffer,remote.vertices.byteOffset,remote.vertices.byteLength)
    const limits=new Map<number,number>()
    for(let j=0;j<contour.byteLength;j+=32){
      const kind=contour.getUint8(j+19)
      const radius=Math.hypot(contour.getFloat32(j+4,true),contour.getFloat32(j+8,true))
      limits.set(kind,Math.max(limits.get(kind)??0,radius))
    }
    assert.ok(Math.abs(limits.get(56)!-c.radius)<1e-6&&limits.get(57)!>.65*c.radius&&limits.get(58)!>.48*c.radius)
    const tread=new DataView(wheel.buffer,wheel.byteOffset,wheel.byteLength)
    const cuts=new Set<number>()
    let highest=0,outer=0,raised=0
    for(let i=0;i<tread.byteLength;i+=32){
      const kind=tread.getUint8(i+19)
      if(kind!==56)continue
      const x=tread.getFloat32(i,true),y=tread.getFloat32(i+4,true),z=tread.getFloat32(i+8,true)
      const r=Math.hypot(y,z)
      highest=Math.max(highest,r);outer=Math.max(outer,x)
      if(r>c.radius-.0023)cuts.add(Math.round(Math.atan2(z,y)*500))
      if(x>c.tireWidth*.524&&r>c.radius*.811&&r<c.radius*.892)raised++
    }
    assert.ok(cuts.size>340&&raised>80,c.id+' tread blocks and raised lettering')
    assert.ok(Math.abs(highest-c.radius)<.0001&&Math.abs(outer-c.tireWidth*.523)<.003,c.id+' tyre dimensions')
    const room=doorMargin(mesh,c)
    assert.ok(room.count>140&&room.margin>.001,c.id+' sleeve intersects door trim '+JSON.stringify(room))
    const position=seat(c)
    const dials=[position.tach,position.speed,...position.dials]
    const helmet={min:1,max:0,n:0}
    const data=new DataView(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.byteLength)
    const kinds=new Map<number,number>()
    const relief=new Set<number>()
    const lenses=[new Vector3(),new Vector3()]
    const panes=[[],[]] as Vector3[][]
    const count=[0,0]
    const gear=Array.from({length:4},()=>new Set<number>())
    let minX=0,maxX=0,front=0,rear=0
    for(let i=0;i<data.byteLength;i+=32){
      const x=data.getFloat32(i,true),y=data.getFloat32(i+4,true),z=data.getFloat32(i+8,true)
      assert.ok(Number.isFinite(x+y+z)&&y>.042&&y<c.height+.134,c.id+' body height '+y)
      minX=Math.min(minX,x);maxX=Math.max(maxX,x)
      front=Math.min(front,z);rear=Math.max(rear,z)
      const kind=data.getUint8(i+19)
      kinds.set(kind,(kinds.get(kind)??0)+1)
      if(kind===100){
        const sky=data.getUint8(i+23)/255
        helmet.min=Math.min(helmet.min,sky)
        helmet.max=Math.max(helmet.max,sky)
        helmet.n++
      }
      if(kind>=217&&kind<=225){
        const g=dials[kind-217]
        assert.ok(g,c.id+' unidentified instrument')
        assert.ok(Math.abs(data.getFloat32(i+24,true)-position.x-g.x)<.0002,c.id+' gauge centre x')
        assert.ok(Math.abs(data.getFloat32(i+28,true)-position.y-.013-g.y)<.0002,c.id+' gauge centre y')
      }
      if(kind===180){
        const u=data.getInt16(i+12,true)/32767,v=data.getInt16(i+14,true)/32767
        const n=new Vector3(u,v,1-Math.abs(u)-Math.abs(v)).normalize()
        assert.ok(n.z>.829&&x*n.x<0,c.id+' mirror points away from the driver')
        panes[+(x>0)].push(n)
      }
      if(kind===137){
        const h=data.getFloat32(i+24,true),q=data.getFloat32(i+28,true)
        const side=+(x>0)
        const s=Math.sin(.657),c=Math.cos(.657)
        lenses[side].add(new Vector3(x,h+c*(y-h)-s*(z-q),q+c*(z-q)+s*(y-h)))
        count[side]++
      }
      if(kind===123&&z>1.7)relief.add(Math.floor(x*200))
      if(kind===124){
        const wheel=data.getFloat32(i+24,true),weight=data.getFloat32(i+28,true)
        assert.equal(wheel,(x>0?1:0)+(z>0?2:0))
        assert.ok(weight>=0&&weight<=1)
        gear[wheel].add(Math.floor(weight*10))
      }
    }
    assert.ok(helmet.n>1200&&helmet.max-helmet.min>.19,c.id+' cabin lighting')
    for(const k of [37,101,214,215,216,226,227,228])assert.ok((kinds.get(k)??0)>50,c.id+' absent cabin surface '+k)
    for(const j of dials.keys())assert.ok((kinds.get(217+j)??0)>=6,c.id+' absent gauge '+j)
    for(const wheel of gear){
      assert.ok(wheel.size>=9&&wheel.has(0)&&wheel.has(10),c.id+' suspension weights')
    }
    assert.ok(relief.size>19,c.id+' has overlapping or missing letters on the rear badges')
    // Both mirrors extend outside the measured body width.
    for(const pane of panes){
      assert.ok(pane.length>=280,c.id+' missing convex mirror')
      const slope=pane.map(p=>p.x)
      assert.ok(Math.max(...slope)-Math.min(...slope)>.087,c.id+' flat mirror')
    }
    assert.ok(minX<-c.width/2-.123&&maxX>c.width/2+.123,c.id)
    assert.ok(front<-c.length/2+.01&&rear>c.length/2-.01,c.id)
    const popups=['ae86','fd','nsx'].includes(c.id)
    const lights=popups?[59,60,61,62,137]:[76]
    if(popups){
      const [x,y,z]=optics[c.id]
      for(const [i,v] of lenses.entries()){
        assert.ok(count[i]>300)
        v.multiplyScalar(1/count[i])
        const error=v.distanceTo(new Vector3(i?x:-x,y,z))
        assert.ok(error<.009,c.id+' lamp is '+error+' m off its projector')
      }
    }
    // Resolve the nearest sheet in the inner, exposed part of each grille.
    // A hidden closing panel can otherwise poke through between the tubes.
    const pitch=.003
    const n=30
    const grid=new Float32Array(n*n).fill(10),kind=new Uint8Array(n*n)
    const a=new Vector3(),b=new Vector3(),d=new Vector3()
    const at=(i:number,p:Vector3)=>{
      const j=mesh.indices[i]*32
      return p.set(data.getFloat32(j,true),data.getFloat32(j+4,true),data.getFloat32(j+8,true))
    }
    for(let i=0;i<mesh.indices.length;i+=3){
      at(i,a);at(i+1,b);at(i+2,d)
      if(Math.min(a.z,b.z,d.z)>-.5*c.length+.24)continue
      const x0=Math.max(0,Math.ceil((Math.min(a.x,b.x,d.x)-.194)/pitch))
      const x1=Math.min(n-1,Math.floor((Math.max(a.x,b.x,d.x)-.194)/pitch))
      const y0=Math.max(0,Math.ceil((Math.min(a.y,b.y,d.y)-.244)/pitch))
      const y1=Math.min(n-1,Math.floor((Math.max(a.y,b.y,d.y)-.244)/pitch))
      if(x0>x1||y0>y1)continue
      b.sub(a);d.sub(a)
      const det=b.x*d.y-b.y*d.x
      if(Math.abs(det)<1e-9)continue
      for(let j=y0;j<=y1;j++)for(let k=x0;k<=x1;k++){
        const x=.194+k*pitch-a.x,y=.244+j*pitch-a.y
        const t=(x*d.y-d.x*y)/det,u=(b.x*y-b.y*x)/det
        if(t<0||u<0||t+u>1)continue
        const h=a.z+b.z*t+d.z*u,p=j*n+k
        if(h<grid[p]){
          grid[p]=h
          kind[p]=data.getUint8(mesh.indices[i]*32+19)
        }
      }
    }
    assert.ok(!grid.includes(10))
    const intrusion=kind.filter(v=>v===1).length
    assert.ok(intrusion<=n,c.id+' paint covers '+intrusion+' grille samples')
    for(const kind of [1,2,3,4,14,37,63,75,...lights]){
      assert.ok((kinds.get(kind)??0)>=8,c.id+' missing surface type '+kind)
    }
  }
  const people=[...Array.from({length:10},(_,i)=>String(i)),'Zoom','Video','Applause','Scarf','Marshal','Mill0','Mill1','Skipper','Inspector']
  for(const [i,id] of people.entries()){
    const name='local'+id
    const near=world.meshes.get(name)!,mid=world.meshes.get(name+'_mid')!,far=world.meshes.get(name+'_lite')!
    assert.ok(mid.indices.length<near.indices.length*.49,name+' intermediate model')
    assert.ok(far.indices.length<near.indices.length*.10&&far.indices.length<mid.indices.length,name+' distant model')
    for(const mesh of [near,mid,far]){
      const v=new DataView(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.length)
      const joints=new Set<number>(),materials=new Set<number>()
      const centers=new Set<number>()
      const hair=new Set<number>()
      let face=0,torso=0,trousers=0
      for(let j=0;j<v.byteLength;j+=32){
        const part=v.getFloat32(j+24,true),weight=v.getFloat32(j+28,true)
        const joint=Math.round(part)
        assert.ok(Math.abs(joint-part)<.0001&&Math.abs(joint)<=(i<10?13:20))
        assert.ok(weight>=-.0001&&weight<=1.0001)
        joints.add(joint)
        const kind=v.getUint8(j+19)
        if(joint===5&&kind===128&&v.getFloat32(j+4,true)>1.49)face++
        if(joint===0&&kind===131)torso++
        if(kind===132)trousers++
        if(kind===133||kind===134){
          assert.equal(Math.abs(joint),12)
          const center=v.getFloat32(j,true)-(weight-.5)*.032
          assert.ok(center*Math.sign(joint)>.028&&Math.abs(center)<.034,mesh.name+' iris')
          centers.add(Math.round(center*1e5))
        }
        if(mesh===near&&kind===231){
          assert.equal(joint,5)
          hair.add(Math.round(100*weight))
        }
        materials.add(kind)
      }
      for(const id of [-2,-1,0,1,2,5])assert.ok(joints.has(id),mesh.name+' joint '+id)
      assert.ok(face>=80&&torso>=80&&trousers>=80,mesh.name+' missing face or clothing '+[face,torso,trousers])
      assert.equal(centers.size,2,mesh.name+' eye and iris share the same origin on each side')
      for(const id of [-13,-12,12,13])assert.ok(joints.has(id),mesh.name+' eyelid '+id)
      const gesture=i>=10&&i<15?i+6:id==='Skipper'?14:id==='Inspector'?15:0
      if(gesture)assert.ok(joints.has(gesture),mesh.name+' lacks hand rig')
      if(mesh===near){
        assert.ok(hair.has(0)&&hair.has(100)&&hair.size>=5,name+' hair ribbon mapping')
        for(const kind of [128,129,131,132,133,134])assert.ok(materials.has(kind),name+' surface '+kind)
      }
    }
  }
  for(const [i,trade] of trades.entries()){
    const id=premises(trade)
    const full=world.meshes.get(id)!
    for(const suffix of ['', '_lite','_far']){
      const mesh=world.meshes.get(id+suffix)!
      if(suffix)assert.ok(mesh.indices.length<full.indices.length*.36,mesh.name+' silhouette')
      for(const slope of [0,.213])assert.equal(blockedLetters(mesh,i,slope),0,mesh.name+' obscured lettering')
    }
    for(const tag of ['tradeBoard','tradeFlag'])assert.ok(world.meshes.has(tag+i))
  }
  const buildings=[...world.meshes.keys()].filter(s=>/^(?:inn\d|shop(?:Ginza)?\d|office\d|pole)$/.test(s))
  assert.equal(buildings.length,24)
  for(const name of buildings){
    const full=world.meshes.get(name)!,far=world.meshes.get(name+'_lite')!
    assert.ok(far.indices.length<full.indices.length*.30,name)
    // Keep signs, glass and animated billboards registered across the switch.
    const artwork=(mesh:typeof full)=>{
      const v=new DataView(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.length)
      const points=[]
      for(let j=0;j<v.byteLength;j+=32){
        if(![14,33,78].includes(v.getUint8(j+19)))continue
        points.push([0,4,8,24,28].map(k=>v.getFloat32(j+k,true).toFixed(4)).join('/'))
      }
      return points.sort()
    }
    assert.deepEqual(artwork(full),artwork(far),name)
  }
  terrain(world)
  // Interpolate the actual terrain triangles below the lane stripes and
  // along the driving line. Sampling elevation() alone misses steep banks.
  const height=(i:number,j:number)=>{
    const a=Math.floor(i/48)*48,b=Math.floor(j/48)*48
    const vertices=world.meshes.get('hill/'+a+'/'+b)!.vertices
    const data=new Float32Array(vertices.buffer,vertices.byteOffset,vertices.byteLength/4)
    return data[(i-a+(j-b)*49)*8+1]
  }
  for(const r of roads){
    for(let s=0;s<r.length;s+=1.25)for(const f of [-.5,-.421,-.251,0,.251,.421,.5]){
      const p=r.at(s,f*r.width),i=Math.floor(p.x/3),j=Math.floor(p.z/3)
      const u=p.x/3-i,v=p.z/3-j
      const h=height(i,j)*(1-Math.max(u,v))+height(i+1,j+1)*Math.min(u,v)+
        (u>v?(u-v)*height(i+1,j):(v-u)*height(i,j+1))
      assert.ok(Math.abs(world.ground!(p.x,p.z)!.y-h)<1e-5)
      if(p.y-h<.061)assert.fail(r.id+' has exposed ground at '+s)
    }
  }
  const bounds=new Map(Array.from(world.meshes,([name,mesh])=>[name,mesh.bounds]))
  const herbs=new Understory(world.ground,bounds)
  let groups=0,minimum=Infinity
  const species=new Set<string>()
  for(const plots of herbs.index.values())for(const plot of plots){
    const local=herbs.populate(plot)
    for(const obj of local.objects){
      const a=obj.matrix.elements
      const road=nearest(a[12],a[14])
      const y=world.ground!(a[12],a[14])!
      assert.ok(Number.isFinite(obj.sphere.radius)&&Math.abs(y.y-.014-a[13])<.0001)
      assert.ok(Math.abs(a[1]-a[0]*y.dx-a[2]*y.dz)<.0001)
      assert.ok(Math.abs(a[9]-a[8]*y.dx-a[10]*y.dz)<.0001)
      assert.ok(local.bounds.distanceToPoint(obj.sphere.center)<=-obj.sphere.radius+.0001)
      assert.ok(!road||road.edge>1.09,`${obj.mesh} grew on ${road?.road.id} at ${road?.s} (${road?.edge})`)
      minimum=Math.min(minimum,road?.edge??100)
      species.add(obj.mesh)
      groups++
    }
  }
  assert.ok(groups>140000&&minimum<1.75)
  assert.equal(species.size,19)
  for(const kind of ['grass0','grass1','stump0','stump1','stump2','windfall0','windfall1','windfall2'])assert.ok(species.has(kind))
  const root=new Vector3(0,214,-1042)
  herbs.move(root,[])
  const patches=herbs.previous.slice()
  const fingerprints=patches.map(p=>p.active!.objects.slice(0,3).map(o=>o.matrix.elements))
  herbs.move(new Vector3(910,12,681),[])
  assert.ok(patches.every(p=>!p.active))
  herbs.move(root,[])
  assert.deepEqual(herbs.previous.map(p=>p.active!.objects.slice(0,3).map(o=>o.matrix.elements)),fingerprints)
  streets(world)
  place(world)
  checkLookouts(world)
  // Check the triangles of the actual terrain, including interpolation
  // across the graded driveway and the bank beyond the cutting.
  for(let v=4.968;v<timber.north;v+=.428)for(let u=timber.west;u<timber.east;u+=.425){
    if(v<timber.front&&Math.abs(u)>timber.gate)continue
    const {x,z}=timberPoint(u,v)
    const ground=world.ground!(x,z)!.y
    const gap=millHeight(u,v,nanase)-ground
    assert.ok(gap>-.002,'Rock above Hoshino slab at '+[u,v,gap])
  }
  for(const name of ['sugiCrane','sugiLine','sugiLoad','sugiLift','sugiShed','sugiTruck','sugiGate']){
    assert.ok(world.objects.some(item=>item.mesh===name))
    assert.ok(world.meshes.has(name+'_lite'))
  }
  const glass=skyline(world)
  const towers=world.objects.filter(o=>/^nanko[0-9]+$/.test(o.mesh))
  assert.ok(towers.length>=96)
  assert.ok(glass.every(Number.isFinite))
  for(const building of towers){
    const sector=building.data[2]
    assert.ok(sector>0,building.mesh+' missing reflected neighbours')
    let visible=0
    for(let i=sector;i<sector+sectors;i++){
      const begin=glass[4*i],end=glass[4*i+1]
      assert.ok(begin>0&&begin<=end&&end*4<=glass.length)
      for(let j=begin*4;j<end*4;j+=8){
        assert.ok(glass[j]<glass[j+4]&&glass[j+1]<glass[j+5]&&glass[j+2]<glass[j+6])
        assert.notEqual(Math.fround(building.data[1]),glass[j+7])
        visible++
      }
    }
    assert.ok(visible>0)
  }
  for(const home of housing){
    for(const u of [-1,0,1])for(const v of [-1,0,1]){
      const p=yardPoint(home,home.rx*u,home.rz*v)
      const ground=world.ground!(p.x,p.z)!.y
      assert.ok(ground<home.y-.046&&ground>home.bottom+.082)
    }
  }
  for(const name of ['sakae0','sakae5','sakae11','shopHill0','shopHill5']){
    const close=world.meshes.get(name)!,small=world.meshes.get(name+'_lite')!,far=world.meshes.get(name+'_far')!
    assert.ok(close.indices.length>5000&&small.indices.length<close.indices.length*.31)
    assert.ok(far.indices.length<small.indices.length)
  }
  const underGallery=(s:number)=>s>=gallery.start&&s<=gallery.end
  const support=new Vector3()
  const bays=world.objects.filter(o=>o.mesh==='galleryBay')
  assert.equal(bays.length*gallery.bay,gallery.end-gallery.start)
  assert.equal(world.objects.filter(o=>/^rockface\d+$/.test(o.mesh)).length,ribs)
  assert.equal(world.objects.filter(o=>/^jizo\d+$/.test(o.mesh)).length,6)
  const boxes=deckClearance(world)
  assert.ok(boxes.samples>=16500&&boxes.checks>500)
  assert.deepEqual(boxes.hits,[])
  const walks=footpaths(world)
  assert.equal(walks.visitors,59)
  assert.ok(walks.steps>500)
  assert.deepEqual(walks.hits,[])
  const lamps=world.objects.filter(o=>o.mesh==='kodoLamp')
  const atCove=lamps.filter(o=>withinCove(o.sphere.center.x,o.sphere.center.z))
  assert.equal(lamps.length-atCove.length,10,'Nanase stair lamps')
  assert.equal(atCove.length,2,'Tsubaki stair lamps')
  const shore=world.objects.filter(o=>withinCove(o.sphere.center.x,o.sphere.center.z))
  assert.equal(shore.filter(o=>/^funaya\d$/.test(o.mesh)).length,48)
  assert.equal(shore.filter(o=>/^hamaya(?:Shop)?\d$/.test(o.mesh)).length,43)
  assert.equal(shore.filter(o=>/^tsubaStore\d$/.test(o.mesh)).length,7)
  assert.equal(shore.filter(o=>o.mesh==='tsubaCross').length,4)
  assert.equal(shore.filter(o=>o.mesh==='tsubaBench').length,4)
  assert.equal(shore.filter(o=>o.mesh==='tsubaNet').length,3)
  assert.equal(shore.filter(o=>o.mesh==='tsubaCooler').length,1)
  assert.equal(shore.filter(o=>o.mesh.startsWith('tsubaClothes')&&o.data[0]===63).length,8)
  assert.equal(shore.filter(o=>o.mesh.startsWith('local')&&o.data[3]===3).length,4)
  for(const obj of world.objects){
    if(!/^(?:rockface\d|jizo\d|kodo)/.test(obj.mesh))continue
    const model=world.meshes.get(obj.mesh)!
    const small=world.meshes.get(obj.mesh+'_lite')
    if(!obj.mesh.startsWith('kodoFlag')){
      assert.ok(small&&small.indices.length<model.indices.length*.67)
      assert.ok(Math.abs(small.bounds.radius-model.bounds.radius)<.56)
    }
    const bank=obj.mesh.startsWith('rockface')
    for(const mesh of [model,...(small?[small]:[])]){
      const data=mesh.vertices
      const coords=new Float32Array(data.buffer,data.byteOffset,data.byteLength/4)
      for(let i=0;i<coords.length;i+=8){
        support.fromArray(coords,i).applyMatrix4(obj.matrix)
        const q=nearest(support.x,support.z)!
        assert.ok(q.edge>(bank?1.89:.711),obj.mesh+' too near the carriageway at '+q.s)
      }
    }
  }
  for(const span of spans){
    const obj=world.objects.find(o=>o.mesh===span.name)!
    assert.ok(obj)
    const road=roads.find(r=>r.kind==='nanase')!
    const start=road.points[span.first].s,end=road.points[span.last].s
    const mid=road.at((start+end)*.5)
    assert.ok(Math.abs(brookX(mid.z)-mid.x)<.78)
    assert.ok(mid.y-brookY(mid.z)>7.6)
    for(const suffix of ['','_lite']){
      const model=world.meshes.get(obj.mesh+suffix)!
      const data=model.vertices
      const coords=new Float32Array(data.buffer,data.byteOffset,data.byteLength/4)
      let headroom=Infinity,edge=Infinity
      for(let i=0;i<coords.length;i+=8){
        support.fromArray(coords,i).applyMatrix4(obj.matrix)
        const q=road.project(support.x,support.z,span.first-2,span.last+2)
        const h=support.y-q.y
        if(h>.124&&h<5.23)edge=Math.min(edge,q.edge)
        if(q.edge<.531&&h>.124)headroom=Math.min(headroom,h)
      }
      assert.ok(headroom>5.6,obj.mesh+' low beam at '+headroom+' m')
      assert.ok(edge>.632,obj.mesh+' crosses the edge at '+edge+' m')
    }
  }
  for(const obj of world.objects){
    if(!obj.mesh.startsWith('gallery')&&!obj.mesh.startsWith('wing/'))continue
    const data=world.meshes.get(obj.mesh)!.vertices
    const xyz=new Float32Array(data.buffer,data.byteOffset,data.byteLength/4)
    for(let i=0;i<xyz.length;i+=8){
      support.fromArray(xyz,i).applyMatrix4(obj.matrix)
      const {u,v}=gallerySite(support.x,support.z)
      if(Math.abs(v)>5.09)continue
      assert.ok(support.y-galleryHeight(u)>5.018,'low beam '+obj.mesh)
    }
  }
  const water=gunzipSync(readFileSync('./src/render/bakes/soundings.bin'))
  const boats=moor(world,water).moorings
  assert.ok(boats.length>144)
  for(const boat of boats){
    assert.ok(depthAt(water,boat.x,boat.z)>.317)
    assert.equal(clearance(water,boat.x,boat.z),4.5)
  }
  const flock=new Flock(world,water)
  for(const orbit of flock.sky){
    for(let j=0;j<701;j++){
      const a=j*Math.PI*2/701
      const x=orbit.x+orbit.r*Math.sin(a),z=orbit.z+orbit.r*Math.cos(a)
      const height=orbit.y+(orbit.egret?1.46:3.92)*Math.sin(2*a)-.15
      const ceiling=x<1100&&z<704?world.ground!(x,z)?.y??0:clearance(water,x,z)
      assert.ok(height>ceiling+1.31,'Flight obstruction at '+[x,z,height,ceiling].join(' '))
    }
  }
  assert.ok(flock.perches.length>44)
  for(const bird of flock.perches){
    const start=flight(bird,0)
    assert.ok(Math.hypot(start.x-bird.x,start.y-bird.y,start.z-bird.z)<.062)
    assert.ok(!startle(bird,16,{...bird,speed:0}))
    assert.ok(!startle(bird,16,{...bird,z:bird.z+60,speed:46}))
    assert.ok(startle(bird,16,{...bird,speed:9}))
    assert.ok(!startle(bird,17,{...bird,speed:9}))
    assert.equal(flightTime(bird,19),3)
    assert.equal(flightTime(bird,15),-1)
    assert.equal(flightTime(bird,42),-1)
    for(let i=1;i<=93;i++){
      const q=flight(bird,i*.052)
      const road=nearest(q.x,q.z)
      if(road&&road.edge<0)assert.ok(q.y-road.y>2.12,'Low takeoff '+bird.road.id+' '+bird.at)
    }
  }
  const deer=world.objects.filter(o=>o.data[0]===13)
  assert.deepEqual(new Set(deer.map(o=>o.mesh)),new Set(['sika','stag','fawn']))
  for(const animal of deer){
    const t=animal.matrix.elements
    const scale=Math.hypot(t[0],t[2])
    const road=nearest(t[12],t[14])!
    assert.ok(road.edge>3.16)
    assert.ok(Math.hypot(animal.data[2],animal.data[3])<=.198)
    for(const [x,z] of hoofCenters){
      const y=animal.data[2]*x+animal.data[3]*z
      const toe=new Vector3(x,y,z).applyMatrix4(animal.matrix)
      const ground=world.ground!(toe.x,toe.z)
      assert.ok(ground&&Math.abs(ground.y-.008-toe.y)<.009)
    }
    assert.ok(animal.sphere.radius>.59*scale)
  }
  for(const name of ['sika','stag','fawn']){
    const near=world.meshes.get(name)!,far=world.meshes.get(name+'_lite')!
    assert.ok(near.indices.length>25000&&far.indices.length<near.indices.length*.2)
    for(const mesh of [near,far]){
      const vertices=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.length/4)
      const ids=new Set<number>()
      for(let i=6;i<vertices.length;i+=8){
        const joint=Math.round(vertices[i])
        assert.ok(Math.abs(vertices[i]-joint)<.0001)
        ids.add(joint)
        assert.ok(vertices[i+1]>=-.001&&vertices[i+1]<=1.001)
      }
      for(const joint of [-5,-2,-1,0,1,2,3,4,5,6,7])assert.ok(ids.has(joint),mesh.name+' lacks joint '+joint)
    }
  }
  let formations=0
  for(const obj of world.objects){
    const {center,radius}=obj.sphere
    assert.ok(Number.isFinite(center.x+center.y+center.z+radius),obj.mesh)
    assert.ok(obj.max>=obj.min)
    if(!/^(crag|ledge|scree)/.test(obj.mesh))continue
    formations++
    const m=obj.matrix.elements
    const mesh=world.meshes.get(obj.mesh)!
    const data=new Float32Array(mesh.vertices.buffer,mesh.vertices.byteOffset,mesh.vertices.byteLength/4)
    const p=new Vector3()
    // Project the support of the whole mesh along the normal of the closest road.
    const road=nearest(m[12],m[14])
    if((!road||road.edge>radius+4)&&railClearance(m[12],m[14])>radius*1.83+6)continue
    let margin=Infinity,rail=Infinity
    for(let i=0;i<data.length;i+=8){
      p.fromArray(data,i).applyMatrix4(obj.matrix)
      if(road){
        const side=road.edge-Math.hypot(p.x-m[12],p.z-m[14])
        // The loose stone on the roof also has to clear the road from above.
        if(road.road.kind==='nanase'&&obj.mesh.startsWith('scree')&&underGallery(road.s)){
          const {u}=gallerySite(p.x,p.z)
          const height=p.y-galleryHeight(u)
          assert.ok(side>1.4||height>6.784,'scree below the catchment deck')
          margin=Math.min(margin,Math.max(side,height-5.38))
        }else margin=Math.min(margin,side)
      }
      rail=Math.min(rail,railClearance(p.x,p.z))
    }
    assert.ok(margin>1.4,obj.mesh+' too close to '+road?.road.id+' at '+road?.s+' ('+margin+' m)')
    assert.ok(rail>4.1,obj.mesh+' too close to the express at '+m[12]+', '+m[14]+' ('+rail+' m)')
  }
  assert.ok(formations>1400)
  for(const mesh of world.meshes.values()){
    const count=mesh.vertices.length/32
    if(forestBatch.test(mesh.name)){
      // The forest depth pass knows how to clip leaves. All the remaining
      // materials in these batches must be solid ground or wood.
      const materials=new Set<number>()
      for(let i=19;i<mesh.vertices.length;i+=32)materials.add(mesh.vertices[i])
      for(const k of materials){
        const branch=k===8||k===9||k===10||k===23||k>=44&&k<=54||k>=83&&k<=86||k===141||k>=174&&k<=176
        assert.ok(branch||[0,7,18,26,103,104,105].includes(k),mesh.name+' has unhandled coverage '+k)
      }
    }
    assert.ok(mesh.indices.length%3===0)
    assert.ok(mesh.indices.every(k=>k<count))
  }
  const pages=geometryPages(world.meshes.values())
  assert.deepEqual(pages.flatMap(p=>p.items.map(m=>m.name)),Array.from(world.meshes.keys()))
  assert.ok(pages.length>=2)
  for(const {vertSize,indexSize,items} of pages){
    assert.ok(Math.max(vertSize,indexSize)<=96*1024**2)
    assert.equal(vertSize,items.reduce((n,m)=>n+m.vertices.byteLength,0))
    assert.equal(indexSize,items.reduce((n,m)=>n+m.indices.byteLength+(m.shell?.byteLength??0),0))
  }
  const cells=new Neighborhood(world.objects)
  const checkPoint=new Vector3()
  for(const road of roads)for(const f of [.07,.482,.877]){
    const p=road.at(f*road.length)
    const center=checkPoint.set(p.x,p.y,p.z)
    cells.move(center)
    const active=new Set(cells.active)
    center.x+=14.993
    for(const cell of cells.clusters){
      if(active.has(cell))continue
      for(const obj of cell.objects){
        const d=obj.sphere.center.distanceToSquared(center)
        assert.ok(d>(obj.max+obj.sphere.radius)**2,obj.mesh+' disappeared too early')
      }
    }
  }
})
test('the bridge never raises the center of the river above the water',()=>{
  for(const z of [51,530]){
    for(let w=z-36;w<z+36;w+=.7){
      assert.ok(elevation(riverX(w),w)<riverY(w))
    }
  }
})
test('the chase arm stays inside barriers at all yaw angles, also after recovery',()=>{
  const camera=new Camera()
  const v=new Vehicle(cars[0])
  for(const road of roads){
    for(const side of [-1,1]){
      v.place(road.at(road.length*.711,side*(road.width*.5-.239)))
      for(let i=0;i<32;i++){
        v.a=i*Math.PI/16
        camera.chase(v,1/60,false,true)
        const p=camera.camera.position
        const point=surfaceAt(p.x,p.z)!
        assert.ok(point.edge<(point.road.urban?1.39:.69))
        assert.ok(p.y>v.y+1)
        assert.ok(camera.camera.matrixWorld.elements.every(Number.isFinite))
      }
    }
  }
})

import { enclosure, surfaceWater, westBore } from '../src/sim/tunnel'
test('both tunnel portals transition from rain to shelter without clipping the photo camera',()=>{
  const {road,start,end}=westBore
  const camera=new Camera()
  const v=new Vehicle(cars[2])
  for(const [s,dir] of [[start,1],[end,-1]]){
    const point=(d:number)=>{
      const p=road.at(s+dir*d)
      return nearest(p.x,p.z)!
    }
    assert.equal(enclosure(point(-8)),0)
    assert.equal(enclosure(point(18)),1)
    assert.equal(surfaceWater(1,point(-8)),1)
    assert.ok(surfaceWater(1,point(42))<.061)
    for(const side of [-1,1]){
      v.place(road.at(s+52*dir,side*3.56))
      for(let i=0;i<36;i++){
        camera.orbit=i*Math.PI/18
        camera.tilt=.84
        camera.zoom=1.66
        camera.display(v)
        const c=camera.camera.position
        const p=nearest(c.x,c.z)!
        assert.ok(p.d<5.4)
        assert.ok(c.y-p.y<2.1+4.71*Math.sqrt(1-(p.d/6)**2))
      }
    }
  }
})

test('Octahedral normals preserve grazing reflections on both sides of the fold',()=>{
  const mesh=new Geometry(3)
  const directions=[new Vector3(0,0,-1),new Vector3(0,-1,0),new Vector3(-1,0,0)]
  for(let i=0;i<3091;i++){
    const y=i/1545-1
    const r=Math.sqrt(Math.max(0,1-y*y))
    directions.push(new Vector3(r*Math.cos(2.39996*i),y,r*Math.sin(2.39996*i)))
  }
  for(const v of directions){
    const i=mesh.vertex([0,0,0],[v.x,v.y,v.z],[0x661122,1])
    const x=mesh.signed[i*16+6]/32767,y=mesh.signed[i*16+7]/32767
    const z=1-Math.abs(x)-Math.abs(y),f=Math.max(0,-z)
    const normal=new Vector3(x+f*(x>=0?-1:1),y+f*(y>=0?-1:1),z).normalize()
    assert.ok(normal.angleTo(v)<.00007)
  }
  assert.equal(mesh.signed.byteLength,mesh.bytes.byteLength)
})

test('low-angle photos clear the road on both sides of a bend, on a ramp and under the viaduct',()=>{
  const camera=new Camera()
  const v=new Vehicle(cars[1])
  let views=0,close=0
  for(const road of roads)for(let s=4;s<road.length;s+=113.7)for(const offset of [-1.32,1.32]){
    v.place(road.at(s,offset))
    for(let i=0;i<8;i++){
      camera.orbit=i*Math.PI/4-.137
      camera.tilt=-.124
      camera.zoom=[.61,1.13,2.784][(i+Math.floor(s))%3]
      camera.display(v,0)
      const eye=camera.camera.position
      const below=surfaceAt(eye.x,eye.z,v.y)
      assert.ok(below,road.id+' missing camera ground at '+s)
      const height=eye.y-below.y
      assert.ok(height>.177,road.id+' low photo at '+s+', '+i+' has '+height+' clearance')
      if(height<.31)close++
      views++
    }
  }
  assert.ok(views>8900&&close>2300)
})
