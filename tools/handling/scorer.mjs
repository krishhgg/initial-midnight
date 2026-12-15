import {parentPort} from 'node:worker_threads'
import {register} from 'tsx/esm/api'
register()
const {evaluate}=await import('./fitness.ts')
parentPort.on('message',({model,...suite})=>{
  const {score,results}=evaluate(model,suite)
  parentPort.postMessage({score,results,model})
})
