import { build } from 'vite'
import { tsImport } from 'tsx/esm/api'
import { readFile, writeFile, readdir, mkdir, copyFile } from 'node:fs/promises'
import { crc32, deflateRawSync } from 'node:zlib'
import {createHash} from 'node:crypto'
import { fileURLToPath } from 'node:url'

const license=await readFile(new URL('../LICENSE',import.meta.resolve('three')),'utf8')
const notice='Three.js\n\n'+license
// Hosts can cache and serve these as ordinary binary files. Concatenate
// the slices in the loader before sending them through the gzip decoder.
const {compressLibrary}=await tsImport('./layers.ts',import.meta.url)
const source=await readFile('public/kasane.mesh')
const archive=compressLibrary(source)
console.log('Verified lossless mesh stream',archive.length,'bytes from',source.length)
const chunk=8*1024*1024,files=[]
for(let i=0; i<archive.length; i+=chunk){
  const bytes=archive.subarray(i,i+chunk)
  const hash=createHash('sha256').update(bytes).digest('hex').slice(0,16)
  files.push({path:'./assets/models-'+hash+'.bin',bytes})
}
await build({build:{copyPublicDir:false},define:{__KASANE_PARTS__:JSON.stringify(files.map(o=>o.path)),__KASANE_BYTES__:String(archive.length)}})
for(const file of files)await writeFile('dist/'+file.path,file.bytes)
await writeFile('dist/NOTICE.txt',notice)
await mkdir('release',{recursive:true})

// A separate, offline build inlines the artwork and mesh archive. Opening it
// never makes a network request or tries to import a local module.
const bundle=await build({
  logLevel:'error',
  build:{write:false,assetsInlineLimit:64*1024*1024,cssCodeSplit:false,copyPublicDir:false,
    rollupOptions:{output:{codeSplitting:false}}}
})
const output=bundle.output
const code=output.find(o=>o.type==='chunk'&&o.isEntry).code
const css=output.find(o=>o.fileName.endsWith('.css')).source
const template=output.find(o=>o.fileName.endsWith('.html')).source
const library=archive.toString('base64')
if(output.filter(o=>o.type==='chunk').length>1||output.some(o=>/\.(?:bin|webp|png)$/.test(o.fileName)))throw Error('Offline build still refers to an external file')
const compiled='window.KASANE_MESH="'+library+'";\n'+code
const inline=String(template)
  .replace(/<script type="module"[^>]*><\/script>/,()=>'<script type="module">'+compiled.replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+css+'</style>')
  .replace('</head>',()=>'<!-- '+notice+' -->\n</head>')
if(!inline.includes('window.KASANE_MESH="')||!inline.includes('<style>'))throw Error('Offline template changed')
await writeFile('release/Play.html',inline)

// Ship the same handling tests in the offline and web builds. Only the
// explicit AE86 shortcut preselects the two development editions.
const {default:latest}=await tsImport('../src/sim/candidate.ts',import.meta.url)
const shortcut='#test=AE86,1,B05,'+latest.name
await writeFile('release/AE86.html',inline.replace('<html ','<html data-match="'+shortcut+'" '))
await tsImport('./handling/viewer.ts',import.meta.url)
await copyFile('release/Compare.html','dist/Compare.html')

// Plain ZIP32 keeps the deployment portable without a platform-specific CLI.
const entries=[]
async function walk(dir=''){
  const items=await readdir('dist/'+dir,{withFileTypes:true})
  for(const item of items){
    const path=dir+item.name
    if(item.isDirectory())await walk(path+'/')
    else if(item.isFile()&&!item.name.startsWith('.'))entries.push(path)
  }
}
await walk()
const blocks=[],directory=[]
let offset=0
for(const fileName of entries.sort()){
  const raw=await readFile('dist/'+fileName),name=Buffer.from(fileName)
  const data=deflateRawSync(raw,{level:6})
  const header=Buffer.alloc(30)
  header.writeUInt32LE(0x04034b50)
  header.writeUInt16LE(20,4)
  header.writeUInt16LE(0x800,6)
  header.writeUInt16LE(8,8)
  header.writeUInt16LE(0x5c21,12)
  header.writeUInt32LE(crc32(raw),14)
  header.writeUInt32LE(data.length,18)
  header.writeUInt32LE(raw.length,22)
  header.writeUInt16LE(name.length,26)
  const central=Buffer.alloc(46)
  central.writeUInt32LE(0x02014b50)
  central.writeUInt16LE(20,4)
  header.copy(central,6,4)
  central.writeUInt32LE(offset,42)
  directory.push(central,name)
  blocks.push(header,name,data)
  offset+=header.length+name.length+data.length
}
const index=Buffer.concat(directory),end=Buffer.alloc(22)
end.writeUInt32LE(0x06054b50)
end.writeUInt16LE(entries.length,8)
end.writeUInt16LE(entries.length,10)
end.writeUInt32LE(index.length,12)
end.writeUInt32LE(offset,16)
await writeFile('release/Kasane-Site.zip',Buffer.concat([...blocks,index,end]))
console.log('Offline game and deployable ZIP saved in',fileURLToPath(new URL('../release/',import.meta.url)))
