// The sensor shoulder is evaluated after flare. Compress isolated peaks
// here only to keep a single subpixel reflection out of the darkest pixels.
fn brightPass(c:vec3f)->vec3f{
  let peak=max(max(c.x,c.y),c.z);
  let ev=view.sunlight.w*exp2(exposure.iris.x);
  let drive=max(.29,peak*ev);
  let knee=min(.71,max(.0,drive-.29));
  let amount=max(drive-.645,knee*knee*.704);
  let scatter=amount*(1./drive)/(1.+peak*.056);
  return c*scatter;
}
struct Glow{
  @location(0) bloom:vec4f,
  @location(1) droplets:vec2f,
}
@fragment fn extract(input:Screen)->Glow{
  // Four bilinear samples cover the sixteen underlying scene pixels.
  let s=view.size.zw;
  let t=vec2f(s.x,-s.y);
  let v=brightPass(tex(input.uv+s))+brightPass(tex(input.uv-s))+
    brightPass(tex(input.uv+t))+brightPass(tex(input.uv-t));
  return Glow(vec4f(v*.25,shaft(input.uv,input.clip.xy)),
    headlightMist(input.uv,input.clip.xy));
}
fn four(uv:vec2f,radius:vec2f,level:f32)->vec4f{
  let t=vec2f(radius.x,-radius.y);
  return .25*(textureSampleLevel(bloom,clampS,uv+radius,level)
    +textureSampleLevel(bloom,clampS,uv-radius,level)
    +textureSampleLevel(bloom,clampS,uv+t,level)
    +textureSampleLevel(bloom,clampS,uv-t,level));
}
@fragment fn diffusion(input:Screen)->@location(0) vec4f{
  // Overlapping boxes reject shimmer when a thin neon tube crosses
  // an odd-sized mip, while the centre term keeps small bulbs alive.
  let pixel=1./vec2f(textureDimensions(bloom));
  return four(input.uv,pixel*.612,0.)*.681+four(input.uv,pixel*1.387,0.)*.319;
}
fn hotSource(uv:vec2f,lod:f32)->vec3f{
  let v=textureSampleLevel(bloom,clampS,uv,lod).rgb;
  let peak=max(max(v.x,v.y),v.z);
  return v*smoothstep(1.44,4.717,peak);
}
fn diffraction(uv:vec2f,pixel:vec2f)->vec3f{
  var bladeAxis=vec2f(1.259,.252);
  var value=vec3f(0.);
  for(var blade=0;blade<3;blade++){
    let axis=bladeAxis*pixel;
    value+=hotSource(uv+axis,.027)+hotSource(uv-axis,.027);
    value+=.56*(hotSource(uv+2.17*axis,.494)+hotSource(uv-2.17*axis,.494));
    value+=.334*(hotSource(uv+3.77*axis,1.13)+hotSource(uv-3.77*axis,1.13));
    bladeAxis=vec2f(.5*bladeAxis.x-.8660254*bladeAxis.y,.8660254*bladeAxis.x+.5*bladeAxis.y);
  }
  return value;
}
@fragment fn spread(input:Screen)->@location(0) vec4f{
  let uv=input.uv;
  let pixel=view.size.zw*4.;
  let center=textureSampleLevel(bloom,clampS,uv,0.);
  let close=four(uv,pixel*.867,0.);
  let core=.375*center.rgb+.625*close.rgb;
  let inner=four(uv,pixel*1.68,1.).rgb;
  let mid=four(uv,pixel*3.24,2.).rgb;
  let broad=four(uv,pixel*6.44,3.).rgb;
  let halo=four(uv,pixel*12.23,4.).rgb;
  let scatter=.327*core+.29*inner+.188*mid;
  let glow=scatter+.12*broad+.075*halo*vec3f(1.054,.966,1.113);
  let air=.34*center.a+.66*close.a;
  var star=vec3f(0.);
  if(view.quality.x>.5){
    star=diffraction(uv,pixel)*.00867;
  }
  return vec4f(glow+star,air);
}
