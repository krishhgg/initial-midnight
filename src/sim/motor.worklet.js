// Exhaust and intake resonance, with no sampled audio. A positive displacement
// pulse from each firing excites the pipe, block and intake at audio rate.
const tau=2*Math.PI
const blend=(a,b,t)=>a+(b-a)*t
const smooth=(lo,hi,x)=>{
  const f=Math.max(0,Math.min(1,(x-lo)/(hi-lo)))
  return f*f*(3-2*f)
}
const sec=1/sampleRate
const rate=hz=>1-Math.exp(-hz*sec)
const slow=rate(17),medium=rate(42),quick=rate(81),distant=rate(28)
class Resonator {
  constructor(hz,q){
    const w=tau*hz*sec,r=Math.exp(-w/(2*q))
    this.gain=1-r;this.b=2*r*Math.cos(w);this.a=-r*r;this.x=this.y=0
  }
  tick(x){
    const next=this.gain*x+this.b*this.x+this.a*this.y
    this.y=this.x;this.x=next
    return next
  }
}
// Each runner contributes a different travel time and pulse level.
// Delay offsets in ms describe the path to the manifold in firing order.
// [pulse frequency per revolution, pulse levels, port delays, primary length,
// second length, induction length, block, air box, brightness, turbo gain].
const voices=[
  [2,[1,.797,1.07,.858],[.262,.053,.307,0],.62,2.178,.397,611,1648,.988,0],
  [2,[1,.841,.926,1.031,.886,.936],[0,.276,.018,.306,.037,.282],.393,1.92,.218,924,2157,1.21,.82],
  [3,[1,.71,.913,.682,.959,.85],[.216,.046,.26,.034,.201,.077],.766,2.67,.368,472,1181,.846,.978],
  [2,[1,.684,.877,.824],[.394,.227,.012,.102],.82,2.241,.461,523,1285,.731,.902],
  [3,[1,.726,1.04,.698,1.08,.666],[.331,.022,.302,0,.384,.057],.634,1.67,.289,793,2393,1.175,0],
  [2,[1,.924,.697,.868],[.047,.303,.182,.436],.661,2.443,.487,482,1501,.837,.87],
  [3,[1,.882,.674,.935,.961,.781],[.034,.166,.298,.492,.271,.103],.98,2.837,.394,352,1192,.812,1.03],
  [1.5,[1,.902,.835],[.082,0,.193],.648,2.24,.319,624,1413,.764,0]
]

// Secondary resonances and pulse shapes, one set per induction system.
// [air box, secondary peak, brightness, drive, bass, fork, phasing,
//  air pressure fall, turbine min, range, bleed, chuff]
const inlets=[
  [1316,3616,.724,2.52,.718,.165,.424,1164,0,0,0,.227],     // 4A-GE
  [1884,3897,.743,1.71,.614,.331,.286,1563,1249,4118,.65,.313], // 13B
  [1045,2557,.537,2.76,.691,.516,.774,1016,1497,2793,1,.283], // RB26
  [727,1846,.503,3.41,.866,.174,.451,865,1611,2486,.573,.268],
  [1552,3191,.657,2.11,.596,.763,.532,1337,0,0,0,.241],
  [899,2326,.611,3.72,.728,.182,.613,1134,1461,3058,.793,.356],
  [881,1981,.535,3.01,.887,.419,.626,749,1248,3251,1.1,.279],
  [758,1955,.357,2.77,.62,.23,.362,924,0,0,0,.192]
]
// Unity peak gain, independent of the output sample rate.
class Band {
  x=0;y=0;previous=0
  constructor(hz,q){
    const w=tau*hz*sec
    const alpha=Math.sin(w)/(2*q)
    const norm=1/(1+alpha)
    this.b=2*Math.cos(w)*norm;this.a=(alpha-1)*norm
    this.c=alpha*norm
  }
  tick(x){
    const v=this.b*this.x+this.a*this.y+this.c*x
    const output=v-this.previous
    this.previous=this.x;this.y=this.x;this.x=v
    return output
  }
}
// Pressure travels to the end of a pipe and back. Energy is lost on
// reflection and the higher frequencies decay faster than the bass.
class Tube {
  i=0;low=0
  constructor(length,speed,hz,reflection){
    this.line=new Float32Array(Math.max(2,Math.round(2*length*sampleRate/speed)))
    this.pole=rate(tau*hz)
    this.reflection=reflection
  }
  tick(input){
    const x=this.line[this.i]
    this.low+=this.pole*(x-this.low)
    this.line[this.i]=input+this.low*this.reflection
    if(++this.i===this.line.length)this.i=0
    return this.low
  }
}
const snapFall=1-rate(5779),flutter=rate(37),breath=rate(4926)
const airLoss=rate(25800),rateRelease=rate(6.13),popFall=rate(44),drag=rate(134)
const rollOff=rate(6510),gust=rate(12),airDecay=rate(2395),shut=rate(3.68)
class Engine {
  type=-1;pan=0;power=0;pitch=1;rpm=950;demand=0;boost=0;release=0
  shaft=0;spool=0;turbo=0;surge=0;pop=0;hot=0;flare=0
  pulse=0;snap=0;flow=0;burst=0;pitchMod=0;outlet=0
  count=0;phase=.87;next=1;diff=0;dc=0;passing=0;drag=0
  muffled=0;previous=null;powerStroke=0;bank=0;valve=0;end=0
  configure(tone){
    this.type=tone
    const [pulses,levels,runner,header,length,horn,hz,formant,treble,boost]=voices[tone]||voices[7]
    const [open,edge,bite,drive,bass,fork,split,fall,low,rise,bleed,chuff]=inlets[tone]||inlets[7]
    this.fork=fork;this.gain=bite;this.drive=drive;this.bass=bass;this.fall=1-rate(fall)
    this.first=low;this.range=rise;this.bleed=bleed;this.chuff=chuff
    this.other=new Tube(split+horn,514,2916,-.631)
    this.rush=new Band(open,1.328)
    this.shine=new Band(edge,2.417)
    this.dump=new Band(edge*.593,1.781)
    this.pulses=pulses;this.levels=levels;this.runner=runner;this.treble=treble;this.compressor=boost
    this.loudness=[1.036,1.239,.916,.878,.894,.849,.926,.866][tone]??.866
    this.manifold=new Tube(header,558,3800,-.532)
    this.exhaust=new Tube(length,462,2780,-.57)
    this.induction=new Tube(horn,352,5110,-.383)
    this.box=new Band(formant,.83)
    this.block=new Band(hz,1.784)
    this.case=new Band(hz*3.891,2.789)
    this.drum=new Band(211/length,1.89)
    this.hiss=new Band(3208,1.87)
    this.runnerNote=new Band(348/horn,2.33)
    this.count=0;this.next=1;this.boost=0;this.release=0;this.hot=0;this.flare=0
  }
  tick(data,noise){
    if(this.type!==data.tone)this.configure(data.tone)
    this.rpm=blend(this.rpm,data.rpm,quick)
    this.pitch=blend(this.pitch,data.pitch??1,medium)
    this.demand=blend(this.demand,data.gas,medium)
    const gas=this.demand
    const off=gas-data.gas
    if(off>.294&&this.hot>.322&&this.flare<.26){
      this.release=this.hot*this.boost*this.bleed
      this.flare=this.hot;this.surge=0
    }
    this.hot=blend(this.hot,gas,shut)
    this.flare-=this.flare*shut
    this.boost=blend(this.boost,data.boost,slow)
    this.release-=this.release*rateRelease
    const rotor=this.type===1
    const rev=this.rpm/60
    const speed=smooth(12,117,rev)
    const cam=this.type===4?smooth(5320,5910,this.rpm):speed*.216
    const firing=rev*this.pitch*this.pulses
    this.shaft+=rev*this.pitch*sec
    if(this.shaft>2)this.shaft-=2
    // Set the release from the crank. Valve timing and charge vary per event.
    this.pitchMod=blend(this.pitchMod,noise,flutter)
    this.phase+=firing*sec*(1+this.pitchMod*(.603-.291*speed))
    if(this.phase>=this.next){
      this.phase-=this.next
      const i=this.count
      this.count=(i+1)%this.levels.length
      const travel=.001*(this.runner[this.count]-this.runner[i])*firing
      this.next=1+travel+noise*(.081-.048*speed)*(1.093-.391*gas)
      const kick=(.879+.136*gas+noise*(.22-.085*speed))*this.levels[i]
      this.pulse+=kick
      this.snap+=kick*(.92+this.pitchMod)
      this.powerStroke=kick
      this.bank+=kick*(i%2===0?1:-1)
      this.valve+=kick*(1+.131*this.flow)
      if(this.flare>.27&&gas<.285&&rev>61&&noise>.915)this.pop=.269+this.boost*.263
    }
    this.pulse*=this.fall;this.snap*=snapFall;this.bank*=this.fall;this.valve*=snapFall
    this.powerStroke-=drag*this.powerStroke
    const vent=this.pulse-this.snap*.902
    const pressure=vent*(1+.296*noise)
    this.flow=blend(this.flow,noise,breath)
    this.burst=blend(this.burst,pressure+this.flow*(.029+.12*speed+.067*gas+this.pop*4.2),airLoss)
    const header=this.manifold.tick(this.burst)
    const inlet=this.induction.tick(this.snap+.66*vent*this.flow+.127*noise)
    const manifold=this.burst-.818*header
    const response=this.exhaust.tick(manifold)
    const exhaust=manifold-.816*response
    const split=this.other.tick(this.bank)
    const twin=(this.bank-split*.768)*this.fork
    const chuff=this.drum.tick(exhaust+.718*header+twin*.4)
    const rasp=this.block.tick(manifold+.41*response)
    const clatter=this.case.tick(this.snap+noise*(.019+.068*speed))
    const induction=this.box.tick(inlet*.539-this.snap-.437*vent*noise)
    const runners=this.runnerNote.tick(inlet+this.flow*.19+twin*.38)
    const intake=(induction*.924+runners*.587)*this.treble*(.687+cam*.837)*(gas+.154)
    // The exhaust valve opens against a larger pressure difference at
    // full load. Drive the collector into compression and preserve its rasp.
    const mixPressure=exhaust*.517+rasp*.426+intake*.281+twin*.494
    this.end=blend(this.end,mixPressure,drag)
    const shock=(mixPressure-this.end)*this.drive*(.462+.689*gas)
    const rounded=shock/(1+.65*Math.abs(shock))
    const strike=this.valve-this.powerStroke*.406+this.flow*.167
    const rush=this.rush.tick(strike+.573*rounded+.246*inlet)
    const edge=this.shine.tick(strike-.462*header+noise*(.021+.067*speed))
    const inletGrowl=(.446*rush+.506*edge)*this.gain*speed*(.282+gas*1.388)*(.82+.516*cam)
    const tail=this.bass*(exhaust*.596+chuff*1.015+twin*.553)+rasp*.314+rounded*this.chuff
    const main=tail+clatter*(.292+.339*speed)+intake+.214*this.powerStroke+inletGrowl
    this.dc=blend(this.dc,main,drag)
    const motor=(main-this.dc)*(.859+.117*speed+1.115*gas)*(.983-.167*speed)
    this.outlet=blend(this.outlet,motor,airLoss)
    this.pop-=this.pop*popFall
    this.turbo=blend(this.turbo,this.boost*(.31+speed*.713),slow)
    this.spool+=(this.first+this.turbo*this.range)*this.pitch*sec
    if(this.spool>1)this.spool-=1
    const hiss=this.hiss.tick(noise)
    this.surge+=(5.83+this.release*23.84)*sec
    if(this.surge>1)this.surge-=1
    const surge=.714+.283*Math.sin(tau*this.surge)
    const waste=this.dump.tick(noise)*.629+this.flow*.661+hiss*.348
    const valve=this.compressor*(this.release*surge*waste+this.turbo*(.014*Math.sin(tau*this.spool)+.083*hiss))
    const crank=tau*this.shaft
    const inductionTone=rotor?(.042*Math.sin(crank*6+.82*Math.sin(crank*2))+.073*Math.sin(crank*2))*gas:0
    this.diff=intake*.758+inletGrowl*.682-.334*tail+valve*.782+.169*clatter
    return (this.outlet+valve+inductionTone)*this.loudness
  }
  pass(data,noise){
    this.power=blend(this.power,data?.volume||0,distant)
    if(data)this.previous=data
    if(!data)data=this.previous
    if(!data||this.power<.00001)return 0
    this.pan=blend(this.pan,data.pan,quick)
    this.passing=blend(this.passing,noise,rollOff)
    this.drag=blend(this.drag,noise,airDecay)
    const tire=(this.passing*.421+this.drag)*Math.min(.39,(data.approach+data.speed)*.00489)
    const direct=this.tick(data,noise)+tire
    const filter=1/(1+(data.range||0)*.057)
    this.muffled=blend(this.muffled,direct,airLoss*filter)
    return this.muffled*this.power
  }
}
class Understory {
  clock=0;bird=0;insect=0;env=0;coast=0;sea=0;gull=0;call=0
  tick(d,noise){
    this.env=blend(this.env,d.forest||0,slow)
    this.coast=blend(this.coast,d.coast||0,slow)
    this.clock+=sec
    if(this.env+this.coast<.000001)return 0
    const t=this.clock
    const cycle=(t+5.132)%9.7
    const phrase=(cycle%.259)/.259
    const accent=cycle>3.37&&cycle<4.25?1:cycle>6.6&&cycle<7.29?.524:0
    const phase=cycle>6?1.385:1
    this.bird=(this.bird+phase*(2267+1112*phrase-461*Math.sin(tau*phrase))*sec)%1
    const song=accent*Math.sin(tau*this.bird)*Math.sin(phrase*Math.PI)**4
    const cicada=(t*6.6)%1
    this.insect=(this.insect+(4407+166*cicada)*sec)%1
    const crickets=Math.sin(this.insect*tau)*Math.sin(cicada*Math.PI)**6*(.5+.5*Math.sin(t*4.32))
    this.sea=blend(this.sea,noise,.061)
    const surge=(.65+.29*Math.sin(t*1.29)+.17*Math.cos(t*1.913))
    let coastBird=0
    this.gull=blend(this.gull,d.gulls||0,slow)
    if(this.gull>.0001){
      // A falling call followed by a pair of shorter answers. Two
      // periods slide past each other to avoid a repeated flock chorus.
      const phrase=(t+1.63+.67*Math.sin(.324*t))%12.657
      const seed=(t+3.86)%17.629
      const long=phrase<.944
      const reply=seed<.806
      if(long||reply){
        const f=long?phrase/.944:(seed%.403)/.403
        const trill=long?19*Math.sin(47*t+f)+5*noise:23*Math.sin(73*t)+13*noise
        const freq=(577+188*Math.sin(f*3.553)+trill)*(long?1:1.201)
        this.call=(this.call+sec*freq)%1
        const vowel=Math.sin(tau*this.call)+.529*Math.sin(tau*this.call*2.002)+.093*Math.sin(tau*this.call*3)
        coastBird=vowel*Math.sin(f*Math.PI)**2*this.gull*(long?.013:.006)
      }
    }
    return coastBird+this.env*blend(song*.027,crickets*.017,d.night||0)+this.coast*surge*(this.sea*.287+noise*.021)
  }
}
class Thunder {
  low=new Resonator(63,2.8)
  mid=new Resonator(124,3.41)
  tail=new Resonator(244,1.28)
  power=0;pan=0;crack=0
  tick(d,a,b){
    this.power=blend(this.power,d.peal||0,medium)
    if(this.power<.00001)return 0
    this.pan=blend(this.pan,d.thunderPan||0,slow)
    const low=this.low.tick(b)*.042
    const roll=this.mid.tick(a)*.062
    const tail=this.tail.tick(a+b)*.039
    this.crack=blend(this.crack,(a-b)*.114,.15)
    return this.power*(low+roll+(tail+this.crack)*this.power*.397)
  }
}
class Festival {
  body=new Resonator(94,3.363)
  echo=new Resonator(217,6.12)
  fizz=new Resonator(3374,7)
  gain=0;pan=0
  tick(d,a,b){
    this.gain=blend(this.gain,d.fair||0,medium)
    if(this.gain<.0001)return 0
    this.pan=blend(this.pan,d.fairPan||0,slow)
    const thump=this.body.tick(a)*.108+this.echo.tick(b)*.061
    const crackle=(this.fizz.tick(a+b)*.055+b*.197)*this.gain
    return this.gain*(thump+crackle)
  }
}
// The viewing platforms use a noise-driven crowd bed with handclaps and
// individual calls on top. Keep this path asleep away from the two passes.
const clapFall=rate(65),clickFall=rate(146),reaction=rate(7.7)
class Gallery {
  level=0;pan=0;cheer=0;motion=1;clock=0
  delay=0;clap=0;click=0;mirror=0;previous=null;gain=0
  voice=[.081,.452,.966]
  box=new Band(597,4.82)
  call=new Band(993,6.13)
  crowd=new Band(1566,2.875)
  skin=new Band(1142,1.765)
  fingers=new Band(3183,2.335)
  shutter=new Band(2891,4.92)
  tick(d,a,b,c){
    if(!d&&this.level<.00001){this.previous=null;return 0}
    this.level=blend(this.level,d?.volume||0,medium)
    this.pan=blend(this.pan,d?.pan||0,medium)
    this.motion=blend(this.motion,d?.pitch||1,medium)
    this.cheer=blend(this.cheer,d?.cheer||0,reaction)
    const clock=d?.shutter??null
    if(clock!==null&&this.previous!==null&&this.previous!==clock&&clock===this.previous+8){
      this.gain=d.capture
      this.click=this.gain
      this.mirror=Math.round(.057*sampleRate)
    }
    this.previous=clock
    if(this.mirror>0&&--this.mirror===0)this.click=this.gain*.641
    this.click-=clickFall*this.click
    const camera=(this.shutter.tick(c)*1.261+.243*b)*this.click
    if(this.cheer<.0001)return this.level*camera
    const dt=sec*this.motion
    this.clock+=dt
    this.delay-=dt
    if(this.delay<=0){
      this.delay=.026+Math.abs(a)*.134
      this.clap=.323+.677*Math.abs(b)
    }
    this.clap-=clapFall*this.clap
    const applause=(this.skin.tick(c)*.786+this.fingers.tick(b)*.497+a*.037)*this.clap
    let voices=0
    for(let j=0;j<3;j++){
      const t=this.clock*(.419+.073*j)+j*.616
      const cycle=t-Math.floor(t),w=Math.min(1,cycle*(2.46-.34*j))
      if(w>=1)continue
      const contour=Math.sin(w*3.142)
      const pitch=(266+59*j)*(1+.417*contour-.123*w+.009*Math.sin(this.clock*37.21)+.018*b)
      const phase=this.voice[j]+dt*pitch
      this.voice[j]=phase-Math.floor(phase)
      const tone=Math.sin(phase*tau)+.453*Math.sin(phase*2*tau)+.165*Math.sin(phase*3*tau)
      voices+=tone*contour*contour
    }
    const cheers=this.box.tick(.114*voices+a)*.47+this.call.tick(b)*.43+this.crowd.tick(c)*.222+voices*.043
    return this.level*(camera+this.cheer*(applause+cheers))
  }
}
class Harbor {
  pan=0;level=0;motor=0;horn=0;bell=0;pitch=1
  hull=new Resonator(58,7.816)
  wash=new Resonator(439,3.4)
  rpm=843;port=.47;stbd=.17;aft=.1;small=false
  tick(d,a){
    this.level=blend(this.level,d?.volume||0,slow)
    if(this.level<.00001)return 0
    this.pan=blend(this.pan,d?.pan||0,slow)
    this.horn=blend(this.horn,d?.horn||0,slow)
    this.pitch=blend(this.pitch,d?.pitch||1,slow)
    const wave=sec*this.pitch
    if(d)this.small=!!d.launch
    if(this.small){
      // The two four-strokes are deliberately a little out of sync.
      this.rpm=blend(this.rpm,d?.rpm||843,slow)
      const rate=this.rpm*wave/40
      this.port=(this.port+rate)%1
      this.stbd=(this.stbd+rate*1.013)%1
      const x=tau*this.port,y=tau*this.stbd
      const crank=.324*(Math.sin(x)+Math.sin(y))+.427*(Math.sin(2*x)+Math.sin(2*y))
      const rasp=.158*(Math.sin(6*x)+Math.sin(6*y))+.276*(Math.sin(3*x)+Math.sin(3*y))
      const foam=this.wash.tick(a)*(.015+.184*rate*sampleRate/60)
      const engine=(crank+rasp)*.061+foam
      this.bell=(this.bell+wave*365.443)%1
      this.aft=(this.aft+wave*436.267)%1
      const brass=Math.sin(tau*this.bell)+.641*Math.sin(tau*this.aft)+.227*Math.sin(tau*2*this.bell)
      return engine*this.level+this.horn*(brass*.173+.031*a)
    }
    this.motor=(this.motor+wave*44.74)%1
    this.bell=(this.bell+wave*54.221)%1
    const bell=Math.sin(tau*this.bell*2)+.439*Math.sin(tau*this.bell*3)+.29*Math.sin(tau*this.bell*7)
    const diesel=.058*Math.sin(tau*this.motor)+.041*Math.sin(tau*this.motor*3)+this.hull.tick(a)*.071
    return diesel*this.level+bell*this.horn*.198
  }
}
class PassingTrain {
  pitch=1;volume=0;pan=0;axles=0;traction=0;whistle=0;horn=0;ring=0
  bell=0;drive=0;inverter=0
  bridge=new Resonator(86,5.2)
  wheel=new Resonator(643,11)
  tick(d,noise){
    this.volume=blend(this.volume,d?.volume||0,slow)
    if(this.volume<.00001)return 0
    this.pitch=blend(this.pitch,d?.pitch||1,slow)
    this.pan=blend(this.pan,d?.pan||0,slow)
    this.horn=blend(this.horn,d?.horn||0,slow)
    const delta=sec*this.pitch
    if(d?.metro!==undefined){
      this.drive=blend(this.drive,d.metro,slow)
      this.bell=blend(this.bell,d.bell,slow)
      this.traction=(this.traction+delta*(63+15.3*this.drive))%1
      this.inverter=(this.inverter+delta*(310.8+23.5*this.drive))%1
      this.whistle=(this.whistle+delta*329.628)%1
      const wheel=.23*Math.sin(tau*this.traction)+.082*Math.sin(tau*this.traction*2)
      const pwm=.044*Math.sin(tau*this.inverter+.957*Math.sin(tau*this.traction))
      const chime=.093*Math.sin(this.whistle*tau*2)+.061*Math.sin(this.whistle*tau*3)
      return this.volume*(this.bridge.tick(noise)*.14+noise*.083+wheel+pwm)+chime*this.bell
    }
    this.axles=(this.axles+25.47*delta)%20.14
    const gap=this.axles%6.78
    const pulse=(gap<.42||gap>2.17&&gap<2.51)&&this.axles<13.56
    this.ring=blend(this.ring,pulse?1:0,quick)
    this.traction=(this.traction+delta*312.22)%1
    this.whistle=(this.whistle+delta*66.431)%1
    const horn=(Math.sin(tau*this.whistle*5)+Math.sin(tau*this.whistle*7)*.712+Math.sin(tau*this.whistle*8)*.433)*this.horn
    const clatter=this.wheel.tick(noise)*(.295+this.ring*.876)
    const track=this.bridge.tick(noise)*(.078+this.ring*.047)
    return this.volume*(track+clatter+Math.sin(this.traction*tau)*.118+noise*.165)+horn*.316
  }
}
// A left and right contact path. Rough tarmac, water and the air rolling
// around the pillars feed different resonances. The side under load is louder.
const weatherFade=rate(9),roadFade=rate(63),treadStep=rate(592),rubberStep=rate(1693)
const windowStep=rate(7164),grattle=rate(411),dotFall=rate(829),splashFall=rate(9922)
const windowDrive=rate(81),flutterStep=rate(234)
class Contact {
  wind=0;edge=0;spray=0;splash=0;speck=0;asphalt=0;gust=0;smear=0
  constructor(side){
    this.side=side
    this.body=new Band(148+side*14.6,2.162)
    this.tire=new Band(912+side*55.2,1.93)
    this.tinkle=new Band(3281+289*side,1.142)
    this.pool=new Band(289+side*22,1.877)
    this.shell=new Band(837+62*side,2.35)
    this.crack=new Band(1422+127*side,4.161)
    this.port=new Band(36+side*2.26,1.82)
    this.hiss=new Band(431+side*47.66,1.124)
  }
  tick(d,a,b,speed,cabin,wet,rain,wiper,tilt,verge,opening){
    const drift=1-this.side*tilt*.244
    const velocity=Math.min(1.46,speed*.022)
    const energy=velocity*(.283+.717*velocity)
    this.wind=blend(this.wind,a,treadStep)
    this.edge=blend(this.edge,b,rubberStep)
    this.asphalt=blend(this.asphalt,a,windowStep)
    this.gust=blend(this.gust,b,gust)
    const air=(this.wind*.831+this.edge*.273+this.asphalt*.047)*energy*(1+7*this.gust)
    const travel=Math.min(1,speed*.036)
    const shudder=this.body.tick(b)
    const texture=this.tire.tick(a)+shudder*1.47
    const roll=(this.edge*.153+texture*(.208+.062*wet))*travel
    this.spray=blend(this.spray,this.side<0?d.sprayL||0:d.sprayR||0,roadFade)
    const puddle=this.spray
    this.splash=blend(this.splash,b,splashFall)
    const wake=this.pool.tick(b)*.348+this.splash*.145+this.tinkle.tick(b)*.111
    const wash=wake*(puddle*.869+wet*velocity*.516)
    const stream=this.asphalt*.183*(d.water||0)
    const snap=verge*.297+rain*(.178+.133*velocity)
    this.speck-=dotFall*this.speck
    if((1.0-b)<snap*128*sec)this.speck+=(.46+.31*a)*(.38+.557*cabin)
    const drops=this.shell.tick(this.speck)*.861+this.speck*.148
    const shower=(this.splash*.077+this.edge*.161+this.asphalt*.067)*rain
    const gravel=(shudder*.458+this.edge*.174+this.asphalt*.087)*verge
    const blade=(this.crack.tick(a)*.118+this.edge*.186)*cabin*wiper
    this.smear=stream+shower+drops+blade
    if(opening>.0001){
      // The strongest pressure pulses occur with a partial opening.
      // In a slide, the windward side takes more of the cross flow.
      const cross=1+this.side*tilt*.392
      const pulse=this.port.tick(a)*(.621+2.46*(1-opening))
      const hiss=this.hiss.tick(b)*.531+this.edge*.283
      this.smear+=(pulse+hiss)*opening*energy*cross*(1+4*this.gust)
    }
    return air+(roll+gravel+wash)*drift
  }
}
// The contact patch alternates between sticking and sliding. Its two
// strongest modes change pitch at different rates as more rubber breaks free.
class Scrub {
  phase=0;upper=0;level=0;motion=0;drift=0;wear=0;edge=0
  constructor(front){
    this.at=front?774:621
    this.moan=new Band(front?918:723,5.74)
    this.bark=new Band(front?2053:1677,3.578)
    this.grind=new Band(front?414:339,3.77)
  }
  tick(speed,slip,rate,load,wet,noise){
    const rolling=smooth(2.18,7.86,speed)
    const moving=smooth(1.29,5.11,rate)
    const level=(moving*.628+slip*.442)*rolling*load*(1-.46*wet)
    this.motion=blend(this.motion,Math.min(1,rate*.069),medium)
    this.level=blend(this.level,level,medium)
    this.drift=blend(this.drift,noise,flutterStep)
    this.wear=blend(this.wear,noise,flutter)
    const jump=this.motion
    const base=this.at+(175+speed*1.84)*jump+this.wear*1242+this.drift*417
    this.phase+=base*sec
    this.upper+=(base*1.752+this.drift*1603+jump*51)*sec
    if(this.phase>=1)this.phase--
    if(this.upper>=1)this.upper--
    const mod=Math.sin(this.upper*tau)
    const buzz=Math.sin(this.phase*tau+mod*.385)
    this.edge=blend(this.edge,noise,rubberStep)
    const bark=this.bark.tick(noise)*(.293+.19*jump)
    const scrub=this.moan.tick(noise)*.739+this.grind.tick(noise)*.672+this.edge*.173
    return (scrub+bark+(.051*buzz+.022*mod)*(.59+.517*jump+this.drift*4.22))*this.level
  }
}
const clunkStep=rate(6177),cabinStep=rate(7739),tireRoll=rate(54)
class Compartment {
  thump=new Band(93,1.767)
  body=new Band(178,2.715)
  glass=new Band(817,2.153)
  shaft=0;speed=0;cut=0;clunk=0
  lowL=0;lowR=0;tap=0;press=0
  regulator=0;spool=0;handle=0
  lift=new Band(361,3.46)
  window(velocity,a,cabin){
    this.regulator=blend(this.regulator,Math.abs(velocity),medium)
    this.handle=blend(this.handle,Math.abs(velocity),slow)
    if(cabin<.0001||this.handle<.0001)return 0
    this.spool+=sec*(79+this.regulator*113)
    this.spool-=Math.floor(this.spool)
    const angle=this.spool*tau
    const drive=Math.sin(angle)+.346*Math.sin(angle*3)+.128*Math.sin(angle*8)
    const stop=Math.abs(this.handle-this.regulator)
    return cabin*(drive*.0251*this.regulator+this.lift.tick(a)*(.178*this.regulator+1.434*stop))
  }
  tick(d,a,b,shift,ribs,cabin,gas){
    this.speed=blend(this.speed,d.rolling||0,tireRoll)
    this.shaft+=this.speed*40*sec/tau
    if(this.shaft>1)this.shaft--
    const gear=this.shaft*tau
    const workload=1-smooth(0,.53,gas)
    const gearSound=Math.sin(gear)+.287*Math.sin(2*gear+.17)
    this.clunk=blend(this.clunk,a,clunkStep)
    const housing=this.thump.tick(b)*.597+this.clunk*.152
    const joint=this.body.tick(shift+ribs)
    this.cut=blend(this.cut,shift*2.11+ribs,grattle)
    this.press=blend(this.press,d.glass?Math.abs(Math.sin(tau*d.glass)):0,windowDrive)
    const end=d.glass&&Math.abs(d.glass-.5)<.041?.89:d.glass&&d.glass<.036?.71:0
    this.tap=blend(this.tap,end,windowDrive)
    const wipers=cabin*(this.glass.tick(a)*.176+housing)*this.tap
    const shunt=this.cut*housing+joint*.188
    const whine=gearSound*smooth(4,78,this.speed)*(.0026+workload*.0087)*(.4+cabin*1.23)
    return whine+shunt*(.98+.55*cabin)+wipers
  }
  left(sample,t){
    this.lowL=blend(this.lowL,sample,cabinStep)
    return blend(sample,this.lowL,t)
  }
  right(sample,t){
    this.lowR=blend(this.lowR,sample,cabinStep)
    return blend(sample,this.lowR,t)
  }
}
const crashFall=rate(16.82),shiftFall=rate(49),volChange=rate(29)
class Soundscape extends AudioWorkletProcessor{
  thunder=new Thunder()
  festival=new Festival()
  gallery=new Gallery()
  express=new PassingTrain()
  harbor=new Harbor()
  room=new Compartment()
  left=new Contact(-1);right=new Contact(1)
  fore=new Scrub(true);aft=new Scrub(false)
  motor=new Engine();foe=new Engine();traffic=new Engine();ambient=new Understory();seed=8261
  data=null;gain=0;slip=0;speed=0;shock=0;pop=0;delay=0
  cabin=0;opening=0;front=0;wet=0;rain=0;verge=0;lean=0;level=1;pan=0
  curb=new Resonator(97,2.1)
  ice=new Resonator(704,2.9)
  snow=0;crunch=0;granules=0
  tunnel=0;reflected=0
  taps=[.0249,.0361,.0574,.10003,.1321].map(t=>Math.round(t*sampleRate))
  history=new Float32Array(32768)
  constructor(){
    super()
    this.port.onmessage=({data})=>{
      if(data.impact)this.shock=Math.max(this.shock,Math.min(1,data.impact*.084))
      if(data.shift)this.pop=1
      this.data=data
    }
  }
  random(){
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0
    return this.seed/2147483648-1
  }
  process(_,outputs){
    const [l,r]=outputs[0]
    const d=this.data
    if(!d)return true
    for(let i=0;i<l.length;i++){
      const a=this.random(),b=this.random(),q=this.random(),s=this.random()
      this.gain=blend(this.gain,d.volume,volChange)
      this.speed=blend(this.speed,d.speed,slow)
      this.slip=blend(this.slip,d.slip,medium)
      this.cabin=blend(this.cabin,d.cabin||0,volChange)
      this.opening=blend(this.opening,d.opening||0,medium)
      this.front=blend(this.front,d.front||0,volChange)
      this.wet=blend(this.wet,d.wet||0,weatherFade)
      this.rain=blend(this.rain,d.rain||0,weatherFade)
      this.lean=blend(this.lean,d.tilt||0,medium)
      this.verge=blend(this.verge,d.verge||0,roadFade)
      this.snow=blend(this.snow,d.snow||0,slow)
      this.crunch=blend(this.crunch,d.crunch||0,medium)
      this.level=blend(this.level,d.levelAtCar??1,volChange)
      this.pan=blend(this.pan,d.pan||0,volChange)
      const {speed,slip,wet,rain,cabin,lean,pan,level}=this
      const opening=cabin*this.opening
      const sealed=cabin-opening*(1.384-.529*this.opening)
      const pulse=this.motor.tick(d,a)
      const engine=pulse+this.motor.diff*(this.front*.879+sealed*.462)
      const other=this.foe.pass(d.rival,b),road=this.traffic.pass(d.traffic,q)
      const train=this.express.tick(d.train,b)
      const ship=this.harbor.tick(d.ship,a)
      const distant=this.thunder.tick(d,a,b)
      const burst=this.festival.tick(d,q,s)
      const rail=this.gallery.tick(d.gallery,a,b,s)
      const side=rail*this.gallery.pan+ship*this.harbor.pan+burst*this.festival.pan+other*this.foe.pan+road*this.traffic.pan+train*this.express.pan+distant*this.thunder.pan
      const nature=this.ambient.tick(d,b)
      const outside=other+road+nature+train+distant+burst+ship+rail
      const rubber=(1-.621*this.snow)*(1-.231*sealed)
      const fore=this.fore.tick(speed,slip,d.scrub||0,1+this.front*.177,wet,b)*rubber
      const aft=this.aft.tick(speed,slip,d.scrape||0,1-this.front*.172,wet,q)*rubber
      let grains=0
      if(this.snow>.005){
        const travel=Math.min(1,speed*.061)
        const compress=(.21*this.snow+.951*this.crunch)*travel
        this.granules=blend(this.granules,Math.max(0,Math.abs(b)-1+.063*travel+.068*this.crunch)*281,.035)
        grains=this.ice.tick(a)*compress*(.31+.145*this.granules)+a*compress*.024
      }
      const interior=this.room.tick(d,b,s,this.pop,d.ribs||0,cabin,this.motor.demand)
      const window=this.room.window(d.regulator||0,q,cabin)
      const left=this.left.tick(d,q,s,speed,cabin,wet,rain,this.room.press,lean,this.verge,opening)
      const right=this.right.tick(d,s,b,speed,cabin,wet,rain,this.room.press,lean,this.verge,opening)
      const crash=this.curb.tick(a)*.102*this.shock+a*this.shock*.472
      this.shock-=this.shock*crashFall;this.pop-=this.pop*shiftFall
      const near=engine+fore+aft+grains+crash+interior
      const dry=near*level+outside
      const direct=near*pan*level
      this.tunnel=blend(this.tunnel,d.tunnel||0,medium)
      const t=this.tunnel,h=this.history,c=this.delay
      const tapA=h[(c-this.taps[0])&32767]
      const tapB=h[(c-this.taps[1])&32767]
      const tapC=h[(c-this.taps[2])&32767]
      const echoL=h[(c-this.taps[3])&32767]
      const echoR=h[(c-this.taps[4])&32767]
      this.reflected=blend(this.reflected,echoR*.53+tapC*.47,airLoss)
      this.history[this.delay]=dry+echoR*.211+this.reflected*(t*.461)
      const earlyL=t*(tapA*.307+tapB*.118+tapC*.113+echoR*.118)
      const earlyR=t*(tapB*.291+tapC*.189+tapA*.076+echoL*.092)
      this.delay=(this.delay+1)&32767
      const room=1-.292*sealed
      const ambience=room*outside+level*near+window
      const cross=direct*.788+side*.867*room+(fore-aft)*lean*.279*level
      const muted=Math.max(sealed*.895,(1-level)*.997)
      const vol=this.gain*(.713+.02*cabin)
      const lmix=ambience-cross+(earlyL+echoL*.073)*room+(left+right*.237)*level+this.left.smear
      const rmix=ambience+cross+(earlyR+echoR*.073)*room+(right+left*.237)*level+this.right.smear
      l[i]=Math.tanh(this.room.left(lmix,muted)*vol)
      r[i]=Math.tanh(this.room.right(rmix,muted)*vol)
    }
    return true
  }
}
registerProcessor('kasane-car',Soundscape)
