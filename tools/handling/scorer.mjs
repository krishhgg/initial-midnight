import {parentPort} from 'node:worker_threads'
import {register} from 'tsx/esm/api'
register()
const {evaluate}=await import('./fitness.ts')
parentPort.on('message',({model,track,validate})=>{
  const {score,results}=evaluate(model,validate,track)
  parentPort.postMessage({score,results,model})
})
