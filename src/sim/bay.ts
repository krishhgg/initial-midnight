import {reclamation} from './mio'
import type { Knot } from './roads'
import {fbm,mix,smooth} from './math'

// The bay arm runs due north. Its two pylons and the twin tunnel portals
// sit on straight tangents, allowing the spans to be built in world units.
export const seawall={x:2384,south:128,north:-964,y:38}
export const boreLine={east:1930,west:1540,z:-1744,y:101}
const harbor:Knot=[1590,554]
export const gate:Knot=[1724,554]
export const junctionM:Knot=[1380,-930,99]
export const junctionD:Knot=[1360,511,15]
export const cityKnots:Knot[]=[
  harbor,gate,[1834,554],[1957,554,16],[2094,541,21],[2224,483,27],
  [2328,375,33],[2376,248,37],[2384,187,38],[2384,128,38],
  [2384,-110,38],[2384,-736,38],[2384,-964,38],[2384,-1104,45],
  [2374,-1264,56],[2322,-1433,68],[2231,-1588,81],[2107,-1707,93],
  [2019,-1744,99],[1960,-1744,101],[1922,-1744,101],[1710,-1744,101],
  [1540,-1744,101],[1494,-1744,101],[1381,-1721,104],[1268,-1631,108],
  [1209,-1491,110],[1208,-1322,111],[1251,-1175,109],[1337,-1036,104],
  junctionM,[1383,-783,91],[1332,-649,82],[1278,-494,72],
  [1292,-355,64],[1351,-202,54],[1345,-86,47],[1272,89,37],
  [1248,270,28],[1272,391,22],[1310,465,18],junctionD,
  [1450,548,12],[1515,554,12],harbor,
]
export const kiriKnots:Knot[]=[
  [857,-890,175],[928,-906,172],[984,-970,168],[982,-1047,163],
  [928,-1134,157],[954,-1182,154],[1002,-1208,151],[1059,-1172,147],
  [1105,-1055,141],[1064,-924,134],[1074,-851,130],[1134,-838,127],
  [1171,-872,124],[1179,-971,119],[1212,-1032,115],[1254,-1016,112],
  [1267,-938,108],[1311,-899,104],junctionM,
]
export const slipKnots:Knot[]=[
  [1179,596],[1225,581],[1271,546,13],[1310,524,14],junctionD,
]
export const harumiKnots:Knot[]=[
  [1010,372,27],[1078,371,24],[1164,327,18],[1248,302,14],[1340,300],
  [1490,300],[1724,300],[1984,300],
]
export const nankoKnots:Knot[]=[
  gate,[1724,461],[1724,300],[1724,52],[1724,-196],[1724,-438],[1738,-546],
  [1792,-606],[1860,-624],[1936,-592],[1976,-524],[1984,-438],[1984,-196],
  [1984,52],[1984,300],[1976,377],[1934,433],[1860,460],[1791,461],[1724,461],
]
export const umekitaKnots:Knot[]=[
  [1490,300],[1490,52],[1490,-196],[1490,-340],[1518,-408],[1583,-438],[1646,-438],[1724,-438],
]
export const linkKnots=(z:number):Knot[]=>[[1490,z],[1724,z],[1984,z]]
export const gulfIntersections=[-196,52,300].flatMap(z=>[1490,1724,1984].map(x=>({x,z})))
  .concat([{x:1724,z:-438},{x:1724,z:461},{x:1724,z:554}])
export function gradeSeparated(x:number,z:number){
  return x>1171&&x<1333&&z>229&&z<365
}
// The port occupies dredged fill. Breakwaters protect its straight outer
// edges before the shore gives way to the rocky headland in the north.
export function coastline(x:number,z:number){
  const inland=smooth(2034,2006,x)*smooth(544,514,z)
  if(inland>=1)return 1
  const west=smooth(1890,1870,x)*smooth(659,631,z)
  if(west>=1)return 1
  const cape=smooth(1717,1572,x)*smooth(914,854,z)
  if(cape>=1)return 1
  if(z<= -1206)return 1
  let north=0,sand=0
  if(z< -439){
    const bluff=86*fbm(x*.006,z*.009)+44*fbm(x*.024,z*.017)
    north=smooth(-832,-1135,z+bluff-59)
    const coast=mix(2011,2039+bluff,smooth(-598,-776,z))
    sand=smooth(coast+34,coast,x)*smooth(-439,-531,z)
  }
  return Math.max(north,inland,west,cape,sand,z>519?reclamation(x,z):0)
}
export function bayElevation(x:number,z:number,h:number){
  const water=mix(-16,11.812,coastline(x,z))
  let low=water
  if(z< -688){
    const large=fbm(x*.00384-.712,z*.00281+1.232)-.5
    const grit=fbm(x*.021,z*.017)-.5
    const shore=mix(-752,-1086,smooth(1422,2160,x))+large*279+grit*43
    const bluffs=smooth(shore+101,shore-173,z)
    if(bluffs>0){
      const ridge=fbm(x*.006,z*.008)-.48
      const crest=smooth(-1176,-1778,z+large*126)*smooth(-2161,-1867,z)
      const pass=55+75*smooth(2048,1203,x)+43*ridge+52*large+19*grit
      const jut=54+103*ridge+125*large+10*grit
      const ridgeLine=164+83*ridge+171*large+67*grit
      const back=smooth(-1821,-2748,z+ridge*187)
      const massif=mix(pass+crest*jut,ridgeLine+167*back,back)
      low=mix(water,massif,bluffs)
    }
  }
  const urban=smooth(1108,1344,x)
  const dryland=mix(h,low,urban)
  // Depot and viaduct landings. Keep the terrain beneath both levels.
  if(gradeSeparated(x,z)){
    const f=smooth(1171,1200,x)*smooth(1333,1309,x)*smooth(229,260,z)*smooth(365,334,z)
    return mix(dryland,11.799,f)
  }
  return dryland
}
export function onDeck(x:number,z:number){
  return x>1888&&z> -1187||x<1436&&x>1155&&z> -706&&z<477
}
