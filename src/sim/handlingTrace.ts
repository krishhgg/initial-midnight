import {stepTime,type Input,type Vehicle} from './dynamics'
import {nameOfSetup} from './setup'

const degrees=180/Math.PI
const fields=['kmh','slip_deg','yaw_deg_s','rack_deg','forward_ms','sideways_ms','long_g','lat_g',
  'gear','rpm','throttle','brake','hand','clutch','torque_cut','roll_deg','pitch_deg',
  'front_load_n','rear_load_n','rear_l_slip','rear_r_slip','rear_fx_n','rear_fy_n','road_offset_m','impact_ms']
const common=['seconds','wet','steering','throttle','brake','handbrake','clutch','assist','manual','clean']
const width=common.length+2*fields.length
const block=256

// Store exact, paired samples only while both cars have a shared run.
// Chunks avoid per-wheel allocations in the 120 Hz simulation. Convert to
// text only on a driver's explicit download request.
export class HandlingTrace {
  private blocks:Float64Array[]=[]
  length=0
  private lift=-1
  private armed=-1
  liftSample?:[number,number]
  readonly car:string
  readonly setup:string
  constructor(readonly bend:number,readonly player:string,readonly alternate:string,v:Vehicle,readonly baseline='A'){
    this.car=v.spec.id
    this.setup=nameOfSetup(v.spec,v.setup)
  }
  private vehicle(p:Float64Array,i:number,v:Vehicle){
    p[i++]=v.kmh
    p[i++]=degrees*v.slip
    p[i++]=degrees*v.yaw
    p[i++]=degrees*v.steer
    p[i++]=v.u
    p[i++]=v.v
    p[i++]=v.ax/9.80665
    p[i++]=v.ay/9.80665
    p[i++]=v.gear
    p[i++]=v.rpm
    p[i++]=v.throttle
    p[i++]=v.braking
    p[i++]=v.hand
    p[i++]=v.clutch
    p[i++]=v.traction
    p[i++]=v.roll.x*degrees
    p[i++]=v.pitch.x*degrees
    p[i++]=v.loads[0]+v.loads[1]
    p[i++]=v.loads[2]+v.loads[3]
    p[i++]=v.longitudinalSlip[2]
    p[i++]=v.longitudinalSlip[3]
    p[i++]=v.tireFx[2]+v.tireFx[3]
    p[i++]=v.tireFy[2]+v.tireFy[3]
    p[i++]=v.road?.offset??0
    p[i++]=v.impact
  }
  capture(seconds:number,wet:number,input:Input,driver:Vehicle,other:Vehicle,clean:boolean){
    const a=this.player===this.baseline?driver:other,b=a===driver?other:driver
    const page=Math.floor(this.length/block)
    const p=this.blocks[page]??=new Float64Array(width*block)
    let i=this.length%block*width
    p[i++]=seconds
    p[i++]=wet
    p[i++]=input.steer
    p[i++]=input.throttle
    p[i++]=input.brake
    p[i++]=input.handbrake
    p[i++]=input.clutch??0
    p[i++]=a.assist
    p[i++]=+a.manual
    p[i++]=+clean
    this.vehicle(p,i,a)
    this.vehicle(p,i+fields.length,b)
    // Use the first common lift from a real slide. Do not report a
    // recovery if the driver went back on power or pulled a brake.
    if(clean&&!this.liftSample){
      const angle=Math.max(Math.abs(a.slip),Math.abs(b.slip))*degrees
      if(input.throttle>=.62&&angle>=10)this.armed=this.length
      if(input.throttle>.18||input.brake>.1||input.handbrake>.1||(input.clutch??0)>.1)this.lift=-1
      else if(this.lift<0&&this.armed>=0&&this.length-this.armed<=.25/stepTime){
        this.lift=this.length
        this.armed=-1
      }
      if(this.lift>=0&&this.length-this.lift+1===Math.round(.6/stepTime)){
        this.liftSample=[Math.abs(a.slip)*degrees,Math.abs(b.slip)*degrees]
      }
    }
    this.length++
  }
  get filename(){
    return ['Kasane',this.car,'hairpin'+(this.bend+1),this.baseline,this.alternate].join('-')+'.csv'
  }
  csv(){
    const headers=['car','hairpin','setup','baseline','driven','candidate','tick',...common,
      ...fields.map(k=>'a_'+k),...fields.map(k=>'b_'+k)]
    const prefix=[this.car,this.bend+1,this.setup,this.baseline,this.player,this.alternate].join(',')
    const rows=[headers.join(',')]
    for(let k=0;k<this.length;k++){
      const p=this.blocks[Math.floor(k/block)],i=k%block*width
      rows.push(prefix+','+k+','+p.subarray(i,i+width).join(','))
    }
    return rows.join('\r\n')+'\r\n'
  }
}
