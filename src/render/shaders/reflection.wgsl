// Importance-sample a GGX lobe around the reflected ray. Each level stores
// linear radiance, with the sharpest reflection in the original capture.
@group(0) @binding(0) var probe:texture_cube<f32>;
@group(0) @binding(1) var linear:sampler;
@group(0) @binding(2) var result:texture_storage_2d<rgba16float,write>;
@group(0) @binding(3) var<uniform> face:u32;

fn direction(uv:vec2f)->vec3f{
  let p=2.*uv-1.;
  switch face{
    case 0u:{return vec3f(1.,-p.y,-p.x);}
    case 1u:{return vec3f(-1.,-p.y,p.x);}
    case 2u:{return vec3f(p.x,1.,p.y);}
    case 3u:{return vec3f(p.x,-1.,-p.y);}
    case 4u:{return vec3f(p.x,-p.y,1.);}
    default:{return vec3f(-p.x,-p.y,-1.);}
  }
}

@compute @workgroup_size(8,8)
fn prefilter(@builtin(global_invocation_id) tid:vec3u){
  let size=textureDimensions(result);
  if(any(tid.xy>=size)){return;}
  let n=normalize(direction((vec2f(tid.xy)+.5)/vec2f(size)));
  let tangent=normalize(cross(select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(n.y)>.97),n));
  let bitangent=cross(n,tangent);
  let level=log2(f32(textureDimensions(probe).x)/f32(size.x));
  let roughness=pow((level+1.49)/6.49,2.);
  let a=roughness*roughness;
  let count=select(select(24u,48u,level>2.),192u,level>=5.);
  var total=vec3f(0.);
  var weight=0.;
  for(var i=0u;i<count;i++){
    let u=(f32(i)+.5)/f32(count);
    let v=f32(reverseBits(i))*2.3283064365386963e-10;
    let cosTheta=sqrt((1.-v)/(1.+(a*a-1.)*v));
    let sinTheta=sqrt(max(0.,1.-cosTheta*cosTheta));
    let phi=u*6.2831853;
    let H=(cos(phi)*tangent+sin(phi)*bitangent)*sinTheta+n*cosTheta;
    let L=2.*dot(n,H)*H-n;
    let cosine=max(0.,dot(n,L));
    if(cosine>0.){
      let light=textureSampleLevel(probe,linear,L,0.).rgb;
      total+=min(light,vec3f(14.))*cosine;
      weight+=cosine;
    }
  }
  textureStore(result,vec2i(tid.xy),vec4f(total/max(weight,.00001),1.));
}

// Preintegrate the two Schlick Fresnel coefficients for the view angle and roughness.
@group(0) @binding(4) var albedo:texture_storage_2d<rgba16float,write>;
@compute @workgroup_size(8,8)
fn brdf(@builtin(global_invocation_id) tid:vec3u){
  let uv=(vec2f(tid.xy)+.5)/vec2f(textureDimensions(albedo));
  let nv=uv.x;
  let a2=pow(uv.y,4.);
  let v=vec3f(sqrt(1.-nv*nv),0.,nv);
  var coeff=vec2f(0.);
  let count=256u;
  for(var i=0u;i<count;i++){
    let x=f32(reverseBits(i))*2.3283064365386963e-10;
    let phi=(f32(i)+.5)/f32(count)*6.2831853;
    let nh=sqrt((1.-x)/(1.+(a2-1.)*x));
    let h=vec3f(vec2f(cos(phi),sin(phi))*sqrt(max(0.,1.-nh*nh)),nh);
    let vh=max(0.,dot(v,h));
    let nl=2.*vh*nh-nv;
    if(nl>0.){
      let lambdaV=nl*sqrt(nv*nv*(1.-a2)+a2);
      let lambdaL=nv*sqrt(nl*nl*(1.-a2)+a2);
      let weight=2.*vh*nl/max(1.e-7,(lambdaV+lambdaL)*nh);
      let fc=pow(1.-min(1.,vh),5.);
      coeff+=vec2f(1.-fc,fc)*weight;
    }
  }
  textureStore(albedo,vec2i(tid.xy),vec4f(coeff/f32(count),0.,1.));
}
