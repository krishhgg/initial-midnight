import {clamp,smooth,wrap} from './math'

// Independent automated shuttles on paired beams. Each track's arc is
// measured at its own radius to keep bogies and couplers aligned in the bend.
export const beamX=2008,beamY=22.54
const radius=131,bend=1044,tail=318,curve=radius*Math.PI*.5
export const stationS=[44,447,869,bend+curve+271]
export const trackLength=bend+curve+tail
export const metroCars=4
export const carPitch=12.506
export const separation=2.232
export const destination=['Harumi pier','Minato','Seaside park','Umekita']
export const alongTrack=(center:number,offset:number)=>center+clamp((center-bend)/curve)*offset*Math.PI*.5
export function beam(s:number,offset=0){
  const r=radius+offset
  const h=s-bend
  const angle=clamp(h/r,0,Math.PI*.5)
  return {
    x:beamX-radius+r*Math.cos(angle)-Math.max(0,h-r*Math.PI*.5),
    z:-569-r*Math.sin(angle)-Math.min(0,h),
    a:-angle,y:beamY,s
  }
}
export const crossSection=(s:number,d:number)=>beam(alongTrack(s,d),d)
function itinerary(side:number){
  const track=stationS.map(s=>alongTrack(s,side*separation))
  let time=0
  const runs=[0,1,2,3,2,1].map((i,k)=>{
    const j=k<3?i+1:i-1
    const sign=Math.sign(j-i)
    const length=Math.abs(track[j]-track[i])
    const stop=i===0||i===3?14.512:8.914
    // Sinusoidal acceleration limits the rate of change at the station.
    const ramp=17.21
    const cruise=Math.max(0,length/18.72-ramp)
    const v=length/(cruise+ramp)
    const start=time
    time+=stop+2*ramp+cruise
    return {start,end:time,s:track[i],length,v,ramp,cruise,sign,stop,index:i}
  })
  return {runs,time}
}
const times=[itinerary(-1),itinerary(1)]
export const metroPeriod=(side:number)=>times[side>0?1:0].time
export function shuttle(t:number,side:number){
  const table=times[side>0?1:0]
  const phase=wrap(t+(side>0?108.37:84.13),table.time)
  const run=table.runs.find(r=>phase<r.end)!
  const {start,end,sign,length,stop,ramp,v}=run
  const u=phase-start
  const moving=u-stop
  const left=end-phase
  const dt=clamp(Math.min(moving,left),0,ramp)
  const theta=Math.PI*dt/ramp
  const speed=v*(.5-.5*Math.cos(theta))*sign
  const r=v*.5*(dt-ramp*Math.sin(theta)/Math.PI)
  const advance=moving<ramp?r:left<ramp?length-r:v*(moving-ramp*.5)
  const doors=smooth(.49,1.87,u)*smooth(.674,2.14,-moving)
  const s=run.s+sign*advance
  return {s,speed,sign,doors,station:run.index,elapsed:u,depart:moving}
}
export function coachAt(s:number,side:number,index:number){
  const d=side*separation
  const center=s+(1.5-index)*carPitch
  const a=beam(center-3.862,d),b=beam(center+3.862,d)
  return {x:(a.x+b.x)*.5,z:(a.z+b.z)*.5,y:beamY,a:Math.atan2(b.x-a.x,a.z-b.z),s:center}
}
export function metroSound(v:{x:number,y:number,z:number,a:number,vx:number,vz:number},t:number){
  if(v.x<1130||v.z>798||v.z< -1022)return null
  let volume=0,pan=0,radial=0,traction=0,bell=0
  for(const side of [-1,1]){
    const trip=shuttle(t,side)
    for(let i=0;i<metroCars;i++){
      const a=coachAt(trip.s,side,i)
      const dx=a.x-v.x,dz=a.z-v.z
      const gap=Math.max(.21,Math.hypot(dx,dz,a.y-v.y))
      if(gap>251)continue
      const level=(1-smooth(95,251,gap))/(1+.037*gap)
      const rate=(dx*(Math.sin(a.a)*trip.speed-v.vx)+dz*(-Math.cos(a.a)*trip.speed-v.vz))/gap
      const speed=Math.abs(trip.speed)
      const chime=smooth(-2.71,-2.53,trip.depart)*smooth(-1.796,-2.284,trip.depart)
      const power=(.08+.92*(speed/18.72)**.74)*level
      volume+=power
      pan+=power*(Math.cos(v.a)*dx+Math.sin(v.a)*dz)/gap
      radial+=power*rate
      bell=Math.max(bell,level*chime)
      traction+=power*speed
    }
  }
  if(volume<.0001)return null
  const pitch=clamp(343/(343+radial/volume),.76,1.31)
  return {pan:clamp(pan/volume,-1,1),volume:volume*.122,pitch,horn:0,metro:traction/volume,bell}
}
