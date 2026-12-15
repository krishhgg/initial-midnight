import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('artifacts',{recursive:true})
const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()

const browser=await chromium.launch({channel:'chromium',headless:true})
const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
const issues=[]
const resolutions=[[960,540],[1024,600],[1024,768],[900,768],[1280,1024],[1200,890],[1280,656],[1280,720],[1366,768],[1440,900],[1920,1080],[2560,1080],[3440,1440]]
const pages=['home','pause','map','events','records','controls','settings','garage']
try{
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window)
    window.requestAnimationFrame=cb=>document.body?.dataset.ready&&cb.name==='run'?0:raf(cb)
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>document.body.dataset.ready)
  await page.evaluate(()=>{document.querySelector('#world').style.visibility='hidden'})
  for(const [width,height] of resolutions){
    await page.setViewportSize({width,height})
    for(const fallback of [false,true]){
      const out=await page.evaluate(({fallback,pages})=>{
        const c=document.documentElement.style,m=document.querySelector('#menus')
        if(fallback){
          c.setProperty('--display','Arial, sans-serif')
          c.setProperty('--type','Arial, sans-serif')
        }else{c.removeProperty('--display');c.removeProperty('--type')}
        const {ui}=window.dev
        const errors=[]
        for(const name of pages){
          ui.open(name,'home')
          if(name==='settings'){ui.index=10;ui.render()}
          const rect=id=>m.querySelector(id)?.getBoundingClientRect()
          const region=rect('.shelf'),exit=rect('.exit'),strip=rect('.strip')
          if(region&&strip&&strip.left<region.right&&strip.top<region.bottom+3)errors.push([name,'footer',Math.round(strip.top-region.bottom)])
          if(region&&exit&&exit.right>region.left&&region.top<exit.bottom+3)errors.push([name,'back',Math.round(region.top-exit.bottom)])
          if(strip&&(strip.right>innerWidth||strip.bottom>innerHeight))errors.push([name,'keys'])
          const start=rect('.caption .cta')
          if(start&&start.bottom>innerHeight-2)errors.push([name,'start',Math.round(start.bottom-innerHeight)])
          const labels=[...m.querySelectorAll('.entry>span,.choice>span,.settings .entry,.entry>small')].filter(x=>x.scrollWidth>x.clientWidth+9||x.offsetHeight>x.parentElement.offsetHeight+1)
          if(labels.length)errors.push([name,'wrap',labels.length,labels[0].textContent.slice(0,15)])
        }
        return errors
      },{pages,fallback})
      if(out.length)issues.push([width,height,fallback,out])
    }
  }
  console.log('checked',pages.length*resolutions.length*2,'views')
  for(const tuple of issues)console.log(JSON.stringify(tuple))
  assert.equal(issues.length,0)
}finally{await browser.close();await server.close()}
