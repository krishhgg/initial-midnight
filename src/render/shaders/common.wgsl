struct Light {
  point: vec4f,
  color: vec4f,
}
struct Wheel {
  hub:vec4f,
  axis:vec4f,
  ground:vec4f,
}
struct ArmJoint {
  rotation:vec4f,
  shift:vec4f,
}
struct Crease {
  point:vec4f, // local position and crush depth
  axis:vec4f,  // outward normal (x,z), radius and signed slip
}
struct Pilot {
  pose:vec4f,
  head:vec4f,
  selector:vec4f,
  glass:vec4f,
  previous:mat4x4f,
  footprint:vec4f,
  wheels:array<Wheel,4>,
  column:vec4f, // wheel pivot height, window travel, auxiliary controls
  needles:array<vec4f,3>,
  arms:array<ArmJoint,6>,
  deposits:array<vec4f,4>, // dust, mud, slush and brake residue per corner
  scars:array<Crease,5>,
}
struct Projector {
  clip:mat4x4f,
  origin:vec4f,
}
struct View {
  vp: mat4x4f,
  inverse: mat4x4f,
  shadow: mat4x4f,
  farShadow: mat4x4f,
  eye: vec4f,
  sun: vec4f,
  sunlight: vec4f,
  weather: vec4f, // water film, rainfall, haze, dusk
  car: vec4f,
  drive: vec4f, // forward speed, brake, heading velocity, light count
  size: vec4f,
  quality: vec4f, // detail, near and far texel sizes, delta
  horizon: vec4f,
  zenith: vec4f,
  ambient: vec4f,
  options: vec4f, // night, moving, camera near, far
  lights: array<Light, 10>,
  movingCells: array<vec4u,40>,
  overflow: vec4u,
  headings: array<vec4f,3>,
  previous: mat4x4f, // current to previous clip space
  bodyPrevious: mat4x4f,
  temporal: vec4f, // history validity, subpixel phase, offset
  lightClip:vec4f,
  zone:vec4f, // enclosure and grade at the car
  tunnel:array<vec4f,8>,
  pane:mat4x4f,
  driver:vec4f,
  washer:vec4f,
  fair:vec4f,
  skyState:vec4f, // fog, cloud flash, bearing, reverse lamps
  lens:vec4f, // exposure samples, far defocus radius, focus distance, rival probe
  captures:array<vec4f,6>, // eye and time of the last capture of each face
  secondary:array<vec4f,6>,
  cloudStep:vec4f,
  grid:array<Pilot,6>,
  beams:array<Projector,2>,
  lensColor:vec4f, // source chromaticity and main beam
  popups:vec4f,
  lampState:vec4f, // cars five and six, shadow map scale, output
  keel:vec4f, // position, wake amplitude and scale
  trail:array<vec4f,15>, // travelled centreline, bow to stern and out to the wake
  solar:vec4f, // solar disc direction and physical sky blend
  lunar:vec4f, // lunar disc direction and sidereal rotation
  gallery:vec4f, // centre and half length of the open rock shelter
  bearing:vec4f, // tangent and grade along the cut
  waterPlane:vec4f, // reflection plane
  waterState:vec4f, // blend, guard band, channel and wind
}
@group(0) @binding(0) var<uniform> view:View;
@group(0) @binding(11) var surfaces:texture_2d_array<f32>;
@group(0) @binding(1) var repeatS:sampler;
@group(0) @binding(2) var clampS:sampler;
struct Meter { iris:vec4f, wetBounds:vec4u, disk:f32 };
@group(0) @binding(3) var noiseTex:texture_2d<f32>;
@group(0) @binding(4) var signs:texture_2d<f32>;
@group(0) @binding(5) var plants:texture_2d_array<f32>;
@group(0) @binding(6) var atlas3D:texture_3d<f32>;
@group(0) @binding(7) var occlusionMap:texture_2d_array<f32>;
// The first slice is the camera, the last is beyond the caldera rim.
fn airSize()->vec3u{
  return select(vec3u(128,72,48),vec3u(192,112,64),view.quality.x>1.5);
}
const airRate=7.742;
const airScale=3.5;
const pi=3.14159265;
fn sat(x:f32)->f32{return clamp(x,0.,1.);}

// Signed station and cross-section of the rock shed. The transverse
// coordinate is negative along the open colonnade and positive at the wall.
fn shedSpace(pt:vec3f)->vec3f{
  let q=pt-view.gallery.xyz;
  let s=dot(q.xz,view.bearing.xy);
  let slope=view.bearing.z+s*(view.bearing.w+s*(4.624456e-8-s*3.474428e-10));
  return vec3f(s,q.y-s*slope,dot(q.xz,vec2f(-view.bearing.y,view.bearing.x)));
}
// The water under each car follows the actual grade and crossfall.
fn filmNormal(i:u32)->vec3f{
  let a=view.grid[i].wheels[0].ground.xyz;
  let b=view.grid[i].wheels[3].ground.xyz;
  return normalize(a+b+vec3f(.0,.0001,.0));
}
fn filmOrigin(i:u32)->vec3f{
  let a=view.grid[i].wheels[0];
  let b=view.grid[i].wheels[3];
  return .5*(a.hub.xyz-a.ground.xyz*a.ground.w+b.hub.xyz-b.ground.xyz*b.ground.w);
}
fn virtualImage(p:vec3f,i:u32)->vec3f{
  let pivot=filmOrigin(i);
  return pivot+reflect(p-pivot,filmNormal(i));
}
fn sq(x:f32)->f32{return x*x;}
fn pow5(x:f32)->f32{let s=x*x;return x*s*s;}
fn hash(x:vec2f)->f32{
  let p=fract(vec3f(x.xyx)*vec3f(.1031,.103,.0973));
  let q=p+dot(p,p.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
fn noise(uv:vec2f)->vec4f{return textureSampleLevel(noiseTex,repeatS,uv,0.);}
fn toUV(clip:vec4f)->vec2f{return clip.xy/clip.w*vec2f(.5,-.5)+.5;}
fn cameraOffset(uv:vec2f,depth:f32)->vec3f{
  let world=view.inverse*vec4f((uv-.5)*vec2f(2.,-2.),depth,1.);
  return world.xyz/world.w;
}
fn reconstruct(uv:vec2f,depth:f32)->vec3f{
  return view.eye.xyz+cameraOffset(uv,depth);
}
fn ray(uv:vec2f)->vec3f{
  return normalize(cameraOffset(uv,.013));
}
struct Screen{
  @builtin(position) clip:vec4f,
  @location(0) uv:vec2f,
}
@vertex fn full(@builtin(vertex_index) i:u32)->Screen {
  let p=vec2f(f32((i<<1u)&2u),f32(i&2u));
  return Screen(vec4f(p*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.),p);
}
fn roll(p:vec2f,a:f32)->vec2f{return vec2f(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a));}
fn scatter(direction:vec3f)->vec3f{
  let sunDot=max(0.,dot(direction,view.sun.xyz));
  let glow=pow(sunDot,12.)*.094+pow(sunDot,128.)*.127;
  return mix(view.horizon.xyz,view.zenith.xyz,pow(sat(direction.y*2.14),.624))
     +glow*view.sunlight.rgb*view.sun.w;
}

fn cloudLight(field:texture_2d<f32>,p:vec3f)->f32{
  let slope=view.sun.xz/max(view.sun.y,.136);
  let coord=(p.xz-p.y*slope)/8192.+.5;
  let sample=textureSampleLevel(field,clampS,coord,0.).rg;
  let transmission=sample.r;
  let top=sample.g*1340.-72.;
  let shadow=smoothstep(13.,46.,top-p.y);
  let shade=1.-shadow*.937;
  let base=.419+.063*view.weather.w+.383*view.options.x;
  return select(mix(base,1.03,transmission)*shade,1.,view.lightClip.w>.5);
}

fn spanRoof(p:vec3f,point:bool)->vec2f{
  let uv=(p.xz-vec2f(1120.,-864.))/vec2f(1024.,2048.);
  var shade=0.;
  var keep=0.;
  if(all(uv>vec2f(0.))&&all(uv<vec2f(1.))){
    let s=textureSampleLevel(surfaces,clampS,uv,10,0.);
    let edges=s.yw*17.-4.;
    let h=s.xz*127.5-p.y;
    if(point){
      let over=smoothstep(vec2f(-.161),vec2f(.189),h)*smoothstep(vec2f(-.064),vec2f(.273),edges);
      return vec2f(max(over.x,over.y));
    }
    let reach=smoothstep(vec2f(0.),vec2f(5.5),edges)*smoothstep(vec2f(1.5),vec2f(4.),h);
    let mist=reach*(.844-.519*smoothstep(vec2f(5.),vec2f(36.),h));
    keep=max(mist.x,mist.y);
    shade=.418*keep;
  }
  return vec2f(shade,keep);
}
fn mioRoof(p:vec3f)->f32{
  let u=abs(p.x-1440.);
  let porch=min(22.91-u,min(708.91-p.z,p.z-680.));
  let shops=min(51.94-u,min(697.317-p.z,p.z-680.));
  return min(17.287-p.y,max(porch,shops));
}

fn sugiRoof(p:vec3f)->f32{
  let q=p.xz-vec2f(-42.137296,-41.178875);
  let axis=vec2f(.99775634,.06694989);
  let u=dot(q,axis);
  let v=dot(q,vec2f(axis.y,-axis.x));
  return min(min(80.94-p.y,min(u-44.847,77.882-u)),min(v-14.09,64.573-v));
}
fn meganeRoof(p:vec3f)->f32{
  let q=p.xz+vec2f(2942.158,571.9972);
  let u=abs(dot(q,vec2f(-.12186934,-.99254615)));
  let v=abs(dot(q,vec2f(.99254615,-.12186934)));
  return min(163.51154-p.y,min(92.26-u,3.61-v));
}
// The Nanko deck is open to the sky only above the roof and its
// final incline. Match the ease at the foot and crest of each ramp.
fn parkRise(x:f32)->f32{
  let near=min(x-1770.,1851.-x);
  let t=sat(near*.1);
  let offset=select(near-5.,10.*t*t*t*(1.-.5*t),near<10.)*(4.8/71.);
  return select(offset,4.8-offset,x>1810.5);
}
fn parkCover(p:vec3f)->f32{
  if(p.y>=35.96){return 0.;}
  let apron=min(min(p.x-1736.5,1744.58333-p.x),min(16.12-p.y,min(p.z-479.31333,494.35333-p.z)));
  let side=min(min(p.x-1740.98333,1880.01667-p.x),min(p.z-478.48333,536.51667-p.z));
  let shaft=min(min(494.85333-p.z,1851.-p.x),p.x-1788.);
  let ceiling=31.2+parkRise(p.x);
  let opening=smoothstep(0.,1.25,shaft)*smoothstep(ceiling-2.81,ceiling-1.112,p.y);
  return max(smoothstep(0.,2.15,apron),smoothstep(-.04,1.02,36.-p.y)*smoothstep(0.,1.791,side)*(1.-opening));
}
// x is the enclosed lighting fraction, y is the reduction of standing water.
fn shelter(p:vec3f)->vec2f{
  if(abs(p.x+2942.)<22.&&abs(p.z+572.)<99.){
    return vec2f(.191,.378)*smoothstep(-.35,3.81,meganeRoof(p));
  }
  if(p.x>0.&&p.x<49.&&p.z> -109.&&p.z< -47.){return vec2f(.567,.871)*smoothstep(-.473,3.317,sugiRoof(p));}
  if(p.x>1151.&&p.x<2110.&&p.z> -796.&&p.z<1077.){
    if(p.x>1732.48&&p.x<1880.417&&p.z>478.083&&p.z<536.917){
      return vec2f(.847,1.)*parkCover(p);
    }
    if(p.y<18.&&abs(p.z-695.)<19.&&abs(p.x-1440.)<53.){
      let covered=smoothstep(-.1,1.84,mioRoof(p));
      return vec2f(.443,.963)*covered;
    }
    return spanRoof(p,false);
  }
  if(abs(p.x-263.)<23.6&&abs(p.z-567.5)<13.9&&p.y<17.25){
    let inward=min(23.6-abs(p.x-263.),13.9-abs(p.z-567.5));
    return smoothstep(0.,3.5,inward)*vec2f(.534,.85);
  }
  if(abs(p.z+1744.)<10.771&&abs(p.y-105.)<5.77&&p.x>1537.&&p.x<1933.){
    let inside=min(p.x-1540.,1930.-p.x);
    return vec2f(smoothstep(-1.27,13.,inside),.946*smoothstep(0.,27.,inside));
  }
  if(abs(p.z-view.gallery.z)<13.38&&abs(p.x-view.gallery.x)<65.){
    let g=shedSpace(p);
    let d=view.gallery.w-abs(g.x);
    if(g.y<6.539&&g.y> -1.041&&d> -3.&&abs(g.z)<6.52){
      let mist=.132+.546*(1.-smoothstep(-5.92,-.839,g.z));
      let sky=smoothstep(-5.68,4.94,g.z);
      let shade=(.303+.449*sky)*smoothstep(-2.,7.,d);
      return vec2f(shade,(1.-mist)*smoothstep(0.,15.8,d));
    }
  }
  let entry=view.tunnel[0];
  let exit=view.tunnel[7];
  if(p.x>entry.x+4.||p.x<exit.x-4.||abs(p.z-entry.z)>34.||abs(p.y-entry.y)>13.){return vec2f(0.);}
  let k=u32(clamp((entry.x-p.x)/40.,0.,6.999));
  let a=view.tunnel[k];let b=view.tunnel[k+1u];
  let delta=b.xz-a.xz;
  let t=dot(p.xz-a.xz,delta)/dot(delta,delta);
  let center=mix(a,b,t);
  let height=p.y-center.y;
  if(height>7.146||height< -1.643||distance(p.xz,center.xz)>7.62){return vec2f(0.);}
  let inside=min(center.w-entry.w,exit.w-center.w);
  return vec2f(smoothstep(-.82,13.,inside),.946*smoothstep(0.,27.,inside));
}

// Rain uses the roof line. Pavement uses a longer taper for water carried
// through an entrance by moving tyres. Diffuse light also enters the sides.
fn rainRoof(p:vec3f)->f32{
  if(abs(p.x+2942.)<22.&&abs(p.z+572.)<99.){return smoothstep(-.135,.303,meganeRoof(p));}
  if(p.x>0.&&p.x<49.&&p.z> -109.&&p.z< -47.){return smoothstep(-.12,.294,sugiRoof(p));}
  if(p.x>1151.&&p.x<2110.&&p.z> -796.&&p.z<1077.){
    if(p.x>1732.48&&p.x<1880.417&&p.z>478.083&&p.z<536.917){
      return smoothstep(.0,.059,parkCover(p));
    }
    return max(spanRoof(p,true).x,smoothstep(-.07,.172,mioRoof(p)));
  }
  if(abs(p.z-view.gallery.z)<13.38&&abs(p.x-view.gallery.x)<65.){
    let g=shedSpace(p);
    let gate=view.gallery.w-abs(g.x);
    let col=6.375-g.z;
    let outside=6.715+g.z-.247*(6.32-g.y);
    let d=min(min(gate,col),min(outside,6.53-g.y));
    return smoothstep(-.276,.512,d);
  }
  let covered=shelter(p);
  return smoothstep(.001,.174,covered.x);
}
