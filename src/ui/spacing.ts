import type {Point} from '../sim/math'

type Dot=Point & {radius:number,occupied:boolean}

// Work in the unscaled coordinate space of each numbered disc. Symmetric
// separation keeps nearby pins in the same order while zooming. The visible
// road and the place used by navigation stay at their surveyed positions.
export function separate(dots:Dot[],zoom:number){
  const shifts=dots.map(p=>({x:0,z:p.occupied?-163:0}))
  for(let k=0;k<12;k++){
    let moved=false
    for(let i=0;i<dots.length;i++){
      const a=dots[i],p=shifts[i]
      for(let j=0;j<i;j++){
        const b=dots[j],q=shifts[j]
        const x=(a.x-b.x)*zoom+p.x-q.x
        const z=(a.z-b.z)*zoom+p.z-q.z
        const gap=a.radius+b.radius+19
        if(Math.abs(x)>=gap||Math.abs(z)>=gap)continue
        const d=Math.hypot(x,z)
        if(d>=gap-.05)continue
        const u=d<.01?1:x/d,v=d<.01?0:z/d
        const move=(gap-d)*.5
        p.x+=u*move;p.z+=v*move
        q.x-=u*move;q.z-=v*move
        moved=true
      }
    }
    if(!moved)break
  }
  return shifts
}
function gather(svg:SVGSVGElement){
  const dots=[...svg.querySelectorAll<SVGGElement>('[data-site]')].map(g=>{
    const t=g.transform.baseVal.getItem(0).matrix
    const disc=g.querySelector<SVGGElement>('.marker')!
    const stem=g.querySelector<SVGLineElement>('line')!
    const radius=disc.querySelector('circle')!.r.baseVal.value
    const occupied=disc.classList.contains('occupied')
    return {x:t.e,z:t.f,radius,disc,stem,occupied}
  })
  return {dots,zoom:0}
}
const layouts=new WeakMap<SVGSVGElement,ReturnType<typeof gather>>()
export function spreadPins(svg:SVGSVGElement,zoom:number){
  let layout=layouts.get(svg)
  if(!layout){layout=gather(svg);layouts.set(svg,layout)}
  if(layout.zoom===zoom)return
  layout.zoom=zoom
  const {dots}=layout
  const shifts=separate(dots,zoom)
  for(let i=0;i<dots.length;i++){
    const {disc,stem}=dots[i],{x,z}=shifts[i]
    const moved=Math.abs(x)+Math.abs(z)>.01
    if(!moved&&!disc.hasAttribute('transform'))continue
    if(moved)disc.setAttribute('transform','translate('+x.toFixed(2)+' '+z.toFixed(2)+')')
    else disc.removeAttribute('transform')
    stem.setAttribute('x2',x.toFixed(2))
    stem.setAttribute('y2',z.toFixed(2))
  }
}
