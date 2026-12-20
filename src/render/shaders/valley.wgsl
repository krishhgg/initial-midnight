// Each invocation integrates one camera ray front to back. The colour
// and optical transmission at each depth are shared by all the surfaces
// on it, including cabin glass, moving traffic and distant vegetation.
@group(0) @binding(8) var shade:texture_2d<f32>;
@group(0) @binding(11) var closeZ:texture_depth_2d;
@group(0) @binding(12) var wideZ:texture_depth_2d_array;
@group(0) @binding(13) var compare:sampler_comparison;
@group(0) @binding(14) var result:texture_storage_3d<rgba16float,write>;

fn fogShadow(p:vec3f,z:f32)->f32{
  let sky=cloudLight(shade,p);
  if(z>238.||sky<.09){return sky;}
  let q=view.shadow*vec4f(p,1.);
  if(max(abs(q.x),abs(q.y))<.979){
    return sky*textureSampleCompareLevel(closeZ,compare,toUV(q),q.z-.000264);
  }
  let r=view.farShadow*vec4f(p,1.);
  let edge=max(abs(r.x),abs(r.y));
  if(edge>=1.){return sky;}
  let vis=textureSampleCompareLevel(wideZ,compare,toUV(r),0,r.z-.000471);
  return sky*mix(vis,1.,smoothstep(.74,.996,edge));
}
fn fogLights(p:vec3f,rayDir:vec3f)->vec3f{
  let zone=zoneLights(p,false);
  var cars=movingAt(p);
  let total=zone.y+countOneBits(cars);
  var light=vec3f(0.);
  for(var i=0u;i<total;i++){
    var l:Light;
    var k=0u;
    if(i<zone.y){
      l=lamps[grid.indices[zone.x+i]];
    }else{
      k=countTrailingZeros(cars);
      cars&=cars-1u;
      l=view.lights[k];
    }
    let delta=l.point.xyz-p;
    let r2=dot(delta,delta);
    if(r2*l.point.w>=1.){continue;}
    let facing=sat(dot(delta,rayDir)*inverseSqrt(r2+.001));
    let forward=.24+.76*pow5(facing);
    var m=sq(1.-r2*l.point.w)*forward/(r2+1.2);
    if(i>=zone.y){m*=beamWeight(delta,k);}
    else if(l.color.w>1.5){m*=downlight(delta,r2);}
    light+=l.color.rgb*m;
  }
  return light;
}
fn billows(p:vec3f,wind:vec3f,z:f32)->vec2f{
  let x=p*vec3f(.000289,.00061,.000283)+wind;
  let bank=textureSampleLevel(atlas3D,repeatS,x,0.);
  let eddy=textureSampleLevel(atlas3D,repeatS,x.zxy*3.754+wind.yzx+(bank.gba-.5)*.106,0.);
  let small=dot(eddy,vec4f(.557,.288,.155,0.))-.472;
  let field=.636*bank.r+.364*bank.g;
  let thick=field+.387*small;
  // Lift along the windward slopes cools air above the valley floor.
  // Averaging out short waves in the far cells keeps the horizon stable.
  let large=mix(thick,field,smoothstep(815.,4035.,z)*.598);
  let ceiling=574.+(bank.r-.51)*412.+small*80.;
  let above=(p.y-ceiling)/132.;
  let condensate=exp(-above*above)*smoothstep(.551,.749,large);
  return vec2f(smoothstep(.172,.782,thick),condensate);
}
// Droplets in the air around the plunge pool. The rising core follows
// the base of the chutes. The finer outer layer drifts downstream.
fn spindrift(p:vec3f)->f32{
  var q=p-vec3f(-726.7,54.,-12.6);
  var strength=1.;
  if(p.x>0.){
    let xz=p.xz-vec2f(140.,-197.5);
    let w=dot(xz,vec2f(.55,.8351647));
    let down=dot(xz,vec2f(-.8351647,.55));
    let high=p.y>100.36&&down< -5.;
    let low=vec3f(w,p.y-86.58,down);
    let upper=vec3f(w+1.2,p.y-104.27,down+14.72);
    q=select(low*vec3f(1.469,1.516,1.382),upper*vec3f(1.914,1.649,1.619),high);
    strength=select(1.67,2.04,high);
  }
  if(any(abs(q)>vec3f(31.,28.,29.))){return 0.;}
  let rise=max(q.y,0.);
  let t=view.eye.w;
  let loft=vec3f(q.x-.316*t,q.y-1.844*t,q.z-.829*t);
  let field=textureSampleLevel(atlas3D,repeatS,loft*vec3f(.009,.011,.007),0.);
  let eddy=textureSampleLevel(atlas3D,repeatS,loft.yxz*.023+.138*field.gba+vec3f(.0,.007,-.011)*t,0.);
  let noise=1.219*field.r+.663*field.g+.584*eddy.g-.871;
  let radial=vec3f(q.x-.157*rise,q.y+.67,q.z-.061*rise)/vec3f(14.316,8.831,6.677);
  let core=exp(-dot(radial,radial));
  let outer=radial*vec3f(.764,.571,.517)-vec3f(.04,.0,.368);
  let drift=exp(-dot(outer,outer));
  return strength*(.054*core+.022*drift)*smoothstep(-.22,.757,noise)*smoothstep(-3.,0.,q.y);
}
@compute @workgroup_size(8,8)
fn valley(@builtin(global_invocation_id) cell:vec3u){
  let res=airSize();
  let uv=(vec2f(cell.xy)+.5)/vec2f(res.xy);
  let d=ray(uv);
  let mu=sat(dot(d,view.sun.xyz));
  let forward=pow(mu,15.);
  let wind=vec3f(.000627,.000028,.000196)*view.eye.w;
  let day=view.sunlight.rgb*view.sun.w;
  let lamps=smoothstep(.104,.677,view.options.x+.27*view.weather.y);
  let haze=view.skyState.x;
  let moon=view.ambient.rgb+vec3f(.589,.776,1.)*view.skyState.y;
  let ambient=moon*1.327+view.horizon.rgb*.196;
  let light=day*(.051+.213*forward);
  let orographic=.000179+.00163*view.weather.y+.00181*haze+.000492*view.weather.w;
  let n=f32(res.z-1u);
  let ratio=exp(airRate/n);
  var prev=0.;
  var flux=vec3f(0.);
  var trans=1.;
  textureStore(result,cell,vec4f(flux,trans));
  for(var i=1u;i<res.z;i++){
    let width=(prev+airScale)*(ratio-1.);
    let z=prev+width*.5;
    let p=view.eye.xyz+d*z;
    prev+=width;
    if(z>1.57&&p.y<1190.&&p.y> -151.&&trans>.001){
      var field=vec2f(0.);
      if(z<800.){
        field=billows(p,wind,z);
      }else{
        // The two Gauss nodes integrate a wide interval without a
        // screen-aligned dither pattern on telephoto shots.
        let offset=d*(width*.2886751);
        field=(billows(p-offset,wind,z)+billows(p+offset,wind,z))*.5;
      }
      let density=haze*.0093*exp(-.0081*max(-16.,p.y))*(.46+1.129*field.x);
      let crest=field.y*orographic;
      let cover=mix(view.zone.x,0.,smoothstep(0.,54.,z));
      var spray=0.;
      if(z<283.&&((abs(view.eye.x+726.7)<275.&&abs(view.eye.z)<254.)||
        (abs(view.eye.x-145.)<228.&&abs(view.eye.z+200.)<228.))){
        let span=d*(width*.2886751);
        spray=.5*(spindrift(p-span)+spindrift(p+span));
      }
      let extinction=(density+crest+spray)*smoothstep(1.57,9.71,z)*(1.-cover*.977);
      let loss=1.-exp(-width*extinction);
      if(loss>.000001){
        var sun=0.;
        if(view.sun.w>0.){sun=fogShadow(p,z);}
        let air=ambient+light*sun;
        let silver=moon*1.461+view.horizon.rgb*.181+day*(.081+.227*forward)*sun;
        let vapour=mix(air,silver,crest/max(.0000001,density+crest));
        let drops=moon*1.336+view.horizon.rgb*.132+day*(.132+.189*forward)*sun;
        let glow=mix(vapour,drops,spray/max(.0000001,density+crest+spray));
        flux+=glow*(trans*loss);
      }
      if(lamps>.01&&z<123.&&p.y<view.car.y+31.){
        let span=(1.-smoothstep(65.,123.,z))*width;
        let scatter=.00123+.0055*view.weather.y+.0061*haze;
        flux+=fogLights(p,d)*(trans*scatter*span*lamps*(.569+.851*field.x));
      }
      trans*=1.-loss;
    }
    textureStore(result,vec3u(cell.xy,i),vec4f(flux,trans));
  }
}
