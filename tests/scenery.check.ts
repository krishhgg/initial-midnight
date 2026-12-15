import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Sphere,Vector3} from 'three'
import {transform,type Instance} from '../src/render/mesh'
import {Neighborhood} from '../src/render/visibility'
import {Scenery} from '../src/render/scenery'
import {random} from '../src/sim/math'

test('active scenery preserves camera cutoffs, all instance data and draw order after fast travel',()=>{
  const items:Instance[]=[],rng=random(66491)
  for(let i=0;i<6117;i++){
    const x=rng()*3100-1628,z=rng()*1183-336,y=rng()*131
    const matrix=transform(x,y,z,rng()*6,[rng()+.1,rng()+.12,rng()+.38],rng()-.5,rng()-.5)
    items.push({
      matrix,sphere:new Sphere(new Vector3(.216,.551,.041),rng()*47.296).applyMatrix4(matrix),mesh:'species'+i%31,
      min:rng()*64,max:i%301===0?6000:rng()*671,cast:i%2===0,reflect:i%5!==0,event:i%23===1,
      deck:i%311===0?{x,z,y,w:16,h:3,d:.12}:undefined,detail:i%3===0?1:i%5===0?2:undefined,
      data:[i%27,rng(),rng()*195,rng()-.54],tint:[rng(),rng(),rng()]
    })
  }
  const model=new Neighborhood(items)
  const store=new Scenery(model.clusters)
  const previous=new Map<Instance,string>()
  let recycled=0,checks=0
  for(const [x,z] of [[0,0],[25,-12],[1050,362],[-941,669],[-311,336],[100000,-40000],[0,0]]){
    const eye=new Vector3(x,84,z)
    model.move(eye)
    store.move(eye)
    assert.equal(store.candidates,model.candidates)
    assert.equal(store.active.length,model.active.length)
    for(let i=0;i<model.active.length;i++){
      const a=model.active[i],b=store.active[i]
      assert.equal(b.range,a.range)
      assert.equal(b.shadow,a.shadow)
      assert.equal(b.probe,a.probe)
      assert.ok(a.bounds.equals(b.bounds))
      assert.equal(a.objects.length,b.objects.length)
      for(let j=0;j<a.objects.length;j++){
        const p=a.objects[j],q=b.objects[j]
        assert.ok(p.sphere.equals(q.sphere))
        for(const key of ['mesh','cast','reflect','event','min','max','detail','deck'] as const)assert.equal(q[key],p[key])
        for(const [u,v] of [[p.tint,q.tint],[p.data,q.data],[p.matrix.elements,q.matrix.elements]]){
          for(let k=0;k<u.length;k++)assert.equal(Math.fround(u[k]),Math.fround(v[k]))
        }
        assert.equal(p.data[2],q.data[2])
        for(let k=12;k<15;k++)assert.equal(p.matrix.elements[k],q.matrix.elements[k])
        if(previous.has(q)&&previous.get(q)!==p.mesh)recycled++
        previous.set(q,p.mesh)
        checks++
      }
    }
  }
  assert.ok(checks>5000)
  assert.ok(recycled>1200)
})
