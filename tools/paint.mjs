// Bake street art and navigation names on a machine with Japanese system
// fonts. Both live builds then share the exact sign faces, even offline.
import {createServer} from 'vite'
import {chromium} from '@playwright/test'
import {writeFile} from 'node:fs/promises'

const server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chromium'})
try{
  const page=await browser.newPage()
  await page.route('**/atelier.html',route=>route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><meta charset=utf-8>'}))
  await page.goto(server.resolvedUrls.local[0]+'atelier.html')
  const {drinks,mizuno,stands,art,bends,tea,cove,hamabe,tsubaki,parking,enamel,civil,mio,freight,routes,summit,arcades,legend,labels}=await page.evaluate(async()=>{
    const {drinksArt}=await import('/src/render/beverage-art.ts')
    const {mizunoArt}=await import('/src/render/market-art.ts')
    const {trackside}=await import('/src/render/stand-art.ts')
    const {arcadeArt}=await import('/src/render/shin-art.ts')
    const {parkingArt}=await import('/src/render/parking-art.ts')
    const {tsubakiArt}=await import('/src/render/tsubaki-art.ts')
    const {hamabeArt}=await import('/src/render/hamabe-art.ts')
    const {coveArt}=await import('/src/render/cove-art.ts')
    const {teaArt}=await import('/src/render/tea-art.ts')
    const {bendsArt}=await import('/src/render/bends-art.ts')
    const {routesArt}=await import('/src/render/routes-art.ts')
    const {freightArt}=await import('/src/render/freight-art.ts')
    const {mioArt}=await import('/src/render/mio-art.ts')
    const {civilArt}=await import('/src/render/civil-art.ts')
    const {summitArt}=await import('/src/render/summit-art.ts')
    const {passArt}=await import('/src/render/pass-art.ts')
    const {signs}=await import('/src/render/artwork.ts')
    const {JP}=await import('/src/sim/roads.ts')
    const {spawnSites}=await import('/src/sim/session.ts')
    const {shoppingStreets}=await import('/src/sim/shin.ts')
    const labels=[...new Set([...Object.values(JP),...spawnSites.map(p=>p.kanji),...shoppingStreets.map(p=>p.kanji)])]
    const legend=document.createElement('canvas')
    legend.width=384
    legend.height=labels.length*56
    const c=legend.getContext('2d',{willReadFrequently:true})
    c.font='800 42px "Hiragino Sans","Yu Gothic",sans-serif'
    c.fillStyle='#ffcb46'
    c.textBaseline='middle'
    await document.fonts.ready
    const distinct=new Set()
    for(const [i,name] of labels.entries()){
      c.fillText(name,1,28+i*56)
      distinct.add(c.getImageData(0,i*56,43,56).data.join(','))
    }
    if(distinct.size<labels.length*.57)throw Error('Missing system fonts for Japanese characters. Keep the existing baked art.')
    const png=c=>c.toDataURL('image/png').split(',')[1]
    return {drinks:png(drinksArt()),mizuno:png(mizunoArt()),stands:png(trackside()),parking:png(parkingArt()),tsubaki:png(tsubakiArt()),hamabe:png(hamabeArt()),cove:png(coveArt()),tea:png(teaArt()),bends:png(bendsArt()),summit:png(summitArt()),arcades:arcadeArt().map(png),art:png(signs()),enamel:png(passArt()),civil:png(civilArt()),mio:png(mioArt()),freight:png(freightArt()),routes:png(routesArt()),legend:png(legend),labels}
  })
  const folder='src/render/bakes/'
  for(const [file,value] of [['drinks.png',drinks],['mizuno.png',mizuno],['stands.png',stands],['signs.png',art],['enamel.png',enamel],['civil.png',civil],['mio.png',mio],['freight.png',freight],['routes.png',routes],['bends.png',bends],['tea.png',tea],['cove.png',cove],['hamabe.png',hamabe],['tsubaki.png',tsubaki],['parking.png',parking],['summit.png',summit],['names.png',legend],...arcades.map((a,i)=>['shin'+i+'.png',a])]){
    const data=Buffer.from(value,'base64')
    await writeFile(folder+file,data)
    console.log(file,data.length)
  }
  await writeFile(folder+'names.json',JSON.stringify(labels)+'\n')
  console.log(labels.length,'distinct place names')
}finally{
  await browser.close()
  await server.close()
}
