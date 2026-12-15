import {pilot,contact,type Handling} from './handling'
import B02 from './B02.json'
import B03 from './B03.json'
import B04 from './B04.json'
import B05 from './B05.json'
import B06 from './B06.json'
import B08 from './B08.json'
import B09 from './B09.json'
import B10 from './B10.json'

// An archive identifies the B side of the test, never the active physics.
// A fresh session always starts with the original vehicle.
const versions:Record<string,Handling>={B01:pilot,B02,B03,B04,B05,B06,B07:contact,B08,B09,B10}
const edition=typeof document!=='undefined'?document.documentElement.dataset.handling:''
const selected=edition&&versions[edition]||B10
export default selected
