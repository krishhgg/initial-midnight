@group(0) @binding(12) var lightMeter:texture_2d<f32>;
@group(0) @binding(13) var objectTag:texture_2d<f32>;
@group(0) @binding(14) var<storage,read_write> meter:Meter;
@group(0) @binding(15) var eyeDepth:texture_depth_2d;
var<workgroup> wetBounds:array<atomic<u32>,4>;
var<workgroup> visibleWater:atomic<u32>;
var<workgroup> ev:array<atomic<u32>,64>;

// In-camera light meter. Trim the top and bottom of the luminance
// distribution to keep passing lamps from darkening the road.
@compute @workgroup_size(16,16)
fn expose(@builtin(local_invocation_id) p:vec3u){
  var samples=0u;
  var rect=vec4u(0u);
  for(var j=0u;j<3u;j++){
    for(var i=0u;i<3u;i++){
      let uv=(vec2f(p.xy*3u+vec2u(i,j))+.5)/48.;
      let q=vec2i(uv*view.size.xy);
      let sample=textureLoad(lightMeter,q,0);
      // Four sub-cells catch the thin view through a boat slip or
      // between the end of a wind screen and the next building.
      for(var k=0u;k<4u;k++){
        let cell=(p.xy*3u+vec2u(i,j))*2u+vec2u(k&1u,k>>1u);
        let at=vec2i((vec2f(cell)+.5)*view.size.xy/96.);
        if(textureLoad(lightMeter,at,0).a<0.){
          samples++;
          rect=max(rect,vec4u(95u-cell.x,95u-cell.y,cell));
        }
      }
      let color=sample.rgb;
      let mask=textureLoad(objectTag,q,0).a;
      let off=(uv-vec2f(.5,.47))*vec2f(1.81,2.16);
      let center=1.-smoothstep(.31,1.,length(off));
      let weight=select(2u+u32(13.*center),1u,mask>.897);
      let bin=clamp(log2(max(.000061035, dot(color,vec3f(.2126,.7152,.0722))))*4.+44.,0.,63.);
      atomicAdd(&ev[u32(bin)],weight);
    }
  }
  if(samples!=0u){
    atomicAdd(&visibleWater,samples);
    for(var k=0u;k<4u;k++){atomicMax(&wetBounds[k],rect[k]);}
  }
  workgroupBarrier();
  if(any(p.xy!=vec2u(0))){return;}
  var allWeight=0u;
  for(var i=0;i<64;i++){allWeight+=atomicLoad(&ev[i]);}
  var cumulative=0.;
  var sum=0.;
  var used=0.;
  for(var i=0;i<64;i++){
    let count=f32(atomicLoad(&ev[i]))/f32(allWeight);
    let next=cumulative+count;
    let w=max(0.,min(next,.871)-max(cumulative,.129));
    sum+=w*(f32(i)*.25-10.875);
    used+=w;cumulative=next;
  }
  let median=sum/max(.001,used);
  let night=view.options.x;
  let sky=clamp((view.sun.y-.15)*1.731,0.,1.);
  let reference=mix(-3.799,-3.398,sky)-night*1.684;
  let correction=clamp((reference-median)*.412,-.398,.634+view.zone.x*.619);
  let aim=select(correction,0.,view.lightClip.w>.5);
  let iris=meter.iris;
  let rate=select(1.637,3.477,aim<iris.x);
  let amount=select(1.,1.-exp(-rate*view.quality.w),view.temporal.x>.5&&iris.w>0.);
  meter.iris=vec4f(mix(iris.x,aim,amount),aim,median,1.+.25*f32(atomicLoad(&visibleWater)));
  meter.wetBounds=vec4u(95u-atomicLoad(&wetBounds[0]),95u-atomicLoad(&wetBounds[1]),
    atomicLoad(&wetBounds[2])+1u,atomicLoad(&wetBounds[3])+1u);
  // The six rays leave the camera aperture in fixed directions. Sample
  // them once, using the same frame's reverse depth and linear HDR image.
  let light=view.lightClip;
  var energy=0.;
  if(light.z>=0.&&light.z<=.15&&min(min(light.x,light.y),min(1.-light.x,1.-light.y))>=.001&&view.sun.w>=.52){
    for(var i=0;i<6;i++){
      let a=f32(i)*1.0472;
      let uv=light.xy+vec2f(cos(a),sin(a))*.0041;
      let q=vec2i(clamp(uv*view.size.xy,vec2f(0.),view.size.xy-1.));
      let z=textureLoad(eyeDepth,q,0);
      energy+=step(z,.000036)*sat((textureSampleLevel(lightMeter,clampS,uv,0.).r-1.01)*.446);
    }
  }
  meter.disk=energy/6.;
}
