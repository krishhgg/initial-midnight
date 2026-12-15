import {parentPort} from 'node:worker_threads'
import {register} from 'tsx/esm/api'
register()
const {evaluate}=await import('./fitness.ts')
parentPort.on('message',({model,track,validate,extended,broad,robust,durable,grippy,road})=>{
  const {score,results}=evaluate(model,validate,track,false,extended,broad,robust,durable,grippy,road)
  parentPort.postMessage({score,results,model})
})
