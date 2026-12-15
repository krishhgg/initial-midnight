import type {Knot} from './roads'
import {smooth} from './math'

export const quayKnots:Knot[]=[
  [1193,666],[1232,673],[1265,696],[1294,743],[1324,782],
  [1363,801],[1404,804],[1460,804],[1515,804],[1567,804],[1596,804],
]
export const courtKnots:Knot[]=[[1515,554],[1515,630],[1515,715],[1515,804]]

// One continuous viaduct. The short inner loop climbs clockwise. A
// decreasing-radius bend brings the driver back across the west entrance
// two storeys below the first crossing, then out along the sea wall.
const spine:[number,number,number][]=[
  [1596,804,12],[1639,804,13.66],[1682,808,16.4],
  [1710,835,18.81],[1713,874,21.5],[1684,909,24.24],
  [1625,938,27.67],[1526,951,33.29],[1420,941,39.1],
  [1342,890,43.17],[1318,806,46.9],[1332,721,50.54],
  [1403,647,54.11],[1515,616,55.67],[1627,625,55.71],
  [1701,665,52.99],[1720,715,50.1],[1699,756,47.12],
  [1650,778,43.83],[1567,771,39.48],[1452,747,34.53],
  [1341,734,30.57],[1269,762,29.17],[1232,824,29.1],
  [1247,905,31.2],[1310,974,34.2],[1431,1009,38.1],
  [1585,1008,39.6],[1708,972,36.4],[1782,890,30.73],
  [1798,792,25],[1808,698,19.72],[1834,617,14.75],[1834,554,12],
]
// Uniform cubic basis, subdivided at equal parameter steps. The end
// control points are reflected to keep each mouth level and square.
function smoothRamp():Knot[]{
  const line:Knot[]=[]
  const point=(i:number,j:number)=>{
    const n=spine.length-1
    if(i<0)return 2*spine[0][j]-spine[1][j]
    if(i>n)return 2*spine[n][j]-spine[n-1][j]
    return spine[i][j]
  }
  for(let i=0;i<spine.length-1;i++){
    const n=Math.ceil(Math.hypot(spine[i+1][0]-spine[i][0],spine[i+1][1]-spine[i][1])/8)
    for(let k=0;k<n;k++){
      const t=k/n,t2=t*t,t3=t*t2
      const part=(j:number)=>(point(i-1,j)*(1-t)**3+point(i,j)*(4-6*t2+3*t3)
        +point(i+1,j)*(1+3*t+3*t2-3*t3)+point(i+2,j)*t3)/6
      line.push([part(0),part(1),part(2)])
    }
  }
  return [...line,spine.at(-1)!]
}
export const rampKnots=smoothRamp()
export const inMio=(x:number,z:number)=>x>1196&&x<1870&&z>569&&z<1040
export function reclamation(x:number,z:number){
  const west=smooth(1219,1226,x),outer=smooth(1065,1054,z)
  const quay=smooth(1905,1895,x),eastern=smooth(934,923,z)
  const returnWall=smooth(1719,1711,x)
  return west*Math.max(quay*eastern,returnWall*outer)
}

export const pedestals=Array.from({length:67},(_,i)=>{
  const shift:Record<number,number>={14:614,15:647,16:685,17:724,18:770,22:919,23:960,40:1609}
  return shift[i]??96+i*38
}).slice(1)
