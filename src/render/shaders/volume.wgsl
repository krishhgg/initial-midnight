// Periodic gradient noise and inverted Worley cells share one 3D mip.
@group(0) @binding(0) var volume:texture_storage_3d<rgba8unorm,write>;
fn lattice(p:vec3i,period:i32)->vec3f{
  let q=vec3u((p+period)%period);
  var h=q*vec3u(1597334677u,3812015801u,2798796415u);
  h=(h^(h.yzx>>vec3u(15)))*vec3u(569420461u,1376312589u,277803737u);
  h=(h^(h.zxy>>vec3u(13)))*747796405u;
  h=(h^(h.yzx>>vec3u(16)));
  return vec3f(h)*(1./4294967296.);
}
fn local(x:vec3f,q:vec3i,cell:vec3i,period:i32)->f32{
  let v=lattice(q+cell,period)-.5;
  return dot(v*inverseSqrt(.0001+dot(v,v)),x-vec3f(cell));
}
fn gradient(p:vec3f,period:i32)->f32{
  let t=p*f32(period);
  let q=vec3i(floor(t));
  let x=fract(t);
  let w=x*x*x*(x*(x*6.-15.)+10.);
  let a=mix(local(x,q,vec3i(0,0,0),period),local(x,q,vec3i(1,0,0),period),w.x);
  let b=mix(local(x,q,vec3i(0,1,0),period),local(x,q,vec3i(1,1,0),period),w.x);
  let c=mix(local(x,q,vec3i(0,0,1),period),local(x,q,vec3i(1,0,1),period),w.x);
  let d=mix(local(x,q,vec3i(0,1,1),period),local(x,q,vec3i(1,1,1),period),w.x);
  return mix(mix(a,b,w.y),mix(c,d,w.y),w.z);
}
fn cells(p:vec3f,period:i32)->f32{
  let t=p*f32(period);
  let q=vec3i(floor(t));
  let x=fract(t);
  var d=1.;
  for(var i=-1;i<=1;i++){for(var j=-1;j<=1;j++){for(var k=-1;k<=1;k++){
    let b=vec3i(i,j,k);
    let vector=vec3f(b)+lattice(q+b,period)-x;
    d=min(d,dot(vector,vector));
  }}}
  return 1.-sqrt(d);
}
@compute @workgroup_size(4,4,4)
fn bake(@builtin(global_invocation_id) id:vec3u){
  let uv=(vec3f(id)+.5)/vec3f(textureDimensions(volume));
  let n=gradient(uv,5)*.656+gradient(uv,10)*.306+gradient(uv,20)*.163+gradient(uv,40)*.057;
  let x=cells(uv,5);
  let y=cells(uv,11);
  let z=cells(uv,23);
  textureStore(volume,id,vec4f(.5+n*.959,x,y,z));
}
