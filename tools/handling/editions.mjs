import {open,copyFile,constants,access} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const source='release/Play.html'
async function header(file){
  const h=await open(file,'r')
  const bytes=Buffer.alloc(2048)
  try{await h.read(bytes)}finally{await h.close()}
  return bytes.toString()
}
const start=await header(source)
const token='data-handling="B00"'
const at=start.indexOf(token)
assert.ok(at>=0)
for(const id of process.argv.slice(2)){
  assert.match(id,/^B[0-9]{2}$/)
  const path='release/Kasane-'+id+'.html'
  assert.ok(id==='B01'||id==='B07'||await access('src/sim/'+id+'.json').then(()=>true))
  // Keep previously distributed files intact. A clone shares the large
  // models and audio on APFS while each HTML file still runs on its own.
  if(await access(path).then(()=>true,()=>false))throw new Error(path+' already exists')
  if(process.platform==='darwin')execFileSync('cp',['-c',source,path])
  else await copyFile(source,path,constants.COPYFILE_EXCL|constants.COPYFILE_FICLONE)
  const h=await open(path,'r+')
  try{await h.write(id,Buffer.byteLength(start.slice(0,at+token.indexOf('B00'))))}finally{await h.close()}
  assert.equal(await header(path),start.replace(token,token.replace('B00',id)))
  console.log(path)
}
