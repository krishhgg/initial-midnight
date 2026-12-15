@group(0) @binding(0) var landscape:texture_2d<u32>;
@group(0) @binding(1) var irradiance:texture_storage_2d_array<rgba8unorm,write>;

// The integral of cos(theta) over a blocked sector of a horizontal
// hemisphere is sin(elevation)^2. Keep both the mean and its first azimuth
// moment, so a surface facing the open side of a valley receives more light.
fn integral(dy:vec2f,meters:f32)->vec2f{
  let rises=max(vec2f(0.),dy);
  let r2=rises*rises;
  return r2/(r2+meters*meters);
}
@compute @workgroup_size(8,8)
fn integrate(@builtin(global_invocation_id) index:vec3u){
  let p=vec2i(index.xy);
  let hi=vec2i(textureDimensions(landscape))-1;
  let origin=textureLoad(landscape,p,0);
  let base=vec2f(f32(origin.r)/64.)+vec2f(.631,10.71);
  var total=vec2f(0.);
  var moment=vec2f(0.);
  var foliage=0.;
  let radii=array<f32,8>(1.,1.89,3.175,5.031,8.432,14.,25.,46.);
  let rays=12;
  for(var i=0;i<rays;i++){
    let theta=(f32(i)+.297)*(6.2831853/f32(rays));
    let dir=vec2f(sin(theta),cos(theta));
    var horizon=vec2f(0.);
    var leaf=0.;
    for(var j=0;j<8;j++){
      let dv=round(dir*radii[j]);
      let sample=textureLoad(landscape,clamp(p+vec2i(dv),vec2i(0),hi),0);
      let ground=f32(sample.r)/64.;
      let altitude=f32(sample.g)/64.;
      let opacity=f32(sample.b&255u)/255.;
      let distance=length(dv)*2.;
      let clear=integral(ground-base,distance);
      let cover=integral(altitude-base,distance);
      let trees=sample.b>255u;
      let blocked=mix(clear,cover,opacity)*mix(1.,.74,smoothstep(19.,112.,distance));
      let visibility=max(vec2f(0.),blocked-horizon);
      leaf+=select(0.,visibility.x*opacity,trees);
      horizon+=visibility;
    }
    total+=horizon;
    moment+=dir*horizon.x;
    foliage+=leaf;
  }
  let above=integral(f32(origin.g)/64.-base,1.3)*(f32(origin.b&255u)/255.);
  let shadow=max(total/f32(rays),above*.671);
  let bent=clamp(.5-moment*(1.37/f32(rays)),vec2f(0.),vec2f(1.));
  let ground=vec2f(f32(origin.r/256u),f32(origin.r%256u))/255.;
  textureStore(irradiance,p,0,vec4f(f32(origin.a)/255.,shadow.x,ground));
  textureStore(irradiance,p,1,vec4f(bent,foliage/f32(rays),shadow.y));
}
