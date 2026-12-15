// Spherical atmosphere, distances in kilometres. Red, green and blue
// approximate three visible wavelengths. The parameters stay constant
// over a day, so the first two integrals can be reused after a time jump.
const planet=6360.;
const ceiling=91.;
const molecular=vec3f(.0058,.01355,.0331);
const aerosol=vec3f(.00409);
const gas=vec3f(.00065,.00188,.00009);
const surfaceAlbedo=vec3f(.162,.193,.124);
const sphereAngle=12.56637061;

@group(0) @binding(12) var transmissionLut:texture_2d<f32>;
@group(0) @binding(13) var multipleLut:texture_2d<f32>;
@group(0) @binding(15) var solution:texture_storage_2d<rgba16float,write>;

fn altitude(h:f32,mu:f32,d:f32)->f32{
  // Rationalize the difference of radii close to the ground.
  let radius=planet+h;
  let delta=d*(2.*radius*mu+d);
  return max(0.,h+delta/(radius+sqrt(radius*radius+delta)));
}
fn limit(h:f32,mu:f32)->f32{
  let a=(planet+h)*mu;
  let b=(ceiling-h)*(2.*planet+ceiling+h);
  return sqrt(max(0.,a*a+b))-a;
}
fn groundRange(h:f32,mu:f32)->f32{
  let a=(planet+h)*mu;
  let c=h*(2.*planet+h);
  let d=a*a-c;
  if(a>=0.||d<0.){return -1.;}
  return -a-sqrt(d);
}
fn atmosphereDensity(km:f32)->vec3f{
  let scatter=exp(-vec2f(.125,.83333333)*km);
  return vec3f(scatter,sat(1.-abs(km-25.)/15.));
}
fn loss(m:vec3f)->vec3f{
  return molecular*m.x+(aerosol*1.112)*m.y+gas*m.z;
}
fn solarFlux(h:f32,mu:f32)->vec3f{
  let p=vec2f((.5+sign(mu)*sqrt(abs(mu)))/1.5,sqrt(sat(h/ceiling)));
  return textureSampleLevel(transmissionLut,clampS,p,0.).rgb;
}
@compute @workgroup_size(8,8)
fn extinction(@builtin(global_invocation_id) q:vec3u){
  let uv=(vec2f(q.xy)+.5)/vec2f(textureDimensions(solution));
  let c=uv.x*1.5-.5;
  let mu=c*abs(c);
  let h=ceiling*uv.y*uv.y;
  var flux=vec3f(0.);
  if(groundRange(h,mu)<0.){
    let total=limit(h,mu);
    var column=vec3f(0.);
    for(var i=0;i<72;i++){
      let t=(f32(i)+.5)/72.;
      let d=t*t*total;
      column+=atmosphereDensity(altitude(h,mu,d))*t;
    }
    flux=exp(-loss(column)*(total/36.));
  }
  textureStore(solution,q.xy,vec4f(flux,1.));
}

// Approximate isotropic secondary scattering. For each altitude and sun
// elevation integrate a Fibonacci sphere of incident paths. Accumulate the
// response to a unit diffuse field too, then sum successive scattering orders.
@compute @workgroup_size(8,8)
fn bounce(@builtin(global_invocation_id) q:vec3u){
  let uv=(vec2f(q.xy)+.5)/vec2f(textureDimensions(solution));
  let h=sq(uv.y)*ceiling;
  let sun=1.27*uv.x-.27;
  let horizontal=sqrt(1.-sun*sun);
  var illumination=vec3f(0.);
  var feedback=vec3f(0.);
  for(var j=0;j<40;j++){
    let mu=(f32(j)+.5)/20.-1.;
    let align=sun*mu+sqrt(1.-mu*mu)*horizontal*cos(2.39996323*f32(j));
    let floorHit=groundRange(h,mu);
    let extent=select(limit(h,mu),floorHit,floorHit>=0.);
    var column=vec3f(1.);
    for(var i=0;i<20;i++){
      let t=(f32(i)+.5)/20.;
      let d=extent*t;
      let y=altitude(h,mu,d);
      let localSun=(sun*(planet+h)+d*align)/(planet+y);
      let density=atmosphereDensity(y);
      let sigma=loss(density);
      let segment=exp(-sigma*(extent*.05));
      let ratio=(1.-segment)/max(sigma,vec3f(.00000001));
      let returned=column*ratio*(molecular*density.x+aerosol*density.y);
      illumination+=returned*solarFlux(y,localSun);
      feedback+=returned;
      column*=segment;
    }
    if(floorHit>=0.){
      let up=(sun*(planet+h)+extent*align)/planet;
      illumination+=4.*column*surfaceAlbedo*solarFlux(.001,up)*max(0.,up);
    }
  }
  let multi=illumination/(sphereAngle*max(vec3f(1.),40.-feedback));
  textureStore(solution,q.xy,vec4f(multi,1.));
}

// The sky itself is tabulated in azimuth and square-root elevation. More
// rows therefore describe the narrow colour bands of the twilight horizon.
@compute @workgroup_size(8,8)
fn atmosphereView(@builtin(global_invocation_id) q:vec3u){
  let uv=(vec2f(q.xy)+.5)/vec2f(textureDimensions(solution));
  let azimuth=(uv.x-.5)*2.*pi;
  let elevation=sq(uv.y)*pi*.5;
  let mu=sin(elevation);
  let direction=vec3f(sin(azimuth)*cos(elevation),mu,cos(azimuth)*cos(elevation));
  let align=dot(direction,view.solar.xyz);
  let h=clamp(view.eye.y*.001,.003,6.);
  let extent=limit(h,mu);
  let g=.784;
  let phaseR=(.75/sphereAngle)*(1.+align*align);
  let phaseM=(1.-g*g)/(sphereAngle*pow(max(.025,1.+g*g-2.*g*align),1.5));
  var trans=vec3f(1.);
  var incoming=vec3f(0.);
  let samples=select(18,26,view.quality.x>1.5);
  for(var i=0;i<samples;i++){
    let t=(f32(i)+.5)/f32(samples);
    let d=extent*t*t;
    let stepLength=2.*t*extent/f32(samples);
    let y=altitude(h,mu,d);
    let localSun=(view.solar.y*(planet+h)+d*align)/(planet+y);
    let mass=atmosphereDensity(y);
    let rayleigh=molecular*mass.x;
    let haze=aerosol*mass.y;
    let sigma=loss(mass);
    let segment=exp(-sigma*stepLength);
    let primary=solarFlux(y,localSun)*(phaseR*rayleigh+phaseM*haze);
    let index=vec2f((localSun+.27)/1.27,sqrt(sat(y/ceiling)));
    let multiple=textureSampleLevel(multipleLut,clampS,index,0.).rgb*(rayleigh+haze);
    incoming+=trans*((1.-segment)/max(sigma,vec3f(.00000001)))*(primary+multiple);
    trans*=segment;
  }
  let light=incoming*vec3f(15.27,15.46,15.81);
  // All rays share one observer. Carry the observer's solar spectrum
  // in the first three spare alpha samples alongside the sky radiance.
  var direct=1.;
  if(q.x<3u&&q.y==0u){direct=solarFlux(h,view.solar.y)[q.x];}
  textureStore(solution,q.xy,vec4f(light,direct));
}
