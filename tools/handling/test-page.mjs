import {chromium} from '@playwright/test'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

export async function playwrightContainer(init){
  const tag=process.env.TAG??'trial'
  const browser=await chromium.launch({channel:'chromium',headless:true})
  const page=await browser.newPage({viewport:{width:1440,height:810},offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,630))})
  const shot=name=>page.screenshot({path:'artifacts/'+tag+'-lab-'+name+'.png'})
  try{
    if(init)await page.addInitScript(init)
    await page.goto(pathToFileURL(resolve(process.env.BUILD??'release/Play.html')).href)
    await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('[data-error]'),null,{timeout:45000})
    if(errors.length)throw new Error(errors.join('\n'))
    await page.waitForTimeout(340)
    return {browser,page,errors,shot}
  }catch(err){await browser.close();throw err}
}
