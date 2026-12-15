struct Source {
  center:vec4f,
  strength:vec4f,
}
struct Domain {
  origin:vec4f,
  lower:vec4f,
  upper:vec4f,
  sources:array<Source>,
}
@group(0) @binding(12) var<storage,read> plume:Domain;
@group(0) @binding(13) var<storage,read_write> vapor:array<atomic<u32>>;
@group(0) @binding(14) var radianceMap:texture_storage_3d<rgba16float,write>;
@group(0) @binding(15) var incoming:texture_3d<f32>;
@group(0) @binding(16) var visibilityDepth:texture_depth_2d;
@group(0) @binding(17) var localShadow:texture_depth_2d;
@group(0) @binding(18) var cloudShade:texture_2d<f32>;
@group(0) @binding(19) var screenHaze:texture_storage_2d<rgba16float,write>;
@group(0) @binding(20) var projectors:texture_depth_2d_array;
@group(0) @binding(21) var projectorCompare:sampler_comparison;

fn extent()->vec3u{
  return vec3u(vec3f(plume.lower.w,plume.upper.w,plume.lower.w));
}
fn address(q:vec3u)->u32{
  let n=extent();
  return q.x+n.x*(q.y+n.y*q.z);
}

// Project a compact kernel around every advected sample. The two 16-bit
// sums hold optical density and the contribution from dry tire smoke.
@compute @workgroup_size(128)
fn deposit(@builtin(local_invocation_index) worker:u32,@builtin(workgroup_id) groupID:vec3u){
  let particle=plume.sources[groupID.x];
  let p=particle.center.xyz;
  let r=particle.center.w;
  let lo=vec3u(max(vec3f(0.),p-r));
  let hi=min(extent(),vec3u(ceil(p+r)));
  let d=hi-lo;
  let w=d.x*d.y;
  let inv=1./r;
  let k=particle.strength.x*1024.;
  for(var i=worker;i<w*d.z;i+=128u){
    let q=lo+vec3u(i%d.x,(i%w)/d.x,i/w);
    let v=(vec3f(q)+.5-p)*inv;
    let t=max(0.,1.-dot(v,v));
    let mass=u32(k*t*t);
    if(mass>0u){
      let dry=u32(f32(mass)*particle.strength.y);
      atomicAdd(&vapor[address(q)],mass|(dry<<16u));
    }
  }
}

fn opacityAt(p:vec3f)->f32{
  let q=vec3u(clamp(p,vec3f(0.),vec3f(extent()-1u)));
  return f32(atomicLoad(&vapor[address(q)])&65535u)/1024.;
}

fn lampsInMist(pt:vec3f)->vec3f{
  let delta=pt-view.car.xyz;
  let forward=vec2f(sin(view.car.w),-cos(view.car.w));
  let longitudinal=dot(forward,delta.xz);
  let local=vec3f(abs(dot(delta.xz,vec2f(-forward.y,forward.x)))-.611,delta.y-.681,longitudinal+2.072);
  let beam=(.031*view.zone.w+.142*view.drive.y)*(1.-smoothstep(-.393,1.069,local.z));
  var glow=vec3f(1.,.03,.016)*beam/(.294+dot(local,local));
  if(longitudinal>.89&&view.lampState.w>.001){
    for(var i=0u;i<2u;i++){
      let q=lensClip(pt,i);
      let power=candlePower(q);
      if(power>.001){
        let trans=lampVisibility(projectors,projectorCompare,q,i,false);
        glow+=view.lensColor.rgb*(view.lampState.w*power*trans*.186);
      }
    }
  }
  let count=min(4u,u32(view.drive.w));
  for(var i=0u;i<count;i++){
    let lamp=view.lights[i];
    let r=pt-lamp.point.xyz;
    glow+=lamp.color.rgb*sat(1.-dot(r,r)*lamp.point.w)*.204/(1.+dot(r,r)*.79);
  }
  return glow;
}

@compute @workgroup_size(4,4,4)
fn scatterMist(@builtin(global_invocation_id) work:vec3u){
  let index=vec3u(plume.lower.xyz)+work;
  let energy=atomicLoad(&vapor[address(index)]);
  if(energy==0u){
    textureStore(radianceMap,index,vec4f(0.));
    return;
  }
  let center=vec3f(index)+.5;
  let p=(center+plume.origin.xyz)/plume.origin.w;
  let rho=f32(energy&65535u)/1024.;
  let mixDry=sat(f32(energy>>16u)/f32(energy&65535u));
  let wind=vec3f(.017,-.019,.028)*view.eye.w;
  let w=textureSampleLevel(atlas3D,repeatS,p.xzy*.066+wind,0.);
  let detail=textureSampleLevel(atlas3D,repeatS,p.zyx*.151+w.rgb*.141-wind.yzx*.88,0.);
  let swirl=.53*w.r+.23*w.g+.24*detail.b;
  let cinematic=view.cloudStep.w>1.5;
  let d=length(p-view.eye.xyz);
  let density=select(.032+.968*smoothstep(1.42,8.56,d),1.,cinematic);
  let extinction=clamp(2.568*swirl+1.411*detail.r-1.172,.061,1.749)*rho*density;
  let L=view.sun.xyz;
  let depth=.302*opacityAt(center+L*1.505)+.498*opacityAt(center+L*3.15)+
     .723*opacityAt(center+L*5.43)+1.12*opacityAt(center+L*9.56);
  let projected=view.shadow*vec4f(p,1.);
  let uv=toUV(projected);
  let dims=vec2i(textureDimensions(localShadow));
  let q=clamp(vec2i(uv*vec2f(dims)),vec2i(0),dims-1);
  let shadow=select(.058,1.,projected.z<=textureLoad(localShadow,q,0)+.00027||any(uv<vec2f(0.))||any(uv>vec2f(1.)));
  let sun=shadow*cloudLight(cloudShade,p)*(1.-view.zone.x);
  let rayDir=normalize(p-view.eye.xyz);
  let forward=max(0.,dot(rayDir,L));
  let phase=.143+.362*pow(forward,5.)+.935*pow(forward,25.);
  let sunLight=view.sunlight.rgb*view.sun.w*sun*phase;
  let sky=mix(view.ambient.rgb*1.302+.071*view.horizon.rgb,vec3f(.119,.133,.143),view.zone.x);
  let indirect=sky*(.517+.475*exp(-.498*depth));
  let spectral=mix(vec3f(.682,.763,.868),vec3f(.868,.879,.896),mixDry);
  let incident=spectral*(indirect+sunLight*(.09+.91*exp(-.527*depth))+lampsInMist(p));
  textureStore(radianceMap,index,vec4f(incident*extinction,extinction));
}

fn integrateFog(id:vec2u,uv:vec2f)->vec4f{
  let d=ray(uv);
  let inv=1./(d+vec3f(.0000001));
  let origin=view.eye.xyz*plume.origin.w-plume.origin.xyz;
  let a=(plume.lower.xyz+.51-origin)*inv;
  let b=(plume.upper.xyz-.51-origin)*inv;
  let low=min(a,b);
  let high=max(a,b);
  let cabin=abs(view.driver.w)>.5;
  let near=select(0.,.934*plume.origin.w,cabin);
  let begin=max(near,max(low.x,max(low.y,low.z)));
  var end=min(high.x,min(high.y,high.z));
  if(end<=begin){return vec4f(0.);}
  let z=textureLoad(visibilityDepth,id*2u,0);
  let distanceToSurface=length(cameraOffset(uv,z));
  end=min(end,distanceToSurface*plume.origin.w);
  if(end<=begin){return vec4f(0.);}
  let resolution=vec3f(1.)/vec3f(textureDimensions(incoming));
  let maxSteps=select(27.,42.,view.quality.x>1.5);
  let samples=clamp(ceil((end-begin)*.756),4.,maxSteps);
  let stepLength=(end-begin)/samples;
  let start=begin+stepLength*(.168+.664*hash(vec2f(id)+view.temporal.y*33.737));
  let seed=(plume.origin.xyz*.04659)+view.eye.w*vec3f(-.039,-.129,.029);
  var total=vec3f(0.);
  var remaining=1.;
  for(var i=0;i<i32(samples);i++){
    let t=start+f32(i)*stepLength;
    let px=origin+d*t;
    let swirl=textureSampleLevel(atlas3D,repeatS,px*.04659+seed,0.);
    let p=clamp(px+(swirl.gba-.5)*2.37,plume.lower.xyz+.51,plume.upper.xyz-.51);
    let scattering=textureSampleLevel(incoming,clampS,p*resolution,0.);
    let sigma=scattering.w;
    if(sigma>.00063){
      let fine=textureSampleLevel(atlas3D,repeatS,px.zyx*.139+seed.yxz*2.983+swirl.rgb*.159,0.);
      let ridge=dot(swirl,vec4f(.337,.213,.188,.262))+.225*fine.r+.154*fine.g;
      let billows=.052+1.662*smoothstep(.464,.824,ridge);
      let transmit=exp(-sigma*billows*stepLength/plume.origin.w);
      total+=scattering.rgb*((1.-transmit)/sigma)*remaining;
      remaining*=transmit;
      if(remaining<.017){break;}
    }
  }
  let opacity=1.-remaining;
  // In a driving view retain contrast through overlapping wakes.
  // Scale scattered light and extinction together. Trackside cameras
  // and photos use the whole optical path.
  let bright=max(0.,dot(total,vec3f(.22,.694,.086))-.421);
  let relief=select(1./(1.+.873*opacity*opacity+.763*bright),1.,view.cloudStep.w>1.5);
  return vec4f(total,opacity)*relief;
}
@compute @workgroup_size(8,8)
fn attenuate(@builtin(global_invocation_id) p:vec3u){
  let dimensions=textureDimensions(screenHaze);
  if(any(p.xy>=dimensions)){return;}
  let uv=(vec2f(p.xy)+.5)/vec2f(dimensions);
  textureStore(screenHaze,p.xy,integrateFog(p.xy,uv));
}
