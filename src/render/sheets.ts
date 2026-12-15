import type {Batch,DrawList} from './draw'
import type {Vehicle} from '../sim/dynamics'
import {scarFloats} from '../sim/impact'
import {beamOffset} from './headlights'
import {cars} from '../sim/cars'

type Body={model:Batch,count:number,first:number}
type State={id:string,angle:number,dirty:Float32Array}
type Job={bind:GPUBindGroup,groups:number}
const crew=6

// Every view of the same car reuses one local-space shape. The two
// distances have different topology. Keep the original geometry for
// traffic, the ghost, identical models on the grid and future recoveries.
export class SheetCache {
  readonly output:GPUBuffer
  private bodies=new Map<string,Body>()
  private jobs=new Map<string,Job>()
  private slots:State[]=Array.from({length:crew},()=>({id:'',angle:0,dirty:new Float32Array(scarFloats)}))
  private stride=0
  revisions=0
  constructor(private list:DrawList,private form:GPUComputePipeline){
    for(const c of cars){
      let first=0
      for(const name of [c.id,c.id+'_lite']){
        const model=list.table.get(name)!
        const count=model.vertexCount!
        this.bodies.set(name,{model,count,first})
        first+=count
      }
      this.stride=Math.max(first,this.stride)
    }
    this.output=list.device.createBuffer({label:'Panel positions and octahedral normals',
      size:16*this.stride*crew,usage:GPUBufferUsage.STORAGE})
  }
  private job(view:GPUBuffer,slot:number,name:string){
    const key=slot+'#'+name
    const cached=this.jobs.get(key)
    if(cached)return cached
    const {model,count,first}=this.bodies.get(name)!
    const {device,pages}=this.list
    const args=device.createBuffer({label:key,size:16,usage:GPUBufferUsage.UNIFORM,mappedAtCreation:true})
    new Uint32Array(args.getMappedRange()).set([model.base,count,slot*this.stride+first,slot])
    args.unmap()
    const bind=device.createBindGroup({layout:this.form.getBindGroupLayout(0),entries:[
      {binding:0,resource:{buffer:view}},
      {binding:14,resource:{buffer:pages[model.page].vertex}},
      {binding:15,resource:{buffer:this.output}},
      {binding:16,resource:{buffer:args}}
    ]})
    const entry={bind,groups:Math.ceil(count/128)}
    this.jobs.set(key,entry)
    return entry
  }
  update(encoder:GPUCommandEncoder,view:GPUBuffer,uniforms:Float32Array,car:Vehicle,others:Vehicle[]){
    let pass:GPUComputePassEncoder|undefined
    for(let i=0;i<crew;i++){
      const v=i?others[i-1]:car
      const state=this.slots[i]
      if(!v||v.scars[3]===0){state.id='';continue}
      const id=v.spec.id
      const angle=id==='ae86'||id==='fd'||id==='nsx'?uniforms[beamOffset+44+i]:0
      if(state.id===id&&state.angle===angle&&v.scars.every((n,k)=>n===state.dirty[k]))continue
      state.id=id;state.angle=angle;state.dirty.set(v.scars)
      this.revisions++
      if(!pass){
        pass=encoder.beginComputePass({label:'Form car panels'})
        pass.setPipeline(this.form)
      }
      for(const mesh of [id,id+'_lite']){
        const job=this.job(view,i,mesh)
        pass.setBindGroup(0,job.bind)
        pass.dispatchWorkgroups(job.groups)
      }
    }
    pass?.end()
  }
  index(data:Float32Array,at:number,slot:number,model:Batch){
    const id=this.slots[slot].id
    if(!id||model.model!==id&&model.model!==id+'_lite')return
    const body=this.bodies.get(model.model)!
    // A rigid transform uses only the first three rows. Store the
    // destination and original vertex bases in its spare fourth row.
    data[at+3]=1+slot*this.stride+body.first
    data[at+7]=model.base
    if(model.inside){
      const inner=this.bodies.get(model.inside.model)!
      data[at+11]=(inner.first-model.inside.base)-(body.first-model.base)
    }
  }
}
