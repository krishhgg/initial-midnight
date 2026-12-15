import assert from 'node:assert/strict'
import {playwrightContainer} from './test-page.mjs'

for(const tag of process.argv.slice(2)){
  process.env.BUILD='release/Kasane-'+tag+'.html'
  const {browser,page,errors}=await playwrightContainer()
  try{
    await page.getByText('Handling test',{exact:true}).click()
    const opening=page.locator('.lab .cta')
    if(await opening.count()){
      assert.match(await opening.innerText(),/original/i)
      await page.keyboard.press('v')
      assert.ok((await opening.innerText()).toUpperCase().includes(tag))
      await page.keyboard.press('Enter')
      await page.waitForSelector('#menus.drive',{timeout:4000})
      await page.waitForTimeout(200)
    }else{
      await page.waitForSelector('#menus.drive',{timeout:4000})
      await page.keyboard.press('v')
      await page.waitForTimeout(200)
    }
    await page.keyboard.press('Escape')
    await page.waitForSelector('#menus.pause',{timeout:4000})
    const label=await page.locator('#menus').innerText()
    console.log(tag, label.replaceAll('\n',' ').slice(0,148))
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
