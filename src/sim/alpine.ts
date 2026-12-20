import { cirque } from './cirque'
import type { Knot } from './roads'
import { fbm, mix, noise, smooth } from './math'

const summit:Knot=[-251,-2454,518]
const komachi:Knot=[119,-1611,332]
const winterGate:Knot=[-1490,-1681,322]
const outlook:Knot=[-1188,-1844,333]

export const hakuroKnots:Knot[]=[
 [796,-948,178],[801,-1044,183],[767,-1133,190],[669,-1175,196],[559,-1167,202],[483,-1210,208],
 [502,-1271,212],[605,-1294,219],[770,-1251,230],[921,-1264,240],[1017,-1344,248],[1041,-1441,254],
 [1076,-1527,260],[1044,-1590,265],[983,-1582,269],[914,-1460,278],[842,-1435,283],[766,-1464,288],
 [687,-1567,296],[584,-1614,303],[460,-1598,311],[389,-1521,318],[277,-1488,325],[146,-1534,329],
 komachi,[223,-1681,340],[298,-1778,347],[281,-1830,351],[191,-1882,357],[141,-1966,363],
 [165,-2010,366],[227,-1999,370],[281,-1931,375],[365,-1922,380],[469,-1982,387],[591,-1941,395],
 [633,-1835,402],[721,-1746,410],[813,-1736,416],[934,-1796,424],[972,-1891,430],[934,-2007,437],
 [856,-2108,444],[729,-2152,452],[616,-2242,461],[466,-2263,470],[389,-2201,476],[311,-2200,481],
 [221,-2296,489],[120,-2347,495],[-16,-2358,503],[-132,-2438,511],summit
]
export const tsukimiKnots:Knot[]=[
 summit,[-457,-2469,511],[-624,-2438,506],[-730,-2357,500],[-845,-2339,495],[-940,-2384,490],
 [-1110,-2451,484],[-1319,-2451,476],[-1473,-2489,469],[-1611,-2462,463],[-1776,-2382,455],
 [-1808,-2273,450],[-1743,-2211,446],[-1650,-2264,441],[-1505,-2263,434],[-1399,-2318,429],
 [-1260,-2311,423],[-1132,-2249,417],[-968,-2217,409],[-873,-2141,404],[-885,-2084,401],
 [-952,-2075,397],[-1061,-2132,391],[-1191,-2146,385],[-1283,-2076,379],[-1419,-2075,373],
 [-1520,-2140,367],[-1655,-2075,360],[-1706,-1965,354],[-1650,-1889,349],[-1485,-1946,341],
 [-1389,-1911,336],[-1442,-1812,330],winterGate,[-1467,-1579,316],[-1552,-1462,307],
 [-1623,-1468,303],[-1644,-1569,297],[-1699,-1712,288],[-1823,-1752,281],[-1883,-1877,272],
 [-1956,-1918,267],[-2109,-1913,258],[-2164,-1841,254],[-2112,-1763,249],[-1970,-1717,241],
 [-1907,-1616,234],[-1946,-1531,229],[-2071,-1552,222],[-2216,-1582,215],[-2267,-1497,210],
 [-2162,-1407,203],[-1984,-1344,195],[-1808,-1377,188],[-1733,-1301,183],[-1822,-1223,177],[-1871,-1080,169]
]
// A straight 560 m deck between the cut slopes of the Unkai gorge.
export const unkaiKnots:Knot[]=[
 komachi,[15,-1617,333],[-86,-1708,335],[-195,-1768,336],[-299,-1768,336],
 [-409,-1768,336],[-759,-1768,336],[-902,-1768,336],[-978,-1768,336],
 [-1074,-1817,335],outlook,[-1312,-1765,329],[-1401,-1699,325],winterGate,
]
export const irohaKnots:Knot[]=[
 [-772,-1193,230],[-784,-1276,235],[-879,-1336,242],[-1021,-1324,250],[-1113,-1388,256],
 [-1230,-1379,263],[-1272,-1331,267],[-1243,-1284,270],[-1161,-1293,275],[-1118,-1256,278],
 [-1166,-1209,282],[-1288,-1197,289],[-1367,-1245,294],[-1322,-1433,304],[-1216,-1516,311],
 [-1118,-1512,316],[-1065,-1594,321],[-1155,-1681,327],outlook
]
export const unkaiSpan={x:-602,z:-1768,y:336,half:280}
export const observatory={x:-332,z:-2521,y:521}
export const topDock={x:-301,z:-2509,y:521}
export const bottomDock={x:-818,z:-1232,y:227}
export const liftBearing=Math.atan2(bottomDock.x-topDock.x,bottomDock.z-topDock.z)
export const liftLength=Math.hypot(bottomDock.x-topDock.x,bottomDock.z-topDock.z)
export function nearLift(x:number,z:number,extra=0){
  const dx=x-topDock.x,dz=z-topDock.z
  const side=Math.abs(dx*Math.cos(liftBearing)-dz*Math.sin(liftBearing))
  if(side>8.2+extra)return false
  const along=dx*Math.sin(liftBearing)+dz*Math.cos(liftBearing)
  return along> -21-extra&&along<liftLength+21+extra
}
export function nearDome(x:number,z:number,extra=0){
  return Math.abs(x-observatory.x)<47+extra&&Math.abs(z-observatory.z)<33+extra
}
export function stationGrounds(x:number,z:number){
  if(z< -2429&&x> -414&&x< -164&&z< -2446+.097*(x+251)&&z> -2557)return true
  return x> -844&&x< -769&&z> -1264&&z< -1202
}
export const footpath={x:observatory.x-12,top:-2483.64,bottom:-2471.19,low:514.995,high:521.12}
export function footGate(x:number,z:number){
  return z< -2466&&z> -2479&&Math.abs(x-footpath.x)<5.24
}
export function highGround(x:number,z:number,lower:number,wild:number){
  const relief=fbm(x*.0023-5,z*.00224+6)
  const uplift=182*smooth(-2488,-3140,z)+.333*Math.max(0,Math.abs(x+438)-1560)
  const grade=224+(-z-1190)*.211
  const bluff=10+135*(relief-.397)+84*(wild-.516)+35*(fbm(x*.015,z*.011)-.496)
  const h=grade+bluff+Math.min(312,uplift)*(.54+relief*.846)
  return cirque(x,z,mix(lower,h,smooth(-1244,-1526,z)))
}
export function snowCover(y:number,z:number){
  return z< -1320?smooth(365,453,y):0
}
// Wind deposits move across the road as the bearing changes. A plough
// clears a consistent width through the two sheltered basins.
export function snowCut(road:string,s:number,side:number){
  const stretch=(a:number,b:number,taper:number)=>smooth(a,a+taper,s)*smooth(b,b-taper,s)
  if(road==='hakuro')return 5.13*stretch(4140,4756,97)*(1+side*.313)
    +4.16*stretch(4770,5117,62)*(side<0?1:.314)
  if(road==='tsukimi')return (6.7+side*1.17)*stretch(319,862,74)
    +4.175*stretch(868,1158,54)*(side<0?.155:1)
    +5.818*stretch(1937,2632,133)*(1+.44*side*Math.sin(s*.012))
  return 0
}
export function slush(y:number,z:number,offset:number,wet:number){
  if(z> -1320||y<=365)return 0
  const verge=smooth(3.72,4.92,Math.abs(offset))
  const middle=1-smooth(.073,.672,Math.abs(offset))
  return snowCover(y,z)*(.056+.501*verge+.122*middle)*(.81+.19*wet)
}
export function overUnkai(x:number,z:number,extra=0){
  return Math.abs(x-unkaiSpan.x)<unkaiSpan.half+extra&&Math.abs(z-unkaiSpan.z)<16+extra
}
export function ravine(x:number,z:number,h:number,edge=100){
  if(Math.abs(x-bottomDock.x)<49&&Math.abs(z-bottomDock.z)<49){
    const u=smooth(48,20,Math.abs(x-bottomDock.x))*smooth(48,23,Math.abs(z-bottomDock.z))*smooth(4,16,edge)
    h=mix(h,bottomDock.y-.07,u)
  }
  if(nearDome(x,z,42)){
    const u=smooth(89,47,Math.abs(x-observatory.x))*smooth(65,33,Math.abs(z-observatory.z))*smooth(4,16,edge)
    h=mix(h,observatory.y-.033,u)
    const path=footpath
    if(Math.abs(x-path.x)<9&&z>path.top-4&&z<path.bottom+1){
      const surface=mix(path.high,path.low,smooth(path.top-1,path.bottom,z))
      h=mix(h,Math.min(h,surface-.749),smooth(8.631,4.86,Math.abs(x-path.x))*smooth(path.top-4,path.top,z))
    }
  }
  const dz=z-unkaiSpan.z
  const adz=Math.abs(dz)
  if(adz>=462||Math.abs(x-unkaiSpan.x)>448)return h
  const curve=47*Math.sin(.0087*dz)+dz*.256
  const dx=Math.abs(x-unkaiSpan.x-curve)
  if(dx>=319)return h
  const drop=smooth(462,195,adz)*smooth(319,229,dx)
  const shore=fbm(x*.029,z*.031)
  const base=186-dz*.124+Math.pow(dx/253,1.69)*(142+34*(shore-.5))+18*(noise(x*.051,z*.055)-.5)
  return mix(h,Math.min(h,base),drop)
}
