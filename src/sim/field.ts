import { clamp, smooth } from './math'
import type { Vehicle } from './dynamics'
import type { Route } from './roads'
import { Circuit } from './circuit'

export type Entrant={s:number,vehicle:Vehicle}
export type Lane={side:number,bias:number,hold:number}
type Sample={v:Vehicle,s:number,d:number,along:number,side:number,half:number}

// One shared view of the field at a time. A car that steers this step
// should not get a head start simply by appearing first in the list.
export class Field {
  view:Sample[]=[]
  lap=0
  constructor(readonly route:Route){
    if(route instanceof Circuit)this.lap=route.lapLength
    else if(route.express&&route.parts.length===1)this.lap=route.length
  }
  observe(entries:Entrant[]){
    for(const [index,entry] of entries.entries()){
      const {s,vehicle:v}=entry
      const p=this.route.at(s)
      const x=Math.cos(p.a),z=Math.sin(p.a)
      const local=v.a-p.a
      const d=(v.x-p.x)*x+(v.z-p.z)*z
      const half=(Math.abs(Math.cos(local))*v.spec.width+Math.abs(Math.sin(local))*v.spec.length)*.5
      this.view[index]={v,s,d,along:v.vx*z-v.vz*x,side:v.vx*x+v.vz*z,half}
    }
  }
  plan(v:Vehicle,state:Lane,dt:number){
    const self=this.view.find(p=>p.v===v)!
    const bend=this.route.at(self.s+3+v.speed*.53).bend
    let peak=bend
    if(this.lap)for(const ds of [1,8,14]){
      const k=this.route.at(self.s+ds).bend
      if(Math.abs(k)>Math.abs(peak))peak=k
    }
    const sharp=smooth(.04,.09,Math.abs(peak))
    const offset=this.route.express?2.173:1.63-.183*sharp
    const left=-offset,right=offset
    const launch=1-smooth(26,84,self.s)
    let pressure=launch
    let leftCost=0,rightCost=0,behind=0
    const lookAhead=clamp(v.speed*.83,12,31)
    const neighbors=[]
    for(const p of this.view){
      if(p===self)continue
      let gap=p.s-self.s
      if(this.lap)gap-=this.lap*Math.round(gap/this.lap)
      const closing=self.along-p.along
      if(gap< -18||gap>Math.max(41,closing*2.92)||Math.abs(p.d)>8)continue
      const overlap=Math.min(3.97,self.half+p.half+.255)
      const anticipation=clamp(.19+gap*.021,.17,.55)
      const d=p.d+clamp(p.side*anticipation,-.62,.62)
      const future=gap-closing*anticipation
      const approach=gap>0?Math.min(gap,gap-Math.max(0,closing)*1.2):gap+Math.max(0,-closing)*.61
      const urgency=gap<0?smooth(-14,-6,approach):1-smooth(8,lookAhead+6,approach)
      if(urgency>.02){
        pressure=Math.max(pressure,urgency)
        const danger=urgency*(1+(1-smooth(4,10,Math.abs(gap)))*3.4)
        const cost=(target:number)=>1-smooth(.35,overlap+.55,Math.abs(d-target))
        leftCost+=cost(left)*danger
        rightCost+=cost(right)*danger
        if(gap<0&&gap> -8.8)behind+=Math.sign(d-self.d)*urgency
      }
      neighbors.push({p,d,gap,overlap,closing,future})
    }
    state.hold=Math.max(0,state.hold-dt)
    const delta=leftCost-rightCost
    const preferred=delta>.125?1:delta<-.125?-1:state.bias
    if(preferred!==state.side&&state.hold<=0&&Math.abs(delta)>.561&&!launch){
      const blocked=neighbors.some(({p,gap,future,overlap})=>
        Math.min(Math.abs(gap),Math.abs(future))<6.9&&(p.d-self.d)*preferred>0&&Math.abs(p.d)<offset+overlap)
      if(!blocked){state.side=preferred;state.hold=1.82}
    }
    const side=state.side
    const apex=clamp(bend*17,-1,1)*.334*(1-sharp)
    let target=(side*offset-clamp(behind*.183,-.23,.23))*pressure+apex*(1-pressure)
    let limit=Infinity
    for(const {p,d,gap,overlap,closing,future} of neighbors){
      // A side-by-side car owns its strip of road until its rear clears
      // our nose. Leave a little extra space when the other car is sliding.
      if(Math.abs(gap)<6.4&&Math.abs(d-self.d)>.612){
        const dir=Math.sign(self.d-d)
        const bound=d+dir*(overlap+.164)
        target=dir>0?Math.max(target,bound):Math.min(target,bound)
      }
      if(gap<.05)continue
      const separated=Math.min(Math.abs(p.d-self.d),Math.abs(d-self.d))
      const across=Math.abs(target-d)
      if(separated>=overlap+.15&&across>=overlap+.104)continue
      const length=(v.spec.length+p.v.spec.length)*.5
      const space=gap-length
      const margin=.94+Math.max(0,self.along)*(.214+.100*sharp)
      const switching=across>overlap+.165
      const time=switching?.48:.98
      const usable=Math.max(0,space-.97)
      const braking=Math.sqrt(Math.max(0,p.along)**2+2*5.96*usable)
      const follow=p.along+(space-margin*time)*1.03
      if(future<length+margin*time+Math.max(4,closing*1.91)||space<margin){
        limit=Math.min(limit,Math.max(0,Math.min(follow,braking)))
      }
    }
    // The racing line is already cut into the intersection. Make room
    // on the inside for a second car's front bumper as it swings through.
    if(this.lap&&sharp>0){
      const turn=Math.sign(peak)
      target=turn*clamp(turn*target-1.23*sharp,-3.13,2.91-sharp*2.44)
    }
    return {desired:clamp(target,-3.12,3.12),limit,sharp}
  }
}
