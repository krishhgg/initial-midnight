import {type Car} from './cars'
import {clamp} from './math'

export const driftAssist=.9
export const setupGroups=['Drivetrain','Suspension','Tires']
export const presets=['Factory','Drift','Grip','Rain']
export interface Setup {
  drive:number
  differential:number
  lock:number
  brakes:number
  rate:number
  damping:number
  roll:number
  ride:number
  front:number
  rear:number
  nose:number
  tail:number
}
export type Setting=keyof Setup
export interface Adjustment {
  key:Setting
  name:string
  low:number
  high:number
  step:number
  unit:string
  note:string
}
const toDegrees=180/Math.PI
export function factory(c:Car):Setup{
  return {drive:c.final,differential:44,lock:c.lock*toDegrees,brakes:56,
    rate:100,damping:75,roll:50,ride:0,front:220,rear:215,nose:-1.1,tail:-1.1}
}
export function adjustments(c:Car):Adjustment[]{
  return [
    {key:'drive',name:'Final drive',low:c.final-.6,high:c.final+.6,step:.05,unit:'',note:'A higher ratio pulls harder out of bends and shortens every gear.'},
    {key:'differential',name:'Rear diff lock',low:0,high:96,step:4,unit:'%',note:'More lock links the rear wheels under power. Less lets the inside tire turn more freely.'},
    {key:'lock',name:'Steering lock',low:28,high:54,step:1,unit:'°',note:'More travel helps catch a wide slide. The rack still slows at high speed.'},
    {key:'brakes',name:'Front brake bias',low:46,high:72,step:1,unit:'%',note:'Move braking forward for stability, or rearward for more rotation on entry.'},
    {key:'rate',name:'Spring rate',low:72,high:144,step:4,unit:'%',note:'Stiffer springs reduce pitch and roll. Softer springs take up more of a rough road.'},
    {key:'damping',name:'Damping ratio',low:45,high:105,step:3,unit:'%',note:'More damping settles the chassis sooner after a bump. Too much slows its response.'},
    {key:'roll',name:'Front roll balance',low:34,high:66,step:2,unit:'%',note:'Move roll stiffness rearward to free up the nose and help the car rotate.'},
    {key:'ride',name:'Ride height',low:-20,high:16,step:2,unit:' mm',note:'Lowering the body reduces load transfer and leaves less suspension travel.'},
    {key:'front',name:'Front pressure',low:170,high:270,step:5,unit:' kPa',note:'Pressure affects tire flex and heat. A firmer tire cuts through standing water at speed.'},
    {key:'rear',name:'Rear pressure',low:170,high:270,step:5,unit:' kPa',note:'A softer rear tire flexes more. Extra pressure makes it easier to break traction.'},
    {key:'nose',name:'Front camber',low:-4,high:0,step:.1,unit:'°',note:'Tilting the tire tops inward helps the loaded outside tire in a bend but costs braking grip.'},
    {key:'tail',name:'Rear camber',low:-4,high:0,step:.1,unit:'°',note:'Less negative camber keeps both rear tires flatter under hard acceleration.'}
  ]
}

export function preset(c:Car,index:number):Setup{
  const base=factory(c)
  if(index===1)return {...base,drive:c.final+.25,differential:84,lock:53,brakes:54,
    rate:112,damping:78,roll:42,ride:-12,front:210,rear:c.awd?255:245,nose:-2.6,tail:-.7}
  if(index===2)return {...base,drive:c.final+.1,differential:56,lock:39,brakes:58,
    rate:124,damping:81,roll:c.front>.54?46:52,ride:-16,front:215,rear:210,nose:-2.3,tail:-1.8}
  if(index===3)return {...base,drive:c.final-.15,differential:32,lock:43,brakes:59,
    rate:84,damping:69,roll:54,ride:6,front:235,rear:230,nose:-1.4,tail:-1.2}
  return base
}
export function nameOfSetup(c:Car,settings:Setup){
  const result=presets.findIndex((_,i)=>{
    const s=preset(c,i)
    return (Object.keys(s) as Setting[]).every(k=>Math.abs(s[k]-settings[k])<.0001)
  })
  return presets[result]??'Custom'
}
export function validSetup(c:Car,data:unknown){
  const s=factory(c)
  if(!data||typeof data!=='object')return s
  for(const {key,low,high} of adjustments(c)){
    const n=(data as Record<string,unknown>)[key]
    if(typeof n==='number'&&Number.isFinite(n))s[key]=clamp(n,low,high)
  }
  return s
}
export function editSetting(set:Setup,a:Adjustment,by:number){
  let value=set[a.key]+by*a.step
  if(a.key==='lock')value=Math.round(value)
  set[a.key]=clamp(Math.round(value*1000)/1000,a.low,a.high)
}
export function formatSetting(set:Setup,a:Adjustment){
  const v=set[a.key]
  const digits=a.key==='drive'?3:a.step<1?1:0
  return (a.key==='ride'&&v>0?'+':'')+v.toFixed(digits)+a.unit
}
export const speedInGear=(spec:Car,setup:Setup,gear:number)=>spec.limit*spec.radius/(9.5493*setup.drive*spec.gears[gear-1])*3.6
