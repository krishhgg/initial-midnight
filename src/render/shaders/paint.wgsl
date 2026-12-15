// Thin dielectric layer over a pigmented base. Partition the light
// between the two lobes before adding clear-coat reflection.
fn coatFresnel(mu:f32)->f32{
  let m=sat(mu);
  let transmitted=sqrt(.554+.446*m*m);
  let rp=(1.497*m-transmitted)/(1.497*m+transmitted);
  let rs=(m-1.497*transmitted)/(m+1.497*transmitted);
  return .5*(rp*rp+rs*rs);
}

fn flakeColor(base:vec3f,ground:f32,mu:f32)->vec3f{
  // Mica over a pearl ground changes optical path with incidence. The
  // individual wavelengths average toward white through the film.
  if(ground<0.){
    let optical=4.*pi*268.*sqrt(1.584*1.584+mu*mu-1.);
    let phase=optical/vec3f(636.,541.,471.);
    return mix(base,.878+.122*cos(phase),abs(ground));
  }
  return mix(base,vec3f(1.),.073*ground);
}

struct Pavement {
  dir:vec3f,
  radiance:vec3f,
}
fn returnFromRoad(ray:vec3f,pt:vec3f,dir:vec3f,mip:f32,film:f32,index:u32,opposite:bool)->Pavement{
  // The suspension already samples the road at all four tyre patches.
  // Intersect the panel ray with their plane, then reproject through the
  // nearest capture. Keep intervening surfaces such as a kerb or rival.
  let plane=filmNormal(index);
  let cosine=-dot(plane,ray);
  if(cosine<.019){return Pavement(dir,vec3f(0.));}
  let height=dot(plane,pt-view.grid[index].pose.xyz);
  let t=max(.014,height/cosine);
  let point=pt+ray*t;
  let toward=point-captureOrigin(dir,opposite);
  let distance=length(toward);
  let floorRay=toward/max(.001,distance);
  let depth=reflectionSample(floorRay,0.,opposite).a;
  let confidence=(1.-smoothstep(.176,.642,abs(depth-distance)/max(.22,distance)))*(1.-smoothstep(8.,21.,t));
  let corrected=mix(dir,floorRay,confidence);
  if(film<.031||confidence<.006||cosine>.88){return Pavement(corrected,vec3f(0.));}
  // Reflect from the virtual image of the body below the local road plane.
  // Filtering by angular roughness limits aliasing of distant shop lights.
  let reflected=reflect(ray,plane);
  let virtualPoint=pt-2.*height*plane;
  let delta=virtualPoint-captureOrigin(reflected,opposite);
  let depth2=max(1.08,reflectionSample(reflected,0.,opposite).a);
  let sampleDir=radialHit(reflected,delta,depth2);
  let aggregate=noise(point.xz*.147);
  let puddle=film*sat(.883+(aggregate.g-.49)*1.371+.943*(noise(point.xz*.041+.35).g-.49));
  let spread=clamp(2.423+mip*.714-1.991*puddle+.71*cosine,.404,4.5);
  let reflectedLight=reflectionSample(sampleDir,spread,opposite).rgb;
  let weight=.0196+.9804*pow5(1.-cosine);
  return Pavement(corrected,reflectedLight*(weight*puddle*confidence*smoothstep(.023,.087,cosine)));
}

// Narrow water trails collect on the side and rear panes. The coordinate
// field is fixed to the car so it stays on the glass through a spin.
fn rainTrace(xy:vec2f,time:f32,wet:f32,close:f32)->vec2f{
  let grid=xy*vec2f(27.,1.67);
  let seed=hash(vec2f(floor(grid.x),.47));
  let u=grid.x+.131*sin(grid.y*21.+31.12*seed)+.033*sin(grid.y*51.+6.4*seed);
  let across=fract(u)-.5;
  let p=fract(grid.y+seed*36.128+time*(.119+.384*seed));
  let line=exp(-sq(across*26.))*smoothstep(.027,.055,p)*(1.-smoothstep(.054,.27,p));
  let bulb=exp(-sq(across*16.)-sq((p-.043)*218.));
  let value=smoothstep(.652,.723,seed)*wet*close;
  return vec2f(across*(line*1.75+bulb*4.),bulb*(p-.043)*49.)*value;
}

// Accelerating through a puddle sends a fan up the sill behind each tyre.
// Coordinates follow the body around the rear corners. Slip and the surface
// beneath each wheel are integrated in the vehicle model, including rivals.
struct Spatter {
  tone:vec3f,
  mask:f32,
  slope:vec2f,
  rough:f32
}
fn roadSpray(local:vec3f,car:u32,wet:f32)->Spatter{
  let empty=Spatter(vec3f(0.),0.,vec2f(0.),0.);
  let dims=view.grid[car].footprint;
  let p=local;
  let side=abs(local.x);
  let rear=smoothstep(dims.y-.441,dims.y-.112,p.z);
  let skin=smoothstep(dims.x-.219,dims.x-.055,side);
  if(max(rear,skin)<.001||p.y>.984){return empty;}
  let w=u32(p.x>0.);
  let front=view.grid[car].deposits[w].rgb;
  let back=view.grid[car].deposits[2u+w].rgb;
  let other=view.grid[car].deposits[3u-w].rgb;
  let axle=p.z+dims.z;
  let spray=smoothstep(-.423,.233,axle)*(1.-smoothstep(.751,3.117,axle));
  let sprayBack=smoothstep(-.496,.374,p.z-dims.z);
  let along=front*(.07+.93*spray)+back*sprayBack;
  let tail=mix((back+other)*.5,back,smoothstep(.028,dims.w,side));
  let edge=smoothstep(.041,.891,side/dims.x);
  let sources=mix(along*skin,tail*(.462+.692*edge),rear);
  let strength=sat(dot(sources,vec3f(.863,1.,1.272)));
  if(strength<.007){return empty;}
  let camber=sign(p.x)*(dims.y-p.z)*smoothstep(.02,.51,side);
  // Bias the pattern up into the pressure pocket at the wheel opening
  // and allow the rearward streaks to settle behind the front wheel.
  let fall=abs(axle-.363);
  let spread=.113*smoothstep(.03,.729,fall)*(1.-smoothstep(.57,2.194,fall));
  let drift=.113*sin(.612+p.z*2.164)+.093*sin(p.z*4.214-2.037);
  let uv=vec2f(p.x+camber,-p.y+spread+drift*.233)*.72993+vec2f(.241+dims.y,.188+dims.x);
  let sprayMap=textureSampleBias(surfaces,repeatS,uv,31,-.627).rgb;
  let silt=textureSampleBias(noiseTex,repeatS,uv*vec2f(.169,.319),-.716);
  let trail=textureSampleBias(noiseTex,repeatS,uv*vec2f(.341,.054),-.491);
  let arch=abs(length(vec2f(abs(p.z)-dims.z,p.y-.327))-.388);
  let lip=(1.-smoothstep(.005,.17,arch))*skin;
  let shaft=.041*(silt.g-.46)+.083*(trail.g-.5)+.133*(sprayMap.b-.241);
  let height=p.y-.091*lip-shaft-.523*spread+.106*(silt.g-.51);
  let zone=1.-smoothstep(.139,.479+strength*.301+.087*sprayBack,height);
  let line=zone*(.28+.841*silt.g+.237*trail.r);
  let fog=sat(line*strength*(.576+.423*sprayMap.b));
  let reach=sat(strength*(.059+.943*zone+.223*lip)*(1.226+shaft));
  let specks=smoothstep(.982,1.1,sprayMap.b*1.04+reach*.472)*smoothstep(.01,.39,reach);
  let coarse=smoothstep(.546,.86,sprayMap.b+reach*.293+.213*shaft)*smoothstep(.023,.77,reach);
  let snow=sat(sources.z*1.746);
  let sling=1.-smoothstep(.177,.334+.106*strength,height-.13*lip);
  let skirt=sling*smoothstep(.212,.712,strength+shaft+trail.g*.18);
  let granular=specks*.761+coarse*.663;
  let packed=zone*(.162+.76*sling+.28*lip)*smoothstep(.071,.683,strength);
  let saturated=mix(sat(fog+granular+.292*skirt),
    sat(packed+.44*fog+.49*granular)*(.734+.446*sprayMap.b),snow);
  let dirty=vec3f(.566,.495,.398)*(.866+.286*silt.r);
  let clay=mix(vec3f(.431,.334,.243),vec3f(.265,.213,.167),wet);
  let soil=mix(dirty,clay,sat(sources.y*1.737+wet*.279));
  let ice=vec3f(.732,.761,.778)*(.747+.303*silt.b+.277*sprayMap.b);
  let rind=smoothstep(.137,.369,sprayMap.b);
  let mound=.29*skirt+.21*rind+.18*lip;
  let color=mix(soil,ice,snow)*(.938+.193*shaft+.161*(trail.a-.5));
  let slope=(sprayMap.xy-.5)*saturated*(1.03+1.047*coarse+mound*2.1)+(silt.rb-.52)*mound*.327;
  return Spatter(color,sat(saturated),slope,mix(.845-.341*wet,.719,snow));
}
