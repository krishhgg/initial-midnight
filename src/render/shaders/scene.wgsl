@group(0) @binding(12) var<storage,read> bladePoses:array<vec2u>;
fn bladePosition(i:u32)->vec3f{
  let data=bladePoses[i];
  return vec3f(unpack2x16snorm(data.x),unpack2x16snorm(data.y).x)*(32767./8192.);
}
fn bladeKey(count:f32)->f32{
  return .5*(1.-cos(view.washer.x*2.*pi))*(count-1.);
}
// Transform a point on the curved pane back into the blade's swept sector.
// The lip is offset from the arm, so its angle changes with radius.
fn clearedBy(point:vec2f,glass:vec2f,driver:bool)->f32{
  let width=abs(glass.x);
  let arm=min(width*select(.393,.478,driver),glass.y*.467);
  let half=arm*select(.824,.717,driver);
  let across=select(.047,.064,driver);
  let center=vec2f(width*select(-.089,.59,driver),select(.024,.045,driver));
  let q=vec2f(center.x-point.x*sign(glass.x),point.y*glass.y-center.y);
  let r=max(.001,length(q));
  let near=length(vec2f(arm-half,across+.038));
  let far=length(vec2f(arm+half,across-.038));
  let beta=atan(.038/half);
  let shift=asin(sat((across+.038*arm/half)*cos(beta)/r))-beta;
  let a=(atan2(q.y,q.x)-shift-.056)/select(1.769,1.699,driver);
  let impact=acos(clamp(1.-a*2.,-1.,1.))/(2.*pi);
  let elapsed=min(fract(view.washer.x-impact),fract(view.washer.x+impact));
  let mask=smoothstep(near-.003,near+.005,r)*(1.-smoothstep(far-.004,far+.003,r))*
      smoothstep(-.012,.006,a)*(1.-smoothstep(.996,1.008,a));
  return mask*(1.-smoothstep(.021,.716,elapsed));
}

@group(1) @binding(0) var nearMap:texture_depth_2d;
@group(1) @binding(1) var farMap:texture_depth_2d_array;
@group(1) @binding(2) var compare:sampler_comparison;
@group(1) @binding(3) var skyMap:texture_2d<f32>;
@group(1) @binding(4) var env:texture_cube<f32>;
@group(1) @binding(5) var response:texture_2d<f32>;
@group(1) @binding(6) var mirrorGlass:texture_2d<f32>;
@group(1) @binding(7) var roadMask:texture_2d<f32>;
@group(1) @binding(8) var sunMask:texture_2d<f32>;
@group(1) @binding(9) var companion:texture_cube<f32>;
@group(0) @binding(14) var<storage,read> shaped:array<vec4u>;
struct Vertex{
  @builtin(vertex_index) index:u32,
  @location(0) position:vec3f,
  @location(1) normal:vec2f,
  @location(2) color:vec4f,
  @location(3) surface:vec4f,
  @location(4) uv:vec2f,
  @location(5) a:vec4f,
  @location(6) b:vec4f,
  @location(7) c:vec4f,
  @location(8) d:vec4f,
  @location(9) tint:vec4f,
  @location(10) data:vec4f,
}
struct Fragment{
  @builtin(position) @invariant clip:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) tint:vec3f,
  @location(3) surface:vec4f,
  @location(4) uv:vec2f,
  @location(5) @interpolate(flat) kind:u32,
  @location(6) @interpolate(flat) flags:vec4f,
  @location(7) local:vec3f,
}
struct Color{
  @location(0) light:vec4f,
  @location(1) material:vec4f,
}
// The vertical coordinate of a curtain is its travel time from the
// ledge. Advecting it by one second per second preserves acceleration.
fn fallingSheet(p:vec3f,uv:vec2f,seed:f32,u:f32)->vec3f{
  let flow=view.eye.w-uv.y;
  let resonance=seed*6.283185;
  let x=sin(flow*7.17+resonance)+.496*cos(flow*13.1+resonance*.712);
  let z=sin(flow*5.92+resonance*2.62)+.43*sin(flow*19.44+resonance*1.058);
  let scalar=.067+.257*u;
  let fan=(uv.x-.5)*(.517+.483*sin(flow*16.2+resonance));
  return p+vec3f((x+fan)*scalar,.234*sin(resonance+flow*21.),z*(.051+u*.918))*u;
}
fn ballisticSpray(origin:vec3f,direction:vec3f,uv:vec2f,surface:vec4f,seed:vec3f)->vec3f{
  let duration=max(.044,surface.g*4.);
  let phase=fract(view.eye.w/duration+surface.a);
  let t=phase*duration;
  let velocity=direction*(surface.x*33.);
  let accel=vec3f(0.,-9.81,0.);
  let current=velocity+accel*t;
  let point=origin+t*(velocity+accel*(.5*t))+vec3f(.379,.193,.621)*t*t;
  let toward=view.eye.xyz-point;
  let crossAxis=normalize(cross(current,toward)+vec3f(.0001,.00001,0.));
  let w=surface.b*.21*(1.-pow5(phase))*(.726+.44*seed.g);
  let tangent=normalize(cross(toward,crossAxis));
  let extent=(w+length(current)*(.005+.006*seed.x))*(1.-pow5(phase));
  return point+(uv.x*2.-1.)*crossAxis*w+(uv.y*2.-1.)*tangent*extent;
}

fn sprayF(p:Fragment)->Color{
  let path=p.world-view.eye.xyz;
  let d=length(path);
  let near=smoothstep(1.,6.,d)*(1.-smoothstep(145.,322.,d));
  let h=select(p.world.y-53.+p.world.z*.075,p.world.y-86.58,p.world.x>0.);
  let q=p.uv*2.-1.;
  let opacity=near*(1.-smoothstep(.11,1.,dot(q,q)))*smoothstep(.042,.736,h);
  let foam=.68+.43*p.tint.z;
  let lit=cloudLight(sunMask,p.world);
  let body=vec3f(.896,.961,1.02)*(view.ambient.rgb*1.453+view.sunlight.rgb*view.sun.w*.218*lit);
  let color=aerial(body*foam,path/d,d,p.world,p.clip.xy*view.size.zw,true);
  return Color(vec4f(color,opacity*(.418+.571*p.tint.y)),vec4f(0.));
}
// Integrate the lake gradient in the craft's own port and bow axes.
// Short chop mainly affects roll. A longer keel damps pitch.
fn floatFrame(input:Vertex)->vec3f{
  let wake=swell(input.d.xz,false);
  let rollAngle=dot(wake.xy,normalize(input.a.xz))*.811;
  let pitchAngle=-dot(wake.xy,normalize(input.c.xz))*.448;
  return vec3f(rollAngle,pitchAngle,wake.z)*input.data.z;
}
fn floatTurn(p:vec3f,r:vec3f)->vec3f{
  let q=roll(p.xy,r.x);
  return vec3f(q.x,roll(vec2f(q.y,p.z),r.y));
}
fn swing(phase:f32,exposure:f32)->vec2f{
  let t=view.eye.w;
  return vec2f(.071*sin(t*.857+phase)*exposure,.046*cos(t*.493+phase));
}
fn spinJoint(q:vec4f,v:vec3f)->vec3f{
  return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);
}
fn rustle(input:Vertex,at:vec3f)->vec3f{
  let object=i32(round(input.data.x));
  var p=at;
  let k=input.data.y;
  let time=view.eye.w;
  let surfaceType=u32(round(input.color.a*255.));
  if(object==1){
    let sway=sin(time*1.27+k+input.d.x*.046+input.d.z*.029)+.32*sin(2.8*time+p.y*.6);
    let factor=(.49+view.weather.y)*clamp(p.y,0.,18.);
    p.x+=.008*sway*factor;
    p.z+=.004*cos(time+k+p.y)*factor;
    if(surfaceType==8u||surfaceType==9u||surfaceType==83u||surfaceType==141u||(surfaceType>=174u&&surfaceType<=176u)){
      let gust=.013+.026*view.weather.y;
      let twig=gust*(1.-input.uv.y)*sin(p.x*1.768+input.d.x*.87+p.y*.811+time*4.531);
      p.x+=twig;
      p.y+=twig*.368;
      p.z+=twig*sin(k+p.x*2.453+.807*time);
    }
  }
  if(object==56){
    let buried=smoothstep(input.data.z-18.,input.data.z-3.,distance(input.d.xz,view.car.xz));
    p.y-=buried*1.116;
  }
  if(object==42){
    let phase=input.d.x*.353+input.d.z*.221;
    let bend=.76*sin(time*1.539+phase)+.367*sin(4.452*time+1.19*phase+k);
    let wind=(.041+.096*view.weather.y)*max(0.,p.y);
    p.x+=wind*bend;
    p.z+=wind*.641*sin(k+phase+time*1.758+p.x*1.26);
    let reach=input.data.z;
    let fade=smoothstep(reach-17.,reach-2.,distance(input.d.xz,view.car.xz));
    p.y=mix(p.y,-.281,fade);
  }
  if(object==29){p=vec3f(roll(p.xy,.376*time+k),p.z);}
  if(object==28){
    let phase=input.d.xz+p.xz;
    let gust=sin(time*1.75+phase.x*.372+phase.y*.122)+.34*cos(time*3.11+phase.y*.65);
    let strength=(.058+view.weather.y*.131)*sat(p.y);
    p.x+=gust*strength;
    p.z+=strength*(.54*sin(time*2.21+phase.x*.286)+.212*sin(k+time));
    p.y-=.072*sat(p.y)*gust*gust;
    p.y-=1.3*smoothstep(58.,88.,distance(input.d.xz,view.eye.xz));
  }
  return p;
}
fn branchPosition(input:Vertex)->Fragment{
  let p=(mat4x4f(input.a,input.b,input.c,input.d)*vec4f(rustle(input,input.position),1.)).xyz;
  let normal=unpackNormal(input.normal);
  let n=normalize(input.a.xyz*normal.x/max(.0001,dot(input.a.xyz,input.a.xyz))
    +input.b.xyz*normal.y/max(.0001,dot(input.b.xyz,input.b.xyz))
    +input.c.xyz*normal.z/max(.0001,dot(input.c.xyz,input.c.xyz)));
  var flags=input.data;
  if(flags.x==1.&&abs(flags.w)>.5){
    let start=flags.z;
    flags.z=smoothstep(start-11.,start+2.,distance(view.car.xyz,input.d.xyz));
  }
  let kind=u32(round(input.color.a*255.));
  return Fragment(view.vp*vec4f(p-view.eye.xyz,1.),p,n,input.color.rgb*input.tint.rgb,input.surface,input.uv,kind,flags,input.position);
}
struct BranchDepth{
  @builtin(position) @invariant clip:vec4f,
  @location(0) world:vec3f,
  @location(1) uv:vec2f,
  @location(2) @interpolate(flat) kind:u32,
  @location(3) @interpolate(flat) flags:vec4f,
}
fn branchDepthData(input:Vertex)->BranchDepth{
  let p=(mat4x4f(input.a,input.b,input.c,input.d)*vec4f(rustle(input,input.position),1.)).xyz;
  var flags=input.data;
  if(flags.x==1.&&abs(flags.w)>.5){
    let start=flags.z;
    flags.z=smoothstep(start-11.,start+2.,distance(view.car.xyz,input.d.xyz));
  }
  let kind=u32(round(input.color.a*255.));
  return BranchDepth(view.vp*vec4f(p-view.eye.xyz,1.),p,input.uv,kind,flags);
}
@vertex fn groveV(input:Vertex)->Fragment{return branchPosition(input);}
@vertex fn branchDepthV(input:Vertex)->BranchDepth{return branchDepthData(input);}
@vertex fn lowSunV(input:Vertex)->BranchDepth{
  var v=branchDepthData(input);
  v.clip=view.shadow*vec4f(v.world,1.);return v;
}
@vertex fn highSunV(input:Vertex)->BranchDepth{
  var v=branchDepthData(input);
  v.clip=view.farShadow*vec4f(v.world,1.);return v;
}
fn sceneryPosition(input:Vertex)->vec3f{
  let object=i32(round(input.data.x));
  var p=input.position;
  let k=input.data.y;
  let time=view.eye.w;
  let surfaceType=u32(round(input.color.a*255.));
  if(surfaceType==200u||surfaceType==201u){
    // One turn of the sun is two turns of the hour hand. At solar
    // noon both hands align. Use a slower civil clock on a fixed sky.
    let preset=select(select(10.157,16.676,view.weather.w>.46),21.329,view.options.x>.602);
    let civil=select(preset,6.244,view.skyState.x>.661)+time/3600.;
    let orbit=(view.lunar.w+pi)*12./pi;
    let hours=select(civil,orbit,view.solar.w>.5);
    let twist=-hours*pi*select(1./6.,2.,surfaceType==201u);
    p=vec3f(roll(p.xy,twist),p.z);
  }
  if(object==64){
    let spin=roll(p.xz,k+time*input.data.z);
    p=vec3f(spin.x,p.y,spin.y);
  }
  if(object==65){
    // Both display banks show their individual car's position, with
    // an adjustable dwell at each floor and a delay before reversing.
    let cycle=(time+k*5.21)/4.51;
    let leg=fract(cycle/8.)*8.;
    let i=4-i32(abs(4.-floor(leg)));
    let bars=array<u32,5>(6u,91u,79u,102u,109u);
    let segment=u32(round(input.uv.x));
    let direction=select(256u,128u,leg<4.);
    let mark=bars[i]|select(0u,direction,fract(leg)>.36);
    if((mark&(1u<<segment))==0u){p.z-=.064;}
  }
  if(object==61){
    let swellFrame=floatFrame(input);
    let sway=swing(k,input.data.z);
    p=floatTurn(p,swellFrame)+vec3f(sway.x,swellFrame.z,sway.y);
  }
  if(object==67&&surfaceType==230u){
    // The two sleeves of a nobori stay on their poles. A second,
    // shorter wave runs into the wake of the first at the free edge.
    let pennant=input.data.z>.5;
    let x=select((p.x+2.433)*.205507,sat((abs(p.x)-.043)*1.585),pennant);
    let y=select(sat(-p.y/.672),sat((3.561-p.y)*.42589),pennant);
    let flat=sin(pi*x)*(.53+.47*y);
    let lift=select(.062*flat*flat,.284*x*y*(.364+.636*x),pennant);
    let phase=k+time*(3.836+view.weather.y*.981)-4.78*x-y*4.426;
    let gust=.812+.278*sin(time*1.387+k*.64)+.437*view.weather.y;
    let wave=(.744*sin(phase)+.256*sin(1.872*phase+y*2.163))*gust;
    p.z+=lift*wave;
    p.y+=lift*wave*wave*.157;
    p.x-=select(0.,sign(p.x)*lift*wave*wave*.256,pennant);
  }
  if(object==63&&surfaceType==163u){
    // Cloth is pinned at the shoulder. Each lower row lags the one
    // above it, with a small lift at the hem as it catches the breeze.
    let h=sat(-p.y*1.16);
    let phase=k+time*2.783-h*1.391+1.628*p.x;
    let size=(.134+.125*view.weather.y)*h*h;
    let tide=sin(phase)+.212*cos(2.2*phase+2.017*p.x);
    p.z+=size*tide;
    p.y+=size*tide*tide*.157;
  }
  if(object==62){
    // Project the buoy's independent motion back into the skiff frame.
    let size=length(input.c.xyz);
    let origin=input.d.xz+3.439*input.c.xz;
    let station=swell(origin,false)*.98;
    let sway=swing(input.data.w,.98);
    let swingLocal=vec2f(dot(sway,input.a.xz),dot(sway,input.c.xz))/(size*size);
    let end=vec3f(swingLocal.x,(.311+.586*station.z)/size,3.439+swingLocal.y);
    let frame=floatFrame(input);
    let swayA=swing(k,input.data.z);
    let start=floatTurn(vec3f(0.,.723,2.062),frame)+vec3f(swayA.x,frame.z,swayA.y);
    let f=p.z;
    let slack=f*(1.-f);
    let separation=distance(start,end);
    let sag=.048+.847*sat(1.733-separation);
    let hanging=mix(start,end,f)-vec3f(.147*slack*swayA.x,slack*sag,0.);
    p=hanging+vec3f(p.xy,0.);
  }
  if(object==60&&(surfaceType==194u||surfaceType==199u)){
    let strength=sat(input.data.z-p.y)*(.276+.421*view.weather.y);
    let phase=2.364*time+k+p.y*1.72;
    let wave=sin(phase+p.x*3.)+.41*cos(2.19*phase+p.x*4.667);
    p.z+=wave*strength*.48;
    p.y+=wave*wave*strength*.101;
  }
  if(object==59&&(surfaceType==191u||surfaceType==203u)){
    // The top and the ties along the pole hold the cloth in place.
    let drop=1.-smoothstep(1.09,3.379,p.y);
    let span=smoothstep(.061,.648,p.x);
    let angle=3.317*time+k-p.x*6.37+1.337*p.y;
    let gust=.697+.298*sin(1.08*time+.183*k);
    let bend=span*drop*gust*(.213+.263*view.weather.y);
    p.z+=bend*(sin(angle)+.283*sin(angle*2.16));
    p.y+=bend*(.307+.263*sin(angle*.791));
    p.x-=bend*.28;
  }
  if(object==58){p=vec3f(roll(p.xy,time*input.data.z+k),p.z);}
  if(object==57){
    let phase=k+time*2.198;
    let drift=sin(phase+p.x*4.12)*(.018+.028*view.weather.y);
    p.x+=drift*sat(p.y-.38);
    p.y+=.005*cos(phase*1.832+p.z*7.83)*sat(2.4*p.y);
  }
  if(surfaceType==13u){p=fallingSheet(p,input.uv,input.surface.x,input.surface.y);}
  if(surfaceType==36u){p=ballisticSpray(p,unpackNormal(input.normal),input.uv,input.surface,input.color.rgb);}
  if(surfaceType==164u){
    let free=sat(input.uv.x%2.)*input.uv.y;
    let warp=6.338*input.uv.x-3.873*input.uv.y;
    let breeze=.625+.734*view.weather.y;
    let flap=free*breeze*(.16*sin(warp+4.216*time+k)+.053*cos(warp*2.3+5.16*time));
    p.z+=flap;
    p.x-=flap*flap;
    p.y+=abs(flap)*.17;
  }
  if(surfaceType==159u){
    // The paper shades swing about their hooks. Quantising the local
    // coordinate selects the same attachment for the frame and its ribs.
    let spacing=input.data.z;
    let pivot=round(p.x/spacing)*spacing;
    let height=7.902+.908*(pivot/7.862)*(pivot/7.862);
    let sway=.079*sin(3.693*time+.263*pivot+k)+.033*cos(2.403*time-.477*pivot);
    let yz=roll(vec2f(p.y-height,p.z),sway*(.545+view.weather.y));
    p=vec3f(p.x,yz.x+height,yz.y);
  }
  if((object==50&&surfaceType==152u)||object==51){
    // The gantry must lift its load clear of both crossbeams before
    // translating. Use the same cycle for the ropes and all the twist locks.
    let cycle=1.-abs(fract(time*.01157+k)*2.-1.);
    let travel=smoothstep(.243,.761,cycle);
    let high=smoothstep(.026,.238,cycle)*(1.-smoothstep(.774,.972,cycle));
    let floor=mix(input.data.z,input.data.w,travel);
    let lift=mix(floor,19.23,high)-9.423;
    p.z-=61.34*travel;
    if(object==51||p.y<20.){p.y+=lift;}
  }
  if(object==55){
    // Load and hook travel on the same ropes. Leave the upper ends on
    // their sheaves when the trolley winches the timber off the stack.
    let phase=1.-abs(fract(time*.0284+k)*2.-1.);
    let stroke=smoothstep(.216,.817,phase);
    let rise=smoothstep(.033,.214,phase)*(1.-smoothstep(.833,.994,phase));
    p.x+=mix(-4.028,4.179,stroke);
    if(p.y<5.){
      let twist=.111*sin(time*2.316+k)*rise;
      p.x+=twist;
      p.z+=.067*sin(time*1.942+k)*rise;
      p.y+=1.696*rise+.166*stroke;
    }
  }
  if(object==49){
    let a=time*.363+k;
    let arm=max(0.,abs(p.x)-.094);
    let flight=sin(2.1*a+input.data.w);
    let beat=sin(10.94*time+31.986*k)*smoothstep(.11,.799,flight);
    let span=roll(vec2f(arm,p.y),.057+.59*beat);
    p.x+=sign(p.x)*(span.x-arm);
    p.y=span.y+.198*arm*arm;
    p=vec3f(roll(p.xy,-.183),p.z);
    let q=roll(p.xz,a);
    p=vec3f(q.x+input.data.z*cos(a),p.y+1.019*flight,q.y+input.data.z*sin(a));
  }
  if(object==48&&abs(p.z)>36.58&&abs(p.x)<4.56&&p.y>4.61){
    let side=sign(p.z);
    if(side==-input.data.y){
      let flap=roll(vec2f(p.y-4.679,abs(p.z)-36.772),input.data.z*1.571);
      p=vec3f(p.x,flap.x+4.679,side*(flap.y+36.772));
    }
  }
  if(object==47&&surfaceType>=113u&&surfaceType<=114u&&p.x*input.data.y>0.){
    let displacement=input.data.z;
    let side=sign(p.z-3.104*sign(p.z));
    p.x+=sign(p.x)*smoothstep(0.,.12,displacement)*.065;
    p.z+=.709*side*smoothstep(.071,1.,displacement);
  }
  if(object==46){
    let t=fract(p.x+time*.399);
    let theta=k+6.283185*p.y;
    let direction=vec3f(sin(theta),0.,cos(theta));
    let delay=time-t/.399;
    let level=.533+.228*sin(theta*3.+delay*2.74)+.218*cos(delay*3.18+p.z*.24);
    let up=select(7.72+3.41*level,5.82+5.47*level,p.z<.35);
    let age=t/.399;
    let outward=select(-2.178+1.312*(p.z-.5),.717*(1.+p.z),p.z<.35);
    let baseRadius=select(5.214,.668,p.z<.35);
    let height=age*(up-4.905*age);
    let world=input.d.xyz+direction*(baseRadius+age*outward)+vec3f(.0,height,0.);
    let line=normalize(direction*outward+vec3f(0.,up-9.81*age,.0));
    let side=normalize(cross(line,view.eye.xyz-world));
    let spread=vec2f(.042+.062*t,.107+.101*abs(dot(line,vec3f(0.,1.,0.))));
    let corner=(input.uv*2.-1.)*spread*smoothstep(0.,.048,height);
    return world+side*corner.x+line*corner.y;
  }
  if(object==43){
    // Water sheets break from the trailing side of each tire. The droplets
    // quickly lose the car's speed and follow a short gravitational arc.
    let v=input.data.z;
    let speed=smoothstep(5.,26.,v);
    let side=sign(k);
    let jet=.389+(.974+p.y*1.813)*speed;
    let lifetime=.204*jet;
    let f=fract(time/lifetime+p.x+side*.298);
    let age=lifetime*f;
    let lateral=side*(.073+1.029*p.z)+2.63*(p.x-.5)-input.data.w*.812;
    let run=(v+2.6)*(1.-.487*p.z);
    let dx=.194*(p.z-.5)+lateral*age;
    let local=vec3f(dx,.045+age*(jet-4.905*age),.121+age*run);
    let world=(mat4x4f(input.a,input.b,input.c,input.d)*vec4f(local,1.)).xyz;
    let velocity=input.a.xyz*lateral+input.b.xyz*(jet-9.81*age)+input.c.xyz*run;
    let line=normalize(velocity);
    let edge=normalize(cross(line,view.eye.xyz-world));
    let extent=(1.-smoothstep(.81,.999,f))*smoothstep(.021,.187,f)*(.46+.891*p.x)*smoothstep(.0,.51,abs(k));
    let size=vec2f(.0032+f*.005,.008+.000789*v);
    let corner=(input.uv*2.-1.)*size*extent;
    return world+edge*corner.x+line*corner.y;
  }
  if(object==38){
    let axis=.428*sin(time*.081)+.17;
    let plane=roll(p.xz,axis);
    p=vec3f(plane.x,p.y,plane.y);
  }
  if(object==37){
    // Wrap a world-space volume around the camera. Every flake retains
    // its own fall velocity when the camera moves through the storm.
    let seed=hash(p.xy);
    let wind=vec3f(.613+.346*p.z,-.951-1.472*seed,.39+.207*p.x);
    let flutter=vec3f(.247*cos(2.414*time+seed*271.),0.,.399*sin(time*1.395+seed*71.));
    let relative=fract(p+(time*wind+flutter-view.eye.xyz)/41.+.5)-.5;
    let dist=max(.01,length(relative)*41.);
    let axis=relative*(41./dist);
    let side=normalize(vec3f(-axis.z+.00001,0.,axis.x));
    let tip=cross(axis,side);
    let size=(.007+.028*seed*seed)*smoothstep(.62,3.63,dist)*(1.-smoothstep(12.,20.,dist))*k;
    let flake=input.uv*2.-1.;
    let rel=wind-vec3f(sin(view.car.w),0.,-cos(view.car.w))*view.drive.x;
    let streak=clamp(length(rel)*.049,0.,2.)*normalize(rel+.0001);
    return view.eye.xyz+relative*41.+size*(side*flake.x+(tip*1.13+streak)*flake.y);
  }
  p=rustle(input,p);
  if(object==17&&p.y>1.022&&p.x>.022){
    p.z+=p.x*(.143+.163*view.weather.y)*sin(3.713*time+2.61*p.y+k);
  }
  if(object==18){
    let i=round(p.y/.44);
    let theta=i*2.399+k;
    let age=fract(time*(.115+.026*input.data.z)+theta*.536);
    let gust=(.44+view.weather.y)*time;
    let phase=theta+age*11.+sin(gust+theta*.78);
    let h=(1.-age)*7.;
    let turn=roll(p.xz,phase);
    let wave=roll(vec2f(turn.x,p.y-i*.44),1.1*sin(time*6.13+theta));
    let wind=vec2f(1.372*sin(phase*.61)+2.1*cos(theta),1.65*sin(theta)+sin(phase)*.626);
    let opacity=smoothstep(.0,.105,age)*(1.-smoothstep(.906,.997,age));
    p=vec3f(wave.x,wave.y,turn.y)*opacity+vec3f(wind.x,h,wind.y);
  }
  if(object==30 || object==31){
    let seed=input.uv;
    let origin=select(vec3f(seed.x,0.,seed.y),vec3f(0.),object==31);
    let world=input.d.xz+origin.x*input.a.xz+origin.z*input.c.xz;
    let dir=vec2f(sin(view.car.w),-cos(view.car.w));
    let rel=world-view.car.xz;
    let side=dot(rel,vec2f(-dir.y,dir.x));
    let trail=-dot(rel,dir)*sign(view.drive.x);
    let speed=smoothstep(3.,23.,abs(view.drive.x));
    let wake=smoothstep(-1.41,3.26,trail)*(1.-smoothstep(4.,16.24,trail));
    let lateral=1.-smoothstep(.851,1.638+max(0.,trail)*.033,abs(side));
    let energy=speed*wake*lateral*(1.-view.weather.x*.692);
    let g=hash(seed+input.d.zx);
    let wave=g*17.31+time*3.311;
    let local=p-origin;
    let flip=roll(local.xy,wave);
    let flap=vec3f(flip,local.z);
    let curl=roll(flap.yz,.394*wave);
    let flying=vec3f(flap.x,curl);
    if(object==31){
      let age=fract(time*(.124+g*.08)+g*7.663);
      let a=seed.x*2.39+age*3.03+k;
      let h=5.77*(1.-age)+.162*sin(wave);
      let center=vec3f(3.38*cos(a)+.629*sin(wave*.692),h,4.407*sin(a*1.044)+.76*cos(wave*.7));
      p=flying*smoothstep(0.,.164,age)*(1.-smoothstep(.873,1.,age))+center;
    }else{
      p=origin+mix(local,flying,smoothstep(.014,.3,energy));
    }
    p.y+=energy*(.29+1.282*g+.176*sin(wave));
    p.x+=energy*.786*cos(wave+g);
    p.z+=energy*(.73+g)*sin(wave*.741);
  }
  if(object==34){
    p=festivalSpark(p,input.uv,input.data.y,input.d.xyz,mat3x3f(input.a.xyz,input.b.xyz,input.c.xyz));
  }
  if(object==32){
    p=vec3f(roll(p.xy,time*.017453293),p.z);
  }
  if(object==33){
    let spin=input.data.y+time*.017453293;
    p=vec3f(p.xy+input.data.z*vec2f(cos(spin),sin(spin)),p.z);
  }
  if(object==16){
    let bob=sin(time*.972+k)+.36*sin(time*1.737+p.z*.122);
    p=vec3f(roll(p.xy,.016*bob),p.z);
    p.y+=.131*bob;
  }
  return (mat4x4f(input.a,input.b,input.c,input.d)*vec4f(p,1.)).xyz;
}
// Isolate the articulated vehicle path so the geometry-heavy lighting,
// reflection and body passes do not need the entire scenery program.
fn vehiclePosition(input:Vertex)->vec3f{
  let object=i32(round(input.data.x));
  var p=input.position;
  let k=input.data.y;
  let surfaceType=u32(round(input.color.a*255.));
  if(object==5&&input.data.w< -.5&&(surfaceType==150u||surfaceType==100u||surfaceType==101u||surfaceType==226u||surfaceType==227u)){return input.d.xyz;}
  if(surfaceType==107u){
    let last=input.uv.y-1.;
    let t=bladeKey(input.uv.y);
    let key=floor(min(t,last-1.));
    let offset=u32(input.uv.x+key);
    p=mix(bladePosition(offset),bladePosition(offset+1u),t-key);
  }
  var result=(mat4x4f(input.a,input.b,input.c,input.d)*vec4f(p,1.)).xyz;
  if(surfaceType==124u&&(object==2||object==6)){
    let pilot=u32(input.data.z);
    let wheel=min(3u,u32(round(input.uv.x)));
    let w=view.grid[pilot].wheels[wheel];
    let mounts=view.grid[pilot].footprint;
    let local=vec3f(select(-mounts.w,mounts.w,(wheel&1u)!=0u),w.axis.w,select(-mounts.z,mounts.z,wheel>=2u));
    let center=(mat4x4f(input.a,input.b,input.c,input.d)*vec4f(local,1.)).xyz;
    result+=(w.hub.xyz-center)*sat(input.uv.y);
  }
  if((object==3||object==8)&&k>0.){
    let w=view.grid[u32(input.data.z)].wheels[u32(k)-1u];
    let height=dot(result-w.hub.xyz,w.ground.xyz);
    let radius=w.axis.w;
    let flex=radius-w.ground.w;
    let depth=height+w.ground.w;
    let belt=smoothstep(.735,.819,length(p.yz)/radius);
    // Fold the tyre onto the contact plane. Smooth the transition to the
    // unloaded radius and displace rubber into the lower sidewall.
    let flatten=.5*(sqrt(depth*depth+.000011)-depth);
    let shoulder=(1.-smoothstep(.01,.159,depth))*smoothstep(.033,.1,abs(p.x));
    result+=belt*(w.ground.xyz*flatten+w.axis.xyz*sign(p.x)*flex*shoulder*.536);
  }
  return result;
}
fn projectVertex(input:Vertex,bodyOnly:bool)->Fragment{
  var pose=input;
  let kind=u32(round(input.color.a*255.));
  var normal=unpackNormal(input.normal);
  if(!bodyOnly){
    if(input.data.x==14.){
      let bird=avian(input.position,normal,input.uv,input.data);
      pose.position=bird.p;
      normal=bird.n;
    }
    if(input.data.x==13.){
      let delta=view.car.xz-input.d.xz;
      let observer=vec2f(dot(input.a.xz,delta),dot(input.c.xz,delta))/max(.01,length(input.a.xz));
      let joint=sika(input.position,normal,input.uv,input.data,observer);
      pose.position=joint.p;
      normal=joint.n;
    }
    if(input.data.x>=10.&&input.data.x<=12.){
      let delta=view.car.xz-input.d.xz;
      let observer=vec2f(dot(input.a.xz,delta),dot(input.c.xz,delta))/max(.01,length(input.a.xz));
      let joint=resident(input.position,normal,input.uv,input.data,observer,view.car.y-input.d.y,kind);
      pose.uv=joint.uv;
      pose.position=joint.p;
      normal=joint.n;
    }
  }
  let role=u32(round(input.data.x));
  if(kind==107u){
    let t=bladeKey(input.uv.y);
    let key=floor(min(t,input.uv.y-2.));
    let offset=u32(input.uv.x+key);
    let n0=unpackNormal(unpack4x8snorm(bladePoses[offset].y).zw);
    let n1=unpackNormal(unpack4x8snorm(bladePoses[offset+1u].y).zw);
    normal=mix(n0,n1,t-key);
  }
  if((role==2u||role==6u)&&kind>=217u&&kind<=225u){
    let pointer=kind-217u;
    let driver=select(0u,u32(input.data.z),role==6u);
    let angle=view.grid[driver].needles[pointer/4u][pointer%4u];
    let xy=roll(input.position.xy-input.uv,angle)+input.uv;
    pose.position=vec3f(xy,input.position.z);
  }
  if(((role==2u||role==6u)&&(kind==37u||(kind>=100u&&kind<=102u)||kind==226u||kind==227u))||role==25u||(role==24u&&kind==102u)){
    let driver=select(0u,u32(input.data.z),role==6u);
    let movement=view.grid[driver].head;
    let selector=view.grid[driver].selector;
    if(kind==100u){
      let pivot=vec3f(input.uv.x,input.uv.y-.156,.014);
      let head=pose.position-pivot;
      let xz=roll(head.xz,movement.x);
      let yz=roll(vec2f(head.y,xz.y),movement.y);
      pose.position=pivot+vec3f(roll(vec2f(xz.x,yz.x),movement.z),yz.y);
      let facing=roll(normal.xz,movement.x);
      let tilt=roll(vec2f(normal.y,facing.y),movement.y);
      normal=vec3f(roll(vec2f(facing.x,tilt.x),movement.z),tilt.y);
    }else if(kind==102u){
      pose.position+=input.uv.x*vec3f(selector.x,0.,selector.y);
    }else{
      let cockpit=role==25u;
      let center=select(vec3f(input.uv.x,view.grid[driver].column.x,input.uv.y),vec3f(0.),cockpit);
      let rake=select(.267,0.,cockpit);
      let d=pose.position-center;
      let orig=vec3f(d.x,roll(d.yz,rake));
      let baseNormal=vec3f(normal.x,roll(normal.yz,rake));
      var outPos=orig;
      var outNormal=baseNormal;
      if(kind==37u){
        outPos=vec3f(roll(orig.xy,selector.w),orig.z);
        outNormal=vec3f(roll(baseNormal.xy,selector.w),baseNormal.z);
      }else{
        let part=select(select(0u,1u,kind==226u),2u,kind==227u);
        let joint=view.grid[driver].arms[select(0u,3u,orig.x>0.)+part];
        outPos=spinJoint(joint.rotation,orig)+joint.shift.xyz;
        outNormal=spinJoint(joint.rotation,baseNormal);
      }
      pose.position=center+vec3f(outPos.x,roll(outPos.yz,-rake));
      normal=vec3f(outNormal.x,roll(outNormal.yz,-rake));
    }
  }
  if((role==2u||role==6u)&&input.a.w>.5&&input.position.y<1.26&&kind!=124u&&kind!=107u
    &&kind!=37u&&(kind<100u||kind>102u)&&(kind<217u||kind>227u)){
    let trim=kind==150u||(kind>=214u&&kind<=216u)||kind==228u;
    let offset=i32(input.a.w)-1-i32(input.b.w)+select(0,i32(input.c.w),trim);
    let at=u32(i32(input.index)+offset);
    let panel=shaped[at];
    pose.position=bitcast<vec3f>(panel.xyz);
    normal=unpackNormal(unpack2x16snorm(panel.w));
  }else if((kind>=59u&&kind<=62u)||kind==137u){
    let open=.657*popup(input.data);
    if(role==2u||role==6u||role==35u){
      pose.position=vec3f(pose.position.x,roll(pose.position.yz-input.uv,open)+input.uv);
    }
    normal=vec3f(normal.x,roll(normal.yz,open));
  }
  var p:vec3f;
  if(bodyOnly||role==2u||role==3u||role==5u||role==6u||role==8u||role==35u||role==40u){
    p=vehiclePosition(pose);
  }else{p=sceneryPosition(pose);}
  if(!bodyOnly){
    if(input.data.x==38.){
      let plane=roll(normal.xz,.428*sin(view.eye.w*.081)+.17);
      normal=vec3f(plane.x,normal.y,plane.y);
    }
    if(input.data.x==61.){normal=floatTurn(normal,floatFrame(input));}
    if(input.data.x==58.){normal=vec3f(roll(normal.xy,view.eye.w*input.data.z+input.data.y),normal.z);}
    if(input.data.x==32.){normal=vec3f(roll(normal.xy,.017453293*view.eye.w),normal.z);}
    if(input.data.x==29.){normal=vec3f(roll(normal.xy,.376*view.eye.w+input.data.y),normal.z);}
  }
  let n=normalize(input.a.xyz*normal.x/max(.0001,dot(input.a.xyz,input.a.xyz))
    +input.b.xyz*normal.y/max(.0001,dot(input.b.xyz,input.b.xyz))
    +input.c.xyz*normal.z/max(.0001,dot(input.c.xyz,input.c.xyz)));
  let tint=select(input.color.rgb*input.tint.rgb,select(input.color.rgb,input.tint.rgb,kind==1u||kind==59u),input.data.x==2.||input.data.x==5.||input.data.x==6.);
  var flags=input.data;
  if(!bodyOnly){
    if(flags.x>=10.&&flags.x<=12.&&view.zone.z>.5){
      let beam=view.car.xyz+vec3f(0.,.76,0.)-view.eye.xyz;
      let pivot=input.d.xyz+vec3f(0.,.877,0.)-view.eye.xyz;
      let ratio=dot(pivot,beam)/max(.01,dot(beam,beam));
      if(ratio<.825&&length(pivot-ratio*beam)<1.09){flags.w=-9.;}
    }
    if(flags.x==1.&&abs(flags.w)>.5){
      let start=flags.z;
      flags.z=smoothstep(start-11.,start+2.,distance(view.car.xyz,input.d.xyz));
    }
  }
  var surfaceData=input.surface;
  if((kind==1u||kind==59u)&&(flags.x==2.||flags.x==6.||flags.x==5.)){
    surfaceData.g=input.tint.w;
  }
  return Fragment(view.vp*vec4f(p-view.eye.xyz,1.),p,n,tint,surfaceData,pose.uv,kind,flags,input.position);
}
fn vary(input:Vertex)->Fragment{return projectVertex(input,false);}
@vertex fn staticV(input:Vertex)->Fragment{
  let p=(mat4x4f(input.a,input.b,input.c,input.d)*vec4f(input.position,1.)).xyz;
  let normal=unpackNormal(input.normal);
  let n=normalize(input.a.xyz*normal.x/max(.0001,dot(input.a.xyz,input.a.xyz))
    +input.b.xyz*normal.y/max(.0001,dot(input.b.xyz,input.b.xyz))
    +input.c.xyz*normal.z/max(.0001,dot(input.c.xyz,input.c.xyz)));
  let kind=u32(round(input.color.a*255.));
  return Fragment(view.vp*vec4f(p-view.eye.xyz,1.),p,n,input.color.rgb*input.tint.rgb,input.surface,input.uv,kind,input.data,input.position);
}
@vertex fn bodyV(input:Vertex)->Fragment{return projectVertex(input,true);}
@vertex fn sceneV(input:Vertex)->Fragment{return vary(input);}
@vertex fn imageV(input:Vertex)->Fragment{
  var fragment=projectVertex(input,true);
  let reflectedCar=virtualImage(fragment.world,u32(input.data.z));
  fragment.clip=view.vp*vec4f(reflectedCar-view.eye.xyz,1.);
  return fragment;
}
// Keep the depth and color decisions bit-for-bit identical at branch
// transitions. The depth-only pipeline only needs the alpha channel.
fn treeTransition(p:Fragment){
  if(p.flags.x==1.&&abs(p.flags.w)>.5){
    let dither=fract(52.982*.9999*fract(dot(floor(p.clip.xy),vec2f(.06711056,.00583715))));
    if((p.flags.w>.5)==(p.flags.z>dither)){discard;}
  }
}
fn plantSample(p:Fragment)->vec3f{
  let index=plantIndex(p.kind);
  let side=p.uv.x>1.5&&p.kind>=44u;
  let layer=select(index,index+select(20,19,p.kind>=84u),side);
  return vec3f(p.uv-vec2f(select(0.,2.,side),0.),f32(layer));
}
fn foliage(p:Fragment)->vec3f{
  let uv=plantSample(p);
  let tex=textureSampleBias(plants,clampS,uv.xy,i32(uv.z),-1.33);
  let cutoff=clamp(.494-distance(p.world,view.eye.xyz)*.00196,.218,.495);
  if(tex.a<cutoff*select(1.,.63,p.kind==174u)){discard;}
  return tex.rgb;
}
@fragment fn branchDepthF(p:BranchDepth){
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
@fragment fn branchShadowF(p:BranchDepth){
  if(p.flags.x==1.&&abs(p.flags.w)>.5){
    let fade=p.flags.z;
    let grain=fract(52.982*.9999*fract(dot(floor(p.world.xz*21.),vec2f(.06711056,.00583715))));
    if((p.flags.w>.5)==(fade>grain)){discard;}
  }
  if(isPlant(p.kind)){
    let index=plantIndex(p.kind);
    let side=p.uv.x>1.5&&p.kind>=44u;
    let layer=select(index,index+select(20,19,p.kind>=84u),side);
    let alpha=textureSampleLevel(plants,clampS,p.uv-vec2f(select(0.,2.,side),0.),layer,1.9).a;
    if(alpha<.39){discard;}
  }
  if((p.kind==14u||p.kind==244u) && textureSampleLevel(signs,clampS,p.uv*vec2f(1.,.25),0.).a<.3){discard;}
}
@fragment fn coverF(p:Fragment)->Color{
  treeTransition(p);
  if(isPlant(p.kind)){_ = foliage(p);}
  // Let the regular shading pass handle badges and dash markings.
  if(p.kind==14u||p.kind==244u||p.kind==78u||p.kind==140u||p.kind==147u||p.kind==149u||p.kind==153u||(p.flags.x==2.&&p.flags.w>.5&&p.local.z> -p.flags.w)){discard;}
  return Color(vec4f(0.),vec4f(0.));
}
@fragment fn maskF()->Color{return Color(vec4f(0.),vec4f(0.));}
@fragment fn ghostF(p:Fragment)->Color{
  let n=normalize(p.normal);
  let v=normalize(view.eye.xyz-p.world);
  let facing=1.-abs(dot(n,v));
  let rim=facing*facing*facing;
  let pigment=dot(p.tint,vec3f(.28,.59,.13));
  let body=select(.16+.373*pigment,.68,p.kind==1u||p.kind==59u);
  let shine=body*(.729+.247*n.y)+rim*1.41;
  let cold=vec3f(.057,.967,1.45)*shine+rim*.53;
  let brake=select(0.,p.flags.w,p.kind==3u||p.kind==92u);
  let color=mix(cold,vec3f(1.6,.098,.024),brake);
  return Color(vec4f(color,p.flags.y*(.418+.327*rim)),vec4f(0.));
}
@vertex fn nearV(input:Vertex)->Fragment{
  var v=vary(input);
  v.clip=view.shadow*vec4f(v.world,1.);return v;
}
@vertex fn farV(input:Vertex)->Fragment{
  var v=vary(input);
  v.clip=view.farShadow*vec4f(v.world,1.);return v;
}
@vertex fn leftV(input:Vertex)->Fragment{
  var v=vary(input);v.clip=lensClip(v.world,0u);return v;
}
@vertex fn rightV(input:Vertex)->Fragment{
  var v=vary(input);v.clip=lensClip(v.world,1u);return v;
}
struct DepthOnly{
  @builtin(position) @invariant clip:vec4f,
}
@vertex fn bodyNearV(input:Vertex)->DepthOnly{
  return DepthOnly(view.shadow*vec4f(projectVertex(input,true).world,1.));
}
@vertex fn bodyFarV(input:Vertex)->DepthOnly{
  return DepthOnly(view.farShadow*vec4f(projectVertex(input,true).world,1.));
}
@vertex fn bodyLeftV(input:Vertex)->DepthOnly{
  return DepthOnly(lensClip(projectVertex(input,true).world,0u));
}
@vertex fn bodyRightV(input:Vertex)->DepthOnly{
  return DepthOnly(lensClip(projectVertex(input,true).world,1u));
}
@vertex fn solidNearV(input:Vertex)->DepthOnly{
  return DepthOnly(view.shadow*vec4f(vary(input).world,1.));
}
@vertex fn solidFarV(input:Vertex)->DepthOnly{
  return DepthOnly(view.farShadow*vec4f(vary(input).world,1.));
}
@vertex fn solidLeftV(input:Vertex)->DepthOnly{
  return DepthOnly(lensClip(vary(input).world,0u));
}
@vertex fn solidRightV(input:Vertex)->DepthOnly{
  return DepthOnly(lensClip(vary(input).world,1u));
}
@vertex fn bodyDepthV(input:Vertex)->DepthOnly{
  return DepthOnly(projectVertex(input,true).clip);
}
@vertex fn sceneDepthV(input:Vertex)->DepthOnly{
  return DepthOnly(vary(input).clip);
}
fn isPlant(k:u32)->bool{return (k>=8u && k<=10u)||k==23u||(k>=44u && k<=54u)||(k>=83u&&k<=86u)||k==141u||(k>=174u&&k<=176u);}
fn plantIndex(k:u32)->i32{
  if(k>=174u&&k<=176u){return 38+i32(k)-174;}
  if(k==141u){return 20;}
  if(k>=83u){return i32(k)-68;}
  if(k>=44u){return i32(k)-40;}
  return select(i32(k)-8,3,k==23u);
}
@fragment fn shadowF(p:Fragment){
  if(p.flags.x==1.&&abs(p.flags.w)>.5){
    let fade=p.flags.z;
    let grain=fract(52.982*.9999*fract(dot(floor(p.world.xz*21.),vec2f(.06711056,.00583715))));
    if((p.flags.w>.5)==(fade>grain)){discard;}
  }
  if(isPlant(p.kind)){
    let uv=plantSample(p);
    let alpha=textureSampleLevel(plants,clampS,uv.xy,i32(uv.z),1.9).a;
    if(alpha<.39){discard;}
  }
  if((p.kind==14u||p.kind==244u) && textureSampleLevel(signs,clampS,p.uv*vec2f(1.,.25),0.).a<.3){discard;}
}
fn nightView(d:vec3f,clear:f32)->vec3f{
  if(d.y<0.){return vec3f(0.);}
  let evening=smoothstep(.457,.962,view.options.x);
  let lunar=normalize(view.lunar.xyz);
  let axis=vec3f(0.,.59342,-.80489);
  let across=vec2f(d.x,d.y*.80489+d.z*.59342);
  let pole=dot(d,axis);
  // Stereographic chart about the celestial pole. Rotate the lookup in
  // the opposite direction to the sky. Integrate the point spread over
  // the projected pixel so that a long lens doesn't turn stars into discs.
  let equator=roll(across,-view.lunar.w);
  let field=equator*(83./(1.+pole));
  let cell=floor(field);
  let phase=hash(cell);
  let pt=fract(field)-mix(vec2f(.125),vec2f(.875),vec2f(hash(cell-7.),hash(cell+3.)));
  let r2=dot(pt,pt);
  let pixel2=dot(dpdx(field),dpdx(field))+dot(dpdy(field),dpdy(field));
  let width=clamp(pixel2*(.208+.094*phase),.000044,.009);
  let twinkle=.916+.084*sin(view.eye.w*2.34+phase*329.);
  let shine=exp(-r2/width)*pow(phase,7.)*(.67+1.32*smoothstep(.979,1.,phase));
  let tint=mix(vec3f(.589,.743,1.),vec3f(1.,.799,.586),hash(cell+7.0113));
  let night=evening*smoothstep(.049,.416,d.y);
  let belt=dot(vec3f(equator,pole),vec3f(.317,.824,.47));
  let dust=noise(equator*.07+.215);
  let filaments=noise(equator*.193+dust.gb*.014);
  let galaxy=exp(-belt*belt*17.)*smoothstep(.251,.777,dust.r*.59+filaments.g*.41);
  let band=vec3f(.008,.011,.016)*galaxy;
  var starlight=(tint*(shine*twinkle)+band)*night*clear;
  let mu=length(d-lunar);
  let veil=.091*exp(-mu*18.)+.047*exp(-mu*6.);
  var light=vec3f(.761,.85,1.)*veil*(.18+.82*clear);
  let radius=.01138;
  if(mu<radius+.0026){
    let tangent=normalize(cross(vec3f(0.,1.,0.),lunar));
    let v=vec2f(dot(d,tangent),dot(d,cross(lunar,tangent)))/radius;
    let rho=length(v);
    let depth=sqrt(sat(1.-rho*rho));
    let edge=clamp(fwidth(rho),.018,.15);
    let disc=1.-smoothstep(1.-edge,1.+edge,rho);
    let basalt=noise(v*.0191+.731);
    let stone=noise(v*.097+.195);
    let shore=v+(basalt.gb-.5)*.286+(stone.rg-.5)*.13;
    let basinA=min(length((shore-vec2f(-.289,.419))*vec2f(.89,1.1))-.372,
      length((shore-vec2f(-.592,.021))*vec2f(1.21,.811))-.328);
    let basinB=min(length(shore-vec2f(.326,.219))-.245,length(shore-vec2f(.639,-.124))-.182);
    let basinC=min(length(shore-vec2f(.019,-.259))-.097,length(shore-vec2f(.718,.319))-.111);
    let sea=1.-smoothstep(-.029,.039,min(min(basinA,basinB),basinC));
    let impact=shore-vec2f(-.18,-.66);
    let rays=pow(abs(sin(atan2(impact.y,impact.x)*9.)),9.)*exp(-length(impact)*4.37);
    let maria=1.-.648*sea+.313*basalt.r+.491*(stone.g-.5)+.435*rays;
    let gleam=clamp(depth-.32*v.x,.0,1.);
    let frost=vec3f(.871,.944,1.)*maria*(.246+.52*gleam);
    let ember=vec3f(1.,.466,.198)*maria*(.432+.678*gleam);
    starlight*=1.-disc;
    light+=mix(ember,frost,smoothstep(.03,.233,lunar.y))*clear*disc;
  }
  return (light+starlight)*evening*(1.-.843*view.weather.y);
}
fn sky(d:vec3f)->vec3f{
  let uv=vec2f(atan2(d.x,d.z)*.159155+.5,clamp(asin(sat(d.y))*.63661977,.003,.997));
  let dx=vec2f(.583,.194)/vec2f(textureDimensions(skyMap));
  let dy=vec2f(-.194,.583)/vec2f(textureDimensions(skyMap));
  let clouds=.25*(textureSampleLevel(skyMap,repeatS,uv-dx,0.)+textureSampleLevel(skyMap,repeatS,uv+dx,0.)
    +textureSampleLevel(skyMap,repeatS,uv-dy,0.)+textureSampleLevel(skyMap,repeatS,uv+dy,0.));
  let dotL=max(0.,dot(d,view.sun.xyz));
  let sun=view.sunlight.rgb*view.sun.w;
  var discDir=dotL;
  var discColor=sun*(1.-smoothstep(.313,.969,view.options.x));
  var cloudEdge=vec3f(0.);
  let farCloud=view.horizon.rgb*.83+view.ambient.rgb*.73+sun*.326;
  var base=scatter(d);
  if(view.solar.w>0.){
    // Shadow maps keep a minimum grazing angle. The solar disc itself
    // follows the unmodified ephemeris all the way below the horizon.
    let face=sat(dot(d,view.solar.xyz));
    discDir=sat(dot(d,normalize(mix(view.sun.xyz,view.solar.xyz,view.solar.w))));
    var transmitted=vec3f(0.);
    if(face>.929&&view.solar.y>-.05){
      transmitted=vec3f(textureLoad(skyMap,vec2i(0,0),3).a,
        textureLoad(skyMap,vec2i(1,0),3).a,textureLoad(skyMap,vec2i(2,0),3).a);
    }
    discColor=mix(discColor,4.81*transmitted*(1.-.967*view.weather.y),view.solar.w);
    let rim=exp(-sq((view.solar.y-.006)*21.1))*(1.-view.weather.y);
    cloudEdge=vec3f(1.293,.373,.083)*rim*pow(face,8.)*view.solar.w;
    let index=vec2f(uv.x,clamp(sqrt(uv.y),.008,.992));
    let atmospheric=textureSampleLevel(skyMap,repeatS,index,3.).rgb;
    let lightPollution=mix(view.horizon.xyz,view.zenith.xyz,pow(sat(d.y*2.29),.728));
    let twilight=1.-smoothstep(-.161,.152,view.solar.y);
    let solarSky=atmospheric+(.036+.284*twilight+.681*view.options.x)*lightPollution;
    base=mix(base,mix(solarSky,base,.78*view.weather.y),view.solar.w);
  }
  let skyBase=mix(base,farCloud,clouds.b*.491);
  let silver=pow(dotL,13.)*.273+pow(dotL,148.)*.581;
  let indirect=clouds.g*(view.ambient.rgb*.894+view.horizon.rgb*.321);
  let direct=clouds.r*sun*(.516+silver)+cloudEdge*(.183*clouds.g+.461*clouds.r+.742*clouds.b);
  let volume=skyBase*clouds.a+indirect+direct;
  let overcast=view.weather.y*.371;
  let clear=mix(skyBase,volume,smoothstep(.013,.218,d.y));
  let haze=mix(clear,view.horizon.rgb*.676,overcast);
  let discharge=view.skyState.y;
  let flashAxis=normalize(vec3f(sin(view.skyState.z),.286,cos(view.skyState.z)));
  let pulse=sat(dot(d,flashAxis));
  let flash=discharge*(.054+.344*pow(pulse,12.)+1.053*pow(pulse,73.))*(1.-.79*clouds.a);
  let fog=smoothstep(.0,.91,view.skyState.x)*(1.-smoothstep(.068,.661,d.y));
  let veil=mix(haze,view.horizon.rgb*vec3f(.81,.868,.884),fog);
  let disk=smoothstep(.999927,.999974,discDir);
  let halo=.387*pow(discDir,301.)+1.285*pow(discDir,2750.);
  let through=mix(.048+.952*clouds.a,.002+.998*clouds.a,view.solar.w);
  var color=veil+(disk*23.+halo)*discColor*through+vec3f(.624,.773,1.)*flash;
  if(view.options.x>.453){color+=nightView(d,clouds.a);}
  return color;
}
@group(0) @binding(8) var air:texture_3d<f32>;
fn airAt(c:vec3f,uv:vec2f,distanceM:f32)->vec3f{
  let high=vec3f(airSize());
  let dim=vec3f(textureDimensions(air));
  let depth=sat(log(1.+distanceM/airScale)/airRate);
  let xy=clamp(uv*high.xy,vec2f(.5),high.xy-.5);
  let q=vec3f(xy,.5+depth*(high.z-1.))/dim;
  let field=textureSampleLevel(air,clampS,q,0.);
  return c*field.a+field.rgb;
}
@fragment fn skyF(p:Screen)->Color{
  let d=ray(p.uv);
  var color=sky(d);
  if(view.skyState.y>.061){
    // Three levels of branching within a backlit rain curtain.
    let origin=vec2f(sin(view.skyState.z),cos(view.skyState.z));
    let lateral=dot(d.xz,vec2f(origin.y,-origin.x));
    let y=d.y;
    let seed=view.skyState.z;
    let coarse=noise(vec2f(seed,y*.117)).r-.5;
    let ragged=noise(vec2f(seed+.113,y*.689)).b-.5;
    let tip=noise(vec2f(seed+.411,y*3.67)).g-.5;
    let axis=lateral+.092*coarse+.021*ragged+.009*tip;
    let trunk=exp(-abs(axis)*726.)+.083*exp(-abs(axis)*128.);
    let fork=exp(-abs(axis+(y-.201)*.57+.024*tip)*979.)*(1.-smoothstep(.171,.206,y));
    let twig=exp(-abs(axis-(y-.117)*.693+.018*ragged)*1130.)*(1.-smoothstep(.09,.125,y));
    let band=smoothstep(.001,.057,y)*(1.-smoothstep(.216,.297,y))*smoothstep(.5,.82,dot(d.xz,origin));
    color+=vec3f(1.37,1.873,2.62)*(trunk*4.29+fork*.873+twig*.621)*band*view.skyState.y;
  }
  if(view.quality.x>.5&&view.lightClip.w<.5){
    color=airAt(color,p.uv,8130.);
  }
  return Color(vec4f(color,1.),vec4f(.5,.5,1.,0.));
}

fn sampleShadow(map:texture_depth_2d,clip:vec4f,size:f32,offset:f32)->f32{
  let q=toUV(clip);
  let depth=clip.z/clip.w-offset;
  if(depth>1. || depth<0. || min(min(q.x,q.y),min(1.-q.x,1.-q.y))<.001){return 1.;}
  let a=vec2f(.82,.31)*size;
  let b=vec2f(-.31,.82)*size;
  return .25*(textureSampleCompareLevel(map,compare,q+a,depth)+textureSampleCompareLevel(map,compare,q-a,depth)
   +textureSampleCompareLevel(map,compare,q+b,depth)+textureSampleCompareLevel(map,compare,q-b,depth));
}
fn visibility(p:vec3f,n:vec3f,leaf:bool)->f32{
  let bias=1.-sat(dot(n,view.sun.xyz));
  let q=vec4f(p+n*(.008+.024*bias),1.);
  let close=view.shadow*q;
  let edge=max(abs(close.x),abs(close.y));
  if(edge<.949){
    return sampleShadow(nearMap,close,view.quality.y,select(.00019+.00019*bias,.00051,leaf));
  }
  let far=view.farShadow*vec4f(p+.12*n,1.);
  let fade=smoothstep(.76,1.,max(abs(far.x),abs(far.y)));
  if(fade>=1.||far.z<=0.||far.z>=1.){return 1.;}
  let uv=toUV(far);
  let a=vec2f(.82,.31)*view.quality.z;
  let b=vec2f(-a.y,a.x);
  let depth=far.z-.00044-.00042*bias;
  let visibility=.25*(textureSampleCompareLevel(farMap,compare,uv+a,0,depth)+textureSampleCompareLevel(farMap,compare,uv-a,0,depth)
    +textureSampleCompareLevel(farMap,compare,uv+b,0,depth)+textureSampleCompareLevel(farMap,compare,uv-b,0,depth));
  return mix(visibility,1.,fade);
}
fn aerial(color:vec3f,dir:vec3f,dist:f32,p:vec3f,uv:vec2f,mainView:bool)->vec3f{
  let valley=exp(-max(0.,p.y-54.)*.0031);
  let density=view.weather.z*(.182+.818*valley);
  let airPatch=textureSampleLevel(noiseTex,repeatS,p.xz*.000387+view.eye.w*.00029,2.).g;
  let lowMist=(.71+airPatch*.675)*(.91+.103*dir.y);
  let thick=exp(-max(0.,dist-7.)*density*(.000482+.000634*(1.-smoothstep(115.,1106.,dist)))*lowMist);
  let airborne=mix(view.horizon.xyz*vec3f(.371,.452,.562),view.zenith.xyz*vec3f(1.86,1.37,1.109),sat(.083+dir.y*1.65));
  let haze=airborne+view.sunlight.rgb*view.sun.w*pow(sat(dot(view.sun.xyz,dir)),8.)*.031;
  var distant=mix(haze,color,thick);
  if(mainView&&view.quality.x>.5&&view.lightClip.w<.5){
    distant=airAt(distant,uv,dist);
  }else if(view.skyState.x>.002){
    // The integrated density of exponential height fog along the view ray.
    let slope=(p.y-view.eye.y)*.008;
    let column=exp(-view.eye.y*.008)*(1.-exp(clamp(-slope,-12.,12.)))/select(slope,.001,abs(slope)<.001);
    let average=select(clamp(column,.018,1.3),exp(-view.eye.y*.008),abs(slope)<.001);
    let height=length(p.xz-view.eye.xz);
    let coord=mix(view.eye.xyz,p,.493)*vec3f(.000289,.00061,.000283)+view.eye.w*vec3f(.000627,.000028,.000196);
    let turbulence=textureSampleLevel(atlas3D,repeatS,coord,0.).rg;
    let wave=mix(.571+dot(turbulence,vec2f(.595,.317)),1.,smoothstep(578.,2111.,dist));
    let bank=1.-exp(-view.skyState.x*max(0.,height-5.)*.00947*average*wave);
    let solar=pow(sat(dot(view.sun.xyz,dir)),15.);
    let illumination=view.ambient.rgb*1.417+view.sunlight.rgb*view.sun.w*(.056+solar*.215);
    distant=mix(distant,illumination+view.horizon.rgb*.229,bank);
  }
  return distant+view.skyState.y*vec3f(.156,.19,.268)*(1.-thick);
}
fn fresnel(f0:vec3f,cosine:f32)->vec3f{return f0+(1.-f0)*pow5(1.-sat(cosine));}
fn highlight(n:vec3f,V:vec3f,L:vec3f,r:f32,f:vec3f)->vec3f{
  let halfway=normalize(L+V);
  let noH=sat(dot(n,halfway));
  let noV=sat(dot(n,V))+.002;
  let noL=sat(dot(n,L));
  let a=sq(max(.062,r));let a2=a*a;
  let D=a2/(pi*sq(noH*noH*(a2-1.)+1.)+.000001);
  let k=sq(r+1.)*.125;
  let vis=.25/((noV*(1.-k)+k)*(noL*(1.-k)+k));
  return min(vec3f(7.),D*vis*noL*fresnel(f,dot(halfway,V)));
}
fn lampField(p:vec3f,N:vec3f,eye:vec3f,mirror:f32,bounce:f32)->vec3f{
  var total=vec3f(0.);
  let zone=zoneLights(p,false);
  var mask=movingAt(p);
  let count=zone.y+countOneBits(mask);
  for(var i=0u;i<count;i++){
    var light:Light;
    var index=0u;
    if(i<zone.y){
      light=lamps[grid.indices[zone.x+i]];
    }else{
      index=countTrailingZeros(mask);mask&=mask-1u;
      light=view.lights[index];
    }
    let v=light.point.xyz-p;
    let d=dot(v,v);
    if(d*light.point.w>=1.){continue;}
    let vn=dot(v,N);
    if(mirror==0.&&bounce==0.&&vn<=0.){continue;}
    var attenuation=sq(sat(1.-d*light.point.w));
    if(i>=zone.y){attenuation*=beamWeight(v,index);}
    else if(light.color.w>1.5){attenuation*=downlight(v,d);}
    if(attenuation<=0.){continue;}
    let invD=inverseSqrt(d+.0001);
    let dir=v*invD;
    var term=sat(vn*invD);
    if(mirror>0.){term+=mirror*pow(sat(dot(normalize(dir+eye),N)),58.)*3.;}
    if(bounce>0.){term+=bounce*sat(dir.y);}
    total+=light.color.rgb*(attenuation/(d+.67))*term;
  }
  return total;
}
fn bulbs(p:vec3f,N:vec3f,eye:vec3f,mirror:f32)->vec3f{
  return lampField(p,N,eye,mirror,0.);
}
// Treat a lamp as a small sphere. Evaluate the closest point to the
// reflected ray for the glossy lobe, and the center for the diffuse lobe.
fn carLights(pt:vec3f,n:vec3f,V:vec3f,base:vec3f,f0:vec3f,rough:f32)->vec3f{
  var lightSum=vec3f(0.);
  let glossy=reflect(-V,n);
  let zone=zoneLights(pt,true);
  var mask=movingAt(pt);
  let count=zone.y+countOneBits(mask);
  for(var i=0u;i<count;i++){
    var light:Light;
    var index=0u;
    if(i<zone.y){
      light=lamps[grid.indices[zone.x+i]];
    }else{
      index=countTrailingZeros(mask);mask&=mask-1u;
      light=view.lights[index];
    }
    let offset=light.point.xyz-pt;
    let ndo=dot(n,offset);
    if(ndo<=0.){continue;}
    let d=dot(offset,offset);
    var attenuation=sq(sat(1.-d*light.point.w*select(1.,.14,light.color.w>.5)));
    if(attenuation<=select(.002,.0017,light.color.w>1.5)){continue;}
    if(i>=zone.y){attenuation*=beamWeight(offset,index);}
    else if(light.color.w>1.5){attenuation*=downlight(offset,d);}
    if(attenuation>.002){
      let inv=inverseSqrt(d+.023);
      let delta=glossy*dot(glossy,offset)-offset;
      let radius=select(.208,.492,light.color.w>.5);
      let closest=offset+delta*min(1.,radius*inverseSqrt(.001+dot(delta,delta)));
      let effective=sqrt(rough*rough+.544*radius*inv);
      let spec=highlight(n,V,normalize(closest),effective,f0);
      let falloff=attenuation/(d+.637);
      let diffuse=base*(.366*sat(ndo*inv));
      lightSum+=light.color.rgb*falloff*(diffuse+spec*1.338);
    }
  }
  return lightSum;
}
// Millimetres of rain held in the same two height samples used by
// filmAt in pavement.ts. Mip filtering smooths out distant wheel tracks.
// Alignment of older brake and drift marks with the bend, independent
// of the current car's live wheel tracks. The shoulder of each tyre lays
// down more rubber than the longitudinal channels in its tread.
fn rubberLine(x:f32,section:f32,blur:f32)->f32{
  let d=abs(x);
  let width=max(.012,blur*.61);
  let stroke=1.-smoothstep(section-width,section+width,d);
  let edge=smoothstep(section*.461,section*.913,d);
  let slots=(1.-smoothstep(.002,.013,abs(d-section*.414)))*(1.-smoothstep(.013,.053,blur));
  return stroke*(.769+.231*edge-.43*slots);
}
fn brakingMarks(uv:vec2f,bend:f32,age:f32,grain:f32)->f32{
  let s=uv.y;
  let lateral=uv.x;
  let blur=fwidth(lateral);
  let steering=sin(s*.092+.52)+.483*sin(s*.211+.762)+.364*sin(s*.0524);
  let curve=bend*1.945;
  let strength=smoothstep(.153,.561,abs(bend));
  let a=lateral+1.489-curve+.521*steering;
  let b=lateral-.112-curve*.58-.391*steering-.267*sin(s*.155+1.);
  let c=lateral-2.126-curve*.814+.644*sin(s*.138+.723);
  let pairA=abs(a)-.745;
  let pairB=abs(b)-.811;
  let pairC=abs(c)-.778;
  let first=rubberLine(pairA,.104,blur)+.294*rubberLine(pairA+.119,.128,blur);
  let second=rubberLine(pairB,.123,blur)+.491*rubberLine(pairB-.216,.113,blur);
  let third=rubberLine(pairC,.097,blur);
  let smear=1.-smoothstep(.074,.587,abs(pairA));
  let fadeA=smoothstep(-.93,.283,sin(.06*s)+.71*sin(.233*s+.397));
  let fadeB=smoothstep(-.34,.47,sin(.126*s+1.384));
  let fadeC=smoothstep(-.548,.287,cos(.167*s+.485));
  let tone=clamp(.226+.871*grain+.748*age,.48,1.47);
  return min(.423,(.201*first*fadeA+.157*second*fadeB+.132*third*fadeC+.063*smear)*strength*tone);
}
fn roadDepth(wear:f32,depression:f32,lateral:f32,rain:f32,n:vec3f)->f32{
  let slope=length(n.xz)/max(.1,abs(n.y));
  let retention=1.-.824*smoothstep(.012,.099,slope);
  let d=abs(lateral);
  let path=1.-smoothstep(.01,.624,min(abs(d-1.54),abs(d-3.19)));
  let dipLevel=.758*wear+.242*depression+.027*path;
  let basin=smoothstep(.536,.768,dipLevel);
  return .093*rain+rain*rain*(.165+.14*wear+3.15*basin*basin*retention*rain);
}
fn projectedLight(p:vec3f,n:vec3f,i:u32)->f32{
  let delta=view.beams[i].origin.xyz-p;
  let q=lensClip(p,i);
  let intensity=candlePower(q);
  if(intensity<.0001){return 0.;}
  let incidence=max(.0,dot(n,normalize(delta)));
  let offset=(.003+q.w*.00067)*(1.-incidence);
  let shadow=lampVisibility(farMap,compare,lensClip(p+offset*n,i),i,true);
  return intensity*shadow*(.796+.487*incidence);
}
fn headlights(p:vec3f,n:vec3f,inside:f32)->vec3f{
  let dir=vec3f(sin(view.car.w),0.,-cos(view.car.w));
  let aside=vec3f(-dir.z,0.,dir.x);
  let beam=p-view.car.xyz-vec3f(0.,.65,0.);
  let x=abs(dot(beam,aside));
  let forward=dot(beam,dir);
  let dark=max(inside,max(view.options.x,view.weather.y*.65+view.weather.w*.25));
  if(forward>0.){
    if(view.lampState.w<.001||forward>105.){return vec3f(0.);}
    let intensity=projectedLight(p,n,0u)+projectedLight(p,n,1u);
    return view.lensColor.rgb*(intensity*max(.247,dark)*view.lampState.w);
  }
  if(forward< -13.||x>7.){return vec3f(0.);}
  let tail=vec3f(1.,.021,.0032)*(.4*view.zone.w+view.drive.y*2.56)*(.42+dark)
    *smoothstep(1.72,2.26,-forward)*exp(-sq(x-.58)*1.47)*exp(-sq(forward+2.6)*.319);
  let reverse=vec3f(1.,.953,.886)*view.skyState.w*max(.216,dark)*smoothstep(1.823,2.39,-forward)
    *exp(-sq(max(0.,x-.57))*.635)*exp(-sq(forward+2.87)*.212);
  return tail+reverse;
}
fn lights(p:vec3f,n:vec3f,V:vec3f,mirror:f32,inside:f32)->vec3f{
  if(view.lightClip.w>.5){return bulbs(p,n,V,mirror)*.672;}
  let dark=max(inside,max(view.options.x,view.weather.y*.65+view.weather.w*.25));
  return headlights(p,n,inside)+bulbs(p,n,V,mirror)*dark;
}
fn contactPatch(pt:vec3f,slot:u32)->f32{
  let car=view.grid[slot].pose;
  let rel=pt-car.xyz;
  if(any(abs(rel.xz)>vec2f(3.91))){return 0.;}
  let dim=view.grid[slot].footprint;
  let local=roll(rel.xz,-car.w);
  let q=vec2f(local.x,local.y+view.grid[slot].glass.z);
  let body=abs(q)/dim.xy;
  let contact=exp(-pow(body.x*.758,4.)-pow(body.y*.896,6.));
  let core=exp(-pow(body.x*1.066,6.)-pow(body.y*1.062,8.));
  let delta=abs(q)-dim.wz;
  let tyre=exp(-sq(delta.x*5.78)-sq(delta.y*3.01));
  let rubber=exp(-pow(abs(delta.x)*7.523,4.)-sq(delta.y*5.486));
  let height=abs(rel.y+local.y*view.grid[slot].glass.w);
  return sat(.578*contact+.358*core+.372*tyre+.277*rubber)*exp(-max(0.,height-.168)*3.);
}
// Capture depth is stored alongside radiance. Reproject rays originating on
// the bodywork into the local cubemap using the first visible surface. A
// second step improves the match near lamp posts and building corners.
fn probeFace(r:vec3f)->u32{
  let a=abs(r);
  if(a.x>=max(a.y,a.z)){return select(1u,0u,r.x>0.);}
  if(a.y>=a.z){return select(3u,2u,r.y>0.);}
  return select(5u,4u,r.z>0.);
}
fn radialHit(ray:vec3f,offset:vec3f,depth:f32)->vec3f{
  let along=dot(ray,offset);
  let foot=offset-ray*along;
  let t=sqrt(max(.016,depth*depth-dot(foot,foot)));
  return normalize(ray*max(max(t,along+.157),.586*depth)+foot);
}
fn reflectionSample(ray:vec3f,mip:f32,opposite:bool)->vec4f{
  if(opposite){return textureSampleLevel(companion,clampS,ray,mip);}
  return textureSampleLevel(env,clampS,ray,mip);
}
fn captureOrigin(ray:vec3f,opposite:bool)->vec3f{
  let index=probeFace(ray);
  if(opposite){return view.secondary[index].xyz;}
  return view.captures[index].xyz;
}
fn parallax(ray:vec3f,p:vec3f,opposite:bool)->vec3f{
  // A cube texel stores radial distance to the first visible surface.
  // Reconstruct the reflected ray from the body panel to that surface.
  // Face origins account for motion while other faces were being drawn.
  let offset=p-captureOrigin(ray,opposite);
  let d=max(1.08,reflectionSample(ray,0.,opposite).a);
  let first=radialHit(ray,offset,d);
  let delta=p-captureOrigin(first,opposite);
  let hit=max(1.08,reflectionSample(first,0.,opposite).a);
  let second=radialHit(ray,delta,hit);
  let confidence=1.-smoothstep(.079,.47,abs(d-hit)/(d+hit));
  return mix(first,second,.897*confidence);
}
// Each diode on the roadside panel belongs to one of seven segments.
// Select the nearest segment before testing its mask to keep corners crisp.
fn timerDigits(uv:vec2f,value:f32,pixels:f32)->f32{
  let masks=array<u32,10>(63,6,91,79,102,109,125,7,127,111);
  let x=(uv.x-.5)*4.32+2.;
  let pos=u32(clamp(floor(x),0.,3.));
  let num=u32(min(value,9999.))/array<u32,4>(1000,100,10,1)[pos];
  if((num==0u&&pos!=3u)||x<0.||x>=4.){return 0.;}
  let q=vec2f(fract(x)-.5,(uv.y-.5)*2.38);
  let center=abs(q.y);
  let a=min(center,abs(center-.842));
  let b=abs(abs(q.x)-.342);
  let vertical=select(select(5u,1u,q.x>0.),select(4u,2u,q.x>0.),q.y>0.);
  let horizontal=select(6u,select(0u,3u,q.y>0.),center>.421);
  let vert=b<a;
  let bit=select(horizontal,vertical,vert);
  let lit=(masks[num%10u]&(1u<<bit))!=0u;
  let d=select(max(a,abs(q.x)-.287),max(b,abs(center-.421)-.366),vert);
  let line=1.-smoothstep(.046-pixels,.082+pixels,d);
  return line*select(.016,1.,lit);
}
// Opaque passes specialize away unrelated materials. Probes and alpha
// passes keep all material families because they span the entire scene.
override family:u32=3u;
override reflectedView:bool=false;
override opaqueOnly:bool=false;
// The first UV stores the full stroke. The second is distance below
// the upper edge, zero on the gasket and negative down the door.
fn lifted(p:Fragment)->bool{
  return p.kind==2u&&p.flags.x==2.&&p.uv.x< -1.8&&view.grid[0].column.y>0.;
}
fn surface(p:Fragment,probe:bool)->Color{
  let built=family==0u||family==3u;
  let terrain=built||family==4u;
  let exterior=family==1u||family==3u;
  let interior=family==2u||family==3u;
  let roadOnly=family==6u;
  let urbanOnly=family==7u;
  let k=p.kind;
  let pt=p.world;
  if(!opaqueOnly&&built){
    if(k==112u){
      let uv=p.uv*2.-1.;
      if(dot(uv,uv)>1.){discard;}
      let light=cos(vec3f(.1,1.51,3.96)+view.eye.w*.821+p.flags.y);
      let tint=mix(vec3f(.821,.91,.956),.680+.304*light,view.options.x);
      let white=mix(tint,vec3f(1.),.671*pow5(sat(uv.x)));
      let glow=(.477+.917*p.local.z)*(.524+view.options.x*.438);
      return Color(vec4f(white*glow,1.),vec4f(0.));
    }
    if(k==90u){
      let light=sparkLight(p.local,p.flags.y,p.uv,p.tint);
      if(max(light.x,max(light.y,light.z))<.057){discard;}
      return Color(vec4f(light,1.),vec4f(.5,.5,1.,1.));
    }
    if(k==96u){
      let point=p.uv*2.-1.;
      let radial=dot(point,point);
      if(radial>.9){discard;}
      let tint=vec3f(.721,.851,1.)*select(1.,.4,view.options.x>.5)*(.441+.937*(1.-radial));
      return Color(vec4f(tint,1.),vec4f(.5,.5,1.,1.));
    }
  }
  if(interior){
    if(k==117u){
      let x=clamp(p.uv.x*7.,.001,6.999);
      let place=6.-floor(x);
      let ticks=p.flags.y;
      let value=ticks/pow(10.,place);
      // The small drum counts tenths of a kilometre. Higher rolls only
      // engage on the last part of the preceding drum's revolution.
      let roll=sat(1.-(1.-fract(value))*pow(10.,place)*3.5);
      let height=p.uv.y+roll;
      let digit=(floor(value)+floor(height))%10.;
      let center=vec2f(fract(x),fract(height));
      let uv=(vec2f(digit%5.,floor(digit/5.))+.02+.96*center)/vec2f(5.,2.);
      let ink=textureSampleLevel(signs,clampS,(vec2f(4.,63.)+uv)/vec2f(8.,64.),.93).r;
      let seat=smoothstep(.0,.082,min(center.x,1.-center.x));
      let line=select(ink,1.-ink,place<.5);
      let shade=1.-.86*sq(2.*p.uv.y-1.);
      let lit=(.058+line*.876)*seat*shade;
      return Color(vec4f(lit*vec3f(.942,.878,.721),1.),vec4f(.5,.5,1.,1.));
    }
    if(k==118u){
      let id=u32(p.uv.x*.5);
      let local=vec2f(p.uv.x-2.*f32(id),p.uv.y);
      let uv=(vec2f(f32(id%4u),f32(id/4u))+.015+local*.97)/vec2f(4.,2.);
      let alpha=textureSampleLevel(signs,clampS,(vec2f(5.,63.)+uv)/vec2f(8.,64.),.958).r;
      let live=select((u32(p.flags.z)&(1u<<id))>0u,view.zone.w>.6,id==4u);
      let output=.007+p.tint*select(.019,.093+2.63*alpha,live);
      return Color(vec4f(output,1.),vec4f(.5,.5,1.,1.));
    }
    if(k==71u){
      let wing=p.uv.x>1.5;
      let right=p.uv.x>3.5;
      let lower=vec2f(select(0.,256.,right),140.);
      let corner=select(vec2f(0.),lower,wing);
      let size=select(vec2f(512.,140.),vec2f(256.,128.),wing);
      let scale=vec2f(textureDimensions(mirrorGlass));
      let center=vec2f(p.uv.x-select(0.,select(2.,4.,right),wing),p.uv.y)-.5;
      // A convex wing compresses the view towards the outer corners.
      let delta=center*vec2f(1.,.52);
      let bend=select(1.,.943+.197*dot(delta,delta),wing);
      let coord=(corner+clamp((.5+center*bend)*size,vec2f(.56),size-.56))/scale;
      let mirrorScene=textureSampleLevel(mirrorGlass,clampS,coord,0.).rgb;
      let tint=select(vec3f(.777,.827,.851),vec3f(.654,.773,.817),wing);
      let edge=smoothstep(.423,.503,max(abs(center.x),abs(center.y)));
      return Color(vec4f((mirrorScene*tint+.004)*(1.-.26*edge),1.),vec4f(.5,.5,1.,1.));
    }
  }
  if(!opaqueOnly&&terrain){treeTransition(p);}
  if(!opaqueOnly&&exterior&&!probe&&p.flags.x==2.&&p.flags.w>.5&&(p.local.z> -p.flags.w||p.kind==2u)){discard;}
  let sidePane=!opaqueOnly&&exterior&&lifted(p);
  if(!opaqueOnly&&sidePane&&-p.uv.y<view.grid[0].column.y){discard;}
  var v=view.eye.xyz-pt;
  if(reflectedView){v=virtualImage(view.eye.xyz,u32(p.flags.z))-pt;}
  let dist=length(v);
  let V=v/dist;
  let cabin=family==2u||(interior&&(p.flags.x==24.||p.flags.x==25.||p.flags.x==26.));
  let opponent=exterior&&(p.flags.x==6.||p.flags.x==8.);
  let otherCar=opponent||(exterior&&(p.flags.x==5.||p.flags.x==40.));
  let hero=exterior&&(p.flags.x==2.||p.flags.x==3.);
  if(!opaqueOnly&&!probe&&view.zone.z>.5&&!hero&&!otherCar){
    // Near branches, wires and lanterns should not occupy the photographer's lens.
    let subject=view.car.xyz+vec3f(0.,.76,0.);
    let axis=subject-view.eye.xyz;
    let f=sat(dot(pt-view.eye.xyz,axis)/dot(axis,axis));
    if(p.flags.x>=10.&&p.flags.x<=12.){
      if(p.flags.w< -8.){discard;}
    }else{
      // Preserve the ascending road under the lens. The old horizontal
      // cutoff could cut straight through a hairpin when looking downhill.
      let floor=k==6u||k==7u||k==11u||k==12u||(k>=26u&&k<=32u)||k==38u||k==43u||k==68u||k==95u||k==108u||k==197u;
      let rayHeight=mix(view.eye.y,subject.y,f);
      if(!floor&&f<.728&&pt.y>rayHeight-.168){discard;}
    }
  }
  var n=normalize(p.normal);
  var base=p.tint;
  if(built&&p.flags.x==33.&&k==89u){base*=vec3f(.561)+.419*cos(vec3f(p.flags.y*5.)+vec3f(.25,2.345,4.556));}
  var rough=p.surface.r;
  var deposited=0.;
  let blossomDensity=select(.0,p.surface.g,k==6u);
  var metal=select(p.surface.g,0.,k==6u);
  var occlusion=p.surface.b;
  let insideCar=exterior&&(k==37u||(k>=100u&&k<=102u)||k==150u||(k>=214u&&k<=228u));
  let windowLight=p.surface.a;
  var radiance=select(p.surface.a*5.1,0.,insideCar);
  var transmitted=vec3f(0.);
  let cover=shelter(pt);
  let film=view.weather.x*(1.-cover.y);
  let dark=max(view.options.x,cover.x);
  let leaf=!opaqueOnly&&terrain&&isPlant(k);
  let stencil=!opaqueOnly&&family!=4u&&((k==14u&&n.y>.936&&p.uv.y>.499&&p.uv.y<.563&&p.uv.x<.25)||k==140u||k==147u||k==149u);
  let deck=(built||roadOnly)&&(k==205u||k==206u);
  let road=(built||roadOnly)&&(k==6u || k==29u || k==68u || stencil);
  let water=built&&k==12u;
  let mirror=k==180u || k==2u || k==110u || k==16u || k==33u || k==63u || k==137u;
  let paint=exterior&&(k==1u||k==59u);
  let t=view.eye.w;
  let worldUV=pt.xz+pt.y*vec2f(.13,.213);
  let uv=select(pt.xy,pt.zy,abs(n.x)>abs(n.z));
  let planar=select(uv,pt.xz,abs(n.y)>.62);
  let mapUV=(pt.xz+vec2f(3584.,2864.))/(vec2f(textureDimensions(occlusionMap))*2.);
  let margin=min(mapUV,1.-mapUV);
  let strength=smoothstep(.001,.011,min(margin.x,margin.y));
  let site=textureSampleLevel(occlusionMap,clampS,mapUV,0,0.)*strength;
  let shelterMap=mix(vec4f(.5,.5,0.,0.),textureSampleLevel(occlusionMap,clampS,mapUV,1,0.),strength);
  var wet=0.;
  var traces=vec4f(0.);
  if(terrain){
    if(leaf){
      let tex=foliage(p);
      let shade=textureSample(noiseTex,repeatS,pt.xz*.056+pt.y*.039).g;
      let farTree=(k>=44u&&k<=54u)||(k>=84u&&k<=86u);
      let falloff=.557+.749*shade;
      let blade=select(.265+1.377*tex.rgb,.057+1.016*tex.rgb,k==83u||k==174u);
      // The profile bake contains self-shadow. Compensate for the second
      // layer of shade from the live shadow map at the same world point.
      let pale=k>=84u&&k<=86u;
      let needles=k<48u||k==53u||k==54u;
      let maple=select(1.496,1.637,k==48u||k==51u);
      let conifer=select(1.849,1.637,k>=53u);
      let bounce=select(select(maple,conifer,needles),1.244,pale);
      base*=falloff*select(blade,tex.rgb*bounce,farTree);
      let luminosity=dot(base,vec3f(.299,.587,.114));
      base=mix(vec3f(luminosity),base,select(.779,.915,k>=83u));
      let v=textureSampleLevel(noiseTex,repeatS,pt.xz*.069+pt.y*.093,0.).rgb;
      let canopyN=normalize(n*select(.419,.367,farTree)+vec3f(0.,.469,0.)+(v-.5)*.585);
      if((k==8u||k==9u||k==141u)&&dist<89.){
        // Carry the projected midrib normals around each curved shoot.
        // V points toward its stem. Reconstruct that basis after the wind
        // has bent the shoot, so the highlights follow it.
        let layer=select(i32(k)+13,23,k==141u);
        let veins=textureSampleBias(plants,clampS,p.uv,layer,-.632).rgb;
        let dx=dpdx(pt);let dy=dpdy(pt);
        let du=dpdx(p.uv);let dv=dpdy(p.uv);
        let h=select(-1.,1.,du.x*dv.y>dv.x*du.y);
        let tangent=dx*dv.y-dy*du.y;
        let bitangent=dy*du.x-dx*dv.x;
        let scale=inverseSqrt(max(vec2f(1.e-20),vec2f(dot(tangent,tangent),dot(bitangent,bitangent))));
        let slopes=(veins.xy*2.-1.)*scale*h;
        let folded=normalize(tangent*slopes.x+bitangent*slopes.y+.804*n+vec3f(0.,.127,0.));
        let nearby=1.-smoothstep(4.,84.,dist);
        n=normalize(mix(canopyN,folded,nearby*.591));
        occlusion*=mix(1.,.678+.561*veins.z,nearby);
        base*=mix(vec3f(.931,.971,.95),vec3f(1.034,1.043,.87),veins.z);
      }else{n=canopyN;}
      if(k==10u||k==23u||k==175u||k==176u){
        occlusion*=.33+.62*smoothstep(-.067,.781,p.local.y);
        base*=.912;
      }
      if(farTree){occlusion*=.637+.427*smoothstep(.33,7.88,p.local.y);}
      rough=.82-film*.22;
      occlusion*=select(.591+.41*tex.r,.958,farTree);
    }
    if(k==125u||k==126u){
      base=summerCoat(base,p.local,k,p.flags.y,p.uv.x,dist);
      occlusion*=.72+.28*smoothstep(.057,.817,p.local.y);
    }
    if(k>=103u&&k<=105u){
      let fine=k==103u;
      let vein=pow(max(0.,1.-abs(p.uv.y*2.-1.)),23.);
      let stem=smoothstep(.009,select(.634,.249,fine),p.local.y);
      let midrib=textureSample(noiseTex,repeatS,pt.xz*.096).g;
      n=normalize(vec3f(n.x*.413,.589+abs(n.y)*.657,n.z*.413));
      if(k!=105u){
        base*=mix(vec3f(.582,.48,.361),vec3f(1.074,1.058,1.07),stem)*(.821+.311*midrib);
        base+=vec3f(.093,.082,.027)*vein*stem;
        occlusion*=.706+.28*stem;
      }
      rough=.782-.284*film;
    }
  }
  if(built){
    if(k==72u){
      let grain=textureSampleLevel(noiseTex,repeatS,pt.xz*.342,0.);
      let tips=sat(p.local.y*1.3);
      n=normalize(vec3f(n.x*.48,.75+abs(n.y)*.43,n.z*.48));
      base*=.72+.143*tips+grain.g*.181;
      occlusion*=.38+.59*tips;
      radiance=.043*tips;
      rough=.956;
    }
    if(p.flags.x>=10.&&p.flags.x<=12.){
      let rest=p.local.xy+p.local.z*vec2f(.361,.216);
      let grain=textureSample(noiseTex,repeatS,rest*4.38).rgb;
      let weave=textureSample(noiseTex,repeatS,rest*18.721).b;
      base*=.873+.153*grain.b+.109*weave;
      if(k==128u){
        let q=p.local-vec3f(0.,1.595,0.);
        let cheek=exp(-sq((abs(q.x)-.039)*47.)-sq((q.y+.024)*63.));
        let eye=exp(-sq((abs(q.x)-.032)*48.)-sq(q.y*97.));
        let chin=1.-smoothstep(-.13,-.087,q.y);
        let under=exp(-sq(q.x*46.)-sq((q.y+.046)*187.));
        let nose=exp(-sq(q.x*54.)-sq((q.y+.033)*63.));
        let pore=textureSample(noiseTex,repeatS,p.local.xy*2.215+q.z*.861);
        let freckle=smoothstep(.752,.913,pore.r)*smoothstep(.37,.739,grain.b);
        let flush=.77+.23*sin(p.flags.y*71.);
        base*=1.+vec3f(.043,-.036,-.026)*(cheek+nose*.741)*flush;
        base*=1.-vec3f(.146,.189,.221)*freckle*cheek;
        base*=1.+vec3f(.044,.024,.033)*(pore.g-.5);
        occlusion=(.22+.78*occlusion)*(.991-.049*eye-.091*under-.196*chin);
        n=normalize(n+(grain-.5)*.046+(pore.rgb-.5)*.051);
        rough-=.028*cheek+.057*nose;
      }
      if(k==129u){
        let hairline=p.local.xz*vec2f(5.381,8.879)+p.local.y*vec2f(.519,.118);
        let flecks=textureSample(noiseTex,repeatS,hairline).r;
        base*=.812+.396*flecks;
        rough=.446+.124*grain.b;
        n=normalize(n+vec3f(.114,0.,.071)*(flecks-.5));
      }
      if(k==231u){
        // Filter the bundles and the fine fibres separately. The lateral
        // coordinate follows each curl down to the edge of the silhouette.
        let u=p.uv.y;
        let span=fwidth(u);
        let root=1.-smoothstep(1.628,1.734,p.local.y);
        let grainUV=vec2f(u*.613,p.local.y*.021+p.local.z*.019);
        let shade=textureSample(noiseTex,repeatS,grainUV).r-.5;
        let strands=sin(u*71.5+3.6*sin(u*11.4)+grain.b*.812);
        let g=.14*strands*(1.-smoothstep(.011,.076,span))+.31*shade*(1.-smoothstep(.041,.317,span));
        base*=(1.+g)*mix(.947,1.093,root);
        rough=.587-.04*g;
      }
      if(k==133u||k==134u){
        // Millimetres in the plane of the cornea, after eye rotation.
        let h=p.uv;
        let r=length(h);
        let theta=atan2(h.y,h.x+.00001);
        let lit=1.-.347*dark;
        let lid=smoothstep(.05,4.72,(p.local.y-1.595)*1000.);
        let c=.35+.58*fract(p.flags.y*2.81);
        let limbus=smoothstep(4.54,5.87,r);
        let spoke=sin(27.*theta+.17*r)*sin(theta*31.-r*.336);
        let radial=.92+.17*spoke+.082*sin(r*5.+spoke);
        let color=vec3f(.29+.153*c,.19+.095*c,.127+.081*c)*radial;
        let darkRing=mix(color,vec3f(.079,.043,.031),limbus);
        let iris=mix(vec3f(.041,.025,.024),darkRing,smoothstep(2.1,2.76,r*lit));
        let feather=clamp(fwidth(r)*.56,.138,.917);
        let rim=vec3f(.768,.716,.661)*(1.-.147*smoothstep(7.,13.,r));
        base=mix(iris,rim,smoothstep(5.72-feather,5.72+feather,r));
        rough=.151;
        occlusion=.861-.282*lid;
        let dot1=distance(h,vec2f(-1.64,1.69));
        let dot2=distance(h,vec2f(1.692,1.287));
        let shine=1.-smoothstep(.235,.952+feather,dot1);
        let tiny=1.-smoothstep(.114,.534+feather,dot2);
        transmitted+=(.128+.734*lit)*(shine+.267*tiny)*vec3f(.787,.824,.924);
      }
      if(k==229u){
        let near=1.-smoothstep(15.,32.,length(pt.xz-view.car.xz));
        let go=fract(.388*t+p.flags.y*.677);
        let blink=1.-smoothstep(.008,.045,go);
        radiance=(.024+15.8*blink*near*smoothstep(2.,7.,view.drive.x))*(.836+dark*.147);
      }
      if(k==136u){
        let r=length(p.local.xy-vec2f(0.,1.59));
        let ring=.5+.5*cos(799.*r);
        let pigment=mix(vec3f(.163,.224,.263),vec3f(.257,.135,.304),ring);
        base=mix(vec3f(.035,.036,.046),pigment,smoothstep(.018,.029,r));
        rough=.084;
        metal=.689;
      }
      if(k==131u||k==132u||k==135u){
        // Keep neighbours from wearing identical colours, while preserving
        // the value of the fabric and the contrast of the cuffs.
        let dye=fract(p.flags.y*37.47+f32(k)*.679);
        let wash=.728+.524*fract(p.flags.y*7.191+f32(k)*.351);
        let chroma=max(max(base.r,base.g),base.b);
        let pigment=select(select(base,base.bgr,dye>.403),base.gbr,dye>.783);
        let indigo=vec3f(.216,.287,.351)*(.73+.884*chroma);
        let mixed=mix(base,pigment,select(.863,.323,k==132u));
        // Mill staff keep their assigned uniform in every weather.
        if(p.flags.w<1.5||p.flags.w>4.5){base=mix(mixed,indigo,select(0.,.773,dye<.145))*wash;}
        let threads=rest*select(471.,283.,k==135u);
        let footprint=fwidth(threads);
        let fade=1.-smoothstep(.18,1.21,max(footprint.x,footprint.y));
        let weaveX=sin(threads.x*6.283);
        let weaveY=cos(threads.y*6.283);
        base*=1.+.098*weaveX*weaveY*fade;
        let fuzz=1.-abs(dot(n,V));
        base+=fuzz*fuzz*(.018+.027*grain.r)*vec3f(1.,.983,.918);
        n=normalize(n+.17*fade*vec3f(weaveX,.63*weaveY,0.));
      }
      if(k==232u){
        let fold=p.local.y+.032*sin(13.*p.local.x+8.911*p.local.z);
        let threads=vec2f((rest.x-.34*rest.y)*202.,fold*316.);
        let rib=cos(threads.x*pi);
        let pile=cos(threads.y*pi+.94*abs(rib))*.44+rib*.56;
        let coverage=1.-smoothstep(.237,1.06,length(fwidth(threads)));
        let fibre=1.-abs(dot(n,V));
        let lint=textureSample(noiseTex,repeatS,rest*8.86).r-.5;
        base*=(1.+(.166*pile+.242*lint)*coverage)*(.984+.037*cos(fold*117.));
        base+=.071*fibre*fibre*vec3f(.983,.811,.713);
        n=normalize(n+vec3f(.041*rib,.092*pile,.028*lint)*coverage);
      }
      if(k==233u){
        let ridges=textureSample(noiseTex,repeatS,rest*4.891).rgb-.5;
        base*=.961+.183*grain.r+.117*ridges.b;
        n=normalize(n+ridges*vec3f(.145,.198,.156));
        rough=.491+.194*ridges.x;
      }
      if(k==80u){wet=film*.914;rough=.258-.114*film;}
      if(rough>.681){
        occlusion*=.78+.211*smoothstep(.05,1.711,p.local.y);
        n=normalize(n+.091*(grain-.5));
      }
    }
    if(k==73u){
      let ripples=textureSample(noiseTex,repeatS,p.local.zy*vec2f(.36,1.338));
      let pleat=sin(p.local.z*14.33+3.*ripples.r);
      base*=.814+ripples.g*.264+.047*pleat;
      n=normalize(n+vec3f(.041*pleat,.084*ripples.b,.121*(ripples.g-.5)));
      rough=.373+ripples.g*.157;
    }
  }
  if(interior){
    if(k==120u){
      let yarn=p.local.xy*vec2f(1724.,1131.)+p.local.z*vec2f(501.15,1171.);
      let fibers=textureSample(noiseTex,repeatS,yarn*.00141).rgb;
      let weave=sin(yarn.x+yarn.y*.09)*sin(yarn.y);
      base*=.864+.318*fibers.b+.068*weave;
      rough=.689+fibers.g*.248;
      n=normalize(n+vec3f(.064*weave,.08*(fibers.g-.5),.058*weave));
    }
    if(k==122u){
      let grain=p.local.zy*vec2f(287.,191.);
      let holes=length(fract(grain+vec2f(0.,floor(grain.x)*.5))-.5);
      base*=.264+.719*smoothstep(.133,.318,holes);
    }
  }
  if((built||exterior||interior)&&(k==70u||k==101u||k==226u||k==227u)){
    let skin=textureSampleLevel(noiseTex,repeatS,(p.local.xy+p.local.z*vec2f(.871,.362))*1.136,0.);
    base*=.905+skin.a*.193;
    n=normalize(n+vec3f(skin.bgr-.5)*.072);
  }
  if(built){
    if(!opaqueOnly&&(p.flags.x==18.||p.flags.x==31.)&&dist<1.59){discard;}
    if(k==87u){
      n=normalize(n+vec3f(.031,.371,.043));
      occlusion*=.869;
      wet=film*.554;
      rough=.719-.403*film;
    }
    if(k==88u){
      let local=pt.xy-vec2f(-90.,55.15);
      let radius=length(local);
      let phase=atan2(local.y,local.x);
      let band=t*.243+phase*.586-.074*radius;
      let hue=vec3f(.46)+.401*cos(vec3f(.286,2.436,4.601)+vec3f(band*1.64));
      let chroma=mix(hue,vec3f(.94,.712,.269),.576+.426*cos(phase*3.+.58*t));
      base=mix(base,clamp(chroma*1.371,vec3f(.294),vec3f(1.)),dark);
      let pulse=.71+.349*cos(.627*radius-t*1.126+phase*4.);
      radiance*=.083+(dark*2.593+view.weather.w*.525)*pulse;
    }
  }
  if((built||urbanOnly)&&k==79u){
    let row=floor((p.local.x+5.36)/.304);
    let beat=fract(t*.774+row*.164+step(3.6,p.local.y)*.459);
    radiance*=(.116+dark*1.716)*(.216+1.107*smoothstep(.151,.361,beat));
  }
  if(built&&(k==138u||k==143u||k==148u||(!opaqueOnly&&(k==140u||k==147u||k==149u)))){
    let ink=textureSampleBias(surfaces,repeatS,p.uv,select(select(7,8,k==143u||k==147u),9,k==148u||k==149u),-.577).rgb;
    let grade=textureSample(noiseTex,repeatS,planar*.378).rgb;
    if(!opaqueOnly&&(k==140u||k==147u||k==149u)){
      if(ink.r<.41||grade.r<.261){discard;}
      base*=.578+.42*grade.g;
      wet=film*.917;
    }else{
      base*=ink*(.858+.24*grade.b);
      radiance*=.88+dark*1.96;
      wet=film*.239;
    }
  }
  if(built&&!opaqueOnly&&k==153u){
    let cell=p.uv*11.7;
    let phase=abs(fract(vec2f(cell.x+cell.y,cell.x-cell.y))-.5);
    if(min(phase.x,phase.y)>.051){discard;}
  }
  if(built&&k>=155u&&k<=158u){
    var art=p.uv;
    if(p.flags.x==52.){
      let index=select(p.flags.z,p.flags.y,p.local.z>.0);
      art+=vec2f((index%4.)*.25,floor(index*.25)*.5);
    }
    let colour=textureSampleBias(surfaces,repeatS,art,i32(k)-142,-.558).rgb;
    let damage=textureSample(noiseTex,repeatS,pt.xy*.614+pt.z*.246).r;
    base*=colour*(.946+.104*damage);
    radiance*=.59+dark*2.374;
    wet=film*.226;
  }
  if((built||exterior)&&(k==151u||k==154u)){
    base*=textureSampleBias(surfaces,repeatS,p.uv,select(11,12,k==154u),-.527).rgb;
    radiance*=.664+dark*2.397;
    wet=film*.212;
    if(exterior&&p.flags.w< -.5){radiance=0.;}
  }
  if(built&&k==139u){
    let phase=fract((t-p.flags.y)*.965);
    let flash=1.-smoothstep(.15,.23,phase);
    base*=.62+.38*flash;
    radiance*=.084+flash*(1.281-.425*dark);
  }
  if(!opaqueOnly&&exterior&&k==216u){
    let tex=textureSample(signs,clampS,p.uv*vec2f(1.,.25));
    if(tex.a<.48){discard;}
    base*=tex.rgb;
    radiance=.115+.461*dark;
  }
  if(exterior&&k>=217u&&k<=225u){radiance=.51+.744*dark;}
  if(!opaqueOnly&&family!=4u&&(k==14u||k==78u)){
    var st=p.uv;
    if(p.flags.x==44.){
      let panel=select(p.flags.z,p.flags.y,p.local.z>0.);
      st=(fract(st*vec2f(8.,16.))+vec2f(panel%8.,floor(panel/8.)))/vec2f(8.,16.);
    }
    if(p.flags.x==36.&&p.flags.y>.5){
      st+=vec2f((p.flags.y-5.)/8.,37./16.);
      radiance*=1.8;
    }
    if(k==78u){
      let seconds=t*.116+3.83*p.flags.y;
      let page=floor(seconds)+smoothstep(.908,1.,fract(seconds));
      let offset=floor(page+fract(st.y*8.));
      st.x=fract(st.x+.25*offset);
      let stepx=fwidth(p.uv.x)*2048.;
      let scan=smoothstep(.831,2.156,stepx);
      let line=.859+.141*sin(st.y*6433.982);
      radiance*=mix(line,1.,scan)*(.926+.073*sin(47.*st.y+seconds*17.));
    }
    let tex=textureSampleGrad(signs,clampS,st*vec2f(1.,.25),dpdx(p.uv)*vec2f(1.,.25),dpdy(p.uv)*vec2f(1.,.25));
    if(tex.a<.48){discard;}
    base*=tex.rgb;
    if(p.flags.x==2.||p.flags.x==6.){
      let bolt=p.local.x;
      let shine=exp(-sq((abs(bolt)-.085)*13.36));
      radiance*=.133+dark*(1.862+shine*2.178);
    }else if(cabin){
      let panel=floor(st.y*16.);
      let face=(panel>=20.&&panel<=23.)||panel>=62.;
      radiance*=select(.631+dark*.423,.382+.243*dark,face);
      if(face){
        rough=.278;
        occlusion=max(.828,occlusion);
      }
    }
    else{
      let ginza=p.uv.y>=2.;
      radiance*=.206+dark*select(3.149,1.746,ginza);
      if(ginza){base*=.933;}
    }
  }
  var frit=0.;
  var sparkle=0.;
  let mixture=p.surface.g;
  let driving=exterior&&(p.flags.x==2.||p.flags.x==5.||p.flags.x==6.);
  if(exterior){
    if(k==92u&&driving){
      let diode=fract(p.local.x*86.)-.5;
      let strip=.333+.727*exp(-diode*diode*19.);
      let lit=smoothstep(.023,.319,p.flags.y);
      base+=lit*vec3f(.351,.116,.064)*strip;
      radiance=lit*(2.94+8.12*strip);
    }
    if((k==3u||k==4u||k==75u||k==76u)&&driving){
      let lens=p.local.xy;
      let pixels=abs(fract(lens*vec2f(136.,192.))-.5);
      let prisms=1.-smoothstep(.131,.496,max(pixels.x,pixels.y));
      let stripe=.5+.5*sin(lens.y*376.+lens.x*9.21);
      let attenuation=1.-smoothstep(3.,13.,dist);
      let roundLens=p.uv.x>1.5;
      let coords=select(p.uv*2.-1.,vec2f(.24),all(p.uv==vec2f(0.)))-select(vec2f(0.),vec2f(4.,0.),roundLens);
      let r2=dot(coords,coords);
      let rim=max(0.,cos(42.*sqrt(r2)));
      let center=exp(-3.41*r2);
      let halo=exp(-sq((sqrt(r2)-.568)*7.77));
      let radius=sqrt(r2);
      let headOn=abs(dot(n,V));
      let ray=atan2(coords.y,coords.x+.00001);
      let rib=.5+.5*cos(28.*ray+.77*radius);
      let reflector=exp(-sq((radius-.799)*22.))+.968*exp(-sq((radius-.393)*27.));
      let socket=exp(-sq((radius-.209)*19.));
      let heading=select(view.grid[select(0u,u32(p.flags.z),opponent)].pose.w,p.flags.w+10.,p.flags.x==5.&&p.flags.w< -1.5);
      let sight=roll(V.xz,-heading);
      // The filament sits behind a fluted cap. Move its apparent position
      // toward the far edge and shade the far recess through the red lens.
      let sightLine=vec2f(sight.x,V.y);
      let spotUV=coords+.294*sightLine;
      let hot=exp(-dot(spotUV,spotUV)*33.);
      let collar=exp(-sq((radius-.691)*15.3));
      let lip=exp(-sq((radius-.812)*52.));
      let dishUV=coords+.139*sightLine;
      let dish=length(dishUV);
      let arc=exp(-sq((dish-.637)*12.191));
      let reflectorUV=atan2(dishUV.y,dishUV.x+.00001);
      let knurled=.575+.425*cos(51.*reflectorUV+8.*radius);
      let scallop=.697+.303*sin(11.*reflectorUV+3.7*radius);
      let rows=.624+.376*cos(radius*116.+1.014*cos(24.*ray));
      let shade=.526+.474*sat(.569+coords.y*.812+dot(sightLine,coords)*.826);
      let ring=(.424*collar+.517*arc+.247*lip)*(.463+.571*knurled)*scallop;
      let copper=(.011+.048*center+.039*halo+.069*socket+.113*reflector+.114*hot+.126*rim*rows);
      let circular=(ring+copper)*shade*(.631+.37*prisms+.223*stripe);
      let focus=select(.128+center*.823+halo*.197+.102*rim*attenuation,circular,roundLens);
      let flutes=.106*stripe+.198*prisms+.109*rim+.076*halo;
      base*=mix(.946,.772+flutes,attenuation);
      let diffuser=vec2f(sin(lens.x*824.),sin(lens.y*1138.))*.056*attenuation;
      n=normalize(n+vec3f(diffuser.x,diffuser.y,0.));
      rough=.108+.107*stripe;
      if(roundLens){
        let groove=(.428+.58*sat(.75*rim+arc+.853*halo+.547*reflector))*(.712+.571*rib);
        base*=mix(.915,groove,min(1.,attenuation+.324))*shade;
        rough=mix(.161,.082,halo);
        metal=.193+.486*reflector;
        let lampSmooth=smoothstep(5.,19.,dist);
        base+=vec3f(.171,.042,.009)*(lip+arc*knurled)*(1.-lampSmooth);
      }
      if(k==3u){
        let street=max(view.weather.y,smoothstep(.071,.41,dark));
        let lampsOn=select(street,popup(p.flags),p.flags.x==2.||p.flags.x==6.);
        let glow=lampsOn*mix(1.31,2.21,dark);
        let braking=smoothstep(.054,.328,p.flags.y);
        let filament=select(center,(.248*center+.854*hot+.217*arc)*shade,roundLens);
        let bulb=select(focus,circular*1.226+filament*.293,roundLens);
        let brake=braking*(8.59+1.687*dark);
        // Running filament illuminates a broad area of the reflector.
        // The brake filament adds a much tighter central hot spot.
        let running=select(.060+bulb*.889,.046+bulb+.094*halo*shade,roundLens);
        radiance=.018+glow*running+brake*(bulb+.776*filament+.023);
        base+=vec3f(.287,.073,.036)*(braking+.47*glow)*(filament+bulb*.397);
        if(roundLens){
          let incandescent=.79*hot+.46*arc*knurled+.192*reflector*rows;
          base+=vec3f(.296,.033,.021)*incandescent*(glow+braking);
        }
      }else if(k==75u){
        radiance+=select(0.,(2.25+7.44*center)*(.713+flutes),p.flags.w<-.5);
      }else if(k==76u){
        let bulb=exp(-sq((sqrt(r2)-.338)*5.5));
        base*=.713+.206*bulb+.129*prisms;
        let glare=pow(sat(dot(V,normalize(vec3f(sin(view.grid[u32(p.flags.z)].pose.w),-.014,-cos(view.grid[u32(p.flags.z)].pose.w))))),8.);
        radiance*=.71+popup(p.flags)*(9.63+13.72*center+4.13*bulb+glare*(12.31+32.42*center));
      }else{
        radiance*=select(.334+dark*(.589+1.902*focus),.152+dark*(.334+5.16*circular),roundLens);
        if(p.flags.x==5.&&p.flags.z*p.local.x>.031&&p.tint.g>.268){
          let pulse=smoothstep(-.273,.306,sin(view.eye.w*8.84+13.626*abs(p.flags.z)));
          base=mix(base,vec3f(1.,.694,.121),pulse*.761);
          radiance+=pulse*(12.88+18.941*center);
        }
      }
    }
    if(k==63u&&driving){
      let lensUV=p.uv-vec2f(2.5,.5);
      let band=length(lensUV)*2.;
      if(p.uv.x>1.5){
        let rim=exp(-sq((band-.83)*21.));
        rough=.066+rim*.066;
        metal=.17+.369*rim;
        base+=vec3f(.294,.037,.024)*rim;
      }
    }
    if(k==5u){
      let spot=select(p.uv*2.-1.,vec2f(.0),all(p.uv==vec2f(0.)));
      let filament=exp(-dot(spot,spot)*4.5);
      let line=.61+.39*abs(cos(p.local.x*216.184));
      let energized=select(select(smoothstep(.11,.49,max(dark,view.weather.y)),0.,p.flags.w<-.5),smoothstep(.71,.993,popup(p.flags)),p.flags.x==2.||p.flags.x==6.);
      radiance*=(.164+dark*5.77+view.weather.y*1.834)*(.61+1.34*filament)*line*energized;
    }
    if(k==61u){
      let hot=smoothstep(.64,.983,popup(p.flags));
      let ribs=.624+.376*sq(cos(p.local.x*237.18));
      let angle=pow(sat(dot(V,n)),7.);
      let reflector=1.-smoothstep(.37,.91,p.surface.a);
      radiance*=hot*(1.29+dark*3.36+view.weather.y*1.09)*ribs*(1.07+angle*2.21+3.11*(1.-reflector));
    }
    if(p.flags.x==5.&&p.flags.w< -.5&&(k==3u||k==4u||k==5u||k==61u||k==75u||k==76u)){radiance=0.;}
    if(driving&&(paint||k==2u||k==180u)){
      // Cover the roof, doors and end panels with the same density of beads,
      // independent of the orientation of the car in the world.
      let heading=select(view.grid[select(0u,u32(p.flags.z),opponent)].pose.w,p.flags.w+10.,p.flags.x==5.&&p.flags.w< -1.5);
      let axis=abs(roll(n.xz,-heading));
      var upright=select(p.local.xy,p.local.zy,axis.x>axis.y);
      if(sidePane){upright.y+=view.grid[0].column.y*(-2.-p.uv.x);}
      let coords=select(upright,p.local.xz,abs(n.y)>.669);
      let close=1.-smoothstep(1.6,8.,dist);
      let scale=max(length(dpdx(coords)),length(dpdy(coords)));
      let flakes=noise(coords*1.719);
      let scatter=(flakes.a-.5)*(1.-smoothstep(.0027,.011,scale));
      if(paint){
        let density=abs(mixture);
        sparkle=smoothstep(.217,.486,scatter)*density;
        metal=.061+.598*density;
        rough=.212+density*.127+scatter*.079;
        let micro=noise(coords*.391);
        let d=vec3f(micro.g-.5,micro.b-.5,micro.a-.5);
        n=normalize(n+(.0081*d+.012*scatter*vec3f(1.,-.782,-.514))*close);
        base*=1.+scatter*(.032+.146*density);
      }else if(k==2u){
        rough=.067+scatter*.021;
        metal=.014;
      }
      var w=smoothstep(.253,.971,film);
      if(k==2u&&p.uv.y>.001&&p.uv.y<1.){
        let glass=view.grid[select(0u,u32(p.flags.z),opponent)].glass.xy;
        let point=vec2f(p.local.x,p.uv.y);
        if(w>.006&&view.washer.x>0.&&p.flags.x!=5.){
          let clear=max(clearedBy(point,glass,true),clearedBy(point,glass,false));
          w*=1.-.985*clear;
        }
        let border=min(.92-abs(p.uv.x),min(p.uv.y,1.-p.uv.y)-.057);
        let density=1.-smoothstep(.0,.035,border);
        let grid=p.uv*vec2f(143.,164.);
        let cell=fract(grid+vec2f(.5*floor(grid.y),0.))-.5;
        let dots=1.-smoothstep(.405*density,.405*density+.091,length(cell));
        frit=mix(dots,.482*density,smoothstep(1.2,4.87,dist));
        base*=mix(vec3f(1.),vec3f(.514,.823,.841),smoothstep(.763,.952,p.uv.y));
      }
      if(w>.006&&close>.0){
        if(k==2u&&(p.uv.y>1.||p.uv.y<=0.)){
          let flow=rainTrace(upright,t,view.weather.y,close);
          let tangent=normalize(vec3f(-n.z,.0001,n.x));
          n=normalize(n+flow.x*tangent+flow.y*cross(n,tangent));
        }
        let tile=coords*63.;
        let seed=hash(floor(tile));
        let rad=.11+.126*fract(seed*47.);
        let position=fract(tile)-.5+(fract(seed*vec2f(27.,98.))-.5)*.48;
        let bead=1.-smoothstep(.029,.31,length(position)/rad*.28);
        let liquid=bead*close*w*smoothstep(.39,.61,seed);
        base*=1.-.251*liquid;
        let tangent=normalize(select(vec3f(-n.z,0.,n.x),vec3f(n.y,-n.x,0.),abs(n.y)>.669));
        let bitangent=cross(n,tangent);
        n=normalize(n+(position.x*tangent+position.y*bitangent)*liquid*3.281);
      }
    }
  }
  if(k==16u||k==21u||k==159u){radiance*=.096+dark*.69+view.weather.w*.16;}
  if(terrain){
    if(k==7u || k==26u || k==27u){
      let a=textureSample(noiseTex,repeatS,worldUV*.008).g;
      let b=textureSample(noiseTex,repeatS,planar*.058);
      let roughRock=textureSample(noiseTex,repeatS,planar*.277);
      let rock=vec3f(.322,.306,.272)*(1.17+roughRock.b*.52);
      let shade=site.r;
      let moss=mix(vec3f(.163,.21,.095),vec3f(.393,.407,.183),smoothstep(.274,.724,a+b.g*.21));
      let loam=mix(vec3f(.159,.127,.095),vec3f(.344,.286,.171),roughRock.g);
      let soil=mix(moss,loam,smoothstep(.483,.915,shade*.766+b.g*.392+roughRock.b*.206));
      if(k==7u||k==26u){occlusion*=1.-.437*shade;}
      if(k==7u){base=mix(rock,soil,smoothstep(.55,.839,n.y+b.g*.072));}
      if(k==7u&&p.surface.a<.9&&dist<146.&&n.y>.63){
        // Rotate neighbouring patches into one another. Both normal fields
        // turn with the fallen leaves and pebbles, even on a steep bank.
        let angle=mat2x2f(.8,.6,-.6,.8);
        let first=pt.xz/3.2;
        let alt=angle*first*.786+vec2f(.61,.84);
        let shift=smoothstep(.407,.631,b.g+.184*(roughRock.g-.5));
        let pigment=mix(textureSample(surfaces,repeatS,first,1).rgb,
                        textureSample(surfaces,repeatS,alt,1).rgb,shift);
        let one=textureSample(surfaces,repeatS,first,2).xy*2.-1.;
        let two=textureSample(surfaces,repeatS,alt,2).xy*2.-1.;
        let bend=mix(one,transpose(angle)*two,shift);
        let fullness=smoothstep(.061,.493,site.r+.68*shelterMap.b+.159*b.g);
        let weight=smoothstep(.61,.849,n.y)*(1.-smoothstep(67.,146.,dist));
        let dye=mix(vec3f(.996,1.426,.851),vec3f(1.238,1.099,.864),fullness);
        let litter=pigment*dye*(.927+.366*a);
        base=mix(base,litter,weight*(.531+.435*fullness));
        n=normalize(n+vec3f(bend.x,0.,bend.y)*weight*.87);
        wet=film*.39*weight;
        rough-=.31*wet;
      }
      if(k==7u&&p.surface.a>0.){
        let plot=p.uv/vec2f(78.,41.);
        let edge=abs(fract(plot)-.5)*vec2f(78.,41.);
        let size=textureSampleLevel(noiseTex,repeatS,floor(plot)*.033,0.).r;
        let bund=smoothstep(.28,1.35,38.78-edge.x)*smoothstep(.31,2.74,17.63-edge.y);
        let seed=mix(vec3f(.514,.588,.222),vec3f(.846,.692,.363),smoothstep(.209,.657,size));
        let stubble=vec3f(.458,.371,.258);
        let ears=mix(seed,stubble,smoothstep(.698,.823,size));
        let rows=sin(pt.x*15.73+pt.z*6.441+b.r*2.4);
        let light=.882+b.r*.236+(rows*.081-.051)*(1.-smoothstep(42.,200.,dist));
        let wave=.052*sin(t*1.75+pt.x*.372+pt.z*.122+b.b*2.);
        base=mix(base,mix(vec3f(.218,.292,.121),ears*(light+wave),bund),p.surface.a);
        radiance=0.;
      }
      if(k==26u){base=mix(rock,soil*.793,smoothstep(.59,.924,n.y+b.g*.156));}
      if(k==27u){
        let granite=smoothstep(.231,.637,1.-n.y+.18*b.g);
        base=mix(base,vec3f(.306,.303,.257),granite*.71);
        base*=.522+.533*a+.374*b.g;
      }
      base*=.694+.397*b.g+.24*roughRock.r;
      n=normalize(n+vec3f(b.b-.513,roughRock.b-.5,b.r-.473)*select(.473,.232,k>=27u));
      occlusion*=.75+.25*n.y;
    }
    if(k==91u || k==127u || k==35u || ((k==26u||k==7u||k==27u)&&n.y<.852)){
      // Triplanar texture gradients avoid the polar stretching on rock cuts.
      let m=textureSample(noiseTex,repeatS,worldUV*.017);
      let lava=pt+vec3f(0.,pt.x*.082+pt.z*.04+m.g*2.871,0.);
      let uvw=lava*select(select(.019,.037,k==91u),.084,k==127u||k==35u);
      let a=textureSample(surfaces,repeatS,uvw.zy,0).rgb;
      let b=textureSample(surfaces,repeatS,uvw.xz,0).rgb;
      let c=textureSample(surfaces,repeatS,uvw.xy,0).rgb;
      var weight=n*n;weight*=weight;weight/=weight.x+weight.y+weight.z;
      let bevel=dot(vec3f(a.b,b.b,c.b),weight);
      let rockGrain=textureSample(surfaces,repeatS,planar*.383,0).rgb;
      let veins=smoothstep(.38,.684,m.g*.579+bevel*.42+m.b*.166);
      let warm=vec3f(.386,.361,.344);
      let cool=vec3f(.269,.286,.312);
      let geode=k==91u||k==127u||k==35u;
      let geoTint=select(vec3f(.917),p.tint*2.73,geode);
      let cuts=clamp(-.097+1.686*bevel+.395*rockGrain.b,.17,1.493);
      let stone=mix(cool,warm,veins)*geoTint*cuts;
      let dampness=smoothstep(.389,.685,bevel*.31+m.g*.64+rockGrain.b*.11+.197*n.y);
      let green=mix(vec3f(.157,.19,.101),vec3f(.31,.352,.151),m.b)*cuts;
      let mossy=mix(stone,green,dampness*(.569+.337*sat(n.y)));
      let coverage=select(1.-smoothstep(.492,.86,n.y-.221*(m.g-.5)),1.,geode);
      base=mix(base,mossy,coverage);
      let gradient=(vec3f(0.,a.g-.5,a.r-.5)*weight.x+vec3f(b.r-.5,0.,b.g-.5)*weight.y+vec3f(c.rg-.5,0.)*weight.z);
      let micro=vec3f(rockGrain.r-.5,rockGrain.g-.5,rockGrain.b-.534);
      let mountainNormal=normalize(n+vec3f(.06,.29,.01));
      n=normalize(n+(gradient*2.943+micro*.758+(mountainNormal-n)*.374)*coverage);
      occlusion*=mix(1.,clamp(.43+bevel*1.11,.43,1.),coverage);
      wet=.475*film*coverage;
      if(k==127u||k==35u){
        let dx=abs(pt.x+689.+30.*cos(pt.z*.009)-16.*sin(pt.z*.02));
        let course=max(4.5,53.-pt.z*.075+37.*(1.-smoothstep(-40.,-23.,pt.z)));
        let stream=86.58-.241*clamp(pt.z+164.,0.,104.)-.089*clamp(pt.z+60.,0.,137.)-.162*clamp(pt.z-77.,0.,144.);
        let line=select(select(4.5,course,dx<31.&&pt.z> -700.),stream,pt.x>41.&&pt.x<222.&&pt.z> -242.&&pt.z<281.);
        let run=pt.y-line+(rockGrain.g-.5)*.21+(m.g-.5)*.347;
        let band=1.-smoothstep(.012,.131,abs(run-.306));
        let damp=1.-smoothstep(.078,.481,run);
        let weed=smoothstep(.338,.655,pow(sat(n.y),3.)*.191+m.g*.74+.268*veins);
        let moss=mix(vec3f(.091,.133,.071),vec3f(.269,.333,.124),m.b);
        let color=mix(stone,moss*cuts,.262*weed+.338*weed*damp);
        base=color*(1.-damp*.389)*(1.+band*.211);
        wet=max(wet,.918*damp);
        rough=mix(rough,.207+.161*rockGrain.b,wet);
        occlusion*=.686+.314*smoothstep(-.124,.796,run);
      }
    }
  }
  if(terrain||urbanOnly){
    if((k>=17u&&k<=20u)||k==30u){
      let patternValue=textureSample(noiseTex,repeatS,planar*.126);
      let grain=textureSample(noiseTex,repeatS,planar*vec2f(1.8,.1));
      var factor=.796+.413*patternValue.g+.246*(patternValue.r-.5);
      if(k==18u){
        let ridges=textureSample(noiseTex,repeatS,planar*vec2f(.664,.071)+grain.g*.033);
        factor*=.566+.48*grain.g+.378*ridges.b;
        n=normalize(n+vec3f(-n.z,0.,n.x)*(ridges.g+grain.b-1.)*.705);
        if(p.flags.x==1.){
          let u=p.local.xy+vec2f(p.local.z*.736,.0);
          let v=p.local.zy-vec2f(p.local.x*.816,.0);
          let flakes=textureSample(surfaces,repeatS,u*vec2f(.615,.439),3).rgb;
          let rings=textureSample(surfaces,repeatS,v*vec2f(.611,.373),3).rgb;
          let edge=smoothstep(.262,.723,abs(n.x));
          let bark=mix(flakes,rings,edge);
          let grainX=(bark.r-.5)*1.235;
          let grainY=(bark.g-.5)*.883;
          let relief=normalize(vec3f(-n.z,0.,n.x+.00001));
          n=normalize(n+vec3f(0.,grainY,0.)+relief*grainX);
          let moss=smoothstep(.237,.599,grain.r*(1.-smoothstep(.097,2.34,p.local.y))+.209*ridges.g);
          factor*=(.427+1.336*bark.b)*(.77+.279*smoothstep(-.14,1.39,p.local.y));
          base=mix(base,vec3f(.379,.406,.231),moss*.837);
          base+=vec3f(.276,.251,.213)*smoothstep(.627,.856,bark.b*patternValue.g+.439*grain.g);
          rough=.834-film*.287;
        }
      }
      if(k==20u){factor*=.867+.123*cos(planar.x*34.);}
      if(k==30u){
        let brick=vec2f(p.uv.y*.916+pt.y*.917,p.uv.y*.916-pt.y*.917);
        let q=abs(fract(brick)-.5);
        let grout=smoothstep(.456,.497,max(q.x,q.y));
        let randomStone=hash(floor(brick));
        let leak=textureSample(noiseTex,repeatS,p.uv.yx*vec2f(.217,.022)).g;
        let pits=textureSample(noiseTex,repeatS,planar*.859).rgb;
        let mortar=mix(.86+.23*randomStone,.518,grout);
        let dampFoot=1.-smoothstep(.001,1.17,p.uv.x);
        let wash=smoothstep(.428,.728,patternValue.g*.641+leak*.58);
        factor*=mortar*(.774+.317*pits.r+.172*patternValue.b-.26*dampFoot-.174*wash);
        let moss=smoothstep(.496,.744,patternValue.g*.648+.211*dampFoot+grain.g*.252+.154*pits.g);
        base=mix(base,vec3f(.261,.305,.157),moss*.86);
        let tangent=vec3f(-n.z,0.,n.x);
        n=normalize(n+tangent*(grain.b-.5)*.218+(pits-.5)*.215+vec3f(0.,-.229*grout,0.));
      }
      base*=factor;
      wet=film*.36;
      rough*=1.-wet*.73;
    }
  }
  if(exterior){
    if((k==214u||k==215u||k==150u||k==228u)&&rough>.516&&dist<13.){
      let fine=textureSampleBias(noiseTex,repeatS,(p.local.xy+.614*p.local.zz)*1.137,-.457);
      n=normalize(n+(fine.bgr-.5)*.173);
      rough+=.117*(fine.g-.5);
      base*=.862+.236*fine.r;
      if(k==215u&&p.uv.y>.0001){
        let style=floor(p.uv.x+.0001);
        let pad=fract(p.uv)*vec2f(1.05,.933);
        let threads=textureSample(noiseTex,repeatS,pad*vec2f(2.7,1.8));
        let plaid=textureSample(noiseTex,repeatS,floor(pad*vec2f(92.,53.))*.186);
        let jacquard=textureSample(noiseTex,repeatS,floor(pad*vec2f(179.,118.))*.349);
        let ridge=.5+.5*cos(pad.y*817.);
        if(style==3.){
          base*=vec3f(.871,.791,.964)+vec3f(.657,.689,.358)*(plaid.g-.24);
          base=mix(base,vec3f(.168,.179,.249),smoothstep(.41,.767,plaid.g*.741+jacquard.r*.518));
          base+=vec3f(.167,.107,.038)*smoothstep(.614,.812,threads.a);
        }else if(style==6.){
          base+=vec3f(.243,.089,.048)*smoothstep(.813,.911,jacquard.a);
          base.b+=.194*smoothstep(.793,.912,plaid.a);
        }else if(style==5.){
          base*=.951+.047*cos(pad.y*72.)+.041*sin(pad.x*96.);
        }
        let viewFade=1.-smoothstep(.00093,.0044,fwidth(pad).x);
        base*=1.+viewFade*(.121*(ridge-.5)+.278*(threads.g-.5));
      }
    }
    if(k==124u){
      let dust=noise(p.local.xz*1.773+p.local.y*.571);
      base*=.823+.292*dust.g;
      occlusion*=.529+.207*dust.b;
      rough+=.091*(dust.a-.5)-.216*film;
    }
    if(k==56u||k==57u||k==58u){
      let radius=length(p.local.yz);
      let forge=textureSampleLevel(noiseTex,repeatS,p.local.yz*1.64,0.);
      let edge=smoothstep(.073,.114,p.local.x);
      if(k==56u){
        base*=.79+.13*forge.g+.17*forge.r+.079*sin(radius*1359.);
        rough=.713-.26*film+.079*(forge.b-.5);
        n=normalize(n+(forge.rgb-.51)*.119);
      }
      if(k==57u){
        occlusion*=.509+.47*edge;
        rough+=.088*(forge.r-.5);
      }
      if(k==58u){
        let tooling=.5+.5*cos(radius*1212.+sin(radius*212.));
        base*=.72+.211*tooling+.091*forge.g;
        rough=.374+.137*tooling;
        occlusion*=.432;
      }
      let wheel=u32(abs(p.flags.y))-1u;
      let w=view.grid[u32(p.flags.z)].wheels[wheel];
      if((hero||opponent)&&k!=58u&&dist<24.){
        let residue=view.grid[u32(p.flags.z)].deposits[wheel];
        let rim=select(.614, .174,k==56u)+.171*(1.-edge);
        let dust=residue.a*select(.716+.223*(1.-edge),.131,k==56u);
        let speck=textureSampleBias(surfaces,repeatS,p.local.yz*1.261,31,-.427).rgb;
        let dirt=sat((.643*residue.x+residue.y+residue.z)*rim*(.236+1.968*speck.b));
        let powder=vec3f(.122,.108,.092)*(.818+.307*forge.g);
        let mud=mix(vec3f(.559,.481,.406),vec3f(.327,.256,.177),sat(.754*film+residue.y));
        let tone=mix(mud,vec3f(.598,.637,.662),sat(2.13*residue.z));
        base=mix(mix(base,powder,dust),tone,dirt);
        metal*=1.-sat(dust+dirt);
        rough=mix(rough,.874-.283*film,sat(dust+dirt));
      }
      let rise=dot(pt-w.hub.xyz,w.ground.xyz)+w.ground.w;
      occlusion*=.222+.778*smoothstep(.0,.18,rise);
    }
  }
  if(built||roadOnly||urbanOnly){
    switch(k){
      case 97u:{if(built||urbanOnly){
        radiance*=.28+3.61*smoothstep(.61,.93,sin(t*4.79));
      }}
      case 98u,99u:{if(built){
        let ink=select(select(vec3f(.219,.991,.842),vec3f(.411,.722,1.),p.flags.y>.5),vec3f(1.,.653,.124),p.flags.y>1.5);
        let signal=select(ink,vec3f(1.,.106,.027),p.flags.w<0.);
        let pulse=select(0.,smoothstep(.16,.95,sin(11.*p.flags.w)),p.flags.w>2.2);
        base=signal;
        radiance=(1.56+4.73*pulse)*(.824-.321*dark);
        if(k==98u){
          let lines=timerDigits(p.uv,p.flags.z,min(.138,.00194*dist));
          let dots=1.-smoothstep(.27,.49,length(fract(p.uv*vec2f(117.,63.))-.5));
          let strength=mix(.694+.689*dots,1.,smoothstep(.27,4.3,dist));
          base=mix(vec3f(.039,.066,.077),signal,sqrt(lines));
          radiance=(6.32+3.496*pulse)*strength*(1.-.496*dark);
        }
      }}
      case 93u:{if(built){
        let marker=floor(p.local.x/.805+.5)*p.flags.y;
        let seq=fract(view.ambient.w*1.25-marker*.112);
        let gridPoint=fract(p.local.xy*36.)-.5;
        let dots=1.-smoothstep(.179,.47,length(gridPoint));
        let lens=mix(.39+1.493*dots,1.,smoothstep(5.,23.,dist));
        let pulse=select(.257+.744*smoothstep(.65,.92,seq),.4+.6*cos(view.ambient.w*12.),p.local.y>1.951);
        radiance*=lens*(2.26+6.97*pulse)*(.98-dark*.38);
      }}
      case 94u:{if(built){
        let elapsed=p.flags.z;
        let podOn=elapsed+3.>=floor(p.local.x/.603+2.5)*.6;
        let launch=elapsed>=0.;
        let diode=fract(p.local.xy*95.)-.5;
        base=select(vec3f(.996,.014,.004),vec3f(.028,.935,.297),launch);
        if(!podOn||elapsed>3.7){base=vec3f(.042,.023,.018);}
        radiance=select(.01,8.1+5.671*(1.-smoothstep(.18,.47,length(diode))),podOn&&elapsed<=3.7);
      }}
      case 64u,65u,66u:{if(built||urbanOnly){
        let clock=(view.ambient.w+p.flags.y)%36.;
        let phase=select(select(select(66u,65u,clock<16.),64u,clock<13.),64u,view.ambient.w<0.);
        let leds=fract(p.local.yz*66.)-.5;
        let strength=1.-smoothstep(.08,.44,length(leds));
        base*=select(.024,1.,k==phase);
        radiance=select(.008,(3.94+strength*4.31)/(1.+dark),k==phase);
      }}
      case 34u:{if(built||urbanOnly){
        radiance*=1.23+dark*1.551;
      }}
      case 16u:{if(built||urbanOnly){
        let curtains=textureSample(noiseTex,repeatS,uv*vec2f(.345,.019)).g;
        let pleat=.5+.5*sin(uv.x*23.+curtains*13.);
        var room=.493+.573*curtains+.201*pleat;
        var hue=vec3f(1.,.715,.391);
        if(p.uv.x>3.){
          // Intersect a room in pane space. Passers-by see the back wall,
          // desks and ceiling panels move beneath the glass reflection.
          let seed=hash(vec2f(floor(p.uv.x),p.flags.y));
          let tangent=vec3f(n.z,0.,-n.x);
          let viewDir=vec3f(-dot(tangent,V)*.889,-V.y,max(.0001,dot(n,V)));
          let pane=fract(p.uv);
          let origin=vec3f(.079+.842*pane.x,.161+.793*pane.y,0.);
          let extent=vec3f(1.,1.,1.171+seed*.556);
          let far=(select(vec3f(0.),extent,viewDir>vec3f(0.))-origin)/(viewDir+vec3f(.000001));
          let stop=min(min(far.x,far.y),far.z);
          let hit=origin+viewDir*stop;
          let face=select(.789,select(.643,1.,far.z>far.x),far.y>stop);
          let side=select(hit.x,hit.z,far.x<=stop);
          let posts=1.-.195*(1.-smoothstep(.0,.021,abs(fract(side*2.37)-.5)));
          let blind=1.-.216*step(.736,fract(pane.y*14.));
          let curtain=smoothstep(.278,.476,abs(pane.x-.5)+.229*(seed-.359));
          let panel=smoothstep(.883,.991,hit.y)*(1.-smoothstep(.028,.094,abs(hit.x-.47)))*(1.-smoothstep(.14,.269,abs(fract(hit.z+.017)-.5)));
          let shelf=1.-.573*(1.-smoothstep(.124,.153,hit.y))*(1.-smoothstep(.26,.321,abs(side-.53)));
          let ceiling=1.+.569*smoothstep(.948,1.,hit.y);
          let box=face*(.871+seed*.293)*ceiling*posts*shelf;
          let drawers=1.-.411*(1.-smoothstep(.21,.232,hit.y))*(1.-smoothstep(.084,.132,abs(fract(3.21*side+seed)-.5)));
          room*=mix(box*drawers+panel*2.813,.577+.322*pleat,curtain)*mix(blind,1.,step(.346,seed));
          hue=mix(hue,vec3f(.773,.898,1.),smoothstep(.588,.787,seed));
        }
        base*=vec3f(.971,1.,.961)*mix(room,1.,.213);
        radiance*=room;
        if(radiance>0.){base=mix(base,hue,dark*.804);}
      }}
      case 41u,42u:{if(built||urbanOnly){
        let uvWall=select(planar,p.uv.yx,k==42u||abs(p.uv.y)>1.);
        let dirt=textureSample(noiseTex,repeatS,uvWall*.061).rgb;
        let drops=textureSample(noiseTex,repeatS,uvWall*vec2f(.394,.022)).gb;
        let stone=textureSample(noiseTex,repeatS,uvWall*.529).rgb;
        let freq=select(vec2f(.245,.588),vec2f(2.5,5.),k==42u);
        let q=abs(fract(uvWall*freq)-.5);
        let width=max(vec2f(.001),fwidth(uvWall*freq));
        let lines=smoothstep(vec2f(.488)-width*.6,vec2f(.4995),q);
        let joint=max(lines.x,lines.y)*(1.-smoothstep(.061,.42,max(width.x,width.y)));
        let soot=smoothstep(.341,.734,dirt.g*.72+drops.x*.28);
        let seams=1.-.332*joint;
        base*=vec3f(.697+.515*dirt.b+.139*stone.r-.217*soot)*seams;
        if(k==42u){
          base*=.578+.496*smoothstep(.12,1.454,p.uv.x);
          metal=.076;rough=.248+.184*dirt.g;
        }
        n=normalize(n+(stone-.5)*select(.19,.084,k==42u));
      }}
      case 6u,29u,68u,11u,31u,32u,111u,14u,140u,147u,149u:{if(road || k==11u || k==31u || k==32u || k==111u){
        // A vertical kerb needs an elevation coordinate. Projecting
        // only onto the road plane stretches grit into vertical lines.
        let texel=select(planar,pt.xz,road);
        let map=textureSample(noiseTex,repeatS,texel*.147);
        let wear=textureSample(noiseTex,repeatS,texel*.041+.35).g;
        let streak=textureSample(noiseTex,repeatS,p.uv*vec2f(.53,.014)).b;
        let grit=textureSample(noiseTex,repeatS,texel*.816).r;
        let wave=textureSample(noiseTex,repeatS,texel*.046+vec2f(.213)).b;
        var grains=1.+(map.r-.49)*.71+(map.b-.51)*.236+(grit-.486)*.36;
        var facets=vec2f(0.);
        var damage=vec3f(0.);
        if(road){
          // The large fractures and the fine aggregate break at different
          // scales. The mineral facets persist into the edge of a puddle.
          let close=1.-smoothstep(16.,77.,dist);
          let aggregate=textureSampleBias(surfaces,repeatS,pt.xz/2.35,18,-1.076).rgb;
          let broken=textureSampleBias(surfaces,repeatS,pt.xz/10.6+.017*(map.g-.5),19,-.694).rgb;
          let age=mix(.271,1.14,smoothstep(.246,.736,wear+(wave-.5)*.374));
          damage=vec3f(broken.rg*age,broken.b)*close;
          facets=(aggregate.xy-.5)*(.517+.297*age)*close;
          grains=1.+(map.r-.49)*.234+(map.b-.51)*.157+(grit-.486)*.229;
          grains+=((aggregate.b-.498)*.941+.046*(broken.b-.5))*close;
          if(k==6u||(k==29u&&p.surface.a>.001)){
            let curve=(p.surface.a-.5)*2.;
            let laid=brakingMarks(p.uv,curve,streak,aggregate.b);
            let ridge=1.-smoothstep(.079,.441,min(abs(abs(p.uv.x)-1.521),abs(abs(p.uv.x)-3.213)));
            let abrasive=smoothstep(.167,.72,damage.y+damage.x*.724);
            let intensity=select(.873,1.273,k==29u);
            grains*=1.-laid*intensity;
            rough=clamp(rough+.187*laid-.061*ridge-.081*damage.x+.059*abrasive,.071,.954);
            base*=1.-.536*damage.x-.111*damage.y;
            radiance=0.;
          }
        }
        var paving=1.;
        if(k==68u){
          let mill=pt.x<45.&&pt.z< -44.&&pt.z> -117.&&pt.x> -96.;
          let cove=pt.x< -1093.;
          let block=select(pt.xz,p.uv,mill||cove)*vec2f(.1062,.162);
          let seam=abs(fract(block)-.5);
          let joint=smoothstep(.4941,.4998,max(seam.x,seam.y));
          let radius=length(vec2f(abs(pt.x-996.)-53.,pt.z-828.));
          var wearRing=abs(radius-52.7-2.*(wear-.5));
          if(mill){
            // Rubber scuffs on both semicircles, blended into the two
            // opposed lines from the exchange between the loading beds.
            let q=p.uv;
            var line=abs(length(vec2f(max(0.,max(q.x-38.,-25.-q.x)),q.y-39.))-17.);
            if(q.x> -20.7&&q.x<28.){
              let r=mix(22.,56.,smoothstep(-20.7,28.,q.x));
              let l=mix(56.,22.,smoothstep(-20.7,21.,q.x));
              line=min(abs(q.y-r),abs(q.y-l))*.841;
            }
            wearRing=abs(line+1.796*(wear-.5));
          }
          if(cove){
            let axle=abs(abs(p.uv.x)-4.58);
            let turning=length(vec2f(p.uv.x-12.11,p.uv.y-16.78));
            let bends=abs(abs(turning-13.31)-.794);
            let aisle=abs(abs(p.uv.y-33.12)-.788);
            let marks=min(min(max(abs(axle-.773),p.uv.y-23.),max(bends,17.-p.uv.y)),aisle+.44);
            wearRing=2.61+(marks+2.061*abs(map.g-.481))*5.26;
          }
          let tire=1.-smoothstep(.042,.441,abs(fract(wearRing*.64)-.5));
          paving=(.907+.152*hash(floor(block))-.385*joint)*(1.-(.197+.204*tire)*(1.-smoothstep(1.35,8.7,wearRing)));
        }else if(road){
          let lateral=p.uv.x;
          let x=abs(lateral);
          let s=p.uv.y;
          let track=1.-smoothstep(.01,.624,min(abs(x-1.54),abs(x-3.19)));
          let rut=track*(.652+.532*wear);
          paving+=.144*(streak-.5)-.086*rut+smoothstep(3.96,5.32,x)*.118;
          if(k==6u){
            // An expansion joint, aggregate loss and repairs catch light at
            // different angles. Mirror successive runs of the repair mask.
            let segment=floor(s/64.);
            let seed=hash(vec2f(segment,p.flags.y+.714));
            let shift=(.5-fract(seed*61.7))*.153;
            let selectSide=select(lateral,-lateral,seed>.5);
            let address=vec2f(.5+selectSide*.0625+shift,.5+(fract(s/64.)-.5)*select(-1.,1.,fract(seed*31.67)>.5));
            let repair=textureSampleBias(roadMask,repeatS,address,-.53).rgb;
            let intensity=.463+.493*wear;
            let fissure=repair.r*intensity;
            let tar=repair.g*intensity;
            let infill=repair.b*intensity;
            let joint=1.-smoothstep(.001,.053,abs(lateral+.173+.047*(map.g-.5)));
            paving*=(1.-.53*fissure-.443*tar-.264*infill-.087*joint);
            let binder=1.-smoothstep(.339,.682,map.g*.546+grit*.454);
            base*=mix(vec3f(.995,1.,1.022),vec3f(1.103,1.036,.985),wear*wear);
            base*=1.+(binder-.5)*.09;
            rough=clamp(rough-.115*rut-.469*tar-.103*infill+.063*binder,.169,.934);
            let shoulder=smoothstep(3.568,5.253,x+.392*(wave-.5));
            let gritWash=smoothstep(.113,1.041,damage.z+.63*(grit-.481));
            let particle=smoothstep(.69,.831,grit+.21*(map.b-.47));
            let dust=shoulder*(.269+.634*gritWash)*(.718+.587*particle);
            let cured=.71+wear*.341+map.g*.233;
            base*=vec3f(1.038,1.009,.996)*cured;
            base=mix(base,vec3f(.36,.296,.229)*(.727+.489*grit),dust*.436);
            paving*=1.-.19*shoulder-.127*particle*shoulder;
            radiance=0.;
          }else if(k==29u||stencil){
            let uncovered=damage.r*.73+damage.g*.576;
            let coverage=smoothstep(.227,.454,map.r*.664+grit*.321+streak*.054-uncovered*.395);
            let chips=smoothstep(.183,.468,wave+.184*(map.b-.526)-.167*damage.g);
            let opacity=sat((.627+.373*chips)*coverage*(1.-.454*uncovered));
            base=mix(vec3f(.287,.277,.262),base,opacity);
            paving*=.784+.226*smoothstep(.16,.532,map.r);
          }
          wet+=.052*rut;
        }
        if(k==31u){
          let q=abs(fract(planar*vec2f(2.,2.))-.5);
          paving*=1.-.27*smoothstep(.468,.5,max(q.x,q.y));
        }
        if(k==111u){
          let warning=abs(fract(p.uv*vec2f(11.631,2.913))-.5);
          let ridge=(1.-smoothstep(.132,.353,warning.x))*(1.-smoothstep(.272,.376,warning.y));
          paving*=(.861+.246*ridge)*(1.-.18*smoothstep(.48,.5,warning.y));
        }
        if(k==32u){paving*=.39+.61*step(.43,fract(p.uv.y*19.));}
        base*=max(.23,grains*paving*(.849+.27*wear));
        wet=film*clamp(wet+.712+(wear-.49)*1.82+(map.g-.5)*1.37+.42*(wave-.5),.05,1.);
        var pool=0.;
        if(road){
          let relative=pt.xz-floor(view.car.xz);
          let range=max(abs(relative.x),abs(relative.y));
          if(range<32.&&abs(view.car.y-pt.y)<16.){
            let trail=textureSampleLevel(surfaces,clampS,relative/64.+.5,6,0.);
            traces=trail*(1.-smoothstep(26.,31.9,range));
            if(view.car.y<340.){
              // A crossing can carry a second road directly above this one.
              let error=abs((trail.b*34.-17.)-(pt.y-view.car.y));
              traces=vec4f(traces.rg,0.,traces.a)*(1.-smoothstep(.673,1.627,error));
            }
          }
          let snow=smoothstep(365.,453.,pt.y)*step(pt.z,-1320.);
          let lateral=select(p.uv.x,996.-pt.x,k==68u);
          let mm=roadDepth(wear,map.g,lateral,film*(1.-.928*snow),n);
          pool=smoothstep(.387,.91,mm+.081*(map.b-.5))*(1.-traces.r);
          let sweep=traces.r*(.411+.374*smoothstep(.19,.857,mm));
          wet=max(max(wet,.216*cover.x*view.weather.x)*(1.-sweep),.985*pool);
          base*=1.-traces.a*(.445+.286*grit);
          base*=1.-.115*traces.r;
        }else{wet*=.643;}
        let puddle=smoothstep(.312,.851,wet);
        base*=1.-wet*.43;
        rough=mix(rough,.057+.149*map.r+.044*map.g,sat(wet*1.18));
        rough=mix(rough,.049+.022*map.g,pool);
        let aggregate=vec3f(grit-.487,0.,map.r-.48)*(.141-.097*puddle)+vec3f(map.b-.5,0.,wave-.5)*.104;
        let crest=traces.g*film;
        let wake=vec3f(wave-.52,0.,map.g-.482)*crest*.255;
        n=normalize(n+(aggregate*.526+vec3f(facets.x,0.,facets.y))*(1.-.937*pool)+wake);
        rough=sat(rough+.138*crest+.07*traces.a);
        base+=vec3f(.116,.128,.138)*crest*pool*(.576+.921*grit);
        if(blossomDensity>.001&&dist<113.){
          let swept=sin(.127*p.uv.y)*.103+.188*sin(.054*p.uv.y+.061)+.071*sin(.194*p.uv.y);
          let width=abs(p.uv.x+swept);
          let wheel=min(abs(width-1.656),abs(width-3.24));
          let side=smoothstep(2.991,5.416,width+.263*(map.g-.5));
          let draft=.683+.417*wear+.339*wave+.143*sin(.176*p.uv.y+.639*p.uv.x)+.193*sin(.296*p.uv.y-.371*p.uv.x);
          let clumps=smoothstep(.386,.634,wave*.57+wear*.43);
          let track=mix(.13,1.,smoothstep(.104,.346,wheel));
          let spread=sat((.041+.34*clumps+.63*side)*track*draft);
          let fade=blossomDensity*(1.-smoothstep(79.,113.,dist));
          let fall=textureSampleBias(plants,repeatS,pt.xz*.343+vec2f(map.g*.004,0.),19,-.72).rgb;
          let color=vec3f(.941,.652+.139*fall.g,.808+.153*fall.b);
          let mass=sat(fall.r*spread*fade)*(1.-.967*max(traces.r,traces.a));
          base=mix(base,color*(.881+.172*grit)*(1.-wet*.18),mass);
          rough=mix(rough,.68-.173*film,mass);
          wet*=1.-.719*mass;
        }
        if(view.weather.y>.1&&pt.y<425.){
          if(road&&dist<34.&&view.quality.x>.5){
            let grid=pt.xz*3.67;
            let seed=hash(floor(grid));
            let local=fract(grid)-.5+(fract(seed*vec2f(15.,27.))-.5)*.37;
            let age=fract(t*2.472+seed*8.32);
            let radial=length(local);
            let ring=exp(-sq((radial-age*.374)*28.))*sin((radial-age*.374)*51.);
            let amplitude=(1.-age)*ring*view.weather.y*puddle*(1.-cover.x)*(1.-smoothstep(16.,34.,dist));
            n=normalize(n+vec3f(local.x,0.,local.y)*amplitude*.74);
            base+=vec3f(.047)*max(.0,amplitude);
          }
          let splash=textureSample(noiseTex,repeatS,pt.xz*.268+vec2f(.013*t,.026*t));
          n=normalize(n+vec3f(splash.r-.487,0.,splash.a-.5)*.087*view.weather.y*(1.-cover.x)*(1.-.739*pool));
        }
      }}
      case 28u:{if(built){
        // The erosion bake stores world-space slope with the windward
        // snow line. A single azimuth wraps from east to west at the crater.
        let cone=textureSampleBias(surfaces,repeatS,p.uv,4,-.61);
        let xz=cone.rg*2.-1.;
        n=normalize(vec3f(xz.x,sqrt(max(.002,1.-dot(xz,xz))),xz.y));
        let timber=smoothstep(241.,596.,pt.y+53.*n.x-52.*n.z);
        let rock=mix(vec3f(.238,.314,.252),vec3f(.299,.271,.258),timber);
        let frost=mix(vec3f(.772,.819,.881),vec3f(.924,.931,.94),cone.b);
        base=mix(rock,frost,cone.b);
        occlusion*=clamp(p.surface.a*5.1,.293,1.);
        radiance=0.;
      }}
      case 170u:{if(built){
        let ridges=textureSample(surfaces,repeatS,p.uv.yx*vec2f(.833,.469),3).rgb;
        let flecks=textureSample(noiseTex,repeatS,p.uv*vec2f(.966,4.261)).rgb;
        base*=(.341+1.445*ridges.b)*(.581+.716*flecks.b);
        let stripped=smoothstep(.571,.877,.551*ridges.b+.631*flecks.g);
        base+=vec3f(.265,.202,.126)*stripped;
        let tangent=vec3f(.99776,0.,.06695);
        let crossGrain=cross(n,tangent);
        n=normalize(n+crossGrain*(ridges.r-.5)*1.035+tangent*(ridges.g-.5)*.52);
        wet=film*.481;
      }}
      case 171u:{if(built){
        let q=p.uv;
        let run=textureSample(noiseTex,repeatS,q*.419).rgb;
        let dust=textureSample(noiseTex,repeatS,q*3.494).rgb;
        let radius=length(q)+.026*(run.r-.5);
        let band=radius*24.31+.172*run.g;
        let ring=sin(6.28318*band)*(1.-smoothstep(.188,.731,fwidth(band)));
        let checks=abs(fract(atan2(q.x,q.y)*.964+1.184+.113*(run.g-.5))-.5);
        let split=(1.-smoothstep(.001,.016,checks))*smoothstep(.256,.794,radius);
        let cut=.792+.221*dust.r+.109*ring+.153*run.g;
        let core=smoothstep(.453,.633,radius+.114*(run.g-.5));
        base*=mix(vec3f(.864,.612,.489),vec3f(1.116,1.068,1.04),core)*cut*(1.-.714*split);
        n=normalize(n+(dust-.5)*.11);
        wet=film*.351;
      }}
      case 172u:{if(built){
        let trim=select(p.local.xy,p.local.xz,abs(n.y)>.621);
        let color=textureSample(noiseTex,repeatS,trim*vec2f(.135,2.366)).rgb;
        let grain=textureSample(noiseTex,repeatS,trim*vec2f(.721,9.39)+color.rg*.167).rgb;
        base*=.628+.466*color.g+.311*grain.b;
        n=normalize(n+(grain-.5)*.094);
        wet=film*.27;
      }}
      case 205u,206u:{if(built||roadOnly){
        // Polished cement with cut expansion joints, old tyre rubber and
        // a lighter paste over coarse stone. Retain the actual rolling traces.
        let p2=pt.xz-vec2f(1770.,507.5);
        let wear=textureSample(noiseTex,repeatS,p2*.0572).rgb;
        let cloud=textureSample(noiseTex,repeatS,p2*.137).rgb;
        let dust=textureSampleBias(surfaces,repeatS,p2*.574,18,-.84).rgb;
        let sand=textureSample(noiseTex,repeatS,p2*2.03).rgb;
        let mineral=wear.b*.571+cloud.g*.429;
        let grain=(sand.r-.5)*.128+(dust.b-.5)*.176;
        let mortar=vec2f(9.,5.167);
        let split=abs(fract(p2/mortar+.5)-.5)*mortar;
        let line=1.-smoothstep(.004,.011+.000762*dist,min(split.x,split.y));
        let crack=.239+mineral*.21+grain*.244;
        let stripe=select(.937,1.06,mineral>.576);
        let fromStraight=length(vec2f(max(abs(pt.x-1810.5)-40.5,0.),pt.z-507.5))-20.666667;
        let entry=select(fromStraight,486.833333-pt.z,pt.y<14.4&&pt.x<1770.);
        let path=abs(entry)+.163*(cloud.b-.5);
        let tire=abs(abs(path-3.412)-.817);
        let paths=1.-smoothstep(.096,.714,tire);
        let boundary=abs(path-7.75);
        let rim=max(1.-smoothstep(0.,1.165,boundary),1.-smoothstep(.03,.51,boundary));
        let gutter=(1.-smoothstep(.03,.421,boundary))*(.513+.353*cloud.g);
        let stain=smoothstep(.433,.718,cloud.r*.794+wear.g*.346+grain);
        let remnant=paths*(.148+.757*stain)+.471*rim;
        let discoloration=smoothstep(.567,.756,mineral+.27*(wear.r-.475)+grain*.497);
        let close=1.-smoothstep(15.,79.,dist);
        var roughness=.314+.132*(cloud.g-.5)+.089*(wear.r-.486)-.068*paths;
        let rubbed=min(.41,.201*remnant+.062*stain+.194*gutter);
        let relative=pt.xz-floor(view.car.xz);
        if(max(abs(relative.x),abs(relative.y))<32.&&abs(view.car.y-pt.y)<12.){
          let map=textureSampleLevel(surfaces,clampS,relative/64.+.5,6,0.);
          let error=abs((map.b*34.-17.)-(pt.y-view.car.y));
          traces=map*(1.-smoothstep(.61,1.61,error))*(1.-smoothstep(25.,31.97,length(relative)));
        }
        base*=max(.14,1.+(mineral-.491)*.367+(cloud.r-.461)*.115+grain*close-(rubbed+.071*discoloration)-
                   line*crack*close-.592*traces.a);
        if(k==206u){base*=stripe*(1.-.232*smoothstep(.741,.902,sand.r));roughness+=.097;}
        occlusion*=1.-rim*.273;
        let standing=film*sat(1.1+(wear.r-.56)*1.907+(cloud.r-.557)*.751);
        wet=standing*(1.-.477*traces.r);
        let fine=(dust.xy-.5)*.089+(sand.xy-.5)*.047;
        let wetSlope=(cloud.xy-.5)*.047+(wear.rg-.5)*.015;
        let wave=mix(fine*close,wetSlope,.854*wet);
        n=normalize(n+vec3f(wave.x,0.,wave.y));
        rough=mix(roughness,.109+.039*grain,wet);
        base*=1.-.393*wet;
      }}
      case 207u,208u,210u:{if(built){
        let q=textureSample(noiseTex,repeatS,planar*.147).rgb;
        let dust=textureSampleBias(surfaces,repeatS,planar*.913,18,-.71).rgb;
        let wash=textureSample(noiseTex,repeatS,planar*vec2f(.327,.033)).g;
        let fine=textureSample(noiseTex,repeatS,planar*.812).rgb;
        let cement=k==207u;
        let scale=vec2f(2.25,1.2);
        let band=abs(fract(planar/scale+.5)-.5)*scale;
        let close=1.-smoothstep(19.,72.,dist);
        let seam=1.-smoothstep(.004,.012+.001*dist,min(band.x,band.y));
        let hole=abs(fract(planar/(scale*.5))-.5)*scale*.5;
        let dotmark=1.-smoothstep(.016,.028+.00066*dist,length(hole));
        let dirty=smoothstep(.519,.754,.694*wash+.356*q.g+.26*(fine.b-.48));
        let weathering=.286*(q.r-.513)+.206*(fine.r-.462)+.291*(dust.b-.53)-.187*dirty;
        base*=max(.191,1.+weathering*select(.417,1.,cement)-select(0.,seam*.148+dotmark*.36,cement)*close);
        rough+=.121*(fine.r-.416);
        n=normalize(n+(fine.rgb-.5)*select(.061,.128,cement)*close);
        if(k==210u){
          let flute=fract(pt.x*4.782);
          let lip=smoothstep(.137,.348,flute)-smoothstep(.673,.896,flute);
          let groove=1.-smoothstep(.26,.467,abs(flute-.5));
          base*=1.-close*.284*lip;
          n=normalize(n+vec3f(-.489*groove*sign(flute-.5)*close,0.,0.));
        }
      }}
      case 209u:{if(built){
        let line=abs(n.y);
        radiance*=.562+1.393*line;
      }}
      case 213u:{if(built){if(!opaqueOnly){
        let grid=abs(fract(planar*vec2f(8.,13.3))-.5);
        if(max(grid.x,grid.y)<.434){discard;}
      }}}
      case 166u:{if(built){
        // Streaks follow gravity below old paint chips. The intact enamel
        // keeps a second, much sharper lobe in wet weather.
        let q=textureSample(noiseTex,repeatS,planar*1.12).rgb;
        let rainmark=textureSample(noiseTex,repeatS,vec2f(pt.x+pt.z,pt.y)*vec2f(.61,.057)+q.g*.017);
        let dust=textureSample(surfaces,repeatS,planar*.671,0).rgb;
        let freckles=smoothstep(.591,.829,.519*dust.r+.251*q.b+.5*rainmark.r);
        let rust=smoothstep(.677,.863,.71*freckles+.294*q.g)*select(1.,.271,p.flags.x==48.);
        let filmStrength=film*(1.-.511*rust);
        let intact=base*(.773+.154*rainmark.g+.152*q.r+.116*dust.b);
        base=mix(intact,vec3f(.194,.094,.047)*(.47+.716*q.b),rust*.811);
        n=normalize(n+(dust-.5)*(.052+rust*.451));
        rough=clamp(rough+.114*(rainmark.g-.5)+.235*rust,.253,.961);
        wet=max(wet,filmStrength*.79);
        metal*=1.-.796*rust;
      }}
      case 181u,182u,183u:{if(built){
        // The intrados is unrolled by arc length. A wall uses the surveyed
        // railway axes so that mortar stays level across successive spans.
        let xz=pt.xz+vec2f(2942.158,571.9972);
        let u=dot(xz,vec2f(-.12186934,-.99254615));
        let v=dot(xz,vec2f(.99254615,-.12186934));
        let across=abs(n.x)>.64;
        let meters=select(vec2f(select(v,u,across),pt.y-141.60154),p.uv,k==183u);
        let tangent=select(vec3f(.99254615,0.,-.12186934),vec3f(-.12186934,0.,-.99254615),across);
        let grit=textureSample(surfaces,repeatS,meters*.781,0).rgb;
        let grain=textureSample(noiseTex,repeatS,meters*2.735).rgb;
        let seep=textureSample(noiseTex,repeatS,meters*vec2f(.281,.023)+grit.rg*.041).rgb;
        let patina=textureSample(surfaces,repeatS,meters*vec2f(.122,.046)+seep.br*.061,0).rgb;
        let salts=smoothstep(.638,.814,seep.g*.416+patina.r*.379+grain.r*.231+grit.b*.212);
        let runs=smoothstep(.636,.828,seep.g*.475+patina.g*.568+grit.g*.236);
        let rising=1.-smoothstep(143.24,149.79,pt.y+seep.b*2.+grain.g);
        let carbon=select(0.,.132+.142*patina.g-.161*smoothstep(1.19,3.69,abs(v)),k==183u);
        let stain=sat(.596*runs+.283*rising+.141*seep.b);
        if(k!=182u){
          let warped=meters+(grit.rg-.5)*.0042+(seep.bg-.5)*.006;
          let row=warped.y/.084;
          let stretcher=fract((floor(row)+.35)*.5)>.5;
          let stretch=select(.124,.238,stretcher);
          let bond=vec2f(warped.x/stretch+select(.421,.029,stretcher),row);
          let brick=floor(bond);
          let center=fract(bond)-.5;
          let edge=(.5-abs(center))*vec2f(stretch,.084);
          let w=clamp(fwidth(meters)*.527,vec2f(.0005),vec2f(.022));
          let width=.0047+.0019*grain.r;
          let mask=smoothstep(width-w,width+w,edge);
          let show=1.-smoothstep(.067,.227,max(w.x,w.y)*2.+length(fwidth(meters))*.47);
          let filler=1.-mix(.837,mask.x*mask.y,show);
          let tone=hash(brick);
          let iron=hash(brick+vec2f(21.3,-44.7))-.5;
          let fired=base*mix(vec3f(1.),vec3f(.621+.659*tone+iron*.116,.662+.596*tone,.78+.414*tone-iron*.19),.894*show);
          base=mix(fired,vec3f(.623,.543,.491)*(.743+grit.g*.35),filler);
          let lip=sign(center)*(1.-smoothstep(vec2f(width+.001),vec2f(width+.011),edge))*mask;
          let normalShift=tangent*lip.x+vec3f(0.,lip.y,0.);
          n=normalize(n+normalShift*show*.577);
          occlusion*=1.-.301*filler;
        }
        let variegated=base*(.488+.397*grit.b+.319*grain.r+.193*patina.b+.13*seep.r);
        let scale=mix(variegated,vec3f(.765,.729,.675)*(.716+grain.r*.417),salts*.657);
        let green=mix(scale,vec3f(.103,.115,.036)*grit.b,sat((rising+.39*n.y)*(.469+patina.r*.413)));
        base=green*(1.-.551*stain)*(1.-carbon);
        n=normalize(n+(grit-.5)*.367+(grain-.5)*.169);
        rough=clamp(rough+.297*(grit.b-.5)-.245*stain,.369,.996);
        wet=film*select(.627+.346*runs,.092,k==183u);
      }}
      case 167u:{if(built){
        let grain=textureSample(surfaces,repeatS,planar*.587,0).rgb;
        let broken=textureSample(surfaces,repeatS,planar*.291+grain.gb*.029,0).rgb;
        let damp=textureSample(noiseTex,repeatS,planar*.108+broken.rg*.031);
        let wick=1.-smoothstep(53.94,60.41,pt.y+(damp.g-.5)*4.681);
        let moss=smoothstep(.638,.894,.72*damp.g+.421*grain.b+.33*wick+.268*n.y);
        let paint=mix(base,vec3f(.139,.179,.053)*(.62+broken.b*.843),moss*.823);
        base=paint*(.311+.49*grain.b+.361*broken.b+.213*damp.g)*(1.-.329*wick);
        n=normalize(n+(grain-.5)*.467+(broken-.5)*.475);
        rough=clamp(rough+.243*(grain.r-.5),.264,.961);
        wet=max(wet,.798*wick);
      }}
      case 187u:{if(built){
        let slope=p.uv/1.742;
        let baseInk=textureSampleBias(surfaces,repeatS,slope,21,-.428).rgb;
        let relief=textureSampleBias(surfaces,repeatS,slope,22,-.379).rgb;
        let patchTone=textureSample(noiseTex,repeatS,pt.xz*.111).rg;
        let dm=dpdx(pt);let dn=dpdy(pt);
        let da=dpdx(slope);let db=dpdy(slope);
        let handed=sign(da.x*db.y-db.x*da.y);
        let fwd=dm*db.y-dn*da.y;
        let right=dn*da.x-dm*db.x;
        let mag=inverseSqrt(max(vec2f(.00000000001),vec2f(dot(fwd,fwd),dot(right,right))));
        let bumps=(relief.xy-.5)*mag*handed;
        let blade=normalize(n+fwd*bumps.x+right*bumps.y);
        n=normalize(mix(n,blade,.83*(1.-smoothstep(5.,84.,dist))));
        let spring=vec3f(.882+patchTone.g*.271,.931+patchTone.r*.153,1.034);
        let soil=textureSample(noiseTex,repeatS,pt.xz*.012+vec2f(.43,.93)).rgb;
        let young=smoothstep(.227,.812,soil.r*.51+patchTone.g*.29+.184*soil.b);
        base*=baseInk*spring*mix(vec3f(.963,1.024,1.163),vec3f(1.287,1.296,1.102),young);
        occlusion*=.72+.384*relief.z;
        wet=film*(.247+.349*relief.z);
        rough=.684-.291*wet;
      }}
      case 188u:{if(built){
        let veins=textureSample(noiseTex,repeatS,planar*11.741).rgb;
        n=normalize(n+.143*(veins-.5));
        base*=.848+.254*veins.g;
        rough=.656-.261*film;
        wet=film*.482;
      }}
      case 189u:{if(built){
        let clay=textureSample(surfaces,repeatS,planar*.448,0).rgb;
        let wear=textureSample(noiseTex,repeatS,planar*1.011).g;
        let ruts=textureSample(noiseTex,repeatS,p.uv*vec2f(1.182,.295)).rgb;
        let gully=abs(abs(p.uv.x+.127*(ruts.g-.5))-.646);
        let gravel=textureSample(surfaces,repeatS,planar*1.711,18).rgb;
        let grass=smoothstep(.107,.428,gully+.427*(wear-.5)+.287*(ruts.b-.5));
        let sand=base*(.521+clay.r*.404+gravel.r*.478+.258*ruts.b);
        let verge=vec3f(.352,.383,.178)*(.516+.773*clay.g+.361*wear);
        base=mix(sand,verge,grass*(.694+.277*ruts.r));
        n=normalize(n+(clay-.5)*.267+(gravel-.5)*.393);
        wet=film*(.472+.353*(1.-grass));
      }}
      case 190u,191u,193u,194u,198u,199u,202u,203u:{if(built){
        let layer=select(select(select(23,24,k>=193u),27,k>=198u),28,k>=202u);
        // Nobori use two printed faces. Mirror only within the flag's
        // atlas column so the name reads correctly on either approach.
        let back=(2.*floor(p.uv.x*8.)+1.)*.125-p.uv.x;
        let inkUV=vec2f(select(p.uv.x,back,k==203u&&dot(p.normal,V)<0.),p.uv.y);
        let ink=textureSampleBias(surfaces,repeatS,inkUV,layer,-.559).rgb;
        let weave=textureSample(noiseTex,repeatS,planar*12.91).rgb;
        base*=ink*(.943+.104*weave.g);
        radiance*=.187+dark*2.021;
        wet=.271*film;
        if(k==191u||k==194u||k==199u||k==203u){
          let d=dpdx(pt);let e=dpdy(pt);
          let face=cross(d,e);
          let soft=face*inverseSqrt(max(1e-18,dot(face,face)));
          n=normalize(n+.363*soft*sign(dot(n,soft))+.051*(weave-.5));
          rough=.724;
          transmitted+=base*(.122+.166*sat(dot(-n,view.sun.xyz)));
        }
      }}
      case 211u,212u:{if(built){
        let art=textureSampleBias(surfaces,repeatS,p.uv,29,-.743).rgb;
        let grain=textureSample(noiseTex,repeatS,planar*5.18).r;
        base*=art*(.978+.052*grain);
        radiance*=select(.244+1.14*dark,.817+1.59*dark,k==212u);
        wet=film*.18;
      }}
      case 204u:{if(built){
        // Polished high points on cast iron catch the light. The enamel
        // sits below the raised lands and traps a film of rainwater.
        let art=textureSampleBias(surfaces,repeatS,p.uv,28,-.391).rgb;
        let grain=textureSample(noiseTex,repeatS,planar*4.131).rgb;
        let raised=smoothstep(.078,.23,dot(art,vec3f(.294,.592,.114)));
        let h=raised*.96+.12*grain.r;
        let tx=dpdx(pt);let ty=dpdy(pt);
        let left=cross(ty,n);let back=cross(n,tx);
        let t=dot(tx,left);
        let slope=left*dpdx(h)+back*dpdy(h);
        n=normalize(n-clamp(sign(t)*.003/max(abs(t),1.e-8)*slope,vec3f(-.39),vec3f(.39)));
        base*=art*(.88+.18*grain.g);
        metal=.277+.374*raised;
        rough=.581-.196*raised;
        wet=film*(1.-.37*raised);
      }}
      case 192u:{if(built){
        // Unwrap the vertical boards in building space, with the silvered
        // ends running down to the timber sill above the stone footings.
        let wood=vec2f(p.local.x+p.local.z,p.local.y);
        let rain=textureSample(noiseTex,repeatS,wood*vec2f(1.863,.117)).rgb;
        let dry=textureSampleBias(surfaces,repeatS,wood*vec2f(.651,.417),25,-.527).rgb;
        let silver=smoothstep(.416,.86,rain.b*.211+.637*dry.b+.349*rain.g);
        let run=smoothstep(.533,.853,.427*rain.r+.697*rain.g);
        let feet=.63*(1.-smoothstep(4.63,6.227,pt.y+(rain.r-.5)*.857));
        let trim=mix(base,vec3f(.511,.428,.362),.369*silver);
        base=trim*(.389+.939*dry.b+.202*rain.g-.283*run)*(1.-feet);
        let tangent=vec3f(n.z,0.,-n.x);
        n=normalize(n+tangent*(dry.r-.5)*1.216+vec3f(0.,.746*(dry.g-.5),0.));
        rough=clamp(rough+.096*(dry.b-.5)-.275*feet,.233,.955);
        wet=max(feet,film*(.131+.217*rain.r));
      }}
      case 195u:{if(built){
        // Capillary wetting and the old high-water marks along the quay.
        let grain=textureSample(surfaces,repeatS,planar*.432,0).rgb;
        let deposit=textureSample(noiseTex,repeatS,planar*vec2f(.692,.13)+grain.rb*.064).rgb;
        let line=pt.y-4.5+.146*(grain.g-.5)+.183*(deposit.g-.5);
        let crust=(1.-smoothstep(.03,.141,abs(line-.423)))*smoothstep(.21,.726,grain.r);
        let growth=1.-smoothstep(.097,.687,line+.551*(deposit.b-.5));
        let soaked=1.-smoothstep(.281,1.47,line-.441*deposit.r);
        let slab=base*(.316+.673*grain.b+.237*deposit.g);
        let plant=vec3f(.127,.183,.066)*(.547+.814*grain.b+.357*deposit.g);
        base=mix(slab,plant,growth*.771)*(.993-.293*soaked)+crust*vec3f(.168,.144,.128);
        n=normalize(n+(grain-.5)*(.324+.372*growth));
        rough=.74+.133*grain.b-soaked*.246;
        wet=max(.689*film,soaked*.921);
      }}
      case 196u:{if(built){
        let grain=textureSample(surfaces,repeatS,planar*1.917,0).rgb;
        let clay=textureSample(noiseTex,repeatS,planar*.438).rgb;
        let streak=textureSample(noiseTex,repeatS,planar*vec2f(2.41,.127)).rgb;
        let rain=smoothstep(.529,.827,clay.r*.613+streak.g*.48);
        base*=vec3f(.72+.281*grain.b+.217*clay.g)*(1.-.179*rain);
        n=normalize(n+(grain-.5)*.34+(clay-.5)*.076);
        rough=.874;
        wet=film*(.164+.213*rain);
      }}
      case 184u:{if(built){
        let leafVeins=textureSample(noiseTex,repeatS,planar*3.75).rgb;
        let red=textureSample(noiseTex,repeatS,planar*.92).rgb;
        base*=(.819+.186*leafVeins.b+.157*red.g)*(.73+.27*sat(n.y+.7));
        n=normalize(n+(leafVeins-.5)*.391);
        wet=film*.747;
      }}
      case 185u:{if(built){
        let ink=textureSampleBias(surfaces,repeatS,p.uv,20,-.634).rgb;
        let speckle=textureSample(noiseTex,repeatS,planar*6.17).rgb;
        let eyeLine=sat(dot(n,V));
        let bead=.927+.136*speckle.b;
        base*=ink*bead;
        let beam=distance(pt,view.car.xyz);
        let reflectance=(1.-smoothstep(12.,126.,beam))*eyeLine*eyeLine;
        radiance*=(.143+1.159*dark+4.373*dark*reflectance)*bead;
        wet=film*.317;
        rough+=.037*(speckle.g-.5);
      }}
      case 186u:{if(built){
        let pulse=fract(t*.822-p.flags.y);
        let blink=1.-smoothstep(.123,.198,min(abs(pulse-.253),abs(pulse-.582)));
        radiance*=.061+blink*(1.26+1.76*dark);
        rough=.281;
      }}
      case 169u:{if(built){
        let lamp=textureSample(noiseTex,repeatS,planar*1.841).g;
        radiance*=(.069+2.536*dark)*(.782+.413*lamp);
        wet=.253*film;
      }}
      case 162u:{if(built){
        // Grains of volcanic rock, lichen on the shoulders and a thin film
        // of water collecting in upward-facing folds and on stair edges.
        let q=textureSample(surfaces,repeatS,planar*.872,0).rgb;
        let pits=textureSample(noiseTex,repeatS,planar*4.82).rgb;
        let vein=textureSample(noiseTex,repeatS,worldUV*.324+vec2f(.813,.163)).rgb;
        let growth=smoothstep(.611,.803,.479*vein.g+.32*q.b+.256*pits.g+.123*n.y);
        let stone=.577+.467*q.b+.284*pits.g+.17*vein.g;
        base*=stone;
        base=mix(base,vec3f(.277,.352,.131)*stone,growth*(.144+.517*sat(n.y)));
        n=normalize(n+vec3f(q.r-.5,pits.r-.5,q.g-.5)*.139);
        wet=film*(.27+.483*sat(n.y));
        rough-=wet*.418;
      }}
      case 240u:{if(built){
        var paper=p.uv;
        if(p.uv.x<.75&&p.uv.y<.5){
          // Keep each coffee, tea and juice in its original bottle size.
          let id=floor(p.uv.x*16./3.)+4.*floor(p.uv.y*8.);
          var swap=id;
          if(p.flags.y==1.){
            if(id==1.||id==11.){swap=12.-id;}
            if(id==5.||id==6.){swap=11.-id;}
          }
          if(p.flags.y==2.){
            if(id==7.||id==10.){swap=17.-id;}
            if(id==2.||id==9.){swap=11.-id;}
          }
          paper+=vec2f((swap%4.-id%4.)*.1875,(floor(swap*.25)-floor(id*.25))*.125);
        }
        let ink=textureSampleBias(surfaces,repeatS,paper,34,-.732).rgb;
        base*=ink;
        radiance*=(.412+1.473*dark)*(.617+.383*abs(dot(n,V)));
        wet=film*.135;
      }}
      case 241u:{if(built){
        let ceramic=select(vec3f(.914,.907,.868),vec3f(.783,.071,.102),p.flags.y<.5);
        let dust=textureSample(noiseTex,repeatS,planar*2.74);
        let soil=(1.-smoothstep(.08,.562,p.local.y))*(.193+.369*dust.b);
        base*=select(ceramic,vec3f(.115,.264,.572),p.flags.y>1.5)*(.928+.151*dust.g)*(1.-soil);
        rough+=soil*.427;
        wet=film*(.27+.6*sat(n.y));
      }}
      case 234u:{if(built){
        // Silk-screened enamel and translucent acrylic share the same press
        // sheet. The ballast heats the centre of a backlit panel slightly.
        let ink=textureSampleBias(surfaces,repeatS,p.uv,33,-.663).rgb;
        let stipple=textureSample(noiseTex,repeatS,planar*4.931).g;
        base*=ink*(.939+.101*stipple);
        let lightbox=smoothstep(.36,.78,radiance);
        radiance*=(.196+dark*(1.724+.351*lightbox))*(.943+.085*stipple);
        wet=film*.51;
        rough-=lightbox*.091;
      }}
      case 235u:{if(built){
        let unit=round(p.uv.x*.25);
        let q=p.uv-vec2f(unit*4.,0.);
        let r=length(q);
        let phase=hash(vec2f(unit,p.flags.y*13.));
        let sec=t+34.9*phase;
        let spin=sin(sec*.318)*7.433+phase*6.28;
        let wash=roll(q,spin);
        let curl=textureSample(noiseTex,repeatS,wash*.42+phase).g;
        let sleeve=textureSample(noiseTex,repeatS,roll(q*.51,-spin*.879)+curl*.31).b;
        let depth=smoothstep(-.736,.432,-q.y+wash.y*.326+curl*.434-.453);
        let folds=smoothstep(.42,.618,sleeve+.13*wash.x);
        let load=mix(mix(vec3f(.166,.527,.687),vec3f(.711,.237,.139),phase),vec3f(.866,.81,.733),folds);
        base*=mix(vec3f(.086,.119,.148),load*curl,depth)*(1.-.673*smoothstep(.62,.97,r));
        base+=vec3f(.273,.294,.288)*smoothstep(.651,.767,r)*(1.-smoothstep(.853,.963,r));
        n=normalize(n+vec3f(q.x*.331,.517*q.y,.001));
        rough=.193;
      }}
      case 236u:{if(built){
        let pole=p.local.xz-vec2f(-4.156,5.091);
        let turn=atan2(pole.x,pole.y)*.159155;
        let slide=fract(turn+.183*t+p.local.y*1.897);
        let aa=clamp(.014+.57*fwidth(turn+p.local.y*1.897),.021,.111);
        let blue=1.-smoothstep(.113-aa,.113+aa,abs(slide-.25));
        let red=1.-smoothstep(.113-aa,.113+aa,abs(slide-.75));
        base*=mix(mix(vec3f(1.,.945,.853),vec3f(.029,.283,1.),blue),vec3f(1.,.047,.015),red);
        radiance*=.272+1.52*dark;
      }}
      case 237u,238u:{if(built){
        let brick=k==238u;
        let horizontal=abs(n.y)>.71;
        let surface=select(vec2f(p.local.x+p.local.z,p.local.y),p.local.xz,horizontal);
        let pitch=select(select(vec2f(6.25,12.5),vec2f(3.125),horizontal),vec2f(4.428,12.561),brick);
        let scaling=surface*pitch;
        let row=floor(scaling.y);
        let joint=scaling+vec2f(select(0.,.5*(row%2.),brick),0.);
        let edge=fract(joint)-.5;
        let gauge=select(vec2f(.027,.04),vec2f(.024,.067),brick);
        let amount=1.-smoothstep(.137,.769,length(fwidth(scaling)));
        let boundary=smoothstep(.5-gauge*1.7,.5-gauge*.637,abs(edge));
        let grout=max(boundary.x,boundary.y)*amount;
        let grain=textureSample(noiseTex,repeatS,surface*1.581).rgb;
        let body=textureSample(noiseTex,repeatS,surface*vec2f(.518,.116)+p.flags.y).g;
        let stone=hash(floor(joint)+p.flags.y*43.14)-.5;
        base*=.748+.297*body+.176*grain.b+stone*amount*select(.127,.218,brick);
        base=mix(base,select(vec3f(.283,.241,.221),vec3f(.536,.469,.391),brick),grout*.724);
        let right=normalize(select(vec3f(n.z,.0001,-n.x),vec3f(1.,0.,0.),horizontal));
        let down=cross(right,n);
        let roll=sin(3.14159*boundary)*sign(edge)*amount;
        n=normalize(n+.287*(roll.x*right-roll.y*down)+(grain-.5)*select(.051,.187,brick));
        wet=film*select(.73,.517,brick);
        rough=clamp(rough+grout*.226+.13*(grain.g-.5)-.277*wet,.137,.947);
      }}
      case 239u:{if(built){
        let fibers=textureSample(noiseTex,repeatS,planar*11.307).rgb;
        base*=.907+.178*fibers.b;
        transmitted+=base*(.064+.199*sat(dot(-n,view.sun.xyz)));
        n=normalize(n+.087*(fibers-.5));
        wet=film*.332;
      }}
      case 163u,230u:{if(built){
        if(k==230u){
          let art=textureSampleBias(surfaces,repeatS,p.uv,30,-.516).rgb;
          let f=cross(dpdx(pt),dpdy(pt));
          let face=f*inverseSqrt(max(1e-18,dot(f,f)));
          n=normalize(.47*n+.53*face*sign(dot(n,face)));
          base*=art;
          transmitted+=base*(.083+.173*sat(dot(-n,view.sun.xyz)));
          rough=.786;
        }
        let yarn=textureSample(noiseTex,repeatS,planar*9.731).rgb;
        let loops=vec2f(73.,158.)*planar;
        let thread=sin((loops.y+.31*cos(loops.x*6.2832))*6.2832);
        let ink=1.-smoothstep(.13,.67,length(fwidth(loops)));
        base*=(.875+.198*yarn.g+.131*ink*thread);
        n=normalize(n+vec3f(.062*(yarn.r-.5),ink*(.149*thread),0.));
        wet=.249*film;
      }}
      case 164u,165u:{if(built){
        var st=p.uv;
        if(k==164u){
          st=vec2f(floor(st.x*.5)*.25+.004+.242*(st.x%2.),.006+.737*st.y);
          let hem=smoothstep(.007,.019,min(p.uv.x%2.,1.-(p.uv.x%2.)));
          occlusion*=.734+.266*hem;
          n=normalize(n+vec3f(.139*cos(p.uv.x*17.+.61*t+6.*p.uv.y),0.,0.));
        }
        let ink=textureSampleBias(surfaces,repeatS,st,17,-.621).rgb;
        base*=ink*(.84+.252*textureSample(noiseTex,repeatS,planar*2.1).g);
        radiance*=.25+2.793*dark;
        wet=film*.249;
      }}
      case 160u,161u:{if(built){
        // Horizontal staining under the cast beams and vertical wash below
        // a damp patch use coordinates that follow the gradient of the cut.
        let grid=p.uv;
        let grade=textureSample(noiseTex,repeatS,grid*.041+vec2f(.287,.913)).rgb;
        let drips=textureSample(noiseTex,repeatS,grid*vec2f(.931,.041)+grade.g*.023).rgb;
        let sand=textureSample(noiseTex,repeatS,planar*1.242).rgb;
        let basalt=textureSample(surfaces,repeatS,grid*vec2f(.409,.377)+grade.r*.093,0).rgb;
        let grain=textureSample(surfaces,repeatS,planar*.759,0).rgb;
        let rain=drips.g*.45+grade.b*.617+drips.r*.187;
        let seep=smoothstep(.583,.881,rain+grade.g*.183);
        let spot=smoothstep(.55,.729,(grade.g*.31+basalt.b*.431+.216*grain.b+.172*sand.g+.104*drips.b));
        let pale=vec3f(.527,.544,.382);
        let leaf=mix(vec3f(.119,.106,.051),vec3f(.296,.363,.136),grade.g);
        if(k==160u){
          let mixTone=.782+.086*sand.r+.157*grade.g+.143*grain.b+.073*drips.b;
          let pits=smoothstep(.73,.926,sand.g*.844+grain.b*.363);
          let rust=smoothstep(.577,.866,.568*drips.r+.526*grade.r+.151*grain.b);
          let chalk=smoothstep(.829,.932,.573*grade.g+.331*drips.r+.231*sand.b);
          let scum=spot*seep*(.206+.418*sat(n.y));
          base*=mixTone*(1.-pits*.326-.339*seep);
          base=mix(base,mix(pale,leaf,rust),scum);
          base*=mix(vec3f(1.),vec3f(.942,.711,.496),rust*.674);
          base+=vec3f(.106,.097,.073)*chalk;
          n=normalize(n+vec3f(grain.r-.5,sand.b-.508,grain.g-.5)*.196);
          wet=film*(.19+.34*seep+.19*sat(n.y));
          rough=mix(.854,.394,wet);
        }else{
          let cell=.5-abs(fract(grid)-.5);
          let cavity=smoothstep(.042,.188,min(cell.x,cell.y));
          let growth=smoothstep(.364,.695,spot*.58+grade.g*.354+basalt.b*.331+.111*drips.r);
          let dirt=mix(vec3f(.292,.254,.201),vec3f(.45,.394,.353),grade.r);
          let outcrop=mix(dirt,leaf,growth);
          let relief=clamp(basalt.b*1.516+.641*grain.b-.121,.288,1.663);
          base=outcrop*relief*(1.-.277*seep);
          occlusion*=.46+.54*cavity;
          n=normalize(n+vec3f(basalt.r-.5,grain.r-.494,basalt.g-.5)*1.13);
          wet=film*(.383+.382*seep);
          rough=.953-.359*wet;
        }
      }}
      case 142u:{if(built){
        // Plywood shutter joints, tie sleeves and water seeping down from
        // the bearing course. Keep the joints plumb along the graded wall.
        let g=shedSpace(pt);
        let wall=abs(n.y)<.738;
        let along=abs(n.z)>abs(n.x);
        let coord=select(vec2f(g.x,g.z),vec2f(select(g.z,g.x,along),g.y),wall);
        let board=coord/vec2f(1.875,.911);
        let id=floor(board);
        let q=fract(board);
        let m=textureSample(noiseTex,repeatS,planar*.28).rgb;
        let pores=textureSample(noiseTex,repeatS,planar*2.433).rgb;
        let wash=textureSample(noiseTex,repeatS,coord*vec2f(.687,.061)).rgb;
        let wear=textureSample(noiseTex,repeatS,coord*vec2f(2.794,.034)).g;
        let joint=min(.5-abs(q.x-.5),.5-abs(q.y-.5));
        let groove=1.-smoothstep(.001,.013+.009*m.g,joint);
        let tie=(fract(board*vec2f(3.,2.))-.5)*vec2f(.625,.455);
        let r=length(tie);
        let fade=1.-smoothstep(11.,39.,dist);
        let hole=(1.-smoothstep(.009,.024,r))*fade;
        let toe=1.-smoothstep(.09,1.82,g.y);
        let stain=smoothstep(.572,.769,.431*wash.g+.241*m.g+.301*wear+.168*toe);
        let line=(1.-smoothstep(.011,.111,joint))*wash.g;
        let dirt=.224*toe+.161*line+.212*stain;
        let face=.928+.143*hash(id)+.377*(m.r-.51)+.249*(wash.g-.468)+.211*(pores.r-.49);
        base*=face*(1.-.321*groove*fade-.671*hole)*(1.-dirt);
        let lichen=smoothstep(.54,.866,.411*m.r+.267*wash.r+.217*pores.g+.29*toe);
        base=mix(base,vec3f(.176,.212,.126),lichen*.813);
        base=mix(base,vec3f(.316,.191,.093),stain*(.397+.192*wear));
        let relief=vec3f(select(.0,tie.x,along),tie.y,select(tie.x,.0,along));
        n=normalize(n+(pores-.5)*.127+(m-.5)*.079+relief*hole*49.);
        occlusion*=.99-.374*toe-.246*smoothstep(4.22,6.256,g.y)*(1.-smoothstep(6.31,6.77,g.y));
        rough=clamp(rough+.116*(pores.b-.54)-film*.201,.275,1.);
        wet=film*(.369+.327*stain);
      }}
      case 177u,178u,179u:{if(built){
        let woody=p.flags.w>.5;
        let local=select(p.local,p.local.xzy,woody);
        let curls=textureSample(noiseTex,repeatS,planar*.174).rgb;
        let spore=textureSample(noiseTex,repeatS,worldUV*1.673).rgb;
        let mottled=textureSample(surfaces,repeatS,planar*.819,1).rgb;
        let barkUV=local.xy+vec2f(.82,-.162)*local.z;
        let relief=textureSample(surfaces,repeatS,barkUV*vec2f(1.313,.78),3).rgb;
        let age=curls.g*.67+spore.b*.193+.257*mottled.g;
        let soil=smoothstep(-.065,.196,p.local.y);
        if(k==178u){
          let r=length(p.uv);
          let growth=r+.0024*spore.g+.019*curls.r;
          let cycles=growth*562.;
          let weight=1.-smoothstep(1.39,3.43,fwidth(cycles));
          let annual=.561+.435*cos(cycles+2.*spore.b);
          let ray=atan2(p.uv.y,p.uv.x);
          let split=abs(sin(ray*4.+.525*sin(8.*ray)+.025*spore.r));
          let crack=(1.-smoothstep(.01,.105,split))*smoothstep(.041,.187,r);
          base*=(.751+.437*curls.b)*(.907+weight*.174*(annual-.541))*(1.-crack*.793);
        }else{
          base*=.29+1.513*relief.b;
          n=normalize(n+vec3f(relief.r-.5,spore.r-.51,relief.g-.5)*.76);
        }
        let stain=.394*(1.-soil)+.198*sat(n.y)*select(1.,.517,k==178u);
        let takeover=select(smoothstep(.482,.758,age+stain),.971,k==179u);
        let newGrowth=mix(vec3f(.113,.124,.057),vec3f(.45,.467,.184),sat(.683*spore.g+.591*mottled.g));
        base=mix(base,newGrowth,takeover);
        n=normalize(n+(spore-.5)*(.314+.448*takeover));
        occlusion*=.37+.622*soil;
        wet=film*.574;
        rough-=.331*wet;
      }}
      case 144u:{if(built||urbanOnly){
        // Roof UVs measure metres along the first course and up the pitch.
        // Attenuate the ridges once the projected width approaches one pixel.
        let glaze=textureSample(noiseTex,repeatS,(pt.xz+pt.y*.231)*.112);
        let tiles=p.uv*vec2f(3.396,4.269);
        let f=fract(tiles);
        let aa=length(fwidth(tiles));
        let amount=(1.-smoothstep(.224,.622,aa))*select(0.,1.,n.y>.658);
        let joint=smoothstep(.419,.499,abs(f.y-.5))+.7*smoothstep(.421,.491,abs(f.x-.5));
        let color=hash(floor(tiles)+p.flags.y);
        let rollTop=exp(-sq((f.x-.234)*7.33));
        let tilt=.345*sin(f.x*6.283)+.213*sin(f.x*12.566-1.496);
        let tangent=normalize(vec3f(n.z,.000001,-n.x)+vec3f(.00001,0.,0.));
        let face=cross(n,tangent);
        base*=(.797+.346*glaze.g)*mix(.94,.959+.081*rollTop+.197*(color-.5)-.244*joint,amount);
        wet=.79*film;
        rough=.518-.264*wet-.12*rollTop*amount+.119*(glaze.x-.5);
        n=normalize(n+amount*(tangent*tilt+face*(.031-.297*exp(-sq((f.y-.948)*19.))))+.061*(glaze.rgb-.5));
      }}
      case 145u,146u:{if(built||urbanOnly){
        let local=p.local;
        let plaster=textureSample(noiseTex,repeatS,planar*1.23);
        let a=(local.x+local.z);
        let weathering=textureSample(noiseTex,repeatS,vec2f(.149*a,.027*local.y)+p.flags.y);
        let shutter=k==146u;
        let cedars=fract(p.flags.y)>.683;
        let repeat=select(select(5.843,.431,cedars),14.785,shutter);
        let courses=vec2f(a*select(.486,6.721,cedars&&!shutter),local.y*repeat);
        let aa=fwidth(courses);
        let e=fract(courses);
        let groove=smoothstep(vec2f(.423),vec2f(.5),abs(e-.5))*(1.-smoothstep(vec2f(.04),vec2f(.415),aa));
        let emboss=(.21*sin(6.283*e.y)+.157*cos(12.566*e.y))*(1.-smoothstep(.117,.617,aa.y));
        let streak=.165*smoothstep(.65,.93,weathering.g+.154*plaster.b);
        let foot=smoothstep(.15,.794,local.y);
        let across=normalize(vec3f(n.z,.0001,-n.x));
        base*=(.777+.242*plaster.g+.163*weathering.r-streak-.164*groove.x-.217*groove.y)*(.86+.14*foot);
        n=normalize(n+.069*(plaster.rgb-.5)+vec3f(0.,emboss*select(.228,1.,shutter),0.)+across*(groove.x*.073));
        rough=mix(rough,rough*.779,film);
        occlusion*=.759+.233*foot;
      }}
      case 108u,173u,197u:{
        if((built||roadOnly)&&k==197u){
          // Unwrap the shop fronts by survey station. Derivatives are taken
          // on the continuous pavement, before indexing the 55 m strips.
          let st=vec2f((p.uv.y-664.)/.055,(abs(p.uv.x)-4.2)/.068);
          let strip=u32(clamp(floor(st.x*.001),0.,11.));
          let offset=f32(strip%4u)*128.+select(0.,512.,p.uv.x>0.);
          let location=vec2f(st.x-f32(strip)*1000.+12.,clamp(st.y,-2.,122.)+4.+offset);
          let field=textureSampleGrad(surfaces,repeatS,location/1024.,26,dpdx(st)/1024.,dpdy(st)/1024.);
          let strength=(1.-smoothstep(11.74,12.321,abs(p.uv.x)))*(1.-smoothstep(48.,126.,dist));
          occlusion*=mix(1.,field[strip/4u],strength);
        }
        let mineral=textureSample(noiseTex,repeatS,planar*.271);
        let pores=textureSample(noiseTex,repeatS,planar*1.79);
        let vertical=abs(n.y)<.77;
        let lines=select(planar.x+planar.y,p.uv.y,distance(p.local.xz,pt.xz)<.05&&vertical);
        let expansion=smoothstep(.493,.4998,abs(fract(lines*.24)-.5));
        let wash=textureSample(noiseTex,repeatS,vec2f(lines*.142,pt.y*.022)).g;
        let scar=1.-smoothstep(.049,.093,length(fract(vec2f(lines*.91,pt.y*1.4))-.5));
        base*=(.786+.21*mineral.g+.157*pores.r-.152*expansion-.209*scar)*(.763+.35*wash);
        wet=film*.48;
        rough=.772-.326*wet+.08*(pores.g-.5);
        n=normalize(n+.121*(pores.rgb-.5));
      }
      case 115u:{if(built){
        if(p.flags.w<0.){base=vec3f(1.,.057,.011);}
        radiance*=.346+.721*dark;
      }}
      case 110u:{if(built||urbanOnly){
        let panel=office(p.uv,p.flags.y,n,V,base,dark);
        base=panel.glass;
        transmitted=panel.emit;
        rough=panel.rough;
        metal=panel.metal;
        n=normalize(n+panel.bow);
      }}
      case 109u:{if(built){
        let dotGrid=vec2f(p.uv.y*23.4,pt.y*27.2);
        let detail=1.-smoothstep(.24,.96,fwidth(dotGrid.x));
        let holes=1.-smoothstep(.236,.396,length(fract(dotGrid)-.5));
        let seam=smoothstep(.446,.493,abs(fract(pt.y*2.976)-.5));
        base*=(.814+(detail*.116-.481*detail*holes)-.225*seam);
        rough=.591-.288*film;
      }}
      case 55u:{if(built){
        let loam=textureSample(noiseTex,repeatS,pt.xz*.134);
        let sand=textureSample(noiseTex,repeatS,pt.xz*.613);
        let stroke=sin((pt.x+pt.z*.126)*81.+loam.g*2.216)*.046;
        base*=.758+.125*loam.g+.286*sand.r+stroke;
        rough=.839-.217*film;
        n=normalize(n+(sand.rgb-.5)*.244);
      }}
      case 43u:{if(built){
        // The lap in the folded sheet lies just behind each third support.
        // Use the road station for the joint and metres for the wear.
        let x=p.uv.x*2.594;
        let y=p.uv.y;
        let seed=p.flags.y*2.338;
        let zinc=textureSample(noiseTex,repeatS,vec2f(.047*x+seed,.512*y)).rgb;
        let chips=textureSample(noiseTex,repeatS,vec2f(x*.593+seed,y*.612)).rgb;
        let grit=textureSample(noiseTex,repeatS,vec2f(2.174*x,3.112*y)).rgb;
        let joint=(fract((p.uv.x+.041)/3.+.5)-.5)*7.782;
        let dx=max(.0003,fwidth(x));
        let close=1.-smoothstep(.073,.419,dx);
        let lap=(1.-smoothstep(.0,.004+dx,abs(joint)))*min(1.,.014/dx);
        let stain=exp(-abs(joint)*23.)*(1.-smoothstep(.42,.76,y));
        let splatter=.43*zinc.g+.342*chips.b+.229*grit.g;
        let chalk=smoothstep(.37,.693,zinc.b);
        let edge=exp(-abs(y-.388)*84.)+exp(-abs(y-.752)*127.);
        let spot=smoothstep(.61,.783,splatter+.129*edge+.117*stain);
        let trough=.7*exp(-sq((y-.558)*19.))+.24*exp(-sq((y-.388)*18.));
        let heel=1.-smoothstep(.378,.571,y);
        let loss=smoothstep(.464,.737,zinc.r*.485+chips.r*.31+grit.b*.139+heel*.174);
        base*=.926+.132*grit.g-.094*chalk-.218*trough-.126*heel-.265*loss;
        base=mix(base,vec3f(.493,.253,.123),spot*.853);
        base*=1.-.477*lap-.233*stain;
        let turn=smoothstep(.0,.002+dx,joint)-smoothstep(.004,.014+dx,joint);
        rough=.267+.074*chips.g+.167*chalk+.254*spot;
        metal=.134+.31*loss;
        wet=film*(.327+.27*sat(n.y));
        let d=vec3f(-n.z,0.,n.x);
        n=normalize(n+(grit-.5)*.046+close*(turn*.157+lap*.059)*d);
      }}
      case 242u,244u:{if(built){
        if(!opaqueOnly&&k==244u){
          let decal=textureSampleBias(signs,clampS,p.uv*vec2f(1.,.25),-.538);
          if(decal.a<.47){discard;}
          let roughness=textureSample(noiseTex,repeatS,p.local.xy*1.521+pt.xz*.161);
          let enamel=textureSample(noiseTex,repeatS,p.local.xy*.284+pt.xz*.113);
          let dust=.254*smoothstep(.452,.749,enamel.g*.781+roughness.r*.287);
          base*=decal.rgb*(.891+.113*roughness.g-dust);
          rough=.392+.14*dust;
          radiance=.062;
        }
        // Light returns towards the vehicle. An observer standing to one
        // side sees an ordinary lens. Both beams use their live shadow maps.
        let delta=view.car.xyz+vec3f(0.,.701,0.)-pt;
        let direction=normalize(delta);
        let span=length(delta);
        let align=sat(dot(direction,V));
        let toward=.127+.873*pow(align,136.);
        let cosine=abs(dot(n,direction));
        let grid=planar*362.;
        let radius=length(fract(grid)-.5);
        let shape=1.-smoothstep(.224,.42,radius);
        let grain=mix(.793+.317*shape,1.,smoothstep(.572,1.17,length(fwidth(grid))));
        base*=grain;
        if(span<97.&&view.lampState.w>.001&&view.lightClip.w<.5){
          let light=projectedLight(pt,n,0u)+projectedLight(pt,n,1u);
          let maxReturn=select(3.31+4.26*toward,1.241+1.171*toward,k==244u);
          let intensity=min(light*(5.17+span*.687)*select(1.,.436,k==244u),maxReturn)*view.lampState.w;
          let back=toward*(.526+.474*cosine)*(.103+.897*dark);
          radiance+=intensity*back*grain;
        }
        wet=film*.257;
      }}
      case 243u:{if(built){
        let salt=textureSample(noiseTex,repeatS,planar*vec2f(1.287,.54)).rgb;
        let pitting=textureSample(noiseTex,repeatS,planar*2.81).rgb;
        let rust=smoothstep(.648,.827,.417*salt.g+.537*pitting.r+.164*max(0.,.7-p.local.y));
        base*=.867+.203*pitting.g-.079*salt.r;
        base=mix(base,vec3f(.455,.26,.17),rust);
        rough+=.31*rust;
        wet=film*(.28+.32*sat(n.y));
      }}
      case 67u:{if(built){
        let upvc=textureSample(noiseTex,repeatS,planar*.242);
        let run=textureSample(noiseTex,repeatS,planar*vec2f(.471,.037));
        let chips=textureSample(noiseTex,repeatS,planar*1.843);
        let rust=smoothstep(.671,.926,upvc.g*.42+run.b*.541+chips.b*.218);
        base=mix(base*(.689+.211*upvc.r+.473*run.g),vec3f(.431,.21,.123),rust);
        rough+=.162*(upvc.b-.5)-film*.18;
        n=normalize(n+.146*(chips.rgb-.5));
      }}
      case 12u:{if(built){
        let ripple=textureSample(noiseTex,repeatS,pt.xz*vec2f(.081,.194)+t*vec2f(.005,.014));
        let wave=textureSample(noiseTex,repeatS,pt.zx*.019-vec2f(t*.003,.0)).g;
        let capillary=textureSampleLevel(noiseTex,repeatS,pt.xz*vec2f(.004,.019)+t*vec2f(-.004,.016),1.7);
        let shelter=select(1.,.286,p.flags.x==54.);
        n=normalize(n+(vec3f(ripple.g-.5,0.,ripple.b-.5)*.191+vec3f(wave-.5,0.,wave-.5)*.137+vec3f(capillary.b-.5,0.,capillary.g-.5)*.343)*shelter);
        wet=1.;
      }}
      case 74u:{if(built){
        let current=select(pt.xz*.55,uv*vec2f(.84,.38),abs(n.y)<.56)+vec2f(.016,.192)*t;
        let ripples=textureSample(noiseTex,repeatS,current);
        let steam=textureSample(noiseTex,repeatS,current*.28+pt.x*.287);
        let wave=sin((distance(p.local.xz,vec2f(-3.73,1.76))-.861*t)*7.17);
        n=normalize(n+.391*(ripples.rgb-.5)+.157*(steam.bgr-.5)+vec3f(.038*wave,0.,-.036*wave));
        base*=.711+.411*ripples.g+.16*steam.b;
        wet=1.;
      }}
      case 40u:{if(built){
        let brick=vec2f(uv.x*.96+floor(uv.y*2.02)*.5,uv.y*2.02);
        let mortar=abs(fract(brick)-.5);
        let pores=textureSample(noiseTex,repeatS,uv*.193);
        base*=.49+.54*pores.g+.29*pores.r+.17*hash(floor(brick))-.17*smoothstep(.475,.5,max(mortar.x,mortar.y));
        occlusion*=.476+.524*smoothstep(0.,1.091,p.local.y);
      }}
      case 38u:{if(built){
        let oil=textureSample(noiseTex,repeatS,p.local.xz*.031);
        let fleck=textureSample(noiseTex,repeatS,p.local.xz*.321);
        let tile=abs(fract(p.local.xz*.453+.5)-.5);
        let joint=smoothstep(.494,.499,max(tile.x,tile.y));
        base*=.734+.213*oil.g+.318*fleck.b-.38*joint;
        wet=.541+oil.g*.316;
        rough=.314-fleck.g*.119+joint*.258;
        n=normalize(n+.011*(fleck.rgb-.5));
        let wall=max(abs(p.local.x),abs(p.local.z));
        occlusion*=1.-.72*smoothstep(7.73,9.924,wall);
      }}
      case 35u:{if(built){
        let f=textureSample(noiseTex,repeatS,planar*vec2f(.19,.368)).rgb;
        let a=textureSample(noiseTex,repeatS,planar*.0534).g;
        let seam=smoothstep(.69,.93,sin(pt.y*5.107+a*4.32+f.g*2.86)*.5+.5);
        let moss=smoothstep(.353,.783,a*.56+.37*f.g+.436*n.y);
        let spray=select(1.-smoothstep(54.,89.,pt.y),1.-smoothstep(86.,126.,pt.y),pt.x>0.);
        let wash=select(0.,exp(-.0191*sq(dot(pt.xz-vec2f(140.,-197.5),vec2f(.55,.83516)))),pt.x>0.);
        base=mix(base,vec3f(.295,.364,.171),moss*(1.-.721*wash));
        base*=(.638+.433*f.b+.375*a-.14*seam)*(1.-spray*.261);
        n=normalize(n+(f-.5)*.624);
        rough-=spray*.312;
        wet=max(wet,.881*wash);
        occlusion*=.705+.24*max(0.,n.y);
      }}
      case 13u:{if(built){if(!opaqueOnly){
        let a=p.uv.y-t;
        let seed=p.surface.r;
        let u=p.surface.g;
        let width=p.uv.x*2.-1.;
        let travel=vec2f(seed*9.3+width*.048,a*.229+seed*4.1);
        let column=textureSample(noiseTex,repeatS,travel);
        let stria=textureSample(noiseTex,repeatS,travel*vec2f(3.038,2.79)+column.bg*.024);
        let mist=textureSample(noiseTex,repeatS,travel*vec2f(7.94,4.67)+stria.gb*.021);
        let breadth=.428*column.g+.342*stria.g+.23*mist.b;
        let rib=smoothstep(.021,.461,1.-abs(width));
        let stream=breadth+.086*rib-.134*width*width+.278*(mist.b-.514);
        let breaking=smoothstep(.057,.625,u)*smoothstep(.09,.372,seed+.054);
        if(stream<.176+breaking*.354){discard;}
        let bubbles=smoothstep(.076,.682,u*.517+stria.g*.427+.363*mist.b-.238);
        let water=mix(vec3f(.282,.388,.373),vec3f(.931,.969,.988),bubbles);
        base=water*clamp(.32+.85*breadth+.179*mist.g+.067*stria.b,.372,1.);
        n=normalize(n+vec3f(stria.b-.5,mist.g-.239,column.b-.5)*1.133);
        let falloff=smoothstep(.076,.637,stream);
        occlusion*=.727+.273*falloff;
        radiance=(.037+.139*breaking)*bubbles*falloff;
        metal=0.;
        rough=.397+.426*bubbles;
      }}}
      default:{}
    }
  }
  if(terrain||roadOnly||urbanOnly){
    if(k==31u||k==11u||k==6u||k==29u||k==18u){
      let shade=site.r;
      occlusion*=1.-shade*select(.273,.419,k==31u||k==18u);
    }
    if(pt.z< -1310.&&pt.y>318.){
      let high=smoothstep(1310.,1581.,-pt.z);
      let raw=textureSample(noiseTex,repeatS,planar*.062+pt.y*.004);
      let field=textureSample(noiseTex,repeatS,worldUV*.0097);
      let crystals=textureSample(noiseTex,repeatS,planar*.819);
      let depth=high*smoothstep(363.,453.,pt.y);
      let drift=(field.g-.46)*.47+(raw.b-.5)*.39+.143*(crystals.r-.48);
      var snow=0.;
      if(terrain&&(k==7u||k==26u||k==27u||k==91u)){
        // Measure accumulation on the unbroken slope before fine
        // normal mapping. Wind strips the raised ribs and fills gullies.
        let slopeN=normalize(p.normal);
        let slope=sat(slopeN.y+.094*slopeN.z);
        let bank=pt.y+141.*drift-42.*(1.-slope);
        let mass=high*smoothstep(359.,461.,bank);
        let folded=pt*vec3f(.001914,.00157,.001739);
        let bed=textureSampleLevel(atlas3D,repeatS,folded,0.);
        let facies=textureSampleLevel(atlas3D,repeatS,folded.yzx*4.972+bed.gra*.119,0.);
        let joint=textureSampleLevel(atlas3D,repeatS,folded.zxy*vec3f(12.2,17.1,8.3)+facies.bga*.221,0.);
        let broken=.362*(field.g-.51)+.146*(raw.b-.496)+.061*(crystals.r-.48);
        let scar=.362*(bed.r-.491)+.292*(bed.g-.48)+.217*(facies.r-.498);
        let rib=.132*(n.y-slopeN.y)+scar;
        let wind=.229*(joint.r-.5)+.318*(joint.g-.474);
        let angle=select(.657,.438,k==91u);
        let shelf=smoothstep(angle-.046,angle+.054,slope+broken+rib+wind);
        snow=mass*shelf;
        let dark=vec3f(.286,.264,.266)*clamp(1.+wind*2.+.347*(facies.g-.46)+scar,.427,1.54);
        base=mix(base,dark,.421*mass);
        let ice=normalize(slopeN+(facies.rgb-.483)*.197+vec3f(joint.g-.47,0.,joint.b-.5)*.121);
        n=normalize(mix(n,ice,snow*.94));
        base=mix(base,base*vec3f(.769,.781,.844),high);
      }
      if(k==95u){
        let course=textureSample(noiseTex,repeatS,p.uv*vec2f(.0068,.054));
        let layers=vec2f(p.uv.x,p.uv.y+.583*course.g+.217*raw.g-.34);
        let cut=textureSampleBias(surfaces,repeatS,layers/8.32,5,-.744).rgb;
        let rime=textureSample(surfaces,repeatS,layers*vec2f(.071,.053)+.423,5).rgb;
        let blend=smoothstep(.234,.769,course.b)*.889;
        let ice=mix(cut,rime,blend);
        let dust=smoothstep(-.021,.539,p.uv.y+.238*(raw.g-.5)+.274*(crystals.r-.5));
        let depth=clamp(1.-ice.z+.141*(raw.r-.436),.01,1.);
        let compact=(1.-smoothstep(.168,1.,n.y))*(.129+.189*depth);
        let across=normalize(vec3f(-n.z+.00001,0.,n.x));
        let tangent=cross(across,n);
        let face=1.-smoothstep(.574,.92,n.y);
        let striation=ice.xy-.5;
        let grain=textureSample(surfaces,repeatS,layers*.693,5).xy-.5;
        let roughIce=vec2f(striation.x,striation.y+(course.b-.49)*.257)+grain*.369;
        n=normalize(n+(.274+face*.616)*(across*roughIce.x+tangent*roughIce.y));
        occlusion*=mix(.403,.998,dust)*(.989+.053*raw.b)*(1.136-.255*depth);
        base=mix(vec3f(.386,.346,.285),vec3f(.449,.677,.881),dust);
        snow=(1.-compact)*(.514+.486*dust);
      }
      if(leaf||k==72u){
        let luminance=dot(base,vec3f(.21,.714,.076));
        let lit=smoothstep(.054,.489,luminance);
        let load=smoothstep(.79,1.217,.55*n.y+.436*raw.g+.176*field.b+drift+lit*.26);
        snow=depth*load*(.249+lit*.529);
        base*=vec3f(.898,.972,.962);
        occlusion*=1.+.179*snow;
      }
      if(k==6u||k==29u||k==11u||k==43u){
        let side=abs(p.uv.x);
        let bank=smoothstep(3.853,4.976,side+drift*.74);
        let median=(1.-smoothstep(.047,.541,side+drift*.42))*.403;
        let track=min(abs(side-1.621),abs(side-3.234));
        let grit=smoothstep(.34,.63,raw.g*.53+crystals.b*.389+field.g*.299);
        let stain=.111*grit*smoothstep(.11,.313,track);
        snow=depth*sat((bank+median+stain)*(.37+.73*grit));
        if(k==29u){snow*=.47;}
        snow*=1.-.839*traces.b;
        base*=1.-.241*traces.b;
        if(k==11u){snow=depth*(.74+drift);}
        if(k==43u){snow=depth*smoothstep(.13,.84,n.y+drift);}
      }
      if(snow>.001){
        let powder=vec3f(.896,.938,.961)*(.857+.103*raw.g+.141*crystals.b+.069*drift);
        base=mix(base,powder,snow);
        let amount=snow*select(.178,.072,leaf);
        n=normalize(n+vec3f(crystals.r-.493,raw.g-.5,crystals.a-.5)*amount);
        metal*=1.-snow;
        wet*=1.-snow;
        rough=mix(rough,.634+.21*crystals.b,snow);
      }
    }
  }
  if(exterior&&(p.flags.x==2.||p.flags.x==6.)&&(paint||k==0u)&&dist<31.){
    let s=roadSpray(p.local,u32(p.flags.z),film);
    deposited=s.mask*(1.-smoothstep(18.,31.,dist));
    let tangent=normalize(vec3f(-n.z,.001,n.x));
    base=mix(base,s.tone,deposited);
    rough=mix(rough,s.rough,deposited);
    n=normalize(n+(tangent*s.slope.x+cross(tangent,n)*s.slope.y)*deposited);
    metal*=1.-deposited;
    sparkle*=1.-deposited;
  }
  if(exterior&&(p.flags.x==2.||p.flags.x==6.)&&dist<32.&&p.local.y<1.21){
    let index=u32(p.flags.z);
    let lens=(k>=3u&&k<=5u)||k==61u||k==63u||k==75u||k==76u;
    if((paint||k==0u||lens)&&view.grid[index].scars[0].point.w>0.){
      let s=abrasion(p.local,index,lens,paint);
      let chip=s.coverage*(1.-smoothstep(18.,32.,dist));
      base=mix(base,s.tint,chip);
      deposited=max(deposited,chip);
      rough=mix(rough,.691-.261*s.steel,chip);
      metal=mix(metal,s.steel,chip);
      sparkle*=1.-chip;
      radiance*=1.-s.opacity;
      let tangent=normalize(vec3f(-n.z,.001,n.x));
      n=normalize(n+(tangent*s.slope.x+cross(tangent,n)*s.slope.y)*chip);
    }
  }
  let albedo=pow(max(base,vec3f(.004)),vec3f(2.2));
  let L=view.sun.xyz;
  let NdotL=sat(dot(n,L));
  let nv=clamp(abs(dot(n,V)),.001,1.);
  var f0=mix(vec3f(select(.04,.024,water)),albedo,metal);
  if(paint){
    let flakes=flakeColor(albedo,mixture,nv);
    f0=mix(vec3f(.029),flakes,metal)*(.891+.199*nv+sparkle*.807);
  }
  // Slanted sunlight can reach the carriageway through the open side.
  // The shadow maps contain the actual gaps between the concrete piers.
  let onDeck=pt.x>1732.48&&pt.x<1880.417&&pt.z>478.083&&pt.z<536.917&&pt.y<36.;
  let openBay=onDeck||(abs(pt.z-view.gallery.z)<13.38&&abs(pt.x-view.gallery.x)<65.)||(abs(pt.x+2942.)<22.&&abs(pt.z+572.)<99.);
  let translucent=terrain&&(leaf||(k>=103u&&k<=105u)||k==187u||k==188u);
  var shadow=1.;
  if(k!=27u&&k!=28u&&view.sun.w>0.&&(translucent||((NdotL>0.||(built&&(k==128u||k==231u)))&&(openBay||cover.x<1.)))){
    shadow=visibility(pt,n,leaf);
  }
  let transmission=cloudLight(sunMask,pt);
  let sun=view.sunlight.rgb*view.sun.w*shadow*select(1.-cover.x,1.,openBay)*transmission*select(1.,.631,insideCar);
  let hemi=mix(vec3f(.37,.291,.23),vec3f(1.),sat(n.y*.59+.41))*view.ambient.rgb;
  // The ground stores a two-height sky integral. Decode height after
  // filtering so sub-metre features survive the coarse relief information.
  let height=pt.y+96.-dot(site.ba,vec2f(256.,1.)*(255./64.));
  let groundLevel=1.-smoothstep(1.19,11.,height);
  let moment=(shelterMap.xy-.5)*.7299;
  let uphill=mix(shelterMap.w,site.g,groundLevel);
  let blocking=uphill-dot(n.xz,moment)*mix(.97,1.779,groundLevel);
  let forest=shelterMap.z;
  let above=1.-smoothstep(10.,28.,height);
  let sunless=clamp(blocking*above,0.,.938)*(1.-view.lightClip.w);
  let direction=1.-sunless*select(.648,.746,leaf);
  let bounceSun=transmission*(.218+.217*sat(n.y));
  let fern=mix(vec3f(.844,.716,.644),vec3f(.47,.577,.289),sat(forest*2.356));
  let rebound=fern*sunless*(view.ambient.rgb*.188+view.sunlight.rgb*view.sun.w*bounceSun*.061);
  var indirect=mix(hemi*(.857+.143*transmission)*direction+rebound,vec3f(.058,.064,.077),cover.x);
  if((built||urbanOnly||family==5u)&&p.flags.x==69.){
    // Shop luminaires stay inside the walls. Add the short-range fill from
    // the nearest strip above each aisle before evaluating the surface BRDF.
    let fitting=mix(vec3f(1.,.719,.419),vec3f(.781,.899,1.),p.flags.z);
    let x=p.local.x;
    let pitch=mix(1.78,3.061,p.flags.z);
    let level=mix(2.673,2.961,p.flags.z)+p.flags.w;
    let dx=x-pitch*round(x/pitch);
    let dz=p.local.z-mix(1.19,3.218,step(2.22,p.local.z));
    let h=level-p.local.y;
    let drop=1./(1.+.347*(dx*dx+dz*dz+h*h));
    let interiorLight=(.413+.641*drop)*(.739+.239*n.y);
    indirect+=fitting*interiorLight*(.603+.281*dark);
  }
  if(built&&k==183u){
    // Light reflected from the grass on both sides of the shallow vault.
    let radial=abs(dot(pt.xz+vec2f(2942.158,571.997),vec2f(.99254615,-.12186934)));
    let mouth=smoothstep(.17,3.59,radial);
    let earth=vec3f(.142,.158,.091)*view.sunlight.rgb*view.sun.w*sat(L.y)*transmission;
    indirect+=(earth+view.ambient.rgb*.314)*(.42+.56*mouth);
  }
  if(built&&k==235u){f0=vec3f(.086);}
  if(built&&(k==133u||k==134u)){f0=vec3f(.017,.015,.014);}
  if(built&&k==128u){
    let rim=pow5(1.-nv);
    let wrap=sat((dot(n,L)+.324)/1.324)-NdotL;
    let fill=view.ambient.rgb*(.096-.097*n.y);
    indirect+=fill+sun*(vec3f(.286,.208,.165)*wrap+vec3f(.079,.042,.022)*rim);
    indirect+=vec3f(.049,.032,.027)*(.53+.47*sat(n.y+.142));
    f0=vec3f(.0221);
  }
  if(terrain&&(leaf||(k>=103u&&k<=105u)||k==187u||k==188u)){
    // Transmitted sunlight through the leaf blade is strongest when
    // looking toward the sun. Absorption is weaker in the yellow-green band.
    let forward=sat(dot(L,-V));
    let tissue=vec3f(1.031,1.14,.681);
    let scattered=pow(forward,5.)*.232+pow(forward,31.)*.277;
    let wrap=sat(.41-.59*dot(n,L));
    let through=(wrap*.087+scattered)*(.114+.886*shadow);
    indirect+=view.sunlight.rgb*view.sun.w*transmission*tissue*(.008+through);
  }
  indirect+=vec3f(.576,.731,1.)*view.skyState.y*(1.-cover.x)*(.773+.227*n.y);
  indirect+=view.fair.rgb*.144*max(0.,n.y*.6+n.z*.377+.157)*(1.-cover.x);
  let sheen=select(.0,1.,paint||mirror||wet>.3||metal>.63);
  var localGloss=vec3f(0.);
  if(!cabin&&dist<174. && !leaf && (dark>.005||view.weather.y>.03||view.weather.w>.1||distance(pt,view.car.xyz)<7.)){
    if(hero||otherCar){
      let scale=select(max(dark,max(view.weather.w*.25,view.weather.y*.56)),.672,view.lightClip.w>.5);
      if(otherCar){
        let angle=sat(dot(n,normalize(view.car.xyz-pt+vec3f(0.,.67,0.))));
        indirect+=headlights(pt,n,cover.x)*(.064+.34*angle);
      }
      if(view.lightClip.w>.5){
        indirect+=bulbs(pt,n,V,sheen)*scale;
      }else if(scale>.005){
        localGloss=carLights(pt,n,V,albedo,f0,rough)*scale*occlusion;
      }
    }else if(!cabin){
      let fade=1.-smoothstep(117.,174.,dist);
      indirect+=lights(pt,n,V,sheen,cover.x)*fade;
    }
  }
  if(terrain&&k>=83u&&k<=86u&&dark>.154&&dist<79.){
    indirect+=bulbs(pt,normalize(-n+vec3f(.002,-.231,0.)),V,0.)*dark*.673;
  }
  if(cabin){
    let upward=sat(n.y*.58+.45);
    let keyLight=sat(dot(n,normalize(vec3f(.51,.86,-.41))));
    indirect=hemi*(.537+upward*.83)+vec3f(.179,.188,.212)*(.746+upward+.471*keyLight)*(.863-.25*dark);
    if(dark>.013||view.weather.y>.07){
      let tint=lampField(pt,n,V,.1,.238/.61)*.61;
      let glass=textureSampleLevel(env,clampS,vec3f(n.x,.354,n.z),4.).rgb;
      let wash=min(tint+glass*.557,vec3f(1.768));
      indirect+=wash*max(dark,view.weather.y*.379);
    }
    occlusion*=.789;
  }
  let opposite=opponent&&view.lens.w>.5&&p.flags.z==view.washer.z;
  let vehicleSurface=hero||opposite;
  if(!probe&&vehicleSurface&&view.lightClip.w<.5){
    // At unit roughness the GGX convolution approximates a cosine-weighted
    // irradiance integral. It captures the color of foliage, the street and
    // lit windows even when those surfaces are behind the chase camera.
    let bounce=reflectionSample(n,5.,opposite).rgb;
    indirect+=min(bounce,vec3f(.926))*(.227+dark*.592);
  }
  if(onDeck&&cover.x>.019&&dist<223.){
    let pool=deckIllumination(pt,n,V,rough);
    let fade=(1.-smoothstep(154.,223.,dist))*sat(cover.x*1.23);
    indirect+=pool.diffuse*fade;
    let f=select(fresnel(f0,nv),vec3f(coatFresnel(nv)),paint);
    localGloss+=pool.specular*f*fade*occlusion;
  }
  if(insideCar){
    // The aperture integral includes all the windows. The key light still
    // uses the live shadow of the roof, pillars and surrounding scenery.
    indirect*=vec3f(.916,.968,1.)*(.075+windowLight*.789);
    localGloss*=.216+.482*windowLight;
  }
  var color=albedo*(indirect+NdotL*sun/pi)*occlusion*(1.-metal*.778)+localGloss;
  if(!probe){
    if(built&&k==231u){
      // Along-fibre highlights. Reconstruct the tangent from the skinned
      // surface so the two reflected lobes travel around a moving lock.
      let u=p.uv.y;
      let axis=dpdx(pt)*dpdy(u)-dpdy(pt)*dpdx(u);
      let tangent=axis*inverseSqrt(max(1.e-15,dot(axis,axis)));
      let h=normalize(L+V);
      let along=dot(tangent,h);
      let under=pow(sat(1.-sq(along-.147)),16.);
      let sheen=pow(sat(1.-sq(along+.089)),61.);
      let grazing=pow5(1.-nv);
      let tip=smoothstep(-.1,.8,dot(n,L))*mix(.63,1.,nv);
      let soft=mix(vec3f(1.),sqrt(albedo),.521);
      let shine=soft*(.0083+grazing*.024+tip*.011);
      color+=occlusion*(sun*tip*(.087*sheen*soft+.128*under*sqrt(albedo))+shine*view.ambient.rgb);
    }else if(!leaf&&NdotL>0.&&view.sun.w>0.){color+=sun*highlight(n,V,L,rough,f0);}
    if(driving&&(k==3u||k==4u||k==5u||k==61u)){
      color+=vec3f(1.,.726,.479)*pow(sat(dot(n,V)),5.)*max(.0,radiance-.53)*.024;
    }
    if(sheen>.001 || rough<.486 || wet>.08 || metal>.343){
      let R=reflect(-V,n);
      let contribution=(1.-smoothstep(16.,75.,distance(pt,select(view.car.xyz,view.grid[u32(view.washer.z)].pose.xyz,opposite))))*sat(1.-rough*.22);
      var reflectColor=view.ambient.rgb*.33;
      if(R.y>-.022&&k!=180u){reflectColor=sky(R);}
      // Parallax correction for the walls and roof of the inspection bay.
      var dir=R;
      if(view.lightClip.w>.5){
        let box=vec3f(10.,2.61,10.);
        let local=pt-view.car.xyz-vec3f(0.,2.61,0.);
        let wall=(sign(R)*box-local)/(R+vec3f(.000001));
        let reach=max(0.,min(wall.x,min(wall.y,wall.z)));
        dir=R*reach+local+vec3f(0.,1.391,0.);
      }else if(vehicleSurface){
        dir=parallax(R,pt,opposite);
      }
      let mip=clamp(sqrt(rough)*6.49-1.49,0.,5.);
      var pavement=vec3f(0.);
      if(vehicleSurface&&R.y<.221&&view.lightClip.w<.5&&(paint||k==2u||metal>.52)){
        let bounce=returnFromRoad(R,pt,dir,select(mip,.22,paint),film,select(0u,u32(p.flags.z),opposite),opposite);
        dir=bounce.dir;
        pavement=bounce.radiance;
      }
      let probeColor=reflectionSample(dir,mip,opposite).rgb+pavement;
      reflectColor=mix(reflectColor*(1.-cover.x*.966),probeColor,contribution);
      if((built||urbanOnly)&&k==110u&&p.flags.x==45.&&p.flags.z>0.&&dist<728.){
        let skyline=facadeRay(pt,R,u32(p.flags.z),reflectColor,dist);
        reflectColor=mix(skyline,reflectColor,smoothstep(512.,728.,dist));
      }
      if(water){
        let hills=smoothstep(.012,.214,R.y);
        let treeLine=vec3f(.045,.099,.116)*view.ambient.rgb*2.61;
        reflectColor=mix(treeLine,reflectColor,(.174+.677*hills)*vec3f(.516,.809,.964));
      }
      let brdf=textureSampleLevel(response,clampS,vec2f(nv,rough),0.).rg;
      if(insideCar){
        // Gloss can see the roadside through the side glass, whereas the
        // roof and dash return only a dim neutral reflection.
        let belt=smoothstep(-.632,-.129,R.y)*(1.-smoothstep(.181,.654,R.y));
        reflectColor*=.042+(.174+windowLight*.903)*belt;
      }
      let indirectSpecular=(f0*brdf.x+brdf.y)*reflectColor*occlusion;
      if(paint){
        let coat=coatFresnel(nv);
        let sharp=reflectionSample(dir,.044,opposite).rgb+pavement;
        let coatColor=mix(reflectColor,sharp,contribution);
        var highGloss=vec3f(0.);
        if(NdotL>0.&&view.sun.w>0.){highGloss=highlight(n,V,L,.088,vec3f(.041))*sun;}
        // The base sees a compressed angle inside the clear layer. Reduce
        // absorption near the normal and darken metallic paint at the edges.
        let travel=sqrt(.554+.446*nv*nv);
        let attenuation=mix(1.,travel*travel,abs(mixture));
        let under=color*attenuation+indirectSpecular*.952;
        let clear=under*(1.-coat)+coat*coatColor*sqrt(occlusion)+highGloss;
        color=mix(clear,color+indirectSpecular*.683,deposited);
      }else if(k==100u&&p.surface.r<.099&&p.surface.g>.79){
        // Dielectric clear layer over the tinted visor. The reflected
        // highlight moves with the driver's gaze as well as the body.
        let filmShift=vec3f(.732)+.253*cos(vec3f(5.38,6.72,8.46)*sqrt(.601+.399*nv*nv));
        let coat=coatFresnel(nv);
        let under=vec3f(.045,.059,.081)+sqrt(albedo)*1.28*filmShift;
        let silver=mix(under,vec3f(.922,.971,1.),coat);
        color+=reflectColor*silver*(.714+.513*windowLight)*occlusion;
      }else if(k==180u){
        // Convex, back-silvered glass. The small reflection at the front
        // face is neutral. Light from the silver traverses the tint twice.
        let one=coatFresnel(nv);
        let travel=sqrt(.554+.446*nv*nv);
        let tint=pow(albedo,vec3f(.782/travel));
        let silver=tint*(1.-one)*(1.-one)*.928;
        var mirrorSpec=vec3f(0.);
        if(NdotL>0.&&view.sun.w>0.){mirrorSpec=sun*highlight(n,V,L,.069,vec3f(.614));}
        color=reflectionSample(dir,.137,opposite).rgb*(one+silver)*mix(.767,1.,occlusion)+mirrorSpec;
      }else if(k==2u){
        // Two glass boundaries reflect incident light. The transparent
        // pass uses straight alpha, so compensate the specular part only.
        let one=coatFresnel(nv);
        let both=one+(1.-one)*one*.751;
        let tint=vec3f(.872,.976,1.);
        color=color*.61+reflectColor*tint*(both/(.621+.379*one))*occlusion;
      }else{
        let strength=select(.773,.667,road||water);
        color+=indirectSpecular*strength*select(1.,.212,cabin);
      }
    }
  }
  color+=radiance*albedo+transmitted;
  if(exterior&&k==123u){
    // The stamped face catches a narrower lobe than the brushed substrate.
    let crest=smoothstep(.461,.836,base.r);
    let glint=reflectionSample(reflect(-V,n),.477,opposite).rgb;
    color+=albedo*crest*(.141+.434*glint)*sqrt(occlusion);
  }
  if(exterior&&k==58u&&p.flags.w>325.){
    let kelvin=p.flags.w+273.;
    let curve=clamp(1./927.-1./kelvin,-.0011,.00039);
    let glow=vec3f(.84,.062,.003)*exp(curve*vec3f(21800.,25500.,30900.));
    let band=length(p.local.yz)/view.grid[u32(p.flags.z)].wheels[u32(abs(p.flags.y))-1u].axis.w;
    color+=glow*smoothstep(.351,.472,band)*(1.-.53*smoothstep(.513,.581,band));
  }
  // Short-range contact under the stationary vehicles and split wood.
  // A separate coordinate frame on each pad keeps the shadows pinned to
  // the local tire patches through probes, reflections and camera cuts.
  if(built&&k==173u){
    let q=p.uv;
    var shade=.0;
    if(q.x< -16.){
      let r=roll(q-vec2f(-24.814,36.469),.024);
      let axis=min(min(abs(r.x+3.966),abs(r.x-2.686)),abs(r.x-4.008));
      let tyre=length(vec2f(axis*.876,abs(r.y)-1.021));
      let sill=max(abs(r.x)-4.721,abs(r.y)-.732);
      let pile=max(abs(abs(q.x+25.503)-3.618)-3.007,abs(abs(q.y-40.789)-1.138)-.808);
      shade=max(.738*(1.-smoothstep(-.778,.652,sill)),.931*(1.-smoothstep(.061,.422,tyre)));
      shade=max(shade,.82*(1.-smoothstep(-.411,.256,pile)));
    }else if(q.y>61.){
      let axle=abs(abs(q.x-10.69)-.921);
      let wheel=length(vec2f(axle,abs(q.y-63.351)-.61));
      let forklift=max(abs(q.x-10.741)-1.23,abs(q.y-63.351)-.53);
      let load=max(abs(fract((q.x+14.778)/6.76)-.5)*6.76-3.,max(abs(q.y-63.51)-1.894,q.x-5.162));
      shade=max(.751*(1.-smoothstep(-.16,.31,min(load,forklift))),.93*(1.-smoothstep(.05,.316,wheel)));
    }else if(q.x<40.&&q.y>34.){
      let rel=abs(q-vec2f(26.973,39.));
      let timber=max(abs(rel.x-4.104)-3.55,rel.y-2.216);
      let post=length(rel-vec2f(8.705,4.109));
      let foot=abs(abs(rel.x-4.104)-2.316);
      shade=max(.79*(1.-smoothstep(-1.181,.826,timber)),.68*(1.-smoothstep(.297,.819,post)));
      shade=max(shade,.861*(1.-smoothstep(.073,.336,foot))*(1.-smoothstep(2.419,3.183,rel.y)));
    }
    color*=1.-shade;
  }
  var underbody=0.;
  if((built||roadOnly||urbanOnly)&&(deck||road || k==11u || k==31u || k==38u)){
    underbody=contactPatch(pt,0u);
    for(var slot=1u;slot<u32(view.washer.y);slot++){
      let rival=view.grid[slot].pose;
      if(all(abs(pt.xz-rival.xz)<vec2f(4.))){underbody=max(underbody,contactPatch(pt,slot));}
    }
    color*=1.-underbody*.969;
  }
  color=aerial(color,-V,dist,pt,p.clip.xy*view.size.zw,!probe&&!reflectedView);
  let finish=select(wet,max(wet,.251*(1.-smoothstep(.28,.51,rough))),deck);
  let reflection=select(0.,clamp(finish*(.212+.744*pow5(1.-sat(dot(n,V)))),0.,.83),deck||road||water||k==31u||k==38u)*(1.-underbody);
  var alpha=select(select(1.,.222+.65*pow5(1.-abs(dot(n,V))),k==33u),.621+.379*coatFresnel(nv),k==2u && (p.flags.x==2.||p.flags.x==5.||p.flags.x==6.));
  if(sidePane){
    let depth=(-p.uv.y-view.grid[0].column.y)*(-2.-p.uv.x);
    let rim=1.-smoothstep(.002,.0046+min(.0018,fwidth(depth)),depth);
    color=mix(color,vec3f(.117,.327,.323)*(view.ambient.rgb+.196*sun)+color*.276,rim);
    alpha=mix(alpha,.967,rim);
  }
  if(exterior&&k==2u&&p.uv.y>2.){
    // Integrate the printed conductor over the pixel footprint. As the
    // car recedes the sub-pixel copper retains its area instead of flickering.
    let coord=(p.uv.y-2.028)*16.948;
    let period=abs(fract(coord+.5)-.5);
    let px=max(.002,fwidth(coord));
    let halfWidth=.0113;
    let window=.5*px;
    let overlap=max(0.,min(halfWidth,period+window)-max(-halfWidth,period-window));
    let coverage=mix(overlap/px,halfWidth*2.,smoothstep(.37,1.,px));
    let visibility=smoothstep(.693,.973,coord)*(1.-smoothstep(15.05,15.497,coord));
    let line=coverage*visibility*(1.-smoothstep(.899,.915,abs(p.uv.x)));
    let wire=vec3f(.239,.126,.061)*(view.ambient.rgb+sun*NdotL*.408)+.119*color;
    color=mix(color,wire,line*.794);
    alpha=mix(alpha,1.,line);
  }
  if(frit>0.){
    alpha=mix(alpha,1.,frit);
    color*=1.-frit*.687;
  }
  if(exterior&&k==137u){
    let prism=.5+.5*sin(482.*p.local.x+.748*sin(273.*p.local.y));
    let close=1.-smoothstep(4.,18.,dist);
    let rib=prism*prism*close;
    let axis=normalize(n+vec3f((prism-.5)*close*.35,.026*close*sin(263.*p.local.y),0.));
    let bounce=reflectionSample(reflect(-V,axis),.076,opposite).rgb;
    alpha=.182+.296*rib+.473*pow5(1.-nv);
    color+=bounce*(.314+rib*.897);
  }
  if(exterior&&k==63u){
    alpha=.161+.546*pow5(1.-nv);
    if(p.uv.x<-.5){
      let signal=p.uv.x< -1.5;
      let face=abs(p.local.x);
      let fade=1.-smoothstep(5.,22.,dist);
      let wave=sin(face*813.+.7*sin(p.local.y*219.));
      let waviness=vec3f(wave,.316*sin(p.local.y*453.),0.);
      let glint=reflect(-V,normalize(n+waviness*.138*fade));
      let bounce=reflectionSample(glint,.143,opposite).rgb;
      let frost=sq(.5+.5*wave)*fade;
      let tint=select(vec3f(.831,.88,.894),vec3f(1.15,.271,.028),signal);
      let reflection=.222+frost*.327+.379*pow5(1.-nv);
      color=tint*(.462*color+bounce*(.43+reflection)+view.ambient.rgb*(.692+.55*frost));
      alpha=min(.932,alpha+.159+.236*frost);
    }
    if(p.uv.x>1.5){
      let radius=length(p.uv-vec2f(2.5,.5))*2.;
      let lip=exp(-sq((radius-.873)*34.));
      alpha+=.046+.407*smoothstep(.741,.946,radius)+.166*lip;
      let glint=reflect(-V,n);
      let reflection=reflectionSample(glint,.083,opposite).rgb;
      color+=reflection*(.245+.731*pow5(1.-nv)+.53*lip);
    }
  }
  var motionMask=select(select(reflection,(244.+p.flags.z)/255.,opponent),1.,hero||cabin);
  if((p.flags.x==3.||p.flags.x==8.)&&p.flags.y>0.){
    motionMask=(215.+p.flags.z*4.+p.flags.y)/255.;
  }
  return Color(vec4f(max(color,vec3f(.0001)),alpha),vec4f(n*.5+.5,motionMask));
}
@fragment fn imageDepth(p:Fragment){
  if(p.kind==63u||p.kind==137u||p.kind==14u||p.kind==216u||p.clip.w<.0091){discard;}
  if(lifted(p)&&-p.uv.y<view.grid[0].column.y){discard;}
}
@fragment fn imageF(p:Fragment)->@location(0) vec4f{
  if(p.kind==63u||p.kind==137u||p.clip.w<.0091){discard;}
  let color=surface(p,false);
  // Pack depth and driver index for correcting a rippled reflection.
  // The screen position of the tyre contact itself remains invariant.
  return vec4f(color.light.rgb,1./p.clip.w+128.*p.flags.z);
}
@fragment fn mainF(p:Fragment)->Color{return surface(p,false);}
@fragment fn probeF(p:Fragment)->@location(0) vec4f{
  return vec4f(surface(p,true).light.rgb,distance(p.world,view.eye.xyz));
}
@fragment fn probeSky(p:Screen)->@location(0) vec4f{return vec4f(sky(ray(p.uv)),12740.);}
fn particleGlass(p:Fragment)->Color{
  if(p.kind==36u){return sprayF(p);}
  if(p.kind==121u){
    let travel=view.grid[0].column.y;
    if(travel>0.&&p.uv.y<travel){return Color(vec4f(0.),vec4f(0.,0.,0.,242./255.));}
    let pane=vec2f(p.local.z,p.local.y+travel*.438);
    let V=normalize(p.world-view.eye.xyz);
    var N=normalize(p.normal);
    let r=textureSample(noiseTex,repeatS,pane*vec2f(.418,.569));
    let wear=textureSample(noiseTex,repeatS,pane*.092).r;
    let wet=view.weather.y*(1.-view.zone.x);
    let droplet=.453*smoothstep(.656,.827,r.r+.021*wear)*smoothstep(.022,.418,wet);
    N=normalize(N+droplet*(r.bgr-.5)*1.781);
    let R=reflect(V,N);
    let glass=textureSampleLevel(env,clampS,R,.964).rgb;
    let rim=pow5(1.-sat(abs(dot(V,N))));
    let scatter=vec3f(.019,.022,.028)+view.ambient.rgb*(wear*.04+.19*droplet);
    let a=.048+.286*rim+droplet*.369;
    let lip=select(0.,1.-smoothstep(.003,.0094,p.uv.y-travel),travel>.0);
    let tint=scatter+glass*(.102+.467*droplet);
    return Color(vec4f(tint+vec3f(.061,.217,.19)*view.ambient.rgb*lip,a+.551*lip),vec4f(.5,.5,1.,241./255.));
  }
  if(p.kind==119u){
    let V=normalize(p.world-view.eye.xyz);
    let R=reflect(V,normalize(p.normal));
    let glass=textureSampleLevel(env,clampS,R,.81).rgb;
    let q=length(p.uv);
    let rim=smoothstep(.784,1.,q);
    let stripe=1.-smoothstep(.046,.29,abs(p.uv.y-.41-.384*p.uv.x));
    let frame=smoothstep(-.91,-.19,p.uv.y);
    let glint=pow(sat(dot(R,view.sun.xyz)),213.)*view.sun.w;
    let color=(min(vec3f(2.),glass)*vec3f(.309,.365,.41)+vec3f(.027,.033,.041)*stripe)*frame;
    let alpha=(.063+.097*stripe+.25*rim);
    return Color(vec4f(color*(1.-rim*.87)+view.sunlight.rgb*glint*.262,alpha),vec4f(.5,.5,1.,1.));
  }
  if(p.kind==106u){
    let q=p.uv*2.-1.;
    let a=(1.-smoothstep(.0,.96,dot(q,q)))*abs(p.flags.y)*(.216+.264*p.local.z);
    let light=.073*view.horizon.rgb+view.ambient.rgb+.213*view.sunlight.rgb*view.sun.w;
    let highlight=.233+.464*p.local.y+1.93*smoothstep(.841,.991,p.local.x);
    return Color(vec4f(light*p.tint*highlight,a),vec4f(0.));
  }
  if(p.kind==82u){
    if(p.flags.x==13.){
      let uv=p.local.xz;
      let l=vec2f(abs(uv.x)-.107,uv.y-sign(uv.x)*select(.061,.073,uv.y>0.)-select(-.356,.344,uv.y>0.));
      let shadow=exp(-dot(uv*uv,vec2f(12.413,4.369)));
      let hoof=exp(-dot(l*l,vec2f(156.,117.)));
      return Color(vec4f(.014,.013,.017,.516*shadow+.412*hoof),vec4f(0.));
    }
    if(p.flags.w< -8.||p.flags.w==3.){discard;}
    let shoe=vec2f(abs(p.local.x)-.092,p.local.z-.049);
    let feet=exp(-dot(shoe*shoe,vec2f(139.,53.)));
    let fade=.67*exp(-dot(p.local.xz,p.local.xz)*13.44)+.421*feet;
    return Color(vec4f(.009,.011,.014,.714*fade),vec4f(0.));
  }
  let k=p.flags.x;
  var color=p.tint;
  let uv=p.uv;
  var alpha=p.flags.y;
  let centered=uv*2.-1.;
  if(k==20.){
    let q=uv*vec2f(.249,.231)+vec2f(p.flags.w,.026*p.flags.z);
    let detail=noise(q).g*.811+noise(q*.376).b*.189;
    alpha*=1.-smoothstep(.22,.994,length(centered)+.479-detail);
    color*=(view.ambient.xyz*1.25+view.sunlight.rgb*view.sun.w*.116)*(.65+detail*.92);
  }else if(k==66.){
    let age=p.flags.z;
    let time=view.eye.w;
    let q=(p.world-vec3f(.296,.466,.086)*time)*.479;
    let fold=textureSampleLevel(atlas3D,repeatS,q*.74,.65).rgb-.5;
    let curl=textureSampleLevel(atlas3D,repeatS,q*1.381+fold*.104+age*.027,.42).rg-.5;
    let striation=smoothstep(-.213,.136,fold.r+curl.r*.6+curl.g*.284);
    let depth=length(centered+fold.gb*.457)+curl.r*.35;
    let density=(1.-smoothstep(.072,.955,depth))*(.138+1.067*striation);
    if(density<.008){discard;}
    let v=normalize(p.world-view.eye.xyz);
    let forward=pow(sat(dot(view.sun.xyz,v)),8.);
    let key=visibility(p.world,view.sun.xyz,false)*view.sunlight.rgb*view.sun.w;
    let scatter=view.ambient.rgb*1.39+key*(.103+.368*forward);
    color*=scatter*(.913+.32*age);
    color.r+=max(0.,p.tint.r-1.)*.311;
    alpha*=density;
  }else if(k==39.){
    alpha*=1.-smoothstep(.41,.914,length(centered));
    color*=view.ambient.xyz*1.18+view.sunlight.rgb*view.sun.w*.172;
  }else if(k==21.){
    let head=1.-uv.y;
    let radius=length(vec2f(centered.x*(1.97-head),centered.y-.024));
    let hot=(1.-p.flags.z)*(.429+.541*head);
    color*=vec3f(1.136+hot*3.164,.338+hot*hot*4.47,.095+hot*hot*hot*9.62);
    alpha*=(1.-smoothstep(.031,.996,radius))*(.289+.831*head);
  }else{
    alpha*=.824*(1.-smoothstep(.53,.996,abs(centered.x)))*(.5+.648*noise(uv*vec2f(.221,.02)).r);
    alpha*=.755+.245*sin(uv.x*32.);
  }
  return Color(vec4f(color,alpha),vec4f(0.));
}
@fragment fn simpleGlassF(p:Fragment)->Color{return particleGlass(p);}
@fragment fn transparentF(p:Fragment)->Color{
  if(p.kind==36u||p.kind==121u||p.kind==119u||p.kind==106u||p.kind==82u||p.kind==22u){return particleGlass(p);}
  return surface(p,false);
}
