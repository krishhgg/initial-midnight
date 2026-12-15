import {Vehicle} from './dynamics'
import {Practice} from './cones'
import type {Session} from './session'
import {Motorist,Traffic} from './traffic'
import {Navigation} from './navigation'
import {Forecast} from './weather'
import {Drift} from './race'

// A marker is a snapshot between fixed steps. Preserve identity of the
// immutable car specs, roads, lanes, turn permissions and route data.
// The live driver and every object that changes each tick get new storage.
export function copyCar(v:Vehicle){
  const copy=new Vehicle(v.spec)
  const {pitch,roll,heave,damper,response}=copy
  Object.assign(copy,v)
  copy.pitch=Object.assign(pitch,v.pitch)
  copy.roll=Object.assign(roll,v.roll)
  copy.heave=Object.assign(heave,v.heave)
  copy.damper=damper.map((s,i)=>Object.assign(s,v.damper[i]))
  copy.response=Object.assign(response,v.response,{angle:v.response.angle.slice()})
  copy.setup={...v.setup}
  copy.road=v.road&&{...v.road}
  for(const key of Object.keys(v) as (keyof Vehicle)[]){
    const a=v[key]
    if(key!=='damper'&&(Array.isArray(a)||a instanceof Float32Array))
      Reflect.set(copy,key,a.slice())
  }
  return copy
}

function trafficAt(source:Traffic){
  const copy=new Traffic()
  copy.level=source.level;copy.time=source.time
  copy.cars=source.cars.map(m=>Object.assign(Object.create(Motorist.prototype) as Motorist,m,
    {vehicle:copyCar(m.vehicle),command:{...m.command}}))
  return copy
}

function padAt(source:Practice){
  const copy=new Practice()
  for(const [i,cone] of copy.cones.entries()){
    const old=source.cones[i]
    cone.active=old.active;cone.cooldown=old.cooldown;cone.quiet=old.quiet
    cone.orientation.copy(old.orientation)
    for(const tip of ['base','tip'] as const){
      cone[tip].p.copy(old[tip].p)
      cone[tip].v.copy(old[tip].v)
    }
  }
  copy.thump=source.thump
  return copy
}

function routeAt(nav?:Navigation){
  return nav&&Object.assign(Object.create(Navigation.prototype) as Navigation,nav)
}

export function markCorner(g:Session,axis:number){
  const car=copyCar(g.player),traffic=trafficAt(g.traffic),cones=padAt(g.practice)
  const weather=Object.assign(new Forecast(),g.forecast),route=routeAt(g.navigation)
  const drift=Object.assign(new Drift(),g.drift)
  const {worldTime,headlights}=g
  return {
    axis,speed:Math.round(car.kmh),
    restore(){
      const {handling}=g.player
      // The renderer and the input system both retain the player's identity.
      Object.assign(g.player,copyCar(car),{handling})
      g.traffic=trafficAt(traffic)
      g.practice=padAt(cones)
      Object.assign(g.forecast,weather)
      g.navigation=routeAt(route)
      Object.assign(g.drift,drift)
      g.headlights=headlights;g.worldTime=worldTime;g.resetCamera=true
      // A retry can never carry a section record across a teleport.
      g.book.clear()
    },
  }
}
