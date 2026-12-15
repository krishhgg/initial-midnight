import assert from 'node:assert/strict'
import {Box3,Triangle,Vector3} from 'three'
import {frame,lookouts} from '../src/render/lookouts'
import {nearest} from '../src/sim/roads'
import type {World} from '../src/render/mesh'

// Check the assembled models. A clear root does not rule out branches
// through the crowd or an exposed leg downhill of the platform.
export function checkLookouts(world:World){
  const problems:string[]=[]
  const test=new Vector3(),tri=new Triangle()
  const pos=new Vector3(),other=new Vector3()
  const vertices:Vector3[]=[]
  const seen=new Set<string>()
  for(const site of lookouts){
    const m=frame(site),inv=m.clone().invert()
    const tag=site.road.id+' @'+site.s+' '
    const depth=site.press?.968:1.77
    const width=site.press?2.731:5.31
    const exclusion=new Box3(new Vector3(-width,.085,-depth),new Vector3(width+.86,site.press?2.22:2.98,depth))
    const center=new Vector3(0,1.012,0).applyMatrix4(m)
    const crowd=[]
    let frames=0,racers=0
    for(const obj of world.objects){
      if(center.distanceToSquared(obj.sphere.center)>(obj.sphere.radius+7.211)**2)continue
      const name=obj.mesh
      if(name.startsWith('local')){
        const foot=new Vector3().setFromMatrixPosition(obj.matrix).applyMatrix4(inv)
        const row=site.press?0:Math.floor((depth-foot.z)/1.18)
        assert.ok(Math.abs(foot.y-row*.368)<.001,tag+'feet on incorrect level')
        assert.ok(foot.x> -width+.29&&foot.x<width-.938,tag+'stairs obstructed')
        assert.ok(Math.abs(foot.z)<depth-.318)
        if(obj.event)racers++
        seen.add(name)
        crowd.push(foot)
        continue
      }
      const rail=name.startsWith('stand')
      if(!rail&&!/^(?:cedar|maple|matsu|sakura|pole|power|crag|stone|take|azalea|basalt|rock|sasa|bracken|susuki|tuft|sedge|grass)/.test(name))continue
      const deck=name==='standPress'||name==='standDeck'
      const {vertices:data,indices}=world.meshes.get(name)!
      const xyz=new Float32Array(data.buffer,data.byteOffset,data.length/4)
      if(deck)frames++
      if(rail){
        let edge=Infinity,ground=-Infinity
        for(let j=0;j<xyz.length;j+=8){
          pos.fromArray(xyz,j).applyMatrix4(obj.matrix)
          edge=Math.min(edge,nearest(pos.x,pos.z)?.edge??999)
          if(deck&&xyz[j+1]<-2.28)ground=Math.max(ground,pos.y-world.ground!(pos.x,pos.z)!.y)
        }
        if(edge<2.177)problems.push(tag+name+' road buffer '+edge)
        if(ground>-.02)problems.push(tag+name+' foot above ground '+ground)
      }else{
        const t=inv.clone().multiply(obj.matrix)
        for(let i=0;i<xyz.length/8;i++)(vertices[i]??=new Vector3()).fromArray(xyz,8*i).applyMatrix4(t)
        for(let i=0;i<indices.length;i+=3){
          tri.set(vertices[indices[i]],vertices[indices[i+1]],vertices[indices[i+2]])
          if(!exclusion.intersectsTriangle(tri))continue
          problems.push(tag+name+' cuts through gallery at '+tri.getMidpoint(test).toArray().map(v=>v.toFixed(2)))
          break
        }
      }
    }
    assert.equal(crowd.length,site.crew.length,tag+'attendance')
    assert.equal(frames,1)
    assert.ok(racers>0&&crowd.length-racers>=3)
    for(const [i,f] of crowd.entries()){
      for(const o of crowd.slice(i+1))assert.ok(other.copy(f).sub(o).length()>.625)
    }
  }
  for(const type of ['Zoom','Video','Applause','Scarf','Marshal'])assert.ok(seen.has('local'+type))
  assert.deepEqual(problems,[])
}
