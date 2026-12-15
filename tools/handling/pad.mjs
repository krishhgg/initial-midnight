// Send a simulated standard controller through the browser input code.
// The test never calls the game session to drive. Check the resulting CSV
// against two independent vehicle simulations after the game finishes.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile} from 'node:fs/promises'
import {playwrightContainer} from './test-page.mjs'
import {roadRun} from './drivers.ts'
import {recorded} from './recorded.ts'
import candidate from '../../src/sim/candidate.ts'
import {cars} from '../../src/sim/cars.ts'
import {stick,baseline} from '../../src/sim/calibration.ts'

function axis(y){
  if(!y)return 0
  let a=0,b=1
  for(let i=0;i<40;i++){
    const x=(a+b)/2
    if(stick(x,baseline.deadzone,baseline.curve)<Math.abs(y))a=x
    else b=x
  }
  return Math.sign(y)*b
}
process.env.BUILD='release/AE86.html'
process.env.TAG='pad'
const {page,browser,errors,shot}=await playwrightContainer(()=>{
  const buttons=Array.from({length:16},()=>({value:0,pressed:false,touched:false}))
  const actuator={
    playEffect:async(type,pulse)=>{window.pulses.push({type,...pulse});return 'complete'},
    reset:async()=>{},
  }
  const pad={id:'Analog test',index:0,axes:[0,0,0,0],connected:true,mapping:'standard',buttons,vibrationActuator:actuator}
  window.pulses=[]
  const press=(k,value)=>{
    Object.assign(buttons[k],{value,pressed:value>.5,touched:value>.04})
  }
  let start=0,tape
  window.go=values=>{tape=values}
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{
    if(tape){
      const now=document.timeline.currentTime
      if(!start)start=now
      const k=Math.round((now-start)*.12)-66
      const [axis,x,rt,lt]=tape[k]??[0,0,0,0]
      press(0,k< -53)
      pad.axes[0]=axis
      press(2,x);press(7,rt);press(6,lt)
    }
    return [pad]
  }})
})
try{
  for(const [car,wet] of [[0,0],[2,1]]){
    const label=cars[car].chassis
    if(wet){
      const url=pathToFileURL(resolve('release/Play.html'))
      url.hash='test='+[label,2,'A',candidate.name].join(',')
      await page.goto(url.href)
      await page.waitForSelector('#menus.lab .cta',{timeout:45000})
      await page.waitForFunction(()=>document.body.dataset.ready)
      await page.waitForTimeout(350)
    }
    assert.ok((await page.locator('.lab .cta').innerText()).includes(candidate.name))
    const spec={car,bend:0,wet,keys:false}
    const {inputs}=roadRun(spec,candidate,true)
    const values=inputs.map(p=>[axis(p.steer),p.handbrake,p.throttle,p.brake])
    await page.evaluate(values=>window.go(values),values)
    await page.waitForSelector('#menus.drive',{timeout:4000})
    await page.waitForTimeout(4750)
    await shot(label+'-pad')
    await page.waitForSelector('.results .paired',{timeout:27500})
    const points=await page.locator('.result-value').innerText()
    const score=Number(points.replace(/[^0-9]/g,''))
    await shot(label+'-result')
    const pulses=await page.evaluate(()=>window.pulses)
    assert.ok(pulses.length>3)
    assert.ok(pulses.every(p=>p.type==='dual-rumble'&&p.weakMagnitude>=0&&p.weakMagnitude<=1&&
      p.strongMagnitude>=0&&p.strongMagnitude<=1))
    const file='artifacts/'+label+'-pad.csv'
    const save=page.waitForEvent('download',{timeout:3500})
    await page.getByText('Save telemetry',{exact:true}).click()
    await (await save).saveAs(file)
    const commands=recorded(file,spec,wet)
    const unique=key=>new Set(commands.map(x=>x[key].toFixed(3))).size
    assert.ok(unique('throttle')>20&&unique('steer')>20)
    assert.ok(commands.some(x=>x.handbrake===1))
    const [header,first]=(await readFile(file,'utf8')).split(/\r?\n/)
    assert.equal(first.split(',')[header.split(',').indexOf('driven')],candidate.name)
    console.log(label,points,'states',unique('steer'),unique('throttle'),'rumble requests',pulses.length)
    assert.ok(score>=100,'Expected the hairpin to clear, got '+points)
    assert.deepEqual(errors,[])
  }
}finally{await browser.close()}
