import {test} from 'node:test'
import assert from 'node:assert/strict'
import {distance} from '../src/sim/math'
import {anchors,marketLots,premises,trades} from '../src/sim/market'
import {inStation} from '../src/sim/station'
import {junction,main} from '../src/sim/roads'

const lots=marketLots()
test('Mizuno gives each named premise the right street address',()=>{
  assert.equal(anchors.length,trades.length)
  assert.equal(new Set(anchors.map(a=>a[3])).size,trades.length)
  for(const [road,side,s,trade] of anchors){
    const lot=lots.find(l=>l.road===road&&l.side===side&&Math.abs(l.s-s)<2)
    assert.equal(lot?.model,premises(trade))
  }
  for(const trade of ['baths','motors','portrait'] as const)
    assert.equal(lots.filter(l=>l.model===premises(trade)).length,1)
  const across=lots.filter(l=>l.road===main&&Math.abs(l.s-634)<4)
  assert.equal(across.length,2)
  assert.notEqual(across[0].model,across[1].model)
})
test('Neighbouring streets and both sides of a junction receive different shop signs',()=>{
  assert.ok(lots.length>=500)
  for(const [j,l] of lots.entries()){
    assert.ok(l.width>=.74&&l.width<=1.074)
    assert.ok(!inStation(l.p.x,l.p.z,6.69)&&!junction(l.p,l.road,8.39))
    for(let k=0;k<j;k++){
      const other=lots[k],gap=distance(l.p,other.p)
      assert.ok(gap>=11.36)
      if(other.model===l.model)assert.ok(gap>=(l.model.startsWith('shopGinza')?44:70),l.model+' repeated '+gap+' m away')
    }
  }
})
