import {readFileSync} from 'node:fs'
import {tsubaki} from '../src/sim/roads'
import {withinCove} from '../src/sim/cove'
import {library,World} from '../src/render/mesh'
import {place} from '../src/render/place'
import {VisibilityPlane,rgbPng} from './pavement-light'

Object.assign(globalThis,{window:{KASANE_MESH:readFileSync('public/kasane.mesh').toString('base64')}})
const world=new World(await library())
place(world)
const rgb=new Uint8Array(1024*1024*3)
const entry=664,ds=.055,dd=.068,edge=4.2,w=12160,h=224
for(const side of [-1,1]){
  const layer=new VisibilityPlane(w,h,ds,dd)
  let count=0
  for(const obj of world.objects){
    const {center,radius}=obj.sphere
    if(!withinCove(center.x,center.z)||center.y-radius>11.6||center.y+radius<7.71)continue
    if(!/^(?:hamaya|funaya\d|pole|tsuba|umiPier|umiKiosk|umiMarket|bicycle|drink|keitoras|fleet_wheel|lanternRack|torii|jizo|lamp|azalea|shelter|shrine|cabinet|kat|garden)/.test(obj.mesh))continue
    const p=tsubaki.project(center.x,center.z,209,541)
    if(side*p.offset<1||side*p.offset>12.5+radius)continue
    const range=Math.ceil(1.2*radius/2.5)+3
    layer.project(world,obj,(x,y,z,uv,k)=>{
      const q=tsubaki.project(x,z,Math.max(0,p.i-range),Math.min(p.i+range,tsubaki.points.length-1))
      uv[k]=(q.s-entry)/ds+79.5
      uv[k+1]=(q.offset*side-edge)/dd+51.5
      uv[k+2]=y-q.y-.082
    })
    count++
  }
  console.log('Tsubaki',side,count,'objects')
  const image=layer.bake(20)
  // Each channel holds 220 m on each side of the road. Duplicate the
  // adjoining twelve columns at each seam for anisotropic sampling.
  for(let i=0;i<12;i++)for(let v=0;v<128;v++)for(let u=0;u<1024;u++){
    const px=i*1000+u+68,py=v+48
    const block=i%4+(side>0?4:0)
    rgb[3*(u+(block*128+v)*1024)+Math.floor(i/4)]=image[px+py*w]
  }
}
rgbPng('src/render/bakes/cove_light.png',1024,1024,rgb)
