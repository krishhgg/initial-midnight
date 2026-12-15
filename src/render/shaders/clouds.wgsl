// The first two channels integrate light through the cloud, the third
// stores a high layer of ice cloud, and the fourth stores transmission.
fn density(p:vec3f)->f32{
  let h=p.y;
  if(h<=0.||h>=1.){return 0.;}
  let u=p.xz*vec2f(.000082,.000094)+view.eye.w*vec2f(.000298,.000106);
  let field=noise(u*.434+vec2f(.421,.645)).g;
  let skyFront=noise(.176*u+vec2f(.74,.626)).b;
  let profile=smoothstep(.018,.115,h)*(1.-smoothstep(.429,.982,h));
  let uv=vec3f(u.x+h*.023,u.y+h*.009,h*.138+.19);
  let v=textureSampleLevel(atlas3D,repeatS,uv,0.);
  let coverage=.247*(field-.5)+.097*(skyFront-.51)+view.weather.y*.217-.021-.023*smoothstep(.55,.89,view.sun.y);
  let shape=dot(v,vec4f(.566,.268,.113,.053));
  let base=shape-.498+coverage-(1.-profile)*.191;
  if(base<-.111){return 0.;}
  // Advect the smaller scales more rapidly. Using different orientations
  // for the octaves avoids aligned vertical striations in the cloud wall.
  let swirl=vec3f(.00139,-.00036,.000172)*view.eye.w;
  let billow=textureSampleLevel(atlas3D,repeatS,uv.yzx*4.187+swirl+(v.bga-.5)*.041,0.);
  let turbulence=(billow.r-.499)*.168+(billow.g-.457)*.115+(billow.b-.466)*.083;
  let crest=base+turbulence;
  if(crest<-.05){return 0.;}
  let tiny=textureSampleLevel(atlas3D,repeatS,uv.zxy*16.854+swirl.yzx*3.78+billow.gba*.068,0.);
  let erosion=(dot(tiny,vec4f(.188,.37,.274,.168))-.476)*.167;
  let densityAtEdge=crest+erosion;
  return smoothstep(-.026,.172,densityAtEdge)*profile;
}

fn distanceToCloud(h:f32,height:f32)->f32{
  let r=181000.;
  return sqrt(sq(h*r)+height*(height+2.*r))-h*r;
}
fn cirrus(d:vec3f)->f32{
  let dist=distanceToCloud(d.y,5146.-view.eye.y);
  let uv=(view.eye.xz+d.xz*dist+view.eye.w*vec2f(10.1,1.749))*vec2f(.000021,.000062);
  let field=noise(.154*uv);
  let wisps=uv+.083*field.rg+.015*noise(uv*.36).rg;
  let crystals=textureSampleLevel(atlas3D,repeatS,vec3f(wisps,.175),0.);
  let detail=textureSampleLevel(atlas3D,repeatS,vec3f(wisps*3.166,.27),0.);
  let ice=smoothstep(.577,.823,.49*crystals.r+.323*field.g+.201*detail.r);
  return ice*(1.-view.weather.y*.857);
}
@group(0) @binding(15) var skyCells:texture_storage_2d<rgba16float,write>;
@compute @workgroup_size(8,8)
fn clouds(@builtin(global_invocation_id) pixel:vec3u){
  let cell=vec2u(view.cloudStep.xy)+pixel.xy*u32(view.cloudStep.z);
  let uv=(vec2f(cell)+.5)/vec2f(textureDimensions(skyCells));
  let a=(uv.x-.5)*2.*pi;
  let b=uv.y*pi*.5;
  let d=vec3f(sin(a)*cos(b),sin(b),cos(a)*cos(b));
  let sun=view.sun.xyz;
  let low=distanceToCloud(d.y,max(26.,1210.-view.eye.y));
  let high=distanceToCloud(d.y,2040.-view.eye.y);
  let samples=select(select(18,25,view.quality.x>.5),39,view.quality.x>1.5);
  let stepSize=(high-low)/f32(samples);
  let t=.174+.652*hash(vec2f(cell));
  var transmittance=1.;
  var light=0.;
  var ambient=0.;
  let off=sun*vec3f(236.,.284,236.);
  let sunAbove=smoothstep(.143,.871,sun.y);
  for(var i=0;i<samples;i++){
    let f=(f32(i)+t)/f32(samples);
    let p=view.eye.xz+d.xz*(low+f*(high-low));
    let pos=vec3f(p.x,f,p.y);
    let rho=density(pos);
    if(rho>.00019){
      let near=density(pos+off*.423);
      let mid=density(pos+off*1.32);
      let far=density(pos+off*2.937);
      let tau=(near*.836+mid*.794+far*.631)*4.39;
      // Three scattering orders. Successive orders reduce both
      // absorption and forward anisotropy as light fills the interior.
      let single=exp(-tau);
      let multi=exp(-tau*.401)*.174+exp(-tau*.125)*.044;
      let powder=1.-.237*exp(-rho*6.11);
      let dt=exp(-rho*stepSize*.01167);
      let hit=transmittance*(1.-dt);
      let ground=.187+.334*f;
      let sky=.739*f+.164*mix(.5,1.,sunAbove)*exp(-mid*4.56);
      ambient+=hit*(ground+sky);
      light+=hit*(single*powder+multi);
      transmittance*=dt;
    }
    if(transmittance<.009){break;}
  }
  let upper=cirrus(d);
  textureStore(skyCells,cell,vec4f(light,ambient,upper,transmittance));
}
@group(1) @binding(0) var hills:texture_2d<f32>;
@fragment fn transmission(in:Screen)->@location(0) vec2f{
  let slope=view.sun.xz/max(view.sun.y,.136);
  let xz=(in.uv-.5)*8192.;
  let taps=select(8,14,view.quality.x>1.5);
  var optical=0.;
  for(var i=0;i<taps;i++){
    let h=(f32(i)+.5)/f32(taps);
    let p=xz+slope*(1210.+h*830.);
    optical+=density(vec3f(p.x,h,p.y));
  }
  // March from the sun towards the terrain. Only the highest intersection
  // is needed to decide if a slope is in the shadow of another ridge.
  var summit=-72.;
  for(var j=0;j<71;j++){
    let y=1266.-19.*f32(j);
    let coord=(xz+slope*y+vec2f(512.,1536.))/6144.+.5;
    if(any(coord<vec2f(0.))||any(coord>vec2f(1.))){continue;}
    let h=textureSampleLevel(hills,clampS,coord,0.).r;
    if(h>=y){
      summit=y;
      break;
    }
  }
  return vec2f(exp(-optical*7.686/(f32(taps)*max(.136,view.sun.y))),(summit+72.)/1340.);
}
