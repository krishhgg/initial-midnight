import assert from 'node:assert/strict'
import test from 'node:test'
import { averageWetness, clockFace, dayLength, daylight, orbit, solarCycle } from '../src/sim/day'
import { Forecast, forecasts } from '../src/sim/weather'
import { idle,stepTime } from '../src/sim/dynamics'
import { Session } from '../src/sim/session'
import { Replay } from '../src/sim/replay'

test('local solar time puts the sun to the east at dawn and south at noon',()=>{
  assert.equal(clockFace(-.1),'23:59')
  assert.equal(clockFace(60*24),'00:00')
  assert.equal(clockFace(6*60+9.99),'06:09')
  const rising=orbit(374).sun,setting=orbit(1066).sun
  assert.ok(rising.x>.99&&Math.abs(rising.y)<.002)
  assert.ok(setting.x<-.99&&Math.abs(setting.y)<.002)
  assert.ok(orbit(720).sun.z>.65)
  assert.ok(orbit(720).sun.y>.75)
  assert.ok(orbit(0).moon.y>.86)
  assert.ok(orbit(0).sun.distanceTo(orbit(dayLength).sun)<1e-12)
})
test('the light direction, sun and moon are continuous across both shadow handovers and midnight',()=>{
  let prev=daylight(dayLength-.125)
  for(let i=0;i<dayLength*8;i++){
    const w=daylight(i/8),o=w.orbit!
    assert.ok(Math.abs(w.sun.length()-1)<1e-12&&w.sun.y>=.064)
    assert.ok(Math.abs(o.sun.length()-1)<1e-12&&Math.abs(o.moon.length()-1)<1e-12)
    assert.ok(o.sun.distanceTo(prev.orbit!.sun)<.00055&&o.moon.distanceTo(prev.orbit!.moon)<.00055)
    const swing=w.sun.distanceTo(prev.sun)
    assert.ok(swing<.021)
    if(swing>.005)assert.ok(w.strength<.018)
    assert.ok(Math.abs(w.exposure-prev.exposure)<.01)
    assert.ok(Math.abs(w.wet-prev.wet)<.006)
    assert.ok(w.strength>=0&&w.strength<5)
    prev=w
  }
})
test('the morning dew and afternoon storm alter grip over a full drive',()=>{
  const dawn=daylight(374),midday=daylight(720)
  assert.ok(dawn.wet>midday.wet&&dawn.mist>.64)
  assert.equal(midday.rain,0)
  assert.ok(daylight(842).rain>.99)
  assert.equal(daylight(917).rain,0)
  assert.ok(daylight(917).wet>.93)
  assert.ok(daylight(1040).wet<.42)
  for(const start of [283,720,800,842,930,1132,1400]){
    for(const duration of [46,151,385]){
      let wet=0
      for(let i=0;i<duration;i++)wet+=daylight((start+i+.5)%dayLength).wet
      assert.ok(Math.abs(wet/duration-averageWetness(start,duration))<.0025)
    }
  }
})
test('the weather shortcut enters and leaves day cycle with a continuous crossfade',()=>{
  const f=new Forecast()
  assert.equal(forecasts.length,8)
  f.select(-1)
  assert.equal(f.index,solarCycle)
  assert.equal(f.current.orbit?.weight,0)
  f.step(1)
  assert.ok(f.current.orbit!.weight>.45&&f.current.orbit!.weight<.5)
  f.step(3)
  assert.equal(f.current.orbit?.weight,1)
  assert.equal(f.timeOfDay,'16:49')
  f.select(f.index+1)
  assert.equal(f.index,0)
  assert.equal(f.current.orbit?.weight,1)
  f.step(3)
  assert.equal(f.current.orbit,undefined)
})
test('setting the clock wraps at midnight and the starting time stays locked during an event',()=>{
  const g=new Session()
  g.settings.dayStart=1425
  g.condition(solarCycle,true)
  g.localTime(1)
  assert.equal(g.forecast.timeOfDay,'00:00')
  g.localTime(-1)
  assert.equal(g.forecast.timeOfDay,'23:45')
  g.begin(1)
  g.localTime(1)
  assert.equal(g.forecast.timeOfDay,'23:45')
  assert.equal(g.settings.dayStart,1425)
})
test('replay seeks across midnight without changing the forecast on the road',()=>{
  const g=new Session()
  g.settings.dayStart=1434
  g.condition(solarCycle,true)
  g.begin(1)
  const samples:[number,number,number][]=[]
  while(g.race!.elapsed<9){
    g.tick(idle)
    g.worldTime+=stepTime
    if(g.race!.elapsed>.1)samples.push([g.race!.elapsed,g.forecast.minutes,g.forecast.current.orbit!.moon.z])
  }
  const now=g.forecast.minutes,t=new Replay(g.recording!)
  assert.ok(now>0&&now<15)
  assert.ok(samples[0][1]>1430)
  for(let i=samples.length-15;i>0;i-=17){
    const [at,minutes,z]=samples[i]
    t.seek(at)
    assert.ok(Math.abs(t.forecast.minutes-minutes)<1e-7)
    assert.ok(Math.abs(t.forecast.current.orbit!.moon.z-z)<1e-8)
  }
  assert.equal(g.forecast.minutes,now)
})
