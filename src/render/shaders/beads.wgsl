// Stamp a cap plus its receding trail. The glass faces the driver's eyes.
// Coordinates are in millimetres along the path and across it, respectively.
struct Drop {
  @builtin(position) clip:vec4f,
  @location(0) local:vec2f,
  @location(1) @interpolate(flat) size:vec4f,
  @location(2) @interpolate(flat) shape:vec4f
}
@vertex fn beadV(@builtin(vertex_index) i:u32,@location(0) bead:vec4f,@location(1) flow:vec4f)->Drop{
  let corner=array<vec2f,6>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(-1.,1.),vec2f(-1.,1.),vec2f(1.,-1.),vec2f(1.,1.))[i];
  let speed=length(flow.xy);
  let a=select(vec2f(0.,-1.),flow.xy/max(.0001,speed),speed>.0001);
  let b=vec2f(-a.y,a.x);
  let rubber=flow.w>.5;
  let moving=smoothstep(.005,.183,speed);
  let stretch=select(.86+.22*flow.z+.454*moving,1.,rubber);
  let impact=(1.-smoothstep(.012,.11,bead.w))*.224;
  let width=bead.z*select(1.348+impact,.924,rubber)+.375;
  let trail=select(min(37.,speed*84.)*smoothstep(.0,.081,bead.w),0.,rubber);
  let reach=select(width*stretch,5.07,rubber);
  let local=(corner*vec2f(reach+trail*.5+.926,width+1.034))-vec2f(trail*.5,0.);
  let point=bead.xy+(a*local.x+b*local.y)*.001;
  let clip=(point-vec2f(.569,-.097))/.928;
  let strength=smoothstep(.228,1.12,bead.z)*smoothstep(0.,.035,bead.w);
  return Drop(vec4f(clip,0.,1.),local,vec4f(reach,width,trail,strength),vec4f(flow.z,flow.w,moving,impact));
}
@fragment fn beadF(d:Drop)->@location(0) vec4f{
  let bend=sin(d.local.x*.43+d.shape.x*24.)*.077;
  let radius=d.size.y;
  let local=d.local/d.size.xy;
  let q=vec2f(local.x,local.y+bend+.061*local.x);
  let rubber=d.shape.y>.5;
  let cap=select(length(q),length(vec2f(max(abs(q.x)-.668,0.)*3.,q.y)),rubber);
  let soft=.56/radius;
  let skin=(1.-smoothstep(.895-soft,1.044+soft,cap))*d.size.w;
  let thickness=sqrt(max(0.,1.051-.914*min(1.,cap*cap)))*skin;
  // A thin rivulet behind a moving bead has a smaller contact angle.
  let extent=max(-d.local.x,0.)/max(.01,d.size.z);
  let fade=(1.-smoothstep(.03,1.,extent))*d.shape.z*smoothstep(.16,.94,-local.x);
  let width=(.152+.297*fade)*radius;
  let trail=(1.-smoothstep(width-.472,width+.756,abs(q.y*radius)))*fade*d.size.w;
  let coverage=max(skin,trail*.456);
  let height=max(thickness,trail*.224);
  return vec4f(height,coverage,skin*satCap(cap),skin*(1.-d.shape.w));
}
fn satCap(cap:f32)->f32{return smoothstep(.27,1.19,cap);}
