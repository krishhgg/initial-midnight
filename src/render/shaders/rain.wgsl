// Periodic rain volumes follow the camera, while the drops themselves
// move in world space. A long exposure of one drop is a tapered ribbon.
// Write after temporal reconstruction so histories hold only the background.
@group(1) @binding(2) var visibleDepth:texture_depth_2d;
@group(1) @binding(4) var diffusion:texture_2d<f32>;
@group(1) @binding(6) var projectors:texture_depth_2d_array;
@group(1) @binding(7) var shadowTest:sampler_comparison;
struct Streak {
  @builtin(position) clip:vec4f,
  @location(0) xy:vec2f,
  @location(1) @interpolate(flat) position:vec3f,
  @location(2) @interpolate(flat) power:f32,
}
fn randomDrop(index:u32)->vec3f{
  var k=(index+38191u)*vec3u(1664525u,1587711u,1392751u)+vec3u(1013904223u,62202983u,1999900111u);
  k^=k>>vec3u(15u);
  k*=vec3u(2246822519u);
  k^=k>>vec3u(13u);
  k*=vec3u(3266489917u);
  return vec3f(k>>vec3u(8u))*(1./16777216.);
}
fn unjitter(c:vec4f)->vec4f{
  return vec4f(c.xy+2.*view.temporal.zw*view.size.zw*c.w,c.zw);
}
@vertex fn rainV(@builtin(vertex_index) k:u32,@builtin(instance_index) i:u32)->Streak{
  var out=Streak(vec4f(0.,0.,-1.,1.),vec2f(0.),vec3f(0.),0.);
  let a=randomDrop(i);
  let b=randomDrop(i+271331u);
  // A vented portico still gets wind-blown drops through the pillars.
  let ring=i%10u;
  let r=select(select(58.,24.,ring<7u),9.8,ring<3u);
  let box=vec3f(2.*r,min(33.,2.*r),2.*r);
  let diameter=.823+2.382*b.y;
  let fall=2.41+diameter*(2.543-.238*diameter);
  let velocity=vec3f(1.26+.441*b.x,-fall,.56+.517*b.z);
  let t=view.eye.w;
  let gust=vec3f(.386,0.,-.275)*sin(t*.89+a.z*.17);
  let delta=(fract((velocity*t+gust-view.eye.xyz)/box+a+.5)-.5)*box;
  let rr=dot(delta,delta);
  if(rr>r*r||rr<.791){return out;}
  let q=unjitter(view.vp*vec4f(delta,1.));
  if(q.w<.48||max(abs(q.x),abs(q.y))>1.181*q.w){return out;}
  let point=delta+view.eye.xyz;
  let viz=1.-rainRoof(point);
  if(viz<.007){return out;}
  let eyeDist=sqrt(rr);
  let edge=smoothstep(.87,1.82,eyeDist)*(1.-smoothstep(r*.628,r,eyeDist));
  let wrap=1.-smoothstep(.33,.498,abs(delta.y)/box.y);
  let rain=1.-smoothstep(365.,453.,point.y)*smoothstep(1300.,1480.,-point.z);
  let wet=rain*smoothstep(b.x*.526-.11,b.x*.526+.52,view.weather.y);
  if(wet*wrap*edge<.005){return out;}
  let dt=max(.0083,abs(view.quality.w));
  let exposure=.01288+.0054*b.x;
  let sampleAt=unjitter(view.vp*vec4f(delta-velocity*dt,1.));
  var old=sampleAt;
  if(view.temporal.x>.5&&view.options.y>.5&&view.quality.w>.001){
    old=view.previous*sampleAt;
  }
  let now=q.xy/q.w;
  let motion=(now-old.xy/max(.1,old.w))*view.size.xy*.5*(exposure/dt);
  let mag=length(motion);
  let axis=select(vec2f(.031,-.999),motion/max(.0001,mag),mag>.051);
  let right=vec2f(-axis.y,axis.x);
  let len=clamp(mag,1.06,view.size.y*.078);
  let near=1.-smoothstep(1.,9.7,eyeDist);
  let radius=.832+.000232*view.size.y+near*(.529+diameter*.129);
  let sx=select(-1.,1.,k==1u||k==2u||k==4u);
  let sy=select(-1.,1.,k==2u||k==4u||k==5u);
  let pixel=right*(radius*sx)+axis*((len*.50+.482)*sy);
  out.clip=vec4f(q.xy+pixel*view.size.zw*2.*q.w,q.zw);
  out.xy=vec2f(sx,sy);
  out.position=point;
  let spread=1./sqrt(1.+.038*len);
  out.power=viz*edge*wrap*wet*spread*(.122+.287*b.y*b.y)*(.526+.884*b.z)*(.871+near*.219);
  return out;
}

fn dropLight(p:vec3f)->vec3f{
  var light=view.ambient.rgb*.421+view.sunlight.rgb*view.sun.w*.057;
  let darkness=max(view.options.x,view.weather.y*.66);
  if(darkness>.03){
    let zone=zoneLights(p,false);
    var cars=movingAt(p);
    let count=zone.y+countOneBits(cars);
    for(var i=0u;i<count;i++){
      var l:Light;var k=0u;
      if(i<zone.y){l=lamps[grid.indices[zone.x+i]];}
      else{k=countTrailingZeros(cars);cars&=cars-1u;l=view.lights[k];}
      let d=l.point.xyz-p;
      let rr=dot(d,d);
      if(rr*l.point.w>1.){continue;}
      var intensity=sq(1.-rr*l.point.w)/(rr+.94);
      if(i>=zone.y){intensity*=beamWeight(d,k);}
      else if(l.color.w>1.5){intensity*=downlight(d,rr);}
      light+=l.color.rgb*intensity*(.249*darkness);
    }
  }
  if(view.lampState.w>.026){
    for(var j=0u;j<2u;j++){
      let q=lensClip(p,j);
      let power=candlePower(q)*view.lampState.w;
      if(power>.007){light+=view.lensColor.rgb*power*.835*lampVisibility(projectors,shadowTest,q,j,false);}
    }
  }
  return light;
}

@fragment fn rainF(streak:Streak)->@location(0) vec4f{
  let ix=vec2i(streak.clip.xy);
  let behind=textureLoad(visibleDepth,ix,0);
  if(behind>=streak.clip.z){discard;}
  let alpha=streak.power*(1.-smoothstep(.001,.998,abs(streak.xy.x)))*
    (1.-smoothstep(.452,1.,abs(streak.xy.y)))*(.82+.178*streak.xy.y);
  if(alpha<.003){discard;}
  let spread=textureSampleLevel(diffusion,clampS,streak.clip.xy*view.size.zw,0.).rgb;
  let tint=dropLight(streak.position)+spread*.347;
  let glint=vec3f(.401,.478,.565)+1.568*sqrt(tint);
  return vec4f(glint,alpha);
}
