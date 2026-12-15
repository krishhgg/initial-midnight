import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {readArchive} from '../src/render/unpack'
import {compressLibrary} from '../tools/layers'
import {random} from '../src/sim/math'

function stream(source:Uint8Array){
  // Network chunks need not be aligned to the model or its numeric words.
  let cursor=0
  const rnd=random(64117)
  return new ReadableStream<Uint8Array<ArrayBuffer>>({
    pull(out){
      if(cursor===source.length){out.close();return}
      const size=Math.min(source.length-cursor,1+Math.floor(rnd()*359))
      out.enqueue(new Uint8Array(source.subarray(cursor,cursor+size)))
      cursor+=size
    }
  })
}

function sample(){
  const rng=random(539)
  const randomBytes=(n:number)=>Buffer.from(Array.from({length:n},()=>Math.floor(256*rng())))
  const records=[
    {name:'car',verts:randomBytes(32*9389),tri:randomBytes(12*18309)},
    {name:'@car',verts:randomBytes(56),tri:Buffer.alloc(0)},
    {name:'#car',verts:Buffer.alloc(0),tri:randomBytes(12*589)},
    {name:'billboard',verts:Buffer.alloc(96),tri:Buffer.from(new Uint32Array([0,1,2]).buffer)}
  ]
  const parts=[Buffer.from('KSM2\x04\0\0\0')]
  for(const {name,verts,tri} of records){
    const header=Buffer.alloc(40)
    header.write(name);header.writeUInt32LE(verts.length,32);header.writeUInt32LE(tri.length,36)
    parts.push(header,verts,tri)
  }
  return {raw:Buffer.concat(parts),records}
}

test('the website stream preserves all 32 bits of vertex, blade and panel data across arbitrary chunks',async()=>{
  const {raw,records}=sample()
  const edit=gzipSync(raw)
  for(const bytes of [edit,compressLibrary(edit)]){
    let i=0
    await readArchive(stream(bytes),({name,vertices,indices})=>{
      const expected=records[i++]
      assert.equal(name,expected.name)
      assert.ok(expected.verts.equals(vertices))
      assert.ok(expected.tri.equals(new Uint8Array(indices.buffer)))
    })
    assert.equal(i,records.length)
  }
})

test('the loader rejects an incomplete, misaligned or oversized record before allocating geometry',async()=>{
  const {raw}=sample()
  for(const bytes of [raw.subarray(0,-28),Buffer.concat([raw,Buffer.from([5])])]){
    await assert.rejects(readArchive(stream(gzipSync(bytes)),()=>{}),/ended early|Extra data/)
  }
  for(const value of [0x7fffffe0,259]){
    raw.writeUInt32LE(value,40)
    await assert.rejects(readArchive(stream(gzipSync(raw)),()=>{}),/Invalid model record/)
  }
})
