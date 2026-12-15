import {spreadPins} from './spacing'
import { clamp, type Point } from '../sim/math'
import type { Route } from '../sim/roads'

export const atlas={x:-3620,z:-2840,w:6220,h:3980}
const middle={x:atlas.x+atlas.w/2,z:atlas.z+atlas.h/2}
export const maxZoom=16

export class Chart {
  x=middle.x
  z=middle.z
  zoom=1
  get width(){return atlas.w/this.zoom}
  get height(){return atlas.h/this.zoom}
  get left(){return this.x-this.width/2}
  get top(){return this.z-this.height/2}
  center(x:number,z:number) {
    this.x=clamp(x,atlas.x+this.width/2,atlas.x+atlas.w-this.width/2)
    this.z=clamp(z,atlas.z+this.height/2,atlas.z+atlas.h-this.height/2)
    return this
  }
  locate(u:number,v:number) {
    return {x:this.left+u*this.width,z:this.top+v*this.height}
  }
  // Keep the same road under the wheel cursor until we hit a sheet edge.
  magnify(zoom:number,anchor:Point=this){
    const ratio=this.zoom/clamp(zoom,1,maxZoom)
    this.zoom=clamp(zoom,1,maxZoom)
    return this.center(anchor.x+(this.x-anchor.x)*ratio,anchor.z+(this.z-anchor.z)*ratio)
  }
  show(point:Point) {
    if(Math.abs(point.x-this.x)>this.width*.365||Math.abs(point.z-this.z)>this.height*.365)this.center(point.x,point.z)
    return this
  }
  fit(route:Route){
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
    for(let s=0;s<route.length+3;s+=3){
      const {x,z}=route.at(Math.min(s,route.length))
      x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)
    }
    this.zoom=clamp(Math.min(atlas.w/(x1-x0+72),atlas.h/(z1-z0+72))*.812,1,6.28)
    return this.center((x0+x1)/2,(z0+z1)/2)
  }
  get view(){return [this.left,this.top,this.width,this.height].join(' ')}
  get measure(){
    return this.zoom>8?25:this.zoom>4?50:this.zoom>1.88?100:250
  }
  // Background positions in CSS refer to the difference between the image
  // and window dimensions. Express them as fractions of the travel allowed.
  get style(){
    const z=this.zoom
    const dx=100*(this.left-atlas.x)/Math.max(.00001,atlas.w-this.width)
    const dy=100*(this.top-atlas.z)/Math.max(.00001,atlas.h-this.height)
    return 'background-position:'+dx+'% '+dy+'%;background-size:'+z*100+'% '+z*100+'%;--unit:'+1/z+
      ';--pen:'+Math.max(1.188/z,.268)+';--type-scale:'+1.253*Math.pow(z,-.838)
  }
  get detail(){return this.zoom>4.22?'block':this.zoom>1.81?'area':'region'}
  apply(frame:HTMLElement){
    const svg=frame.querySelector<SVGSVGElement>('.route-art')!
    svg.setAttribute('viewBox',this.view)
    svg.setAttribute('style',this.style)
    svg.dataset.detail=this.detail
    spreadPins(svg,this.zoom)
    const measure=frame.querySelector<HTMLElement>('.measure')!
    measure.textContent=this.measure+' m'
    measure.style.width=(100*this.measure/this.width)+'%'
    const minus=frame.querySelector<HTMLButtonElement>('[data-zoom="-1"]')
    const plus=frame.querySelector<HTMLButtonElement>('[data-zoom="1"]')
    if(minus&&plus){
      minus.disabled=this.zoom<=1
      plus.disabled=this.zoom>=maxZoom
    }
  }
}

type Drag = {id:number,x:number,y:number,from:Point,px:number}

export class AtlasInput {
  position=new Chart()
  aim?:Point
  locked=false
  dragged=false
  drag?: Drag
  constructor(public root:HTMLElement){
    root.addEventListener('pointerdown',e=>{
      this.dragged=false
      const svg=(e.target as Element).closest<SVGSVGElement>('.map .route-art')
      if(!svg||!e.isPrimary||e.button!==0)return
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,from:{x:this.position.x,z:this.position.z},px:this.position.width/svg.getBoundingClientRect().width}
    })
    root.addEventListener('pointermove',e=>{
      const drag=this.drag
      if(!drag||e.pointerId!==drag.id)return
      const svg=root.querySelector<SVGSVGElement>('.map .route-art')
      if(!svg){this.drag=undefined;return}
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y
      if(!this.dragged&&Math.hypot(dx,dy)<4)return
      if(!this.dragged){
        svg.setPointerCapture(e.pointerId)
        svg.classList.add('panning')
        this.dragged=true
      }
      this.position.center(drag.from.x-dx*drag.px,drag.from.z-dy*drag.px)
      this.apply()
    })
    const release=()=>{
      if(this.dragged)root.querySelector('.route-art')?.classList.remove('panning')
      this.drag=undefined
    }
    window.addEventListener('pointerup',release)
    window.addEventListener('pointercancel',release)
    window.addEventListener('blur',release)
    root.addEventListener('wheel',e=>{
      const svg=(e.target as Element).closest<SVGSVGElement>('.map .route-art')
      if(!svg||e.ctrlKey&&e.deltaMode!==0)return
      e.preventDefault()
      const r=svg.getBoundingClientRect()
      const anchor=this.position.locate((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
      const pixels=e.deltaY*[1,21,600][e.deltaMode]
      this.position.magnify(this.position.zoom*Math.exp(-clamp(pixels,-450,450)*(e.ctrlKey?.013:.00271)),anchor)
      this.apply()
    },{passive:false})
  }
  reset(held:boolean){
    this.position=new Chart()
    this.aim=undefined
    this.locked=held
    this.drag=undefined
    this.dragged=false
  }
  apply(){
    const frame=this.root.querySelector<HTMLElement>('.map .chart')
    if(!frame)return
    const p=this.position
    p.apply(frame)
    const reticle=frame.querySelector<HTMLElement>('.reticle')
    if(reticle){
      reticle.hidden=!this.aim
      if(this.aim){
        reticle.style.left=100*(this.aim.x-p.left)/p.width+'%'
        reticle.style.top=100*(this.aim.z-p.top)/p.height+'%'
      }
    }
  }
  select(target:Point){
    this.aim=undefined
    this.position.show(target)
  }
  zoom(step:number,target:Point){
    this.aim=undefined
    const p=this.position
    const focus=Math.abs(target.x-p.x)<p.width*.5&&Math.abs(target.z-p.z)<p.height*.5
    p.magnify(step===0?1:p.zoom*Math.pow(1.766,step))
    if(focus&&step>0)p.center(target.x,target.z)
    this.apply()
  }
  tick(dt:number,h:number,v:number,throttle:number,brake:number,target:Point){
    const p=this.position
    if(this.locked)this.locked=Math.max(throttle,brake)>.1
    const zoom=this.locked?0:throttle-brake
    if(this.drag||Math.abs(zoom)<.075&&!h&&!v)return
    const aim=this.aim??={x:target.x,z:target.z}
    p.magnify(p.zoom*Math.exp(zoom*dt*1.79))
    aim.x=clamp(aim.x+p.width*h*Math.abs(h)*.596*dt,atlas.x,atlas.x+atlas.w)
    aim.z=clamp(aim.z+p.height*v*Math.abs(v)*.857*dt,atlas.z,atlas.z+atlas.h)
    p.center(aim.x,aim.z)
    this.apply()
  }
}
