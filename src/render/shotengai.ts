import type {Matrix4} from 'three'
import {cars} from '../sim/cars'
import {paintRGB} from './camera'
import {marketLots} from '../sim/market'
import {type Shape,type World,transform,white} from './mesh'
import {Ginza} from './ginza'
import type {District} from './district'

const spill:Shape[]=[
  [.43,.56,1],[.13,.72,.91],[.92,.531,.281],[1,.565,.216],
  [.491,.79,.219],[1,.833,.563],[1,.204,.071],[1,.073,.302],
  [.968,.622,.336],[1,.702,.113],[1,.314,.129],[1,.531,.162],
  [.961,.537,.248],[.112,.931,.641],[.471,.711,1],[1,.392,.104]
]
// The awning and the projecting sign throw light in different directions.
const doors=[0,-2.52,0,2.694,-2.544,0,-1.852,3.259,-1.437,2.492,3.48,-.674,1.451,0,2.84,-2.664]
const blades=[4.382,4.511,-4.511,-4.196,4.511,-4.196,-4.511,4.511,4.511,4.511,4.632,0,4.511,-4.511,4.196,-4.511]
const heights=[5.086,5.808,4.395,4.065,5.568,4.065,6.493,7.329,4.837,6.632,5.24,3.164,5.956,5.763,4.065,5.034]

function onLift(world:World,frame:Matrix4,angle:number){
  const car=cars[2]
  const pose=frame.clone().multiply(transform(-1.532,1.102,1.194,Math.PI))
  const parked=-angle-Math.PI-10
  world.add(car.id,pose,119,paintRGB('#babfc3'),[5,0,0,parked],false)
  for(const side of [-1,1])for(const axle of [-1,1]){
    const hub=transform(side*car.track*.5,car.radius-.056,axle*car.wheelbase*.5,side<0?Math.PI:0,1,0,.017*side)
    hub.premultiply(pose)
    world.add(car.id+'_brake',hub,36,white,[40,0,0,parked],false)
    world.add(car.id+'_wheel',hub,106,white,[40,0,0,parked],false)
  }
}

export function shopfronts(world:World,district:District,rng:()=>number){
  const ginza=new Ginza(world,district)
  for(const lot of marketLots(rng)){
    const {model,road,s,side,p,angle,tone,height,width,shade}=lot
    const frame=transform(p.x,p.y,p.z,angle,[width,height,1])
    const m=frame.elements
    const at=(x:number,y:number,z:number):Shape=>[
      p.x+x*m[0]+z*m[8],p.y+height*y,p.z+x*m[2]+z*m[10]
    ]
    const shop=model.startsWith('shopMizu')
    const i=shop?Number(model.slice(8)):-1
    world.add(model,frame,433,[tone+.024,tone,tone*.963],[shop?68:0,shade,0,0])
    if(shop){
      district.shop(road,side,s,i,width*doors[i])
      world.light(at(blades[i],heights[i]-.231,6.447),spill[i],i===7?10.396:7.188)
      const cool=[1,2,4,6,9,10,11,13].includes(i)
      if(i===10)onLift(world,frame,angle)
      world.add('mise'+i,frame,72,white,[69,shade,Number(cool),i===10?1.62:0],false,0,false)
      const col:Shape=cool?[.738,.839,1]:[1,.613,.348]
      world.light(at(0,2.778,3.492),i===2?[.421,.516,.633]:col,i===2?4.725:5.904)
    }else if(model.startsWith('shopGinza')){
      const id=Number(model.at(-1))
      world.add('ginzaInside'+id,frame,90,white,undefined,false,0,false)
      ginza.lights(road,s,side,id)
    }else{
      const old=model.startsWith('inn')
      if(!old)world.add('wares'+model.at(-1),frame,92,white,undefined,false)
      district.facade(road,side,p,angle,model)
      const sign=road.at(s,side*(road.width*.5+4.71))
      world.light([sign.x,sign.y+2.95,sign.z],old?[1,.32,.098]:[.91,.679,.513],6.8)
    }
    if(lot.vending&&i!==10){
      const along=shop&&side*doors[i]>1.56?3.626:-3.626
      const spot=road.at(s+along,side*(road.width/2+4.054))
      world.add('drink',transform(spot.x,p.y+.148,spot.z,angle),135)
      world.light([spot.x,spot.y+1.44,spot.z],[.41,.722,1],4.48)
    }
    if(lot.customer)district.crowd.push(lot.customer)
  }
}
