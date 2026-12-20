import {stripProfile} from './nanase'
import {clamp,mix,smooth,fbm,noise} from './math'
import type { Knot } from './roads'

// West of the rice terraces. Each row specifies the tangent length,
// outgoing bearing (clockwise from east), arc radius and transition
// length. The two end spirals have the same curvature as the tangents
// and circular arc where they meet.
type Setting=[number,number?,number?,number?]
const ascent:Setting[]=[
  [120,248,101,34],[60,322,81,25],[114,210,71,30],[105,282,57,24],
  [54,164,81,28],[131,112,126,42],[47,-14,91,29],[62,119,53,24],
  [96,229,97,33],[88,181,328,42],[122,112,104,37],[64,35,139,41],
  [36,92,168,30],[99],
]
const overhang:Setting[]=[
  [78,-20,56,20],[93,-72,123,27],[73,4,56,19],[119,48,112,41],
  [68,2,49,20],[136,168,39,19],[125,206,78,21],[36,134,129,26],
  [77,174,92,18],[208,105,69,23],[19,8,79,17],[69,-19,208,19],
  [50,19,128,20],[52,172,30,16],[194,25,25,17],[167,154,21,11],
  [110,-7,34,12],[151,37,56,17],
]
const foothills:Setting[]=[
  [67,-14,122,24],[68,81,62,26],[114,160,103,30],[96,216,91,18],
  [113,173,169,36],[188,76,85,20],[68,7,154,35],[119,30,187,35],
  [23,-23,86,21],[80,26,44,18],[36,-15,66,23],[60,116,45,20],
  [135,195,80,23],[54,169,178,31],[229,109,162,31],[52,10,71,20],
  [115,53,89,24],[138,-9,138,41],[116],
]
const lake:Setting[]=[
  [5,41,58,17],[58,86,72,25],[23,16,74,22],[124,-10,208,26],
  [104,13,209,37],[38,0,187,19],[265,-32,162,24],[58,3,128,29],
  [65,21,143,28],[41,-38,86,20],[46,-4,116,24],
]
type Station={x:number,z:number,s:number,bend:number,y:number}
export type Arc={start:number,end:number,radius:number,side:number,angle:number,spiral:number}

function survey(){
  const line:Station[]=[{x:-2164,z:-1841,s:0,y:254,bend:0}]
  const curves:Arc[]=[]
  let s=0,a=Math.PI
  const last=()=>line[line.length-1]
  function append(x:number,z:number,bend:number){
    s+=Math.hypot(last().x-x,last().z-z)
    line.push({x,z,s,bend,y:0})
  }
  function advance(ds:number,bearing:number,bend=0){
    append(last().x+ds*Math.cos(bearing),last().z+ds*Math.sin(bearing),bend)
  }
  function section(parts:Setting[]){
    const begin=s
    for(const [straight,heading,radius=100,lead=20] of parts){
      let n=Math.ceil(straight/4.2)
      for(let i=0;i<n;i++)advance(straight/n,a)
      if(heading===undefined)continue
      const exit=heading*Math.PI/180
      const turn=exit-a,side=Math.sign(turn)
      const spiral=Math.min(lead,radius*Math.abs(turn))
      const length=radius*Math.abs(turn)+spiral
      const start=s-begin
      n=Math.ceil(length/3.13)
      for(let i=0;i<n;i++){
        const t=(i+.5)*length/n
        const left=length-t
        const theta=t<spiral?.5*t*t/spiral:left<spiral?length-spiral-.5*left*left/spiral:t-spiral*.5
        advance(length/n,a+side*theta/radius,side*Math.min(1,t/spiral,left/spiral)/radius)
      }
      a=exit
      curves.push({start,end:s-begin,radius,side,angle:turn,spiral})
    }
    return line.length-1
  }
  const summit=section(ascent)
  const high=curves.splice(0)
  section(overhang)
  // Start the last group in the same station coordinates as the upper
  // descent so the speed notes run right through to the tea fields.
  const middle=s-line[summit].s
  const offset=curves.length
  const headland=section(foothills)
  for(const c of curves.slice(offset)){c.start+=middle;c.end+=middle}
  const bends=curves.splice(0)
  const fork=line.findIndex(p=>p.s>=line[summit].s+bends[29].end-.1)
  section(lake)
  const p=last(),span=-580-p.x
  // The final bridge meets the old road perpendicular to the shore.
  const n=Math.ceil(span/3.73)
  for(let i=1;i<=n;i++){
    const t=i/n,z=mix(p.z,708,t*t*(3-2*t))+span*Math.tan(a)*t*(1-t)**2
    append(p.x+t*span,z,0)
  }
  function grade(from:number,to:number,top:number,bottom:number,taper:number){
    let sum=0
    for(let j=from+1;j<=to;j++){
      const q=line[j],r=line[j-1]
      const d=(q.s+r.s)*.5
      const run=Math.min(d-line[from].s,line[to].s-d)
      const ease=smooth(0,taper,run)
      const steep=1+.102*Math.cos(.0096*d)+.093*Math.sin(.025*d)
      const flat=clamp((Math.abs(q.bend)-.004)*24.)
      sum+=(q.s-r.s)*ease*steep*(1-.422*flat)
      q.y=sum
    }
    for(let j=from+1;j<=to;j++)line[j].y=mix(top,bottom,line[j].y/sum)
  }
  const jetty=line.findIndex(p=>p.s>=line[headland].s+684)
  const dockEnd=line.findIndex(p=>p.s>=line[headland].s+1303)
  grade(0,summit,254,404,86)
  grade(summit,fork,404,74,75)
  grade(fork,headland,74,37,91)
  grade(headland,jetty,37,7.61,66)
  grade(jetty,dockEnd,7.61,7.61,38)
  grade(dockEnd,line.length-1,7.61,12,51)
  const knots=line.map(({x,z,y}):Knot=>[x,z,y])
  const joint=knots[fork]
  const link:Knot[]=[joint,[joint[0]+41,joint[1]+1,74],[-2168,-119,74],[-2131,-118,74]]
  return {
    ascent:knots.slice(0,summit+1),descent:knots.slice(summit,headland+1),
    cove:knots.slice(headland),link,high,bends,inlet:curves,fork:line[fork].s-line[summit].s
  }
}

export const surveyWest=survey()
export const linkedTurns=surveyWest.bends.slice(13,17)

export const katsuraBars=Array.from({length:9},(_,i)=>({
  ahead:42.315-5.13*i+.0896*i*i,length:.927+.046*i,height:.0046+.000267*i
}))
export const katsuraRibs=stripProfile(linkedTurns,katsuraBars,.218,4.149)

// Beyond Inaho the main ridge already descends towards the southern
// shore. Its spine follows a chain of spurs across the lower pass. Let
// the valley fall away ahead of a switchback, even on the inner leg.
export function westernRange(x:number,z:number,old:number,wild:number,detail:number){
  const side=smooth(-1830,-2260,x)
  const west=smooth(-1980,-3320,x)
  const tilt=smooth(285,-1636,z)
  const saddle=49+.119*(399-z)+tilt*(-63+128*west)
  const spurs=fbm(x*.00191+z*.00186-3.56,z*.00287+5.4)
  const ridge=1-Math.abs(2*spurs-1)
  const shelter=smooth(-3380,-4080,x+.059*z+124+191*(spurs-.5))
  const top=smooth(-2610,-3340,z+(spurs-.5)*216)
  const upper=(247+114*ridge)*shelter+(283+128*spurs)*top
  const coastal=smooth(961,463,z)
  const folds=(.47+.53*tilt+.731*shelter)*((spurs-.525)*195+(wild-.493)*136+(detail-.489)*51)
  const slopeW=smooth(1281,579,z)
  const slopeBase=39+191*west+213*shelter+61*wild
  const slope=slopeW?mix(slopeBase,saddle+upper+folds*coastal+(noise(x*.021,z*.023)-.5)*8,slopeW):slopeBase
  const island=smooth(-2357,-2723,x)
  const cliff=mix(-11,Math.max(11,119*wild-19+46*west),island)
  const headland=mix(slope,cliff,smooth(782,1122,z))
  return mix(old,headland,side)
}
