// In-memory test build. The game, WebGPU renderer, effects and audio mix
// use their normal code paths. Nothing here ships in the website or player.
import {chromium} from '@playwright/test'
import {build} from 'vite'
import {resolve,sep} from 'node:path'
import {stat,readFile,readdir} from 'node:fs/promises'
import {strict as assert} from 'node:assert'

export async function harness(width,height,manualClock=false){
  // Reuse the deployed, ordered mesh chunks rather than transferring a
  // 116 MiB base64 message to the browser's DevTools transport.
  const entry=(await readdir('dist/assets')).find(f=>f.startsWith('index-')&&f.endsWith('.js'))
  assert.ok(entry,'Build the website before measuring')
  const bundleText=await readFile('dist/assets/'+entry,'utf8')
  const parts=bundleText.match(/\.\/assets\/models-[a-z0-9]+\.bin/g)
  assert.ok(parts?.length)
  const bytes=(await Promise.all(parts.map(f=>stat('dist/'+f)))).reduce((s,entry)=>s+entry.size,0)
  const define={__KASANE_PARTS__:JSON.stringify(parts),__KASANE_BYTES__:String(bytes)}
  const bundle=await build({logLevel:'error',define,plugins:[{
    name:'sim-observation',enforce:'pre',
    transform(source,id){
      if(!id.endsWith('/src/main.ts'))return
      // Keep the project's normal development instrumentation, even in an
      // optimized, self-contained render. Do not change the actual step.
      return source.replaceAll('import.meta.env.DEV','true')+
        "\nimport {Mix} from './sim/sound'\nimport {prepare} from '../tools/takes'\n"+
        "import {preset} from './sim/setup'\nimport candidate from './sim/candidate'\n"+
        "Object.assign(window,{tools:{Mix,prepare,preset,candidate}})"
    },
  }],build:{write:false,minify:false,copyPublicDir:false}})
  const files=new Map(bundle.output.map(f=>[f.fileName,f.type==='chunk'?f.code:typeof f.source==='string'?f.source:Buffer.from(f.source)]))
  const browser=await chromium.launch({headless:true,channel:'chromium'})
  try{
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
    const problems=[]
    page.on('console',m=>{
      if(m.type()==='error')problems.push(m.text().slice(0,900))
      if(m.type()==='warning'&&/WebGPU|error/.test(m.text()))console.log(m.text().slice(0,256))
    })
    page.on('pageerror',e=>{problems.push(e.message.slice(0,1350));console.log(e.message.slice(0,280))})
    page.on('requestfailed',req=>console.log('Missing',req.url().slice(0,140)))
    const url='https://handling.test/'
    const types={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',webp:'image/webp',
      woff2:'font/woff2',svg:'image/svg+xml',jpg:'image/jpeg'}
    await page.route('**/*',async route=>{
      const path=route.request().url()
      if(!path.startsWith(url))return route.abort()
      const key=path.slice(url.length)||'index.html'
      if(files.has(key))return route.fulfill({body:files.get(key),contentType:types[key.split('.').at(-1)]??'application/octet-stream'})
      if(parts.includes('./'+key))return route.fulfill({path:resolve('dist',key)})
      const local=resolve('public',key)
      if(local.startsWith(resolve('public')+sep)&&await stat(local).then(s=>s.isFile()).catch(()=>false)){
        return route.fulfill({path:local})
      }
      return route.abort()
    })
    if(manualClock)await page.addInitScript(()=>{
      const raf=window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame=fn=>{
        if(!window.dev||!fn.toString().includes('renderFrame'))return raf(fn)
        window.stepFrame=fn
        return 0
      }
    })
    await page.goto(url)
    await page.waitForFunction(m=>window.dev&&(!m||window.stepFrame)||document.querySelector('[data-error]'),manualClock,{timeout:35000}).catch(async e=>{
      console.log('Test setup',problems,await page.evaluate(()=>[!!window.dev,!!window.stepFrame,document.body.innerText.slice(0,220)]))
      throw e
    })
    assert.deepEqual(problems,[])
    await page.evaluate(()=>document.fonts.ready.then(()=>undefined))
    return {page,browser,problems}
  }catch(e){await browser.close();throw e}
}
