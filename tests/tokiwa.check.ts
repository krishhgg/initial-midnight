import assert from 'node:assert/strict'
import {test} from 'node:test'
import {gorge} from '../src/sim/roads'
import {riverSpan,tokiwaSurvey} from '../src/sim/tokiwa'
import {surfaceAt} from '../src/sim/yard'
import {Camera} from '../src/render/camera'
import {cars} from '../src/sim/cars'
import {Vehicle} from '../src/sim/dynamics'

test('both ends, all crossbeams and two sidewalks share the Shiro centreline and bank',()=>{
  const {start,end,nodes,length,panels,seat,bay,rib,roof}=tokiwaSurvey(gorge)
  assert.equal(roof.length,panels+1)
  assert.ok(Math.abs(end-start-seat*2-panels*bay)<.00001)
  for(let j=0;j<=panels;j++){
    const s=seat+bay*j,k=(nodes.length-1)*s/length,i=Math.floor(k)
    const [x,y,z,c,v,b]=nodes[i].map((a,m)=>a+(nodes[i+1][m]-a)*(k-i))
    for(const d of [-7.942,-rib,0,rib,7.942]){
      const p=gorge.at(start+s,d)
      assert.ok(Math.hypot(x+d*c-p.x,y+d*b-p.y,z+d*v-p.z)<.004)
    }
  }
})

test('the Tokiwa portals and walkway stay clear of photo and chase cameras in both directions',()=>{
  const cam=new Camera()
  const v=new Vehicle(cars[4])
  const {start,end,seat,bay,roof}=riverSpan(gorge)
  let samples=0
  for(let s=start-14;s<end+14;s+=1.987)for(const d of [-3.923,0,3.923]){
    const p=gorge.at(s,d)
    for(let j=0;j<18;j++)for(let k=0;k<3;k++){
      v.place(p)
      const angle=Math.PI*j/9
      if(k===0){
        v.a+=angle
        cam.chase(v,1/60,false,true)
      }else{
        cam.orbit=angle
        cam.tilt=k===1?.934:-.133
        cam.zoom=2.49
        cam.display(v,0)
      }
      const eye=cam.camera.position
      for(let i=1;i<=23;i++){
        const t=i/23
        const r=surfaceAt(v.x+(eye.x-v.x)*t,v.z+(eye.z-v.z)*t,v.y)
        assert.ok(r)
        if(r.s<start-.42||r.s>end+.42)continue
        const u=(Math.min(end-r.s,r.s-start)-seat)/bay
        const h=v.y+.76+(eye.y-v.y-.76)*t-r.y
        const k=Math.floor(u)
        const top=u<.887?100:u<1.106?6.211-Math.max(0,r.d-3.747)*.864:roof[k]+(roof[k+1]-roof[k])*(u-k)-.51-Math.max(0,r.d-3.61)*.782
        if(h<.111||h>top||r.d>=5.125)assert.fail(JSON.stringify({s,d,j,i,u,h,top,right:r.d}))
        samples++
      }
    }
  }
  assert.ok(samples>131000)
})
