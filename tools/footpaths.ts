import {readFileSync} from 'node:fs'
import {library,World} from '../src/render/mesh'
import {place} from '../src/render/place'
import {footpaths} from './footpath-check'

Object.assign(globalThis,{window:{KASANE_MESH:readFileSync('public/kasane.mesh').toString('base64')}})
const world=new World(await library())
place(world)
const result=footpaths(world)
console.log(result)
if(result.hits.length)process.exitCode=1
