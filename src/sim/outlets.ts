import layouts from './tailpipes.json'
import type {Car} from './cars'

export function exhaustLayout(car:Car){
  const a=layouts[car.id as keyof typeof layouts]
  const offsets=a.spacing?[-a.spacing*.5,a.spacing*.5]:[0]
  return a.centres.flatMap(x=>offsets.map(dx=>({
    x:x+dx,y:a.height,z:car.length*.5+a.reach,radius:a.radius,
  })))
}
