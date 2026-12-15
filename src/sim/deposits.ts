import {clamp,smooth} from './math'

// Each tyre leaves a history on its own corner of the car. Four
// dimensionless coverages per wheel, also stored in the replay.
export const depositFloats=16
export const roadLayers=()=>new Float32Array(depositFloats)
export function fling(layers:Float32Array,i:number,dt:number,speed:number,peripheral:number,
  shoulder:number,wet:number,water:number,frost:number,brakeWatts:number){
  const p=i*4
  const spin=Math.abs(peripheral)
  const distance=dt*(Math.min(67,spin)*.761+speed*.239)*smooth(1,7,spin)
  const splash=smooth(.052,.732,water)
  const ice=smooth(0,.215,frost)
  const liquid=clamp(wet*(1-ice)*.927+splash*.371)
  const trail=distance*(1-.87*ice)
  const edge=shoulder*(1-ice)
  const rinse=trail*(1-.83*edge)*(.0032*liquid+.0097*splash)
  const powder=layers[p],soil=layers[p+1],slush=layers[p+2],dust=layers[p+3]
  // Dirt from an unsealed shoulder is much coarser than everyday road
  // dust. On the next wet stretch some of the dry layer turns to slurry.
  const damp=powder*clamp(rinse*2.68)
  const fine=trail*(1-liquid)*(.000028+.043*edge)
  const muck=trail*liquid*(.00041+.089*edge)+damp*.348
  const packed=distance*(.00341*ice+.0376*frost)
  const melt=(1-ice)*(dt*.021+distance*.00104)+rinse*2.134
  const brake=brakeWatts*dt/4_356_000
  layers[p]=clamp(powder+(1-powder)*fine-damp-powder*distance*.00023)
  layers[p+1]=clamp(soil+(1-soil)*muck-soil*(rinse+.000094*distance))
  layers[p+2]=clamp(slush+(1-slush)*packed-slush*melt)
  layers[p+3]=clamp(dust+(1-dust)*brake-dust*rinse*.143)
}
export function washPanels(layers:Float32Array,dt:number){
  for(let i=0;i<layers.length;i++)layers[i]=Math.max(0,layers[i]-dt*.264)
}
