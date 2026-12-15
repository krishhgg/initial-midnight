// Deer use a common rest pose so their necks and jaws can be evaluated
// in the shadow cascades and cube cameras without a second animation clock.
fn sika(point:vec3f,normal:vec3f,rig:vec2f,data:vec4f,localCar:vec2f)->JointResult{
  let id=i32(round(abs(rig.x)));
  let side=sign(rig.x);
  let time=view.eye.w;
  let phase=data.y;
  let grade=data.zw;
  if(id==9){return JointResult(vec3f(point.x,point.y+dot(point.xz,grade),point.z),normal);}
  let t=time*(.871+.27*fract(phase*1.34))+phase;
  let notice=15.+smoothstep(.8,26.,abs(view.drive.x))*28.;
  let wake=1.-smoothstep(notice*.468,notice,length(localCar));
  let watch=atan2(localCar.x,localCar.y+.0001);
  let eat=smoothstep(-.517,.212,sin(.774*t+.371*cos(t*.436)))*(1.-wake);
  let chew=.5+.5*sin(9.35*t+.521*sin(2.631*t));
  let breath=sin(t*2.44);
  let lean=1.-eat;
  let sway=(.012*breath+.034*eat-.028*wake);
  let settle=-.012*eat+.003*breath;
  var p=point;
  var n=normal;
  if(id==1||id==2){
    // The hoof stays on a plane fitted to the four actual terrain
    // contacts. The pastern yields as the animal transfers its weight.
    let hoof=1.-smoothstep(.104,.633,p.y);
    let shift=select(0.,smoothstep(.717,1.,sin(t*.754+side*1.84)),id==1);
    let phaseZ=sin(t*.381+side*2.)*.029*shift;
    let raise=.046*shift;
    let lift=dot(grade,p.xz)+raise;
    let bend=sin(pi*sat((p.y-.069)/.613));
    let bias=select(-1.,1.,id==1);
    p.z+=bias*bend*(lift*.418+raise*.293)+hoof*phaseZ;
    p.y+=lift*hoof;
    n=normalize(n+vec3f(0.,n.z*lift*bias*bend,0.));
  }
  if(id==6){
    let flick=smoothstep(.43,1.,sin(t*2.67+phase));
    let tail=.057+.972*wake+.346*flick;
    p=vec3f(p.x,roll(p.yz-vec2f(.952,-.471),tail)+vec2f(.952,-.471));
    p.x+=.076*sin(t*11.7)*flick;
    n=vec3f(n.x,roll(n.yz,tail));
  }
  if(id>=3&&id!=6){
    let turn=mix(.319*sin(t*.897)+.198*sin(t*.434),clamp(watch,-1.312,1.312),wake);
    let swing=.58*turn;
    let root=vec3f(0.,.806,.266);
    let skull=vec3f(0.,1.256,.655);
    let beneath=dot(grade,vec2f(.357*sin(swing),.266+.357*cos(swing)));
    let drop=(1.894-2.463*beneath+.023*sin(t*5.51))*eat;
    let neckPitch=drop+lean*(.043*sin(t*1.83)-.089*wake);
    let headPitch=1.051*eat+lean*(.063*cos(t*1.44)-.038*wake);
    if(id==3){
      let r=roll(p.yz-root.yz,neckPitch);
      let q=roll(vec2f(p.x,r.y),-swing);
      let v=roll(n.yz,neckPitch);
      let u=roll(vec2f(n.x,v.y),-swing);
      p=mix(p,root+vec3f(q.x,r.x,q.y),rig.y);
      n=normalize(mix(n,vec3f(u.x,v.x,u.y),rig.y));
    }else{
      if(id==5){
        let cock=.097*sin(7.*t+side)-.376*side*turn+.177*wake;
        let base=vec3f(.068*side,1.308,.611);
        let s=side*(cock+.417*pow5(sat(sin(3.923*t+side))));
        p=vec3f(roll(p.xy-base.xy,s)+base.xy,p.z);
        n=vec3f(roll(n.xy,s),n.z);
      }
      if(id==7){
        let pivot=vec2f(1.196,.641);
        let a=.081*chew*(1.-wake);
        p=vec3f(p.x,roll(p.yz-pivot,a)+pivot);
        n=vec3f(n.x,roll(n.yz,a));
      }
      if(id==8){
        let blink=smoothstep(.984,1.,sin(1.646*t));
        p.y=mix(p.y,1.261,blink*.917);
      }
      let center=roll(skull.yz-root.yz,neckPitch);
      let offset=roll(vec2f(0.,center.y),-swing);
      let head=roll(p.yz-skull.yz,headPitch);
      let look=roll(vec2f(p.x,head.y),-turn);
      let v=roll(n.yz,headPitch);
      let u=roll(vec2f(n.x,v.y),-turn);
      p=root+vec3f(offset.x,center.x,offset.y)+vec3f(look.x,head.x,look.y);
      n=vec3f(u.x,v.x,u.y);
    }
  }
  let weight=smoothstep(.103,.662,point.y);
  p.y+=weight*settle;
  p.z+=weight*sway;
  if(id==0){
    p.x*=1.+.017*breath;
    p.y+=.006*breath*(p.y-.761);
  }
  return JointResult(p,n);
}

fn summerCoat(source:vec3f,p:vec3f,kind:u32,seed:f32,bone:f32,dist:f32)->vec3f{
  let flank=vec2f(p.z,p.y);
  let id=abs(round(bone));
  let direction=select(-.14-.458*p.z,select(-.86,-1.511,id<=2.),id!=0.);
  let comb=roll(flank,direction)+p.x*vec2f(.318,.113);
  let fuzz=textureSampleBias(noiseTex,repeatS,comb*vec2f(1.184,6.711),-.484);
  let hair=textureSample(noiseTex,repeatS,comb*vec2f(2.477,18.491));
  let fiber=.572+.223*fuzz.b+.244*fuzz.r+.161*fuzz.a+.294*hair.r;
  let strand=.034*(fuzz.g-.51)+.016*(hair.b-.471);
  var coat=source;
  if(kind==125u){
    let season=textureSample(noiseTex,repeatS,comb*vec2f(.412,1.64));
    let coord=vec2f(p.z-.20*(p.y-.834),p.y-.069*sq(p.z)-.013*sin(7.*p.z));
    let key=coord*vec2f(14.89,18.48)+vec2f(seed*51.1,0.)+season.gr*.431;
    let fleck=floor(key);
    let radius=hash(fleck+.954);
    let place=fract(key)-.313-vec2f(hash(fleck-.075),hash(fleck+.113))*.374;
    let oval=length(place*vec2f(.823,1.));
    let limit=.082+.183*radius+.057*(fuzz.r-.5);
    let size=min(.24,fwidth(oval)*.47+.017);
    let spot=1.-smoothstep(limit-size,limit+size,oval);
    let flankY=p.y+strand;
    let dorsal=smoothstep(.81,.956,flankY)*(1.-smoothstep(.004,.058,abs(p.x)+strand));
    let haunch=smoothstep(-.525,-.36,p.z+strand)*(1.-smoothstep(.189,.361,p.z));
    let dapple=smoothstep(.632,.784,flankY)*haunch;
    let hide=smoothstep(.54,.878,flankY);
    let cream=vec3f(.842,.717,.537);
    let scale=vec3f(1.131,1.139,1.078);
    let fade=select(.718,.39,seed>=14.);
    if(id<4.){
      coat=mix(cream,coat*scale,.426+.574*hide);
      coat=mix(coat,coat*.531,dorsal);
      coat=mix(coat,vec3f(.95,.857,.696),spot*dapple*fade*(1.-smoothstep(11.,41.,dist)));
      if(id<=2.){
        let rump=1.-smoothstep(-.498,-.452,p.z+strand+.358*sq(p.x));
        coat=mix(coat,vec3f(.906,.888,.823),rump*smoothstep(.611,.746,p.y));
        let shortHair=smoothstep(.019,.533,.746-flankY);
        let knee=1.-smoothstep(.016,.065,abs(flankY-.36));
        let stocking=mix(vec3f(.69,.521,.389),vec3f(.316,.232,.173),knee*.713+1.-smoothstep(.128,.24,flankY));
        coat=mix(coat,stocking,shortHair);
      }else{
        let spine=flankY-.849-(p.z-.306)*1.187;
        let throat=smoothstep(.948,1.248,p.y+.283*(p.z-.532));
        coat=mix(coat,mix(cream,vec3f(.958,.872,.746),throat),1.-smoothstep(-.193,.064,spine));
        coat*=1.-.317*smoothstep(.045,.192,spine);
      }
    }else{
      let skull=p.zy-vec2f(.723,1.262);
      let area=length(skull*vec2f(.767,1.282));
      let pad=smoothstep(1.189,1.223,p.y+.503*(p.z-.771)+strand*.426);
      let mask=vec3f(.297,.201,.158);
      let lid=smoothstep(.029,.056,area+.31*strand)*(1.-smoothstep(.052,.078,area));
      coat=mix(vec3f(.904,.772,.623),coat*scale,pad);
      coat=mix(coat,cream,lid*.691*smoothstep(.049,.092,abs(p.x)));
      coat=mix(coat,mask,.743*smoothstep(.791,.874,p.z+strand*.246));
      coat*=1.-.357*(1.-smoothstep(.032,.063,area));
    }
  }
  return coat*fiber;
}

// The inside elbow rises on the upstroke while the outer flight
// feathers bend under load. Both wings share a shoulder clock.
fn avian(point:vec3f,normal:vec3f,rig:vec2f,data:vec4f)->JointResult{
  let t=view.eye.w+data.y;
  let id=i32(round(abs(rig.x)));
  let side=sign(rig.x);
  let spread=data.z;
  let flap=data.w;
  var p=point;
  var n=normal;
  let stern=vec3f(0.,.159,-.053);
  if(id==1){
    let reach=rig.y;
    let wrist=roll(vec2f(max(.0,abs(p.x)-.042),p.y-.184),flap*(.764+.268*reach));
    let bias=(.069+.146*max(.0,-flap))*reach*reach;
    let folded=vec3f(side*(.034+.027*(1.-reach)),.154+.031*(1.-reach),.097-.315*reach);
    let extended=vec3f(side*(wrist.x+.042),wrist.y+.184+bias,p.z-.118*reach*reach*max(.0,flap));
    p=mix(folded,extended,spread);
    n=vec3f(roll(n.xy,side*(flap+.33*reach)),n.z);
    if(spread<.002){p=stern;}
  }
  if(id==5){p=mix(p,stern,smoothstep(.001,.419,spread));}
  if(id==2){
    let lift=vec2f(.113,-.024);
    p=vec3f(p.x,roll(p.yz-lift,spread*1.477)+lift);
    n=vec3f(n.x,roll(n.yz,spread*1.477));
    return JointResult(p,n);
  }
  if(id==3){
    let look=.87*sin(t*3.86+.942*sin(t*1.53))*(1.-spread)+.129*sin(.81*t);
    let swivel=vec3f(.0,.215,.132);
    let d=p-swivel;
    let tilt=.31*(1.-spread);
    let q=roll(d.yz,tilt);
    let v=roll(n.yz,tilt);
    let a=roll(vec2f(d.x,q.y),look);
    let b=roll(vec2f(n.x,v.y),look);
    n=vec3f(b.x,v.x,b.y);
    p=vec3f(a.x,q.x,a.y)+swivel;
  }
  if(id==4){
    let tip=.183*flap+.13*sin(2.447*t);
    p=vec3f(p.x*(1.+.169*spread),roll(p.yz-stern.yz,tip)+stern.yz);
    n=vec3f(n.x,roll(n.yz,tip));
  }
  let perch=(-.43+.021*sin(t*4.291))*(1.-spread);
  p=vec3f(p.x,roll(p.yz-vec2f(.134,-.021),perch)+vec2f(.134,-.021));
  n=vec3f(n.x,roll(n.yz,perch));
  return JointResult(p,n);
}
