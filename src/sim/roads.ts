import {teaZone,sayoGround,stakeOut,padBanks} from './sayo'
import {crossingCut} from './megane'
import {surveyWest,westernRange} from './katsura'
import {laneJunctions,laneKnots,shoppingStreets} from './shin'
import {quayKnots,courtKnots,rampKnots,inMio} from './mio'
import {sakaeKnots,kozueKnots,underShiosai} from './sakae'
import {terrainBank} from './rockface'
import {nanaseKnots,galleryCut,templeBank} from './nanase'
import { bayElevation,cityKnots,harumiKnots,kiriKnots,linkKnots,nankoKnots,onDeck,slipKnots,umekitaKnots } from './bay'
import {hakuroKnots,tsukimiKnots,irohaKnots,unkaiKnots,ravine,highGround} from './alpine'
import { ensureParcels,onsen,levelLots,onLot,registerLot,setParcelSurvey,location,type Parcel,type LandUse } from './parcels'
import { field, railClearance,railCut, treads } from './valley'
import { inStation } from './station'
import { CatmullRomCurve3, Vector3 } from 'three'
import { angle, clamp, distance, fbm, hypot, mix, noise, random, smooth, type XYZ } from './math'

export type Knot = [number, number, number?] // East, south and altitude in metres
export type Street = 'pass' | 'ridge' | 'town' | 'gorge' | 'shore' | 'lane' | 'karasu' | 'momiji' | 'dock' | 'apron' | 'kogane' | 'yunoki' | 'inaho' | 'hakuro' | 'tsukimi' | 'unkai' | 'iroha' | 'express' | 'kiri' | 'harumi' | 'nanko' | 'umekita' | 'minato' | 'slip' | 'nanase' | 'sakae' | 'kozue' | 'quay' | 'court' | 'helix' | 'meet' | 'shin' | 'azami' | 'katsura' | 'tsubaki' | 'sayo' | 'parking'
export type Sample = XYZ & { a: number, slope: number, s: number, bend: number, bank:number }
export type Contact = Sample & { road: Road, d: number, offset: number, edge: number, i: number }
export const sectors = { pass: 'Kasane pass', ridge: 'Hibari ridge', town: 'Mizuno', gorge: 'Shiro falls', shore: 'Lake Aoi', lane: 'Mizuno', karasu:'Karasu pass',momiji:'Momiji valley',dock:'East docks',apron:'Drift yard',kogane:'Kogane pass',yunoki:'Yunoki onsen',inaho:'Inaho terraces',hakuro:'Hakuro skyline',tsukimi:'Tsukimi pass',unkai:'Unkai bridge',iroha:'Iroha road',express:'Shiosai expressway',kiri:'Kiri pass',harumi:'Harumi Boulevard',nanko:'Nanko',umekita:'Umekita',minato:'Minato',slip:'Port approach',nanase:'Nanase pass',sakae:'Sakae hill',kozue:'Kozue street',quay:'Mio wharf',court:'Mio P.A.',helix:'Mio junction',meet:'Mio car meet',shin:'Shinmachi',azami:'Azami skyline',katsura:'Katsura pass',tsubaki:'Tsubaki cove',sayo:'Sayo road',parking:'Nanko parking' }
export const JP = { pass: '重峠', ridge: '雲雀尾根', town: '水野町', gorge: '白滝', shore: '青湖', lane: '水野町',karasu:'烏峠',momiji:'紅葉谷',dock:'東埠頭',apron:'練習場',kogane:'黄金峠',yunoki:'湯ノ木温泉',inaho:'稲穂棚田',hakuro:'白鷺山',tsukimi:'月見峠',unkai:'雲海大橋',iroha:'いろは坂',express:'潮騒湾岸線',kiri:'霧峠',harumi:'晴海通り',nanko:'南港',umekita:'梅北',minato:'みなと',slip:'東港入口',nanase:'七瀬峠',sakae:'栄坂',kozue:'梢通り',quay:'澪埠頭',court:'澪パーキングエリア',helix:'澪ジャンクション',meet:'澪駐車場',shin:'新町',azami:'薊山',katsura:'桂峠',tsubaki:'椿浦',sayo:'佐用道',parking:'南港立体駐車場' }
const summit: Knot = [0,-1120,219]
const west: Knot = [-320,540]
const east: Knot = [400,540]
export const waterLine = 4.5
export const townLevel = 12
export class Road {
  points: Sample[] = []
  length = 0
  segX!: Float64Array
  segZ!: Float64Array
  segDx!: Float64Array
  segDz!: Float64Array
  segLen2!: Float64Array
  readonly bayStreet: boolean
  readonly residential: boolean
  readonly urban: boolean
  constructor(readonly id: string, readonly kind: Street, readonly width: number, knots: Knot[]) {
    this.bayStreet=kind==='harumi'||kind==='nanko'||kind==='umekita'||kind==='minato'||kind==='slip'
    this.residential=kind==='sakae'||kind==='kozue'
    this.urban=kind==='parking'||kind==='shin'||kind==='meet'||kind==='quay'||kind==='court'||this.residential||this.bayStreet||kind==='town'||kind==='lane'||kind==='shore'||kind==='dock'||kind==='apron'
    const curve = new CatmullRomCurve3(knots.map(([x,z,y=townLevel])=>new Vector3(x,y,z)),false,'centripetal')
    curve.arcLengthDivisions = knots.length * 60
    const count = Math.ceil(curve.getLength()/2.6)
    let last = curve.getPoint(0)
    for(let i=0;i<=count;i++){
      const p=curve.getPointAt(i/count), dir=curve.getTangentAt(i/count)
      this.length+=distance(last,p)
      this.points.push({ x:p.x,z:p.z,y:p.y,a:Math.atan2(dir.x,-dir.z),s:this.length,slope:dir.y/hypot(dir.x,dir.z),bend:0,bank:0 })
      last=p
    }
    this.points.forEach((p,i)=>{
      const l=this.points[Math.max(0,i-1)],r=this.points[Math.min(count,i+1)]
      p.bend=angle(r.a-l.a)/(r.s-l.s)
    })
    if(!this.urban)this.points.forEach((p,i)=>{
      // Ease superelevation in over a full car length on either side of a bend.
      // Level approaches keep adjoining pavement flush at route junctions.
      const l=this.points[Math.max(0,i-6)],r=this.points[Math.min(count,i+6)]
      const curvature=angle(r.a-l.a)/(r.s-l.s)
      const transition=smooth(14,52,Math.min(p.s,this.length-p.s))
      const quay=this.kind==='tsubaki'?smooth(634,691,p.s)*smooth(1365,1302,p.s):0
      p.bank=-.041*Math.tanh(37*curvature)*transition*(1-quay)
    })
    this.syncSegments()
  }
  syncSegments(){
    const n=this.points.length-1
    this.segX=new Float64Array(n);this.segZ=new Float64Array(n)
    this.segDx=new Float64Array(n);this.segDz=new Float64Array(n);this.segLen2=new Float64Array(n)
    for(let i=0;i<n;i++){
      const p=this.points[i],q=this.points[i+1],dx=q.x-p.x,dz=q.z-p.z
      this.segX[i]=p.x;this.segZ[i]=p.z;this.segDx[i]=dx;this.segDz[i]=dz;this.segLen2[i]=dx*dx+dz*dz
    }
  }
  at(s:number,offset=0):Sample{
    const n=this.points.length-1
    s=clamp(s,0,this.length)
    let i=Math.min(n-1,Math.floor(s/this.length*n))
    while(i>0 && this.points[i].s>s)i--
    while(i<n-1 && this.points[i+1].s<s)i++
    const p=this.points[i],q=this.points[i+1],t=(s-p.s)/(q.s-p.s)
    const a=p.a+angle(q.a-p.a)*t
    const bank=mix(p.bank,q.bank,t)
    return {x:mix(p.x,q.x,t)+Math.cos(a)*offset,z:mix(p.z,q.z,t)+Math.sin(a)*offset,y:mix(p.y,q.y,t)+bank*offset,bank,
      s,a,slope:mix(p.slope,q.slope,t),bend:mix(p.bend,q.bend,t)}
  }
  contactInto(x:number,z:number,idx:number,f:number,ox:number,oz:number,best2:number,out:Contact): Contact{
    const p=this.points[idx],q=this.points[idx+1],d=Math.sqrt(best2),a=p.a+angle(q.a-p.a)*f
    const bank=mix(p.bank,q.bank,f)
    const offset=ox*Math.cos(a)+oz*Math.sin(a)
    out.x=x-ox;out.z=z-oz
    out.y=mix(p.y,q.y,f)+bank*clamp(offset,-this.width/2-1.2,this.width/2+1.2)
    out.bank=bank;out.a=a;out.s=mix(p.s,q.s,f)
    out.slope=mix(p.slope,q.slope,f);out.bend=mix(p.bend,q.bend,f)
    out.d=d;out.i=idx;out.offset=offset;out.edge=d-this.width/2;out.road=this
    return out
  }
  contact(x:number,z:number,idx:number,f:number,ox:number,oz:number,best2:number): Contact{
    const p=this.points[idx],q=this.points[idx+1],d=Math.sqrt(best2),a=p.a+angle(q.a-p.a)*f
    const bank=mix(p.bank,q.bank,f)
    const offset=ox*Math.cos(a)+oz*Math.sin(a)
    const surface=mix(p.y,q.y,f)+bank*clamp(offset,-this.width/2-1.2,this.width/2+1.2)
    return {x:x-ox,z:z-oz,y:surface,bank,a,s:mix(p.s,q.s,f),slope:mix(p.slope,q.slope,f),bend:mix(p.bend,q.bend,f),
      d,i:idx,offset,edge:d-this.width/2,road:this}
  }
  project(x:number,z:number,first=0,end=this.points.length-1): Contact{
    const sx=this.segX,sz=this.segZ,sdx=this.segDx,sdz=this.segDz,sl2=this.segLen2
    let best=Infinity,idx=first,f=0,ox=0,oz=0
    for(let i=first;i<end;i++){
      const px=sx[i],pz=sz[i],dx=sdx[i],dz=sdz[i]
      const t=Math.min(1,Math.max(0,((x-px)*dx+(z-pz)*dz)/sl2[i]))
      const u=x-px-t*dx,v=z-pz-t*dz,d2=u*u+v*v
      if(d2<best){best=d2;idx=i;f=t;ox=u;oz=v}
    }
    return this.contact(x,z,idx,f,ox,oz,best)
  }
}

// The downhill loses 207 m. Each flight has its own radius, camber approach and sight line.
export const pass = new Road('kasane','pass',9.8,[
  summit,[0,-1000,212],[-6,-961,210],[-42,-914,206],[-110,-887,201],[-190,-896,196],[-253,-872,192],
  [-273,-841,190],[-263,-815,188],[-227,-802,186],[-142,-807,181],[-94,-777,178],[-63,-747,175],
  [40,-718,170],[71,-689,168],[58,-653,166],[12,-645,163],[-57,-663,159],[-110,-652,156],
  [-212,-592,150],[-304,-608,145],[-355,-575,142],[-345,-540,140],[-298,-524,137],[-216,-526,132],
  [-135,-498,128],[-115,-464,126],[-141,-438,123],[-200,-438,121],[-290,-415,116],[-333,-369,113],
  [-403,-343,109],[-456,-364,105],[-523,-349,101],[-559,-299,98],[-543,-247,94],[-490,-222,91],
  [-391,-252,85],[-329,-219,82],[-329,-176,79],[-366,-144,76],[-464,-83,70],[-488,-13,65],
  [-531,39,61],[-508,96,56],[-448,112,52],[-376,87,48],[-297,116,44],[-255,181,39],
  [-268,229,36],[-370,285,30],[-391,334,26],[-365,402,21],[-322,461,15],west,
])
export const ridge = new Road('hibari','ridge',10.5,[
  east,[400,452,16],[451,387,22],[568,347,30],[601,279,35],[567,200,40],[448,179,48],
  [359,225,54],[291,212,58],[275,159,62],[337,83,68],[488,2,78],[592,27,85],[676,-14,91],
  [684,-92,96],[614,-183,104],[487,-208,110],[404,-273,118],[405,-318,122],[446,-338,125],
  [550,-308,131],[616,-344,136],[605,-442,144],[489,-514,152],[333,-487,162],[266,-540,167],
  [270,-642,173],[336,-723,179],[440,-728,184],[486,-793,189],[440,-844,193],[299,-852,199],
  [227,-927,204],[260,-1021,208],[225,-1120,213],[120,-1181,217],[37,-1171,219],summit,
])
export const gorge = new Road('shiro','gorge',8.8,[
  [-531,39,61],[-623,36,60],[-730,53,58],[-805,57,56],[-889,32,54],[-938,65,50],
  [-922,140,45],[-837,200,41],[-820,291,37],[-931,382,31],[-940,454,26],[-861,515,21],[-764,526,18],
  [-627,538,16],[-540,540,13],[-460,540],
])
export const main = new Road('market','town',12,[[-460,540],west,[-90,540],[145,540],east,[560,540]])
export const coast = new Road('aoi','shore',11.4,[
  [560,540],[634,555],[692,624],[685,740],[604,834],[494,889],[400,900],[145,900],[-90,900],[-320,900],
  [-482,886],[-558,819],[-580,708],[-559,601],[-510,557],[-460,540],
])
export const arcade = new Road('arcade','town',10,[[-320,720],[-90,720],[145,720],[400,720]])
export const streets = [-320,-90,145,400].map((x,i)=>new Road('link'+i,i===0||i===3?'town':'lane',i===0||i===3?10:8,[[x,540],[x,720],[x,900]]))
// The western saddle climbs to the cedar line and then drops to the Shiro valley.
// A straight section under the crest leaves room for the reinforced tunnel.
export const karasu=new Road('karasu','karasu',9.55,[
  summit,[-72,-1123,219],[-166,-1178,222],[-289,-1209,225],[-403,-1160,228],[-548,-1160,229],
  [-678,-1174,230],[-772,-1193,230],[-857,-1164,229],[-895,-1117,227],[-869,-1063,224],
  [-757,-1057,220],[-671,-1014,215],[-678,-972,213],[-784,-937,209],[-904,-980,203],
  [-1039,-964,196],[-1089,-904,193],[-1051,-851,190],[-927,-864,184],[-868,-822,181],
  [-887,-780,179],[-982,-765,175],[-1117,-789,169],[-1172,-737,165],[-1143,-672,161],
  [-1006,-650,154],[-905,-665,150],[-839,-620,146],[-857,-555,142],[-936,-548,138],
  [-1012,-576,133],[-1074,-553,130],[-1083,-495,127],[-1026,-470,123],[-926,-479,119],
  [-869,-441,115],[-865,-388,112],[-948,-353,107],[-1096,-377,100],[-1151,-329,96],
  [-1136,-278,93],[-1073,-257,90],[-940,-270,85],[-828,-205,79],[-857,-145,75],
  [-972,-154,70],[-1014,-146,68],[-1030,-113,66],[-1015,-82,65],[-972,-70,64],[-905,-56,61],[-889,32,54],
])
export const momiji=new Road('momiji','momiji',9.4,[
  [486,-793,189],[572,-794,188],[652,-847,186],[697,-924,182],[796,-948,178],[857,-890,175],
  [840,-825,172],[740,-791,168],[674,-736,164],[700,-679,162],[785,-650,158],[864,-705,154],
  [976,-739,150],[1069,-696,146],[1115,-613,142],[1072,-557,139],[986,-582,135],[898,-561,132],
  [851,-499,129],[874,-445,126],[966,-454,122],[1067,-426,118],[1114,-338,115],[1097,-277,112],
  [1026,-264,109],[982,-331,106],[918,-361,103],[827,-326,99],[797,-261,95],
  [847,-199,92],[937,-187,88],[1024,-101,83],[997,-32,80],[927,-34,77],[862,-92,74],
  [795,-78,70],[783,15,66],[851,61,63],[969,52,58],[1087,98,53],[1094,173,50],
  [1009,186,47],[963,148,45],[881,145,42],[819,208,38],[835,282,35],[939,317,31],
  [1010,372,27],[984,442,24],[867,450,20],[788,497,17],[777,580,14],[692,624,12],
])
const dockMouth=coast.at(267)
export const docks=new Road('docks','dock',13.2,[
  [788,497,17],[867,494,15],[927,521,13],[966,574,12],[1037,588],[1114,557],[1179,596],[1193,666],
  [1161,708],[1110,720],[1066,720],[996,720],[915,720],[813,720],[760,720],[dockMouth.x,dockMouth.z],
])
// The spur is the route to the centre of the yard. Its full driveable
// footprint and the opening to Dock Road are defined in yard.ts.
export const apron=new Road('yard','apron',36,[[996,720],[996,754],[996,828]])
// A high traverse followed by a descent on the western rim. Two shorter
// roads through the thermal valley rejoin it at the foot of the mountain.
const springTop:Knot=[-1443,-869,171],paddyTop:Knot=[-2131,-118,74]
const mill:Knot=[-1360,86,45],paddyFoot:Knot=[-1250,550,29]
export const kogane=new Road('kogane','kogane',10.05,[
  [-1172,-737,165],[-1249,-749,166],[-1331,-838,170],springTop,[-1520,-912,172],[-1571,-1027,173],
  [-1628,-1060,173],[-1741,-1034,172],[-1871,-1080,169],[-1963,-1034,166],[-1958,-970,162],
  [-1851,-969,157],[-1735,-921,152],[-1729,-862,149],[-1796,-837,146],[-1911,-872,141],
  [-2064,-853,134],[-2143,-778,129],[-2139,-703,126],[-2043,-678,122],[-1958,-730,118],
  [-1839,-707,114],[-1772,-593,109],[-1809,-531,106],[-1888,-554,103],[-1974,-547,99],
  [-2063,-443,94],[-2206,-436,88],[-2247,-381,85],[-2203,-315,82],[-2077,-318,79],
  [-2019,-268,78],[-2034,-210,76],[-2115,-167,74],paddyTop,[-2096,-18,71],[-2148,105,65],
  [-2128,191,62],[-1982,271,56],[-1959,342,53],[-1998,441,50],[-1939,538,46],
  [-1780,568,42],[-1604,478,39],[-1518,486,37],[-1405,585,34],[-1336,591,32],paddyFoot,
  [-1176,530,28],[-1085,565,27],[-1027,548,26],[-994,489,26],[-940,454,26],
])
export const inaho=new Road('inaho','inaho',9.35,[
  paddyTop,[-2059,-114,73],[-1943,-167,70],[-1862,-124,66],[-1867,-18,62],
  [-1939,65,60],[-1918,133,57],[-1834,144,55],[-1688,28,53],[-1597,32,51],
  [-1501,122,48],[-1438,122,46],mill,[-1281,99,44],[-1227,158,42],[-1259,230,40],
  [-1372,245,38],[-1479,229,37],[-1546,299,36],[-1526,368,34],[-1412,404,32],
  [-1307,379,31],[-1243,421,30],[-1250,486,29],paddyFoot,
])
export const yunoki=new Road('yunoki','yunoki',8.85,[
  springTop,[-1467,-792,170],[-1551,-707,164],[-1673,-732,158],[-1710,-681,155],
  [-1665,-621,151],[-1548,-639,146],[-1445,-695,141],[-1347,-680,137],
  [-1288,-623,134],[-1298,-558,131],[-1363,-542,128],[-1476,-566,122],[-1521,-525,119],
  [-1486,-474,116],[-1370,-452,110],[-1332,-411,107],[-1353,-372,105],
  [-1451,-363,100],[-1559,-401,95],[-1621,-376,92],[-1621,-311,89],[-1518,-290,84],
  [-1432,-250,80],[-1408,-197,77],[-1354,-184,74],[-1287,-223,70],[-1242,-193,67],
  [-1265,-129,64],[-1364,-108,59],[-1456,-137,56],[-1513,-97,53],[-1484,-43,50],
  [-1384,-5,46],[-1360,44,45],mill,
])
export const hakuro=new Road('hakuro','hakuro',10.38,hakuroKnots)
export const tsukimi=new Road('tsukimi','tsukimi',9.75,tsukimiKnots)
export const unkai=new Road('unkai','unkai',11.48,unkaiKnots)
export const iroha=new Road('iroha','iroha',8.78,irohaKnots)
export const shiosai=new Road('shiosai','express',16.4,cityKnots)
export const kiri=new Road('kiri','kiri',9.8,kiriKnots)
export const slip=new Road('port','slip',10.8,slipKnots)
export const harumi=new Road('harumi','harumi',14,harumiKnots)
export const nanko=new Road('nanko','nanko',14,nankoKnots.slice(1))
export const bayGate=new Road('baygate','nanko',14,nankoKnots.slice(0,2))
export const umekita=new Road('umekita','umekita',10,umekitaKnots)
export const minato=[52,-196].map((z,i)=>new Road('minato'+i,'minato',i===0?13:10,linkKnots(z)))
export const bayStreets=[slip,harumi,nanko,umekita,...minato,bayGate]
export const nanase=new Road('nanase','nanase',9.65,nanaseKnots)
export const sakae=new Road('sakae','sakae',8.5,sakaeKnots)
export const kozue=new Road('kozue','kozue',8,kozueKnots)
export const quay=new Road('quay','quay',11,quayKnots)
export const helix=new Road('helix','helix',11.6,rampKnots)
export const court=new Road('court','court',10.5,courtKnots)
export const aisles=[
  new Road('clubWest','meet',12,[[1401,804],[1401,778],[1401,719]]),
  new Road('clubEast','meet',12,[[1479,804],[1479,778],[1479,719]]),
  new Road('clubNorth','meet',12,[[1401,719],[1440,719],[1479,719],[1515,719]]),
  new Road('clubSouth','meet',12,[[1401,778],[1440,778],[1479,778],[1515,778]]),
  new Road('club','meet',12,[[1440,778],[1440,719]]),
]
export const shin=laneKnots(nanko,harumi,umekita).map((knots,i)=>new Road(shoppingStreets[i].id,'shin',shoppingStreets[i].w,knots))
export const laneways=laneJunctions(shin,[harumi,umekita,nanko,...minato])
export const azami=new Road('azami','azami',9.41,surveyWest.ascent)
export const katsura=new Road('katsura','katsura',9.36,surveyWest.descent)
stakeOut(katsura)
export const tsubaki=new Road('tsubaki','tsubaki',8.49,surveyWest.cove)
export const sayo=new Road('sayo','sayo',8.46,surveyWest.link)
export const roads=[pass,ridge,gorge,main,coast,arcade,...streets,karasu,momiji,docks,apron,kogane,inaho,yunoki,hakuro,tsukimi,unkai,iroha,shiosai,kiri,...bayStreets,nanase,sakae,kozue,quay,helix,court,...aisles,...shin,azami,katsura,tsubaki,sayo]
export function wearingCourse(r:Road){
  if(r.kind==='parking')return 0
  if(r===sayo)return .008
  if(r===azami||r===tsubaki)return .001
  return r.kind==='shin'?.002+shin.indexOf(r)*.00045:r.kind==='meet'?.014:r===quay?.026:r===court?.028:r===helix?.009:r.residential?(r===kozue?.024:.022):r===apron?.012:r.bayStreet?.006+(roads.indexOf(r)-23)*.002:r.urban?roads.indexOf(r)*.00145:r===pass?0:r===gorge?.002:.003
}
export const networkLength=roads.reduce((sum,r)=>sum+r.length,0)
// With a grade break at the centreline alone, the inside lanes of two
// steep branches can be half a metre apart. Ease the full crossing into a
// common level and recover its original elevation gradually along each road.
function junctionGrades(){
  const mouths:Sample[]=[]
  for(const road of roads){
    for(const q of [road.points[0],road.points.at(-1)!]){
      if(!mouths.some(p=>distance(p,q)<.6))mouths.push(q)
    }
  }
  for(const road of roads){
    const before=road.points.map(p=>p.y)
    const landings:{s:number,h:number,flat:number}[]=[]
    for(const joint of mouths){
      const join=road.project(joint.x,joint.z)
      if(join.d>.4||Math.abs(join.y-joint.y)>3)continue
      // At the two oblique merges the roads share an extended approach.
      const flat=joint.x>950&&joint.z>315?17:joint.x>1290?18:distance(joint,{x:-460,z:540})<1?47:distance(joint,{x:788,z:497})<1?22:10
      landings.push({s:join.s,h:joint.y,flat})
      const ease=12
      const reach=flat===47?129:flat===22?116:142
      for(const p of road.points){
        const d=Math.abs(p.s-join.s)
        if(d>=reach)continue
        p.bank*=smooth(flat,flat+39,d)
        if(d<=flat){p.y=joint.y;continue}
        const arc=Math.min(ease,d-flat)
        // Integrate a gradual increase in slope beyond the level landing.
        const covered=arc*arc/(2*ease)+Math.max(0,d-flat-ease)
        const recover=smooth(flat+ease,reach,d)
        const remapped=covered+(flat+ease*.5)*recover
        const t=remapped/d
        // At the far end of the transition t tends to one. Preserve
        // the other landing's curve when their approaches overlap.
        p.y=mix(joint.y,p.y,t)
      }
    }
    // Two nearby landings share a single vertical curve. Neither ramp
    // should tilt the level surface of the other junction.
    landings.sort((a,b)=>a.s-b.s)
    for(let i=1;i<landings.length;i++){
      const a=landings[i-1],b=landings[i]
      if(b.s-a.s>=142)continue
      for(const [j,p] of road.points.entries()){
        if(p.s<a.s-142||p.s>b.s)continue
        if(p.s>=a.s){
          p.y=mix(a.h,b.h,smooth(a.s+a.flat,b.s-b.flat,p.s))
        }else if(b.s-p.s<142){
          const d=a.s-p.s
          const arc=clamp(d-a.flat,0,12)
          const rise=arc*arc/24+Math.max(0,d-a.flat-12)
          p.y=mix(a.h,before[j],(rise+(a.flat+6)*smooth(a.flat+12,142,d))/d)
        }
      }
    }
    const last=road.points.length-1
    road.points.forEach((p,i)=>{
      const a=road.points[Math.max(0,i-1)],b=road.points[Math.min(last,i+1)]
      p.slope=(b.y-a.y)/(b.s-a.s)
    })
  }
}
junctionGrades()
// Bake the south edge of the road once. The shore follows the actual bends
// in the waterfront, including where it curls back towards town.
let seafront:Float32Array|undefined
function getSeafront(){
  if(!seafront){
    seafront=new Float32Array(1441)
    for(let j=0;j<seafront.length;j++){
      const x=j-700
      const shore=coast.project(x,915)
      seafront[j]=shore.z+14+Math.max(0,Math.abs(x-shore.x)-38)*.52
    }
  }
  return seafront
}
export function shoreline(x:number){
  const table=getSeafront()
  const j=clamp(x+700,0,table.length-1)
  return mix(table[Math.floor(j)],table[Math.ceil(j)],j%1)
}

type Piece = { road:Road, start:number, end:number, midX:number, midZ:number, midY:number, startY:number }
const cellSize=32
let minGx=Infinity,maxGx=-Infinity,minGz=Infinity,maxGz=-Infinity
const rawPieces:{gx:number,gz:number,piece:Piece}[]=[]
for(const road of roads)for(let i=0;i<road.points.length-1;i+=8){
  const end=Math.min(i+8,road.points.length-1),p=road.points[(i+end)>>1]
  const piece:Piece={road,start:i,end,midX:p.x,midZ:p.z,midY:p.y,startY:road.points[i].y}
  const cgx=Math.floor(p.x/cellSize),cgz=Math.floor(p.z/cellSize)
  if(cgx-2<minGx)minGx=cgx-2;if(cgx+2>maxGx)maxGx=cgx+2
  if(cgz-2<minGz)minGz=cgz-2;if(cgz+2>maxGz)maxGz=cgz+2
  rawPieces.push({gx:cgx,gz:cgz,piece})
}
const gridW=maxGx-minGx+1,gridH=maxGz-minGz+1
const cellGrid:(Piece[]|undefined)[]=new Array(gridW*gridH)
for(const {gx,gz,piece} of rawPieces){
  for(let dx=-2;dx<=2;dx++){
    const col=(gx+dx-minGx)*gridH
    for(let dz=-2;dz<=2;dz++){
      const idx=col+(gz+dz-minGz)
      let bucket=cellGrid[idx]
      if(!bucket){bucket=[];cellGrid[idx]=bucket}
      bucket.push(piece)
    }
  }
}
function nearestRaw(x:number,z:number,exclude?:Road,level?:number,out?:Contact):Contact|null {
  const gx=Math.floor(x/cellSize)-minGx,gz=Math.floor(z/cellSize)-minGz
  if(gx<0||gx>=gridW||gz<0||gz>=gridH)return null
  const local=cellGrid[gx*gridH+gz]
  if(!local) return null
  let best=Infinity,best2=Infinity,bestRoad:Road|undefined,bestIdx=0,bestF=0,bestOx=0,bestOz=0
  const spiral=inMio(x,z)
  const split=spiral||underShiosai(x,z)
  if(spiral&&exclude===helix&&level===undefined)level=helix.project(x,z).y
  for(let pi=0;pi<local.length;pi++){
    const part=local[pi],road=part.road
    if(split){
      // The viaduct falls by over 40 m between the two underpasses.
      // Compare each actual span with the wheel height at this station.
      if(level!==undefined){
        if(Math.abs(part.midY-level)>6.5)continue
      }else if(spiral){
        if(exclude&&road===helix&&part.startY>18.5)continue
      }else if(exclude===shiosai?road===harumi||road===sakae:(exclude===harumi||exclude===sakae)&&road===shiosai)continue
    }
    if(road===exclude||road===apron&&z<720)continue
    const radius=best+17
    const mdx=x-part.midX,mdz=z-part.midZ
    if(mdx*mdx+mdz*mdz>radius*radius)continue
    const sx=road.segX,sz=road.segZ,sdx=road.segDx,sdz=road.segDz,sl2=road.segLen2
    // A piece wins on the rounded distance. The contact is then the exact
    // closest segment inside the winning piece. The two comparisons can pick
    // different segments where neighbours tie, and the physics follows the
    // second one bit for bit.
    let won=false,near2=Infinity,nearIdx=part.start,nearF=0,nearOx=0,nearOz=0
    for(let i=part.start,end=part.end;i<end;i++){
      const px=sx[i],pz=sz[i],dx=sdx[i],dz=sdz[i]
      const t=Math.min(1,Math.max(0,((x-px)*dx+(z-pz)*dz)/sl2[i]))
      const u=x-px-t*dx,v=z-pz-t*dz,d2=u*u+v*v
      if(d2<best*best){best=Math.sqrt(d2);won=true}
      if(d2<near2){near2=d2;nearIdx=i;nearF=t;nearOx=u;nearOz=v}
    }
    if(won){best2=near2;bestRoad=road;bestIdx=nearIdx;bestF=nearF;bestOx=nearOx;bestOz=nearOz}
  }
  if(!bestRoad)return null
  return out?bestRoad.contactInto(x,z,bestIdx,bestF,bestOx,bestOz,best2,out):bestRoad.contact(x,z,bestIdx,bestF,bestOx,bestOz,best2)
}
export function nearest(x:number,z:number,exclude?:Road,level?:number):Contact|null {
  return nearestRaw(x,z,exclude,level)
}
let riverXLastZ=NaN,riverXLastV=0
export const riverX=(z:number)=>{
  if(z===riverXLastZ)return riverXLastV
  riverXLastZ=z
  return riverXLastV=-689-30*Math.cos(z*0.009)+16*Math.sin(z*0.02)
}
export const riverY=(z:number)=>Math.max(waterLine-.01,53-z*.075+37*smooth(-23,-40,z))
export const bridge=(x:number,z:number)=>Math.abs(x-riverX(z))<44 && (Math.abs(z-50)<25||Math.abs(z-533)<19||Math.abs(z-713)<24)
export const junction=(p:XYZ,r:Road,clearance=4)=> (nearest(p.x,p.z,r,p.y)?.edge??100)<clearance
// Interpolate a broad slope through neighbouring switchbacks before cutting the
// individual roadbeds. A narrow trench in a tall ridge hides the valley on both sides.
function bakeRelief(){
  const n=833,half=416,spacing=9,shift=432
  const heights=new Float32Array(n*n),weights=new Float32Array(n*n),adjacent=new Float32Array(n*n)
  for(const road of roads){
    if(road===helix||road===court||road===quay||road.kind==='meet')continue
    const pts=road.points
    for(let j=0;j<pts.length;j+=5){
      const p=pts[j],py=p.y
      const reach=19+Math.round(21*smooth(-1093,-1630,p.z)+9*smooth(-1750,-2430,p.x))
      const rr=reach*reach
      const cx=(p.x+shift)/spacing+half,cz=p.z/spacing+half
      const z0=Math.floor(cz)-reach,z1=Math.floor(cz+reach)
      for(let z=z0;z<=z1;z++){
        const dz=cz-z,dz2=dz*dz
        if(dz2>=rr)continue
        const span=Math.sqrt(rr-dz2)
        const x0=Math.max(Math.floor(cx)-reach,Math.floor(cx-span)),x1=Math.min(Math.floor(cx+reach),Math.ceil(cx+span))
        const row=z*n
        for(let x=x0;x<=x1;x++){
          const dx=cx-x,r2=(dx*dx+dz2)/rr
          if(r2>=1)continue
          const omr=1-r2,w=omr**3/(.098+r2)
          const k=x+row
          heights[k]+=w*py
          weights[k]+=w
          const omr2=omr*omr
          if(omr2>adjacent[k])adjacent[k]=omr2
        }
      }
    }
  }
  for(let row=0;row<n;row++){
    const hi=4.6+22*smooth(-1093,-1660,(row-half)*spacing)
    const base=row*n
    for(let x=0;x<n;x++){
      const i=base+x,w=weights[i]
      if(w>0)heights[i]/=w
      weights[i]=smooth(.06,hi,w)
    }
  }
  return (x:number,z:number,wild:number,natural:number)=>{
    const u=(x+shift)/spacing+half,v=z/spacing+half
    if(u<0||v<0||u>=n-1||v>=n-1)return natural
    const i=Math.floor(u),j=Math.floor(v),k=i+j*n,fu=u-i,fv=v-j
    const w0=weights[k],w1=weights[k+1],w2=weights[k+n],w3=weights[k+n+1]
    if(!(w0||w1||w2||w3))return natural
    const wLo=w0+(w1-w0)*fu,shoulder=wLo+(w2+(w3-w2)*fu-wLo)*fv
    let blend=shoulder
    if(x< -1810){
      const a0=adjacent[k],a1=adjacent[k+1],a2=adjacent[k+n],a3=adjacent[k+n+1]
      const aLo=a0+(a1-a0)*fu,adj=aLo+(a2+(a3-a2)*fu-aLo)*fv
      blend=mix(shoulder,shoulder<adj?shoulder:adj,smooth(-1810,-2350,x))
    }
    const amount=blend*Math.max(smooth(323,638,Math.abs(x)),.61*smooth(316,-441,z),smooth(-1327,-1623,z))
    if(!amount)return natural
    const lower=smooth(648,398,z)
    const h0=heights[k],h1=heights[k+1],h2=heights[k+n],h3=heights[k+n+1]
    const hLo=h0+(h1-h0)*fu,hVal=hLo+(h2+(h3-h2)*fu-hLo)*fv
    const wooded=lower?hVal+lower*((wild-.501)*55+(fbm(x*.009+11,z*.008)-.508)*43+(noise(x*.027,z*.021)-.5)*7-1.7):hVal
    return mix(natural,wooded,amount)
  }
}
let reliefFn:ReturnType<typeof bakeRelief>|undefined
function getRelief(){return reliefFn??=bakeRelief()}
// The southern shore of Tsubaki narrows to a timber wharf at the ferry
// stop. Use the centreline and bearing of the real bends, even off-road.
let inletZ:Float32Array|undefined
function getInletZ(){
  if(!inletZ){
    inletZ=new Float32Array(1481)
    for(let j=0;j<inletZ.length;j++){
      const x=j-2240
      const road=tsubaki.project(x,862)
      const tx=road.x-x
      inletZ[j]=road.z-tx*Math.tan(road.a-Math.PI/2)
    }
  }
  return inletZ
}
export function coveShore(x:number){
  const table=getInletZ()
  const j=clamp(x+2240,0,table.length-1)
  const z=mix(table[Math.floor(j)],table[Math.ceil(j)],j%1)
  const cliff=smooth(-1840,-2130,x)
  const pier=smooth(-2010,-1870,x)*smooth(-1180,-1290,x)
  return z+12.58+cliff*(29+10*Math.sin(x*.039))+(1-pier)*(7+3*Math.cos(x*.045))
}
const underpassIndex=sakae.project(1278,-447).i
import {ravineCut} from './brook'
import {timberEarth} from './timber'
const tmpContact:Contact={x:0,y:0,z:0,a:0,slope:0,s:0,bend:0,bank:0,road:pass,d:0,offset:0,edge:0,i:0}
export function elevation(x:number,z:number,hit?:Contact|null){
  if(x< -968)ensureParcels()
  if(hit===undefined)hit=nearestRaw(x,z,undefined,undefined,tmpContact)
  if(inMio(x,z)&&hit?.road===helix)hit=null
  if(inStation(x,z,14))return townLevel-.19
  if(hit?.road===shiosai&&underShiosai(x,z)&&z< -340&&z> -530){
    const lower=sakae.project(x,z,underpassIndex-54,underpassIndex+54)
    if(lower.edge<48)hit=lower
  }
  const wild = fbm(x*.004,z*.004)
  const dist = Math.max(0,-z+420)
  const rise=smooth(480,-200,z)
  const edge=x<0?smooth(2040,2760,-x):smooth(1000,1915,x)
  let h=townLevel+dist*.117+(wild-.45)*(88*rise+6)+(rise?rise*(fbm(z*.03,x*.03)-.47)*13:0)
  const northEdge=smooth(-1265,-2080,z)
  const needFold=edge>0||northEdge>0||x< -1830||(z< -292&&z> -379)
  const sideFold=needFold?fbm(x*.0093-3.34,z*.0068+4.1):0
  h+=edge*(wild*418+sideFold*106+22)+northEdge*(wild*459+sideFold*86+29)
  h+=smooth(40,365,Math.abs(z-80))*smooth(780,1200,-x)*50
  if(z< -1244)h=highGround(x,z,h,wild)
  if(x< -1830)h=westernRange(x,z,h,wild,sideFold)
  h=getRelief()(x,z,wild,h)
  if(x>1108)h=bayElevation(x,z,h)
  const dx=Math.abs(x-riverX(z))
  if(dx<155 && z>-700) {
    const floor=riverY(z)-3+Math.max(0,dx-12)*.48+(wild-.45)*8
    h=mix(floor,h,smooth(27,137,dx))
  }
  if(z>710){
    const edge=smooth(509,733,Math.abs(x-41))
    const shore=mix(shoreline(x),902+25*Math.sin(x*.012)+12*Math.cos(x*.027),edge)
    h=mix(h,-13,smooth(shore-7,shore+16,z)*(1-smooth(1100,1900,Math.abs(x))))
    if(x< -716&&x> -2290){
      const coast=smooth(-2290,-2060,x)*smooth(-716,-910,x)
      const profile=coveShore(x)
      h=mix(h,-13,smooth(profile,profile+21,z)*coast)
    }
  }
  const cultivated=field(x,z)
  if(cultivated>0)h=mix(h,treads(x,z),cultivated)
  if(teaZone(x,z))h=sayoGround(x,z,h,hit)
  if(Math.abs(x+2942)<94&&Math.abs(z+572)<165)h=crossingCut(x,z,h)
  if(x< -1090)h=railCut(x,z,h)
  if(x>1200&&z>709)h=bayElevation(x,z,h)
  if(hit?.road===shiosai&&onDeck(x,z)){
    const near=hit.y-.287
    h=Math.min(h,near)
    if(x>2290&&z> -1187&&z<220)h=Math.min(h,near-Math.min(4,(z+1187)*.091))
    return h
  }
  if(hit){
    const flat = hit.road===sakae?11:hit.road.urban?10:onsen(hit.road.id,hit.s,9)?6.3:2.7
    const garden=hit.road===katsura?smooth(6309,6382,hit.s)*smooth(8017,7953,hit.s):0
    const slope=smooth(flat,hit.road.urban?36:mix(mix(44,14,cultivated),16,garden),hit.edge)
    const target=hit.y-.17-Math.max(0,hit.edge-1)*.025
    // Preserve the riverbed beyond the whole width of each approach's cut.
    const weight=dx<44&&z>-116&&z<757?smooth(17,43,dx):1
    h=mix(h, target, weight*(1-slope))
    if(hit.road===nanase)h=terrainBank(hit,h)
    if(hit.road===tsubaki&&x< -792&&x> -2220&&z>713){
      const d=z-coveShore(x)
      const village=smooth(-2034,-1856,x)*smooth(-1160,-1264,x)
      const f=smooth(-2220,-2015,x)*smooth(-792,-880,x)
      if(village>0)h=mix(h,7.315,village*smooth(-45,-26,d))
      h=mix(h,-8,smooth(-2.61,12.1-9.4*village,d)*f)
      // The dressed harbour wall stands in front of the old shore.
      // Cut the bed back to leave a clear slip below the boathouses.
      const quay=smooth(651,671,hit.s)*smooth(1344,1320,hit.s)
      h=mix(h,-8,smooth(7.518,11.892,hit.offset)*quay)
    }
    if(hit.road===coast && hit.offset<0 && hit.s>302 && hit.s<1664){
      const cut=smooth(302,411,hit.s)*smooth(1664,1561,hit.s)
      h=mix(h,-7,smooth(2.55,7.83,hit.edge)*cut)
    }
    // Keep the cliff face out of the driving surface where an embankment meets a bend.
    if(hit.edge<3.69) h=Math.min(h,target)
  }
  if(teaZone(x,z))h=padBanks(x,z,h,hit?.edge??100)
  if(x< -148&&x> -202&&z< -233&&z> -308)h=templeBank(x,z,h)
  if(z< -292&&z> -379)h=galleryCut(x,z,h,sideFold)
  if(x>783&&z>581){
    const entry=smooth(772,813,x)
    const lot=smooth(581,661,z)*smooth(1197,1164,x)
    h=mix(h,11.798,entry*lot)
    const shore=smooth(898,911,z)
    h=mix(h,-11,entry*shore*smooth(1243,1164,x))
  }
  if(z>580&&x>1171&&x<1926){
    const fill=smooth(1161,1201,x)*smooth(580,603,z)
    h=mix(h,bayElevation(Math.max(1344,x),z,11.813),fill)
  }
  if(x>1151&&x<1232&&z>722){
    // Return from the old apron at the south-west corner of the port.
    const land=Math.max(smooth(935,919,z),smooth(1217,1226,x)*smooth(1065,1054,z))
    h=mix(h,mix(-16,11.812,land),smooth(1151,1156,x)*smooth(722,730,z)*smooth(1232,1225,x))
  }
  if(x> -105&&x<56&&z> -123&&z< -22)h=timberEarth(x,z,h,hit)
  if(x>38&&x<266&&z> -299&&z<285)h=ravineCut(x,z,h,hit)
  if(z< -1180&&x<1000)h=ravine(x,z,h,hit?.edge)
  return x< -968?mix(h,levelLots(x,z,h),smooth(2.61,5.26,hit?.edge??99)):h
}

export class Route {
  length:number
  express=false
  parts:{road:Road,from:number,to:number,sign:number,start:number,end:number}[]=[]
  constructor(paths: [Road,number?,number?][]){
    this.length=0
    for(const [road,from=0,to=road.length] of paths){
      const segment={road,from,to,sign:Math.sign(to-from),start:this.length,end:this.length+Math.abs(to-from)}
      this.express||=road===shiosai
      this.parts.push(segment)
      this.length=segment.end
    }
  }
  at(s:number,offset=0):Sample{
    const seg=this.parts.find(p=>s<p.end)??this.parts.at(-1)!
    const p=seg.road.at(seg.from+(s-seg.start)*seg.sign,offset*seg.sign)
    return {...p,s,a:p.a+(seg.sign<0?Math.PI:0),slope:p.slope*seg.sign,bend:p.bend*seg.sign,bank:p.bank*seg.sign}
  }
  along(x:number,z:number,previous:number){
    let bestD=Infinity,result=previous
    for(const seg of this.parts){
      if(previous<seg.start-32 || previous>seg.end+32)continue
      const s=seg.from+(previous-seg.start)*seg.sign
      const index=Math.round(clamp(s/seg.road.length)*(seg.road.points.length-1))
      const hit=seg.road.project(x,z,Math.max(index-18,0),Math.min(index+19,seg.road.points.length-1))
      const d=seg.start+(hit.s-seg.from)*seg.sign
      if(d<seg.start-.3||d>seg.end+.3)continue
      if(hit.d<bestD){result=clamp(d,seg.start,seg.end);bestD=hit.d}
    }
    return {s:result,d:bestD}
  }
}
export const longDescent=new Route([[katsura,27],[tsubaki,0,tsubaki.length-45]])
export const fourTurns=new Route([[katsura,2572,3640]])
export const azamiClimb=new Route([[azami,28,azami.length-42]])
export const coveRun=new Route([[tsubaki,tsubaki.length-43,0],[katsura,katsura.length,surveyWest.fork+46]])
export const bayshoreLap=new Route([[shiosai]])
export const counterLap=new Route([[shiosai,shiosai.length,0]])
export const mistTrail=new Route([[kiri,29,kiri.length-30]])
export const coastToClouds=new Route([[kiri,27],[shiosai,shiosai.project(1380,-930).s,60]])
export const downhill = new Route([[pass,54,pass.length-22]])
export const uphill = new Route([[ridge,32,ridge.length-28]])
export const riverRun = new Route([[gorge,33],[main],[coast,0,coast.length-45]])
export const lakeLoop = new Route([[main,76],[coast],[main,0,76]])
export const fullLoop = new Route([[pass,54],[main,140,860],[ridge],[pass,0,54]])

export const spiralRun=new Route([[helix,28,helix.length-40]])
export const rooftopRun=new Route([[sakae,24,sakae.length-42]])
export const sevenBends=new Route([[nanase,32,nanase.length-44]])
export const sevenClimb=new Route([[nanase,nanase.length-39,32]])
export const saddleRun=new Route([[karasu,32,karasu.length-37]])
export const mapleRun=new Route([[momiji,35,momiji.length-40]])
export const goldRun=new Route([[kogane,29,kogane.length-39]])
export const springRun=new Route([[yunoki,33,yunoki.length-34]])
export const grainRun=new Route([[inaho,32,inaho.length-28]])
export const whiteRun=new Route([[hakuro,35,hakuro.length-27]])
export const moonRun=new Route([[tsukimi,40,tsukimi.length-35]])
export const skyRun=new Route([[unkai,31,unkai.length-33]])
export const oldRun=new Route([[iroha,iroha.length-27,30]])
export const traverse=new Route([[hakuro,35],[tsukimi,0,tsukimi.length-35]])

// Parcels are surveyed against the unmodified slope before landscaping.
// The resulting level pads, tree clearances and walls share one footprint.
function survey(){
  const sizes:Record<LandUse,[number,number]>={
    farm:[18.5,12.38],barn:[8.1,9.2],glasshouse:[10.7,14.3],
    stall:[3.529,2.693],bath:[13.72,10.612],garden:[9.739,8.32],hotel:[11.36,9.413],
  }
  const offer=(road:Road,d:number,side:number,off:number,use:LandUse,seed:number)=>{
    const [w,l]=sizes[use]
    const p=road.at(d,off*side)
    const a=-p.a-side*Math.PI/2
    if(railClearance(p.x,p.z)<Math.hypot(w,l)+8)return false
    const parcel:Parcel={use,x:p.x,z:p.z,y:elevation(p.x,p.z),a,w,d:l,cos:Math.cos(a),sin:Math.sin(a),seed}
    const resort=use==='bath'||use==='garden'||use==='hotel'
    let sum=0
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const {x,z}=location(parcel,i*w/2,j*l/2)
      const hit=nearest(x,z)
      const floor=elevation(x,z,hit)
      if((hit?.edge??100)<(resort?3.91:use==='stall'?3.2:5.6)||onLot(x,z,resort?2.6:6))return false
      if(Math.abs(floor-parcel.y)>(resort?14.8:use==='farm'||use==='glasshouse'?4.27:3.12))return false
      sum+=floor
    }
    parcel.y=resort?road.at(d,side*7.68).y+.329:sum/25+.049
    registerLot(parcel)
    return true
  }
  for(const side of [-1,1]){
    let slot=0
    for(let d=733+(side+1)*5;d<1505;){
      const seed=(side+1)*11+slot++
      const use=seed%4===0?'bath':seed%3===2?'garden':'hotel'
      if(offer(yunoki,d,side,sizes[use][1]+10.697,use,seed))d+=sizes[use][0]*2+4.264
      else if(use!=='garden'&&offer(yunoki,d,side,18.52,'garden',seed))d+=23.5
      else d+=8.1
    }
  }
  const rng=random(71912791)
  for(const [road,start,end] of [[kogane,3272,5193],[inaho,78,2234],[yunoki,2495,2887]] as const){
    for(let d=start;d<end;d+=137+rng()*147){
      const side=rng()<.5?1:-1
      const k=Math.floor(rng()*100)
      const use=k%3===1?'glasshouse':'farm'
      if(!offer(road,d,side,28+rng()*12,use,k))offer(road,d,-side,32.6,use,k)
      offer(road,d+41,side,31+rng()*34,'barn',k+1)
      if(k%2===0)offer(road,d+102,-side,12.47,'stall',k)
    }
    for(let d=start+58;d<end;d+=128+rng()*96){
      offer(road,d,rng()<.5?1:-1,77+rng()*57,rng()<.46?'farm':'glasshouse',Math.floor(rng()*419))
    }
  }
}
setParcelSurvey(survey)
