@group(1) @binding(0) var hdr:texture_2d<f32>;
@group(1) @binding(1) var normals:texture_2d<f32>;
@group(1) @binding(2) var depth:texture_depth_2d;
@group(1) @binding(3) var fx:texture_2d<f32>;
@group(1) @binding(4) var bloom:texture_2d<f32>;

@group(1) @binding(5) var nearDepth:texture_depth_2d;
@group(1) @binding(6) var farDepth:texture_depth_2d_array;
@group(1) @binding(7) var depthCompare:sampler_comparison;

@group(1) @binding(8) var sunMask:texture_2d<f32>;
@group(1) @binding(9) var<storage,read> exposure:Meter;
@group(1) @binding(10) var driftCloud:texture_2d<f32>;
@group(1) @binding(11) var wetGlass:texture_2d<f32>;
fn tex(uv:vec2f)->vec3f{return textureSampleLevel(hdr,clampS,uv,0.).rgb;}
fn readDepth(uv:vec2f)->f32{
  let q=vec2i(clamp(uv*view.size.xy,vec2f(0.),view.size.xy-1.));
  return textureLoad(depth,q,0);
}
fn meter(z:f32)->f32{
  let a=view.options.z;
  let b=view.options.w;
  return (a*b)/(a+z*(b-a));
}
fn normalAt(uv:vec2f)->vec4f{return textureSampleLevel(normals,clampS,uv,0.);}
fn material(uv:vec2f)->f32{
  let q=vec2i(clamp(uv*view.size.xy,vec2f(0.),view.size.xy-1.));
  return textureLoad(normals,q,0).a;
}
fn rotating(mask:f32)->bool{return mask>.843&&mask<.945;}
fn vehicleNumber(mask:f32)->u32{
  let code=round(mask*255.);
  if(rotating(mask)){return u32(code-216.)/4u;}
  if(code>=245.&&code<=249.){return u32(code)-244u;}
  return 0u;
}
fn trace(p:vec3f,d:vec3f,reflectivity:f32,seed:f32)->vec3f{
  var color=vec3f(0.);
  var t=.094+seed*.115;
  var advance=.104;
  for(var i=0;i<20;i++){
    let v=p+d*t;
    let q=view.vp*vec4f(v-view.eye.xyz,1.);
    let uv=toUV(q);
    if(q.w<.05||min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))<.001){break;}
    let z=meter(readDepth(uv));
    let stepBehind=q.w-z;
    if(stepBehind>.014 && stepBehind<.491+advance*1.24){
      let fade=smoothstep(.004,.124,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
      let brightness=clamp(1.-t*.009,.08,1.);
      color=min(tex(uv),vec3f(5.))*reflectivity*fade*brightness;
      break;
    }
    t+=advance;
    advance*=1.275;
  }
  return color;
}
// Prime reverse depth at half resolution. Four full-size material samples
// map to one reflection pixel. Leave a margin for small waves at the edge.
fn mirrorReceiver(uv:vec2f)->bool{
  let a=textureGather(3,normals,clampS,uv);
  return any((a>vec4f(.045))&(a<vec4f(.838)));
}
@fragment fn receivers(input:Screen)->@builtin(frag_depth) f32{
  let uv=input.uv;
  let texel=view.size.zw*4.;
  let road=mirrorReceiver(uv)||mirrorReceiver(uv-texel)||mirrorReceiver(uv+texel)
    ||mirrorReceiver(uv+texel*vec2f(1.,-1.))||mirrorReceiver(uv+texel*vec2f(-1.,1.));
  return select(1.,0.,road);
}
fn readImage(uv:vec2f)->vec4f{
  let size=vec2f(textureDimensions(fx));
  return textureLoad(fx,vec2i(clamp(uv*size,vec2f(0.),size-1.)),0);
}
fn roadImage(uv:vec2f,p:vec3f,n:vec3f,seed:f32,dist:f32)->vec4f{
  let inner=readImage(uv);
  if(inner.a<=.001){return vec4f(0.);}
  let slot=u32(inner.a/128.);
  let plane=filmNormal(slot);
  let delta=p+view.eye.xyz-filmOrigin(slot);
  let thickness=dot(plane,delta);
  let confidence=(1.-smoothstep(.083,.382,abs(thickness)))*smoothstep(.831,.959,dot(plane,n));
  if(confidence<=.001){return vec4f(0.);}
  let depth=inner.a-128.*f32(slot);
  let reach=max(.0,depth-dist);
  // Only the segment between the water and the reflected vehicle can
  // deviate. The ripple displacement vanishes at the contact patch.
  let wet=select(view.weather.x,.743,view.lightClip.w>.5);
  let deviation=.0054+.0231*(1.-wet);
  let angle=seed*6.28318;
  let random=vec2f(cos(angle),sin(angle))*deviation;
  let micro=normalize(mix(plane,n,.328+.266*view.weather.y)+.42*vec3f(random.x,0.,random.y));
  let incoming=normalize(p);
  let through=reflect(reflect(incoming,micro),plane);
  let amount=min(1.,reach/max(.1,dist));
  let projected=view.vp*vec4f(p+(through-incoming)*(amount*length(p)),1.);
  let coord=toUV(projected);
  let hit=readImage(coord);
  if(hit.a<=.001||u32(hit.a/128.)!=slot){return vec4f(0.);}
  let sampleDepth=hit.a-128.*f32(slot);
  let contact=smoothstep(-.046,.071,sampleDepth-dist);
  let energy=confidence*contact*(1.-smoothstep(46.,72.,dist));
  return vec4f(min(hit.rgb,vec3f(9.)),energy);
}
@fragment fn effects(input:Screen)->@location(0) vec4f{
  let uv=input.uv;
  let z=readDepth(uv);
  let dist=meter(z);
  if(dist>115.){return vec4f(0.,0.,0.,1.);}
  let p=cameraOffset(uv,z);
  let mat=normalAt(uv);
  let n=normalize(mat.rgb*2.-1.);
  let seed=hash(input.clip.xy+view.temporal.y*18.391);
  let V=normalize(p);
  var reflected=vec3f(0.);
  if(mat.a>.045 && mat.a<.838 && view.quality.x>.5){
    var reflectedCar=vec4f(0.);
    if(view.washer.w>.5&&dist<72.){
      reflectedCar=roadImage(uv,p,n,seed,dist);
    }
    if(reflectedCar.a<.991){
      reflected=trace(view.eye.xyz+p+n*.052,normalize(reflect(V,n)),mat.a,seed);
    }
    reflected=mix(reflected,reflectedCar.rgb*mat.a*1.517,reflectedCar.a);
  }
  var occ=0.;
  let radius=min(.12,.61/max(dist,2.));
  var samples=vec2f(cos(seed*2.*pi),sin(seed*2.*pi));
  for(var i=0;i<9;i++){
    let off=(.11+f32(i)*.109)*radius*samples*vec2f(view.size.y/view.size.x,1.);
    let samplePos=uv+off;
    let q=cameraOffset(samplePos,readDepth(samplePos));
    let d=q-p;
    let d2=dot(d,d);
    let f=sat(dot(n,d)*inverseSqrt(d2+.00033)-.118);
    occ+=f*(1.-smoothstep(.023,.793,d2));
    samples=vec2f(-.73739*samples.x-.67549*samples.y,.67549*samples.x-.73739*samples.y);
  }
  return vec4f(reflected,1.-min(.57,occ*.187));
}
// Integrate sunlight along the visible part of a ray. The same cascades that
// shade a tree also block its contribution to the illuminated air behind it.
fn shaft(uv:vec2f,pixel:vec2f)->f32{
  if(view.quality.x<.5 || view.sun.w<.47){return 0.;}
  let d=ray(uv);
  let mu=sat(dot(d,view.sun.xyz));
  let phase=.084+.932*pow(mu,5.)+.814*pow(mu,39.);
  let maxRange=min(meter(readDepth(uv)),127.);
  let count=select(12,19,view.quality.x>1.5);
  let jitter=fract(.61803398*view.temporal.y+52.982*fract(dot(pixel,vec2f(.06711056,.00583715))));
  var beam=0.;
  for(var i=0;i<count;i++){
    let u=(f32(i)+jitter)/f32(count);
    let z=maxRange*u*(.41+.59*u);
    let pt=vec4f(view.eye.xyz+z*d,1.);
    let near=view.shadow*pt;
    var visible=0.;
    if(max(abs(near.x),abs(near.y))<.965){
      visible=textureSampleCompareLevel(nearDepth,depthCompare,toUV(near),near.z-.000239);
    }else{
      let far=view.farShadow*pt;
      visible=textureSampleCompareLevel(farDepth,depthCompare,toUV(far),0,far.z-.000568);
    }
    beam+=visible*(.41+1.18*u)*exp(-z*.019);
  }
  let air=.000474+.000525*view.weather.z+.00113*view.weather.w+.00147*view.skyState.x;
  return phase*air*maxRange*beam*cloudLight(sunMask,view.eye.xyz+maxRange*.414*d)/f32(count);
}
fn sunGlare(uv:vec2f)->vec3f{
  if(exposure.disk<.000001){return vec3f(0.);}
  let light=view.lightClip;
  let ratio=vec2f(view.size.x/view.size.y,1.);
  let d=(light.xy-uv)*ratio;
  let r=length(d);
  let star=pow(abs(cos(4.*atan2(d.x,d.y)+.103)),26.);
  let bloomHalo=.077*exp(-2.261*r)+.273*exp(-11.3*r)+.438*star*exp(-16.2*r);
  let fringe=vec2f(.5)-light.xy;
  let ghostA=length((uv-.5-fringe*.395)*ratio);
  let ghostB=length((uv-.5-fringe*1.684)*ratio);
  return (view.sunlight.rgb*bloomHalo+vec3f(.121,.196,.268)*.166*exp(-sq((ghostA-.086)*112.))
    +vec3f(.145,.39,.319)*.076*(1.-smoothstep(.076,.092,ghostB)))*exposure.disk;
}
// Integrate the part of the two beams between the lens and the first
// opaque surface. The surface and the suspended droplets see the same
// cut-off shield and blockers. Work in clip space along the straight ray.
fn headlightMist(uv:vec2f,pixel:vec2f)->vec2f{
  if(view.lampState.z<.5||view.lampState.w<.002){return vec2f(0.);}
  let offset=cameraOffset(uv,readDepth(uv));
  let distance=length(offset);
  let d=offset/max(.001,distance);
  let reach=min(64.,distance);
  let a0=lensClip(view.eye.xyz,0u);
  let a1=lensClip(view.eye.xyz,1u);
  let b0=view.beams[0].clip*vec4f(d,0.);
  let b1=view.beams[1].clip*vec4f(d,0.);
  let y0=a0.y+min(0.,b0.y*reach);
  if(y0>max(a0.w,a0.w+reach*b0.w)*.917||a0.w+max(0.,reach*b0.w)<.226){return vec2f(0.,distance);}
  let jitter=fract(.61803398*view.temporal.y+52.982*fract(dot(pixel,vec2f(.06711056,.00583715))));
  let count=select(10,18,view.quality.x>1.5);
  var power=0.;
  for(var j=0;j<count;j++){
    let t=(f32(j)+jitter)*reach/f32(count);
    let q=a0+b0*t;
    let r=a1+b1*t;
    let c=candlePower(q);
    let k=candlePower(r);
    if(c>.001){power+=c*lampVisibility(farDepth,depthCompare,q,0u,false);}
    if(k>.001){power+=k*lampVisibility(farDepth,depthCompare,r,1u,false);}
  }
  let cover=1.-view.zone.x*.934;
  let air=.000381+.000237*view.weather.z+.00251*view.weather.y+.009462*view.skyState.x;
  let phase=.429+.634*sq(.5-.5*b0.w)+2.38*pow5(sat(-b0.w));
  let flux=power*reach/f32(count)*air*phase*cover*view.lampState.w;
  return vec2f(flux,distance);
}
fn luma(color:vec3f)->f32{return dot(color,vec3f(.299,.587,.114));}
fn filmCurve(v:vec3f)->vec3f{
  let v2=max(v,vec3f(0.));
  let f=(v2*(2.394*v2+.055))/(v2*(2.359*v2+.674)+.166);
  return clamp(f,vec3f(0.),vec3f(1.));
}
// Resolve the moving spoke along an arc about the actual wheel axis. A
// tangential linear smear would carry the rim into the tyre and fender.
fn spinning(uv:vec2f,mask:f32,base:vec3f)->vec3f{
  let code=u32(round(mask*255.)-216.);
  let w=view.grid[code/4u].wheels[code%4u];
  let shutter=clamp(w.hub.w*.0085,-1.656,1.656);
  if(abs(shutter)<.031){return base;}
  let p=reconstruct(uv,readDepth(uv));
  let center=w.hub.xyz+w.axis.xyz*dot(p-w.hub.xyz,w.axis.xyz);
  let radius=p-center;
  let tangent=cross(w.axis.xyz,radius);
  let arc=abs(shutter)*length(radius)*view.size.y/max(1.,distance(view.eye.xyz,p));
  if(arc<.874){return base;}
  let a=view.vp*vec4f(center-view.eye.xyz,1.);
  let b=view.vp*vec4f(radius,0.);
  let c=view.vp*vec4f(tangent,0.);
  let seed=hash(uv*view.size.xy+view.temporal.y);
  var sum=base;
  var weight=1.;
  for(var j=0;j<13;j++){
    let f=(f32(j)+seed)/13.-.5;
    let samplePoint=toUV(a+cos(f*shutter)*b+sin(f*shutter)*c);
    let m=material(samplePoint);
    if(m>.84&&vehicleNumber(m)==code/4u){
      let filterWeight=1.-.51*abs(f);
      sum+=tex(samplePoint)*filterWeight;
      weight+=filterWeight;
    }
  }
  return mix(base,sum/weight,smoothstep(.874,2.51,arc));
}
// Reprojection gives a pixel's optical flow even when the driver looks behind
// or turns sharply. Shorten exposure at low speed and reject foreground edges.
fn motion(uv:vec2f,mask:f32,original:vec3f)->vec3f{
  if(view.temporal.x<.5 || view.options.y<.5 || view.quality.x<.5){return original;}
  if(rotating(mask)){return spinning(uv,mask,original);}
  if(mask>.838||view.drive.x<7.){return original;}
  let z=readDepth(uv);
  let clip=vec4f((uv-.5)*vec2f(2.,-2.),z,1.);
  let prev=view.previous*clip;
  let velocity=(toUV(prev)-uv)*view.size.xy;
  let amount=smoothstep(7.,31.,view.drive.x);
  let exposure=min(.89,.00796/max(.005,view.quality.w))*amount;
  let dist=length(velocity)*exposure;
  if(prev.w<=0.||dist<.772){return original;}
  let delta=velocity*view.size.zw*exposure*min(1.,25./dist);
  let threshold=meter(z)*.79;
  let offset=hash(uv*view.size.xy+view.temporal.y);
  var blurred=original;
  var weight=1.;
  for(var i=0;i<6;i++){
    let f=(f32(i)+offset)/6.-.5;
    let q=uv+f*delta;
    if(meter(readDepth(q))>threshold && material(q)<.838){
      let w=1.-.89*abs(f);
      blurred+=w*tex(q);
      weight+=w;
    }
  }
  return mix(original,blurred/weight,smoothstep(.7,3.,dist));
}
fn raindrop(uv:vec2f,time:f32,scale:f32,seed:f32)->vec3f{
  let grid=vec2f(view.size.x/view.size.y,1.)*scale;
  let p=(uv+seed)*grid;
  let cell=floor(p);
  let h=hash(cell+vec2f(seed,.748));
  let life=fract(time*(.249+.392*h)+23.78*h);
  let size=(.056+.127*fract(h*5.315))*(.71+.323*life);
  let position=vec2f(.25+.5*fract(h*7.76),.238+.259*fract(h*33.7)+.292*life*life);
  let q=(fract(p)-position)*vec2f(1.,.914-.201*life)/size;
  let r2=dot(q,q);
  let mask=smoothstep(.0,.072,life)*(1.-smoothstep(.73,1.,life))*step(.738,h)*(1.-smoothstep(.72,1.,r2));
  let glint=mask*exp(-sq(length(q-vec2f(.271,-.582))/.248));
  return vec3f(mask*q*size/grid*.676,glint);
}
// Project the driver's view onto the same glass plane as both rubber
// edges. The drop texture holds an optical height, coverage and contact rim.
fn wetWindow(uv:vec2f)->vec4f{
  let layer=material(uv);
  let tag=round(layer*255.);
  if(tag==242.||(tag!=241.&&layer>.94&&meter(readDepth(uv))<1.24)){return vec4f(0.);}
  let pt=view.pane*vec4f((uv-.5)*vec2f(2.,-2.),.671,1.);
  let ray=pt.xyz/pt.w-view.driver.xyz;
  var flip=vec2f(-view.driver.w,1.);
  var pos:vec2f;
  if(tag==241.){
    // From the wipers' local axes to car space. Intersect each door at
    // its own rake, then lift back to the pane's fully closed coordinates.
    let C=.74450716;
    let S=.66761448;
    let slope=mat2x2f(C,S,-S,C);
    let dir=vec3f(ray.x,slope*ray.yz);
    let origin=vec3f(.541*view.driver.w+view.driver.x,slope*view.driver.yz-vec2f(.337,.937));
    let side=sign(dir.x);
    let spec=view.grid[0].column;
    let distance=(spec.z+spec.w*origin.y-origin.x*side)/max(.00001,abs(dir.x)-spec.w*dir.y);
    let hit=origin.yz+distance*dir.yz;
    let q=vec2f(hit.y+.821,hit.x+.24+spec.y*.438);
    if(q.y<0.||q.y>.449){return vec4f(0.);}
    flip.x=side;
    pos=vec2f(q.x+.359,select(1.379,1.843,side<0.)-q.y)/1.856;
  }else{
    if(ray.z>-.00001){return vec4f(0.);}
    let q=(view.driver.xy-ray.xy*view.driver.z/ray.z)*flip;
    pos=(q-vec2f(-.359,.831))/vec2f(1.856,-1.856);
    if(pos.y>.499){return vec4f(0.);}
  }
  if(any(pos<vec2f(.001))||any(pos>vec2f(.999))){return vec4f(0.);}
  let drop=textureSampleLevel(wetGlass,clampS,pos,0.);
  if(drop.g<.004){return vec4f(0.);}
  let h=vec2f(1.05)/vec2f(textureDimensions(wetGlass));
  let east=textureSampleLevel(wetGlass,clampS,pos+vec2f(h.x,0.),0.).r;
  let west=textureSampleLevel(wetGlass,clampS,pos-vec2f(h.x,0.),0.).r;
  let south=textureSampleLevel(wetGlass,clampS,pos+vec2f(0.,h.y),0.).r;
  let north=textureSampleLevel(wetGlass,clampS,pos-vec2f(0.,h.y),0.).r;
  let slope=vec2f(east-west,south-north)*flip;
  let optical=drop.g*(.395+.605*drop.a);
  let direction=vec2f(view.size.y/view.size.x,1.)*slope;
  let edge=drop.b+.27*optical;
  return vec4f(direction*.0181*optical,edge,optical);
}

fn meniscus(uv:vec2f,base:vec3f,lens:vec4f)->vec3f{
  // Inverted image under a convex cap. The thinner rim returns a
  // wash of sky, while the highlight picks up passing lamps and signs.
  let sky=textureSampleLevel(bloom,clampS,uv-vec2f(0.,.194)-lens.xy*8.,0.).rgb;
  let env=tex(clamp(uv-lens.xy*12.-vec2f(0.,.237),vec2f(.01),vec2f(.99)));
  let up=clamp(.5+lens.y*71.,0.,1.);
  let specular=pow(sat(1.-length((lens.xy-vec2f(.0019,.0069))*vec2f(134.,98.))),2.);
  let dark=.546*lens.z+.146*lens.w;
  let shine=.104*lens.z+.475*lens.w*up*up+1.036*specular*lens.w;
  return base*(1.-dark)+shine*(view.ambient.rgb*.312+.36*min(env,vec3f(1.56))+.621*sky+vec3f(.021,.027,.034));
}

// Moving replay cameras gather a disk in scene-linear light. Photo mode
// instead traces the actual view through different points on the aperture.
fn defocus(uv:vec2f,reference:vec3f)->vec3f{
  let maximum=view.lens.y*view.size.x;
  if(maximum<.65 || view.quality.x<.5){return reference;}
  let z=meter(readDepth(uv));
  let radius=min(17.,maximum*abs(1.-view.lens.z/z));
  if(radius<.71){return reference;}
  let a=hash(uv*view.size.xy+view.temporal.y*3.43)*2.*pi;
  var dir=vec2f(cos(a),sin(a));
  var sum=reference;
  var weight=1.;
  for(var i=1;i<=16;i++){
    let reach=sqrt(f32(i)/16.)*radius;
    let p=uv+dir*reach*view.size.zw;
    let d=meter(readDepth(p));
    let blur=maximum*abs(1.-view.lens.z/d);
    let allowed=select(blur,radius,d>z);
    let w=smoothstep(reach-1.,reach+.172,allowed);
    sum+=tex(p)*w;
    weight+=w;
    dir=vec2f(-.73739*dir.x-.67549*dir.y,.67549*dir.x-.73739*dir.y);
  }
  return mix(reference,sum/weight,smoothstep(.713,1.72,radius));
}
fn grade(color:vec3f)->vec3f{
  // Optical crosstalk before the shoulder brings bright chromatic
  // highlights towards white without clamping the dominant channel.
  let level=dot(color,vec3f(.2126,.7152,.0722));
  let balance=mix(vec3f(1.011,1.003,.974),vec3f(1.047,1.019,.964),view.weather.w);
  let bright=smoothstep(.748,5.84,level);
  let peak=max(color.r,max(color.g,color.b));
  let saturation=1.-min(color.r,min(color.g,color.b))/max(.0001,peak);
  let spectral=mix(.061,.022,smoothstep(.44,.912,saturation));
  let sensor=mix(color*balance,vec3f(level),spectral+.082*bright);
  let paper=filmCurve(sensor);
  let chroma=dot(paper,vec3f(.241,.691,.068));
  let linear=mix(vec3f(chroma),paper,1.039);
  let toe=vec3f(.012,.015,.022);
  return pow(max(linear,vec3f(0.)),vec3f(.456))+toe*(1.-paper);
}
@fragment fn finish(input:Screen)->@location(0) vec4f{
  var drops=vec4f(0.);
  if(abs(view.driver.w)>.5){
    if(view.grid[0].column.z>.1){drops=wetWindow(input.uv);}
  }else if(view.weather.y>.036&&view.quality.x>.32){
    let liquid=1.-.883*smoothstep(365.,453.,view.car.y)*smoothstep(1300.,1480.,-view.car.z);
    drops=vec4f(liquid*(1.-rainRoof(view.eye.xyz))*view.weather.y*(raindrop(input.uv,view.eye.w,18.,.349)+raindrop(input.uv,view.eye.w,41.,.418)),0.);
  }
  let uv=input.uv+drops.xy;
  let mask=material(uv);
  var color=defocus(uv,motion(uv,mask,tex(uv)));
  let mainEffect=textureSampleLevel(fx,clampS,uv,0.);
  let stepUV=view.size.zw*1.52;
  let a=vec2f(stepUV.x,stepUV.y);
  let b=vec2f(-stepUV.x,stepUV.y);
  let nearby=(textureSampleLevel(fx,clampS,uv+a,0.)+textureSampleLevel(fx,clampS,uv-a,0.)
    +textureSampleLevel(fx,clampS,uv+b,0.)+textureSampleLevel(fx,clampS,uv-b,0.))*.25;
  let effectsData=mix(mainEffect,nearby,.54);
  let ssr=select(0.,1.,mask>.04&&mask<.838);
  color=color*effectsData.a+effectsData.rgb*.681*ssr;
  if(view.cloudStep.w>.5){
    let cloud=textureSampleLevel(driftCloud,clampS,uv,0.);
    let interior=abs(view.driver.w)>.5&&(round(mask*255.)==242.||meter(readDepth(uv))<.958);
    if(!interior){color=color*(1.-cloud.w)+cloud.rgb;}
  }
  let bloomColor=textureSampleLevel(bloom,clampS,uv,0.);
  color+=bloomColor.rgb*(.145+view.options.x*.105);
  color+=bloomColor.a*view.sunlight.xyz*view.sun.w+sunGlare(uv);
  if(view.lampState.z>.5&&view.lampState.w>.002){
    // Binding 8 carries this pass's mist, after the sky-light lookup in
    // extract. Clamp at depth discontinuities to protect the cabin edges.
    let fog=textureSampleLevel(sunMask,clampS,uv,0.).rg;
    let dist=length(cameraOffset(uv,readDepth(uv)));
    let weight=sat((.243+dist)/max(.243,fog.y));
    color+=view.lensColor.rgb*(fog.x*weight);
  }
  if(drops.w>0.){color=meniscus(input.uv,color,drops);}
  else{color+=drops.z*.104;}
  let vig=1.-.234*pow(sat(length(uv-.5)*1.397),2.);

  color*=view.sunlight.w*vig*exp2(exposure.iris.x);
  if(view.lens.x>.5){return vec4f(min(color,vec3f(25.)),1.);}
  return vec4f(grade(color),1.);
}

// Temporal accumulation in display space. A variance bound prevents previous
// surfaces from showing through disocclusions, especially behind the car.
struct Resolved{
  @location(0) screen:vec4f,
  @location(1) history:vec4f,
}
fn decorrelate(c:vec3f)->vec3f{
  return vec3f(dot(c,vec3f(.25,.5,.25)),c.r-c.b,c.g-(c.r+c.b)*.5);
}
fn restore(c:vec3f)->vec3f{
  return vec3f(c.r+c.g*.5-c.b*.5,c.r+c.b*.5,c.r-c.g*.5-c.b*.5);
}
@fragment fn resolve(input:Screen)->Resolved{
  let uv=input.uv;
  let pixel=view.size.zw;
  let c=tex(uv);
  if(view.lens.x>.5){
    let previous=textureSampleLevel(fx,clampS,uv,0.).rgb;
    let factor=select(1.,1./min(view.lens.x,112.),view.temporal.x>.5);
    let exposure=mix(previous,c,factor);
    let grain=(hash(input.clip.xy)-.5)*.007;
    return Resolved(vec4f(grade(exposure)+grain,1.),vec4f(exposure,0.));
  }
  let z=readDepth(uv);
  let mask=material(uv);
  let slot=vehicleNumber(mask);
  let dynamic=mask>.838&&slot==0u;
  let screen=vec4f((uv-.5)*vec2f(2.,-2.),z,1.);
  var prev=select(view.previous*screen,view.bodyPrevious*screen,dynamic);
  if(slot>0u){
    prev=view.grid[slot].previous*screen;
  }
  let pos=toUV(prev);
  let d=meter(z);
  let valid=all(pos>vec2f(0.))&&all(pos<vec2f(1.))&&prev.w>0.&&view.temporal.x>.5;
  let former=textureSampleLevel(fx,clampS,pos,0.);
  let diff=abs(former.a-d*prev.w)/max(.35,d);
  let speed=length((pos-uv)*view.size.xy);
  let motion=smoothstep(.33,12.,speed);
  let l=tex(uv-vec2f(pixel.x,0.));
  let r=tex(uv+vec2f(pixel.x,0.));
  let t=tex(uv-vec2f(0.,pixel.y));
  let b=tex(uv+vec2f(0.,pixel.y));
  let mean=(l+r+t+b)*.25;
  var avg=vec3f(0.);
  var variance=vec3f(0.);
  for(var i=-1;i<=1;i++){
    for(var j=-1;j<=1;j++){
      let col=decorrelate(tex(uv+vec2f(f32(i),f32(j))*pixel));
      avg+=col;
      variance+=col*col;
    }
  }
  avg/=9.;
  let width=sqrt(max(vec3f(.000022),variance/9.-avg*avg));
  let envelope=width*(1.49-.398*motion);
  let history=restore(clamp(decorrelate(former.rgb),avg-envelope,avg+envelope));
  let behind=smoothstep(.023,.12,diff);
  let change=smoothstep(.065,.371,abs(luma(history-c)));
  let fade=max(motion*.7,max(behind,change));
  let amount=select(0.,.894-.339*fade,valid);
  let result=mix(c,history,amount);
  let grain=(hash(input.clip.xy)-.5)*.012;
  var display=result+clamp(c-mean,vec3f(-.102),vec3f(.102))*(.206+.092*motion);
  return Resolved(vec4f(display+grain,1.),vec4f(result,d));
}
