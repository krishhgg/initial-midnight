// The reflected camera shares the main camera orientation, including
// off-axis lens shifts. Clip away submerged geometry in world space.
struct CoastDepth{
  @builtin(position) @invariant clip:vec4f,
  @location(0) world:vec3f,
}
@vertex fn coastBodyV(v:Vertex)->CoastDepth{
  let f=projectVertex(v,true);
  return CoastDepth(f.clip,f.world);
}
@vertex fn coastAnimV(v:Vertex)->CoastDepth{
  let f=vary(v);
  return CoastDepth(f.clip,f.world);
}
@fragment fn coastClipF(p:CoastDepth){
  if(dot(view.waterPlane,vec4f(p.world,1.))<-.042){discard;}
}
@fragment fn coastBranchDepthF(p:BranchDepth){
  if(dot(view.waterPlane,vec4f(p.world,1.))<-.042){discard;}
  if(p.flags.x==1.&&abs(p.flags.w)>.5){
    let dither=fract(52.982*.9999*fract(dot(floor(p.clip.xy),vec2f(.06711056,.00583715))));
    if((p.flags.w>.5)==(p.flags.z>dither)){discard;}
  }
  if(isPlant(p.kind)){
    let index=plantIndex(p.kind);
    let side=p.uv.x>1.5&&p.kind>=44u;
    let layer=select(index,index+select(20,19,p.kind>=84u),side);
    let tex=textureSampleBias(plants,clampS,p.uv-vec2f(select(0.,2.,side),0.),layer,-1.33);
    let cutoff=clamp(.494-distance(p.world,view.eye.xyz)*.00196,.218,.495);
    if(tex.a<cutoff*select(1.,.63,p.kind==174u)){discard;}
  }
}
@fragment fn coastF(p:Fragment)->@location(0) vec4f{
  if(dot(view.waterPlane,vec4f(p.world,1.))<-.042){discard;}
  let radiance=surface(p,true).light.rgb;
  return vec4f(radiance,distance(p.world,view.eye.xyz));
}

fn channelChart(p:vec2f,channel:bool)->vec4f{
  var q=vec2f(0.);
  if(channel&&p.x>0.){
    q=(p-vec2f(51.25,-245.))/.875;
    if(any(q<vec2f(.5))||any(q>vec2f(127.5,639.5))){return vec4f(.592,1.,.502,.502);}
    q=q+vec2f(1920.,656.);
  }else if(channel){
    q=(p-vec2f(-784.,-688.))*2.;
    if(any(q<vec2f(.5))||any(q>vec2f(383.5,2719.5))){return vec4f(.592,1.,.502,.502);}
    if(q.y>=1392.){q=q+vec2f(384.,-1392.);}
    q.y=clamp(q.y,.5,1391.5);
    q=q+vec2f(1152.,656.);
  }else if(p.y>=704.){
    q=(p-vec2f(-2240.,704.))/2.375;
    if(any(q<vec2f(.5))||any(q>vec2f(2047.5,655.5))){return vec4f(1.,1.,0.,1.);}
  }else{
    q=(p-vec2f(1152.,-2000.))*.5;
    if(any(q<vec2f(.5))||any(q>vec2f(1151.5,1391.5))){return vec4f(1.,1.,0.,1.);}
    q.y+=656.;
  }
  return textureSampleLevel(roadMask,clampS,q/2048.,0.);
}

// Deep-water dispersion, omega squared = g*k. Accumulate height and its
// two analytic derivatives for each group of travelling waves.
fn gravityWave(pos:vec2f,dir:vec2f,k:f32,h:f32,phase:f32)->vec3f{
  let a=dot(pos,dir)*k-sqrt(9.81*k)*view.eye.w+phase;
  return h*vec3f(k*dir*cos(a),sin(a));
}
fn swell(p:vec2f,channel:bool)->vec3f{
  let run=select(p,p*1.773,channel);
  let shelf=gravityWave(run,vec2f(.8462,.5328),.603,.048,2.751)
      +gravityWave(run,vec2f(.3241,.946),1.427,.0189,4.344)
      +gravityWave(run,vec2f(-.434,.901),2.112,.0102,1.071)
      +gravityWave(run,vec2f(.965,.262),3.061,.0067,.411);
  return shelf*select(.766,.41,channel)*(1.+view.weather.y*1.17);
}
@vertex fn waterV(input:Vertex)->Fragment{
  var p=vary(input);
  if(p.surface.g<.06){
    let q=swell(p.world.xz,true);
    p.world.y+=q.z;
    p.clip=view.vp*vec4f(p.world-view.eye.xyz,1.);
  }
  return p;
}

// Unpolarized Fresnel for a ray going from air to fresh water.
fn waterFresnel(c:f32)->f32{
  let ct=sqrt(.4375+.5625*c*c);
  let s=(.75*c-ct)/(.75*c+ct);
  let p=(c-.75*ct)/(c+.75*ct);
  return .5*(s*s+p*p);
}
fn projectedWater(offset:vec3f)->vec2f{
  return .5+(toUV(view.vp*vec4f(offset,1.))-.5)*view.waterState.y;
}
fn waterImage(pt:vec3f,path:vec3f,n:vec3f,d:f32,skyColor:vec3f)->vec4f{
  let plane=view.waterPlane;
  let h=dot(plane,vec4f(pt,1.));
  let alpha=view.waterState.x*(1.-smoothstep(.671,2.246,abs(h)));
  if(alpha<=.0001){return vec4f(skyColor,0.);}
  let ray=reflect(reflect(path,n),plane.xyz);
  let root=pt-2.*plane.xyz*h-view.eye.xyz;
  let uv=projectedWater(root);
  let first=textureSampleLevel(mirrorGlass,clampS,uv,0.);
  // Near the hull the reflection stays attached to the water line.
  // Distant reflections move by the full angular deflection of the wave.
  let leg=max(0.,first.a-d);
  let ideal=projectedWater(root+ray*min(3901.,leg));
  let variance=min(abs(ideal-uv),vec2f(.101,.133));
  let warped=uv+sign(ideal-uv)*variance;
  let second=textureSampleLevel(mirrorGlass,clampS,warped,0.);
  let revise=sat((second.a-d)/max(d,.01));
  let sampleUV=mix(warped,uv,(1.-revise)*.471);
  let result=textureSampleLevel(mirrorGlass,clampS,sampleUV,0.);
  let edge=1.-smoothstep(.427,.493,max(abs(sampleUV.x-.5),abs(sampleUV.y-.5)));
  let front=smoothstep(d-.65,d-.022,result.a);
  let amount=alpha*front*edge;
  return vec4f(mix(skyColor,result.rgb,amount),amount);
}

fn flowNoise(p:vec2f,t:f32,flow:vec2f)->vec4f{
  let phase=t*.616;
  let offset=fract(phase)-.5;
  let shifted=fract(phase+.5)-.5;
  let a=(p-offset*flow/.616)*vec2f(.062,.027);
  let b=(p-shifted*flow/.616)*vec2f(.062,.027)+vec2f(.614,.813);
  let g=textureSample(noiseTex,repeatS,a);
  let h=textureSample(noiseTex,repeatS,b);
  return mix(g,h,smoothstep(0.,.5,abs(offset)));
}

// Locate a water sample in the track left by the boat. Sampling the
// history keeps the propeller wash behind a turn fixed in lake space.
fn overKeel(pt:vec2f)->vec4f{
  let scale=view.keel.w;
  var closest=1e9;
  var frame=vec4f(0.);
  var a=view.trail[0];
  for(var j=0u;j<14u;j++){
    let b=view.trail[j+1u];
    let chord=b.xy-a.xy;
    let offset=pt-a.xy;
    let t=dot(offset,chord)/max(.001,dot(chord,chord));
    let local=offset-sat(t)*chord;
    let d=dot(local,local);
    if(d<closest){
      closest=d;
      let heading=normalize(mix(a.zw,b.zw,sat(t)));
      let x=dot(local,vec2f(heading.y,-heading.x))/scale;
      frame=vec4f((f32(j)+t)*3.,x,heading);
    }
    a=b;
  }
  return frame;
}
fn churn(pt:vec2f,dist:f32,time:f32)->vec4f{
  let u=overKeel(pt);
  let s=u.x;
  let w=abs(u.y);
  if(s<0.||s>42.||w>3.1+s*.393){return vec4f(0.);}
  let scale=view.keel.w;
  let span=vec2f(u.w,-u.z)*sign(u.y);
  let z=pt/scale;
  let mip=clamp(log2(dist*.029/scale),0.,6.5);
  let slow=textureSampleLevel(noiseTex,repeatS,z*.088+vec2f(.013,.009)*time,mip).gb-.5;
  let ripple=textureSampleLevel(noiseTex,repeatS,z.yx*.287+slow*.061-time*span*.066,mip+1.1).gb-.5;
  let flecks=textureSampleLevel(noiseTex,repeatS,z*.771+.17*slow+.09*ripple-time*.043*u.zw,mip+1.4).rgb-.5;
  let restless=slow.x*.766+.462*ripple.x+.154*flecks.x;
  let run=view.keel.z*smoothstep(.03,2.9,s)*(1.-smoothstep(21.2,41.983,s));
  // The wave fronts diverge at the Kelvin angle. A second train of
  // transverse ripples is strongest several metres astern.
  let chine=w-(.57+1.124*smoothstep(0.,4.19,s)+.288*s);
  let edge=chine+(.663+.102*s)*restless;
  let slope=sin(edge*4.97-.347*slow.y)*exp(-abs(edge)*.849);
  let curl=exp(-sq(edge/(.417+.037*s)));
  let reach=smoothstep(11.43,14.126,s);
  let trailing=s-12.8;
  let core=abs(w-.683+.615*restless);
  let prop=reach*exp(-sq(core/(.57+.061*max(.0,trailing))))*exp(-.043*max(.0,trailing));
  let front=abs(chine+.876+.139*s-.518*slow.y);
  let inner=exp(-sq(front/(.313+s*.017)))*reach*.48;
  let crest=.397*curl+.202*inner+.58*prop;
  let phase=s*1.876+cos(w*1.49)*.454+restless;
  let turbulent=sat(crest*2.24)*run;
  let motion=(.156*slope*span+(.074*prop+.052*inner)*sin(phase)*u.zw)*run;
  let bright=.74*slow.y+.62*ripple.y+.36*flecks.g+.19*flecks.b;
  let salt=smoothstep(.274,.626,crest+bright+.086*curl-.104*s/42.)*turbulent;
  return vec4f(motion+turbulent*(ripple*.422+flecks.yz*.314),salt,turbulent);
}

@fragment fn waterF(p:Fragment)->Color{
  let pt=p.world;
  let path=pt-view.eye.xyz;
  let d=length(path);
  let v=-path/d;
  let channel=p.surface.g<.06;
  let chart=channelChart(pt.xz,channel);
  let height=chart.x*12.75;
  let bank=chart.y*31.875;
  let t=view.eye.w;
  let velocity=(chart.zw*255.-128.)/15.;
  let rain=view.weather.y;
  let long=swell(pt.xz,channel);
  let close=1.-smoothstep(44.,223.,d);
  let broad=textureSample(noiseTex,repeatS,pt.xz*vec2f(.0047,.023)+vec2f(.001,-.012)*t);
  let short=textureSample(noiseTex,repeatS,pt.zx*vec2f(.118,.051)+vec2f(-.047,.019)*t+broad.gg*.013);
  let gust=smoothstep(.218,.826,broad.g);
  let wind=(.821+.538*gust)*(1.+.791*rain);
  let strip=view.waterState.x*(1.-smoothstep(123.,396.,d));
  let tiles=pt.xz+wind*.55*(broad.gb-.5);
  let waves=textureSampleLevel(surfaces,repeatS,tiles/13.5,6,2.);
  let shorter=textureSampleLevel(surfaces,repeatS,tiles.yx*.277+vec2f(.011,.009)*t,6,2.);
  let field=(waves.xy-.5)*.258+(shorter.yx-.5)*.091*close;
  let fine=(short.gb-.5)*(.052+.078*close)*(1.-.682*strip);
  var slope=long.xy+((broad.bg-.5)*.106+field*strip+fine)*wind;
  var foam=0.;
  var boil=0.;
  if(channel){
    let rapid=flowNoise(pt.xz,t,velocity);
    let cap=flowNoise(pt.xz*2.814,t,velocity*2.814);
    let pulse=length(velocity);
    let next=channelChart(pt.xz-velocity*.737,true);
    let lee=(1.-smoothstep(.9,3.411,next.g*31.875));
    let shoal=(1.-smoothstep(.338,3.2,bank+.868*(broad.g-.5)));
    let rush=smoothstep(.831,4.152,pulse);
    boil=sat(lee*.653+shoal*.63+.34*rush+.458*(1.-smoothstep(.027,.79,height)));
    slope+=((rapid.gb-.5)*.129+(cap.bg-.5)*.118)*(.59+boil*1.27);
    let white=.567*rapid.g+.312*cap.b+.121*rapid.b+.232*boil;
    foam=smoothstep(.801,.982,white)*sat(boil*1.58);
    foam+=.254*lee*smoothstep(.42,.682,cap.g);
    if(pt.x>0.&&pt.z< -164.){
      let delta=pt.xz-vec2f(140.,-197.5);
      let toward=dot(delta,vec2f(-.835,.55));
      let across=dot(delta,vec2f(.55,.835));
      let plume=1.-smoothstep(3.83,13.72,length(vec2f(toward*.68,across))+(cap.b-.5)*5.7);
      let eddy=flowNoise(pt.xz*1.734,t,vec2f(-3.14,2.92)+.74*velocity);
      let burst=sat(plume*(.924+.78*rapid.b+.45*cap.g));
      boil=sat(boil+burst);
      foam=max(foam,smoothstep(.081,1.314,plume+.81*eddy.g-.314)*(.38+.62*eddy.b));
      slope+=burst*(eddy.gb-.5)*.53;
    }else if(pt.z> -23.&&pt.z<54.){
      let dx=pt.x+689.+30.*cos(pt.z*.009)-16.*sin(pt.z*.02);
      let broad=1.-smoothstep(8.,19.,abs(dx)+(rapid.g-.5)*6.);
      let wake=1.-smoothstep(-12.,46.,pt.z+12.*(cap.g-.5));
      let plume=wake*broad*(.172+.947*rapid.g+.54*cap.b);
      let burst=smoothstep(.089,.71,plume);
      let eddy=flowNoise(pt.zx*1.68,t,vec2f(4.59,0.)+.85*velocity.yx);
      boil=sat(boil+burst);
      foam=max(foam,smoothstep(.078,1.381,plume+.66*eddy.g-.332)*(.39+.61*eddy.b));
      slope+=burst*(eddy.gb-.5)*.56;
    }
  }else{
    let phase=bank*3.416-t*2.631+short.g*2.88;
    let line=1.-smoothstep(.174,1.679,bank+.85*long.z);
    foam=line*smoothstep(.385,.721,short.b*.659+broad.g*.423+.128*cos(phase));
    let offset=pt.xz-view.keel.xy;
    if(view.keel.z>.001&&dot(offset,offset)<sq(43.*view.keel.w)){
      let wake=churn(pt.xz,d,t);
      slope+=wake.xy;
      foam=max(foam,wake.z);
      boil=wake.w;
    }
  }
  let n=normalize(normalize(p.normal)-vec3f(slope.x,0.,slope.y));
  let L=view.sun.xyz;
  let nv=clamp(dot(n,v),.016,1.);
  let fresnel=waterFresnel(nv);
  let shadow=visibility(pt,n,false)*cloudLight(sunMask,pt);
  let sun=view.sunlight.rgb*view.sun.w*shadow;
  let bounced=view.ambient.rgb+view.skyState.y*vec3f(.653,.831,1.);
  let ambient=bounced*(.551+.449*smoothstep(.16,6.31,bank));
  let bottomRay=refract(-v,n,.75);
  let depth=height/max(.421,-bottomRay.y);
  let through=pt.xz+bottomRay.xz*depth;
  let floorMap=channelChart(through,channel);
  let segment=clamp(mix(height,floorMap.x*12.75,.586)/max(.421,-bottomRay.y),0.,17.);
  let absorb=select(vec3f(.397,.184,.126),vec3f(.501,.227,.261),channel)+rain*.052;
  let transmission=exp(-absorb*segment);
  let deep=select(vec3f(.006,.028,.035),vec3f(.009,.043,.036),channel);
  let scatter=deep*(ambient*.554+sun*(.126*sat(L.y)+.016));
  let bed=textureSample(surfaces,repeatS,through*.227,0);
  let lightNoise=textureSample(noiseTex,repeatS,through*.166+slope.xx*.087+short.gb*.064);
  let refracted=through-L.xz*(height*.381)-slope*.44;
  let patchFlux=textureSampleLevel(surfaces,repeatS,refracted/13.5,6,2.);
  let focus=strip*sat((patchFlux.b-.105)*.84)*smoothstep(.069,.452,height);
  let stone=vec3f(.114,.105,.078)*(.367+.783*bed.g+.391*lightNoise.b);
  var color=mix(scatter,stone*(ambient*.828+sun*sat(L.y)*(.151+focus*.374)),transmission);
  color+=vec3f(.041,.058,.059)*boil*(ambient+sun*.214);
  let reflected=reflect(-v,n);
  let farSky=sky(reflected)*smoothstep(-.145,.164,reflected.y)+bounced*vec3f(.034,.06,.068);
  let image=waterImage(pt,-v,n,d,farSky);
  let highlightValue=highlight(n,v,L,.13+.093*(1.-close)+.056*rain,vec3f(.02037));
  color=color*(1.-fresnel)+sun*highlightValue+image.rgb*fresnel;
  let white=vec3f(.541,.63,.711)*(ambient+sun*sat(L.y)/pi);
  color=mix(color,white,sat(foam));
  color=aerial(color,-v,d,pt,p.clip.xy*view.size.zw,true);
  // The opaque HDR target needs only RGB here. A negative alpha
  // identifies open water that survived depth and foliage coverage.
  let tag=-1.;
  return Color(vec4f(max(color,vec3f(.0001)),tag),vec4f(n*.5+.5,(1.-image.a)*sat(fresnel*.714)));
}
