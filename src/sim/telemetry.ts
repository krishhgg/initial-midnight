import {clamp,damp,smooth} from './math'
import type {Vehicle} from './dynamics'
import type {Gauge} from './seat'

const capacity:Record<string,number>={ae86:50,fd:76,r32:72,evo:50,nsx:70,s15:65,supra:70}

// Dashboard estimates. These do not change the vehicle's performance.
// Thermal response is slower for the sump than for the jacket. Closing the
// thermostat limits cooling at idle and on a long descent.
export function engineReadings(v:Vehicle,torque:number,cut:boolean,wet:number,dt:number){
  const c=v.spec
  const power=cut?0:torque*v.throttle*v.rpm*.00010472*(1-.84*v.clutch)*(c.turbo?.69+.31*v.boost:1)
  const effort=clamp(power/(c.power*.7355))
  const airflow=smooth(0,56,v.speed)*(1+.13*wet)
  const coolant=81+effort*20+7*v.rpm/c.limit-7*airflow
  v.waterC=damp(v.waterC,Math.max(78,coolant),.04,dt)
  v.oilC=damp(v.oilC,v.waterC+2+29*effort+7*v.rpm/c.limit-2*airflow,.021,dt)
  // Fuel is a gauge, not a race limiter. The filling station tops up
  // the tank when parked and a small reserve always remains available.
  const litersPerHour=(cut?0:.737+v.rpm*.000153)+power*(c.tone==='rotary'?.482:.379)
  v.fuel=Math.max(.048,v.fuel-litersPerHour*dt/(3600*capacity[c.id]))
  v.odometer+=v.speed*dt
}

export function gaugeValue(v:Vehicle,kind:Gauge){
  switch(kind){
    case 'coolant':return v.waterC
    case 'fuel':return v.fuel
    case 'oil':return v.oilC
    case 'pressure':return clamp(.398+.00119*v.rpm-.0121*(v.oilC-88),.82,5.86)
    case 'boost':return v.boost*(v.spec.id==='evo'?1.002:.829)-.674*(1-v.throttle)*smooth(150,1200,v.rpm)
    case 'volts':return 13.195+smooth(620,2210,v.rpm)*1.127-.261*v.braking-.097*v.hand
    case 'split':return 100*clamp(v.handling?.highLock!==undefined&&v.response.split>=0?v.response.split:v.spec.awd+.17*v.spin,0,.5)*v.throttle
  }
}
