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
const b122Illegal=[0,10,13,34,60,92]
const b122Index=new Int8Array(128).fill(-1)
b122Illegal.forEach((b,i)=>{b122Index[b]=i})
function encodeBase122(buf){
  const n=buf.length,totalBits=n*8
  const out=Buffer.allocUnsafe(Math.ceil(totalBits/7)+2)
  let o=0,bitPos=0
  const next7=()=>{
    const bi=bitPos>>3,bo=bitPos&7
    const b0=bi<n?buf[bi]:0,b1=bi+1<n?buf[bi+1]:0
    bitPos+=7
    return (((b0<<8)|b1)>>>(9-bo))&0x7f
  }
  while(bitPos<totalBits){
    const c=next7(),k=b122Index[c]
    if(k<0)out[o++]=c
    else if(bitPos<totalBits){
      const cp=0x80+(k<<7)+next7()
      out[o++]=0xc0|(cp>>6);out[o++]=0x80|(cp&0x3f)
    }else{
      const cp=0x380+k
      out[o++]=0xc0|(cp>>6);out[o++]=0x80|(cp&0x3f)
    }
  }
  return out.subarray(0,o).toString('utf8')
}

const output=bundle.output
let code=output.find(o=>o.type==='chunk'&&o.isEntry).code
let css=String(output.find(o=>o.fileName.endsWith('.css')).source)
const template=output.find(o=>o.fileName.endsWith('.html')).source
if(output.filter(o=>o.type==='chunk').length>1||output.some(o=>/\.(?:bin|webp|png)$/.test(o.fileName)))throw Error('Offline build still refers to an external file')

// Deduplicate and Base122-pack large inlined binary/image data URLs across JS and CSS.
const assets=[],assetMap=new Map(),cssVars=[]
function packAsset(mime,b64){
  const key=mime+':'+b64
  let id=assetMap.get(key)
  if(id===undefined){
    const raw=Buffer.from(b64,'base64')
    id=assets.length
    assetMap.set(key,id)
    assets.push({mime,len:raw.length,data:encodeBase122(raw)})
  }
  return id
}
code=code.replace(/(["'])data:(image\/(?:webp|png)|application\/octet-stream);base64,([A-Za-z0-9+/=]{1024,})\1/g,(_m,_q,mime,b64)=>`__KA[${packAsset(mime,b64)}]`)
css=css.replace(/url\((["']?)data:(image\/(?:webp|png));base64,([A-Za-z0-9+/=]{1024,})\1\)/g,(_m,_q,mime,b64)=>{
  const id=packAsset(mime,b64)
  if(!cssVars.includes(id))cssVars.push(id)
  return `var(--ka-${id})`
})
const assetHelper=assets.length?`const __KI=[0,10,13,34,60,92];const __KU=(s,n,t)=>{const a=new Uint8Array(n);let o=0,c=0,b=0;for(let i=0,l=s.length;i<l;i++){const p=s.charCodeAt(i);if(p<0x80){c=(c<<7)|p;b+=7;if(b>=8&&o<n){b-=8;a[o++]=(c>>>b)&255}}else if(p<0x380){const v=p-0x80;c=(c<<7)|__KI[v>>7];b+=7;if(b>=8&&o<n){b-=8;a[o++]=(c>>>b)&255}c=(c<<7)|(v&0x7f);b+=7;if(b>=8&&o<n){b-=8;a[o++]=(c>>>b)&255}}else{c=(c<<7)|__KI[p-0x380];b+=7;if(b>=8&&o<n){b-=8;a[o++]=(c>>>b)&255}}}return URL.createObjectURL(new Blob([a],{type:t}))};const __KD=[${assets.map(a=>`["${a.data}",${a.len},"${a.mime}"]`).join(',')}];const __KC=[];const __KA=new Proxy(__KC,{get:(t,p)=>{if(typeof p==="string"){const i=+p;if(i>=0&&i<__KD.length){let u=t[i];if(!u){const d=__KD[i];u=t[i]=__KU(d[0],d[1],d[2]);__KD[i]=null}return u}}return t[p]}});${cssVars.length?`{const _s=document.documentElement.style;${cssVars.map(id=>`_s.setProperty("--ka-${id}",'url("'+__KA[${id}]+'")')`).join(';')}}`:''}\n`:''
const library=encodeBase122(archive)
const compiled='window.KASANE_MESH_LEN='+archive.length+';window.KASANE_MESH="'+library+'";\n'+assetHelper+code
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
const precompressed=/\.(?:bin|webp|png|gz|zip)$/i
for(const fileName of entries.sort()){
  const raw=await readFile('dist/'+fileName),name=Buffer.from(fileName)
  const deflated=precompressed.test(fileName)?raw:deflateRawSync(raw,{level:9})
  const stored=deflated.length>=raw.length
  const data=stored?raw:deflated
  const header=Buffer.alloc(30)
  header.writeUInt32LE(0x04034b50)
  header.writeUInt16LE(20,4)
  header.writeUInt16LE(0x800,6)
  header.writeUInt16LE(stored?0:8,8)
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
