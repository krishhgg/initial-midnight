// Each row is four independent wave numbers on a periodic 13.5 m patch.
// Integer spatial frequencies meet at the tile boundary. Angular frequencies
// include the surface tension term for shorter waves.
struct Harmonic{
  x:vec4f,
  z:vec4f,
  frequency:vec4f,
  phase:vec4f,
  amplitude:vec4f,
}
@group(0) @binding(12) var<uniform> sea:array<Harmonic,12>;
@group(0) @binding(15) var field:texture_storage_2d<rgba8unorm,write>;
@compute @workgroup_size(8,8)
fn spectrum(@builtin(global_invocation_id) pos:vec3u){
  let xz=13.5*(vec2f(pos.xy)+.5)/256.;
  var gradient=vec2f(0.);
  var hessian=vec3f(0.);
  var height=0.;
  for(var i=0u;i<12u;i++){
    let wave=sea[i];
    let p=xz.x*wave.x+xz.y*wave.z+wave.phase-view.eye.w*wave.frequency;
    let amp=wave.amplitude;
    let sine=sin(p)*amp;
    let cosine=cos(p)*amp;
    gradient+=vec2f(dot(cosine,wave.x),dot(cosine,wave.z));
    height+=dot(sine,vec4f(1.));
    hessian-=vec3f(dot(sine,wave.x*wave.x),dot(sine,wave.x*wave.z),dot(sine,wave.z*wave.z));
  }
  // Local area of a sunbeam after refraction, for a representative 2.7 m
  // water column. The receiver maps its own depth and optical attenuation.
  let h=hessian*.668;
  let area=abs((1.+h.x)*(1.+h.z)-h.y*h.y);
  let flux=.263/(.109+area);
  textureStore(field,vec2i(pos.xy),vec4f(.5+gradient*3.871,flux,.5+height*17.5));
}
