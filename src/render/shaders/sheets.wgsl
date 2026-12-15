struct SheetJob {
  base:u32,
  count:u32,
  first:u32,
  slot:u32,
}
@group(0) @binding(14) var<storage,read> sourceShape:array<vec4u>;
@group(0) @binding(15) var<storage,read_write> pressed:array<vec4u>;
@group(0) @binding(16) var<uniform> job:SheetJob;

fn octahedron(n:vec3f)->u32{
  let p=n/max(.000001,dot(abs(n),vec3f(1.)));
  let fold=(1.-abs(p.yx))*select(vec2f(-1.),vec2f(1.),p.xy>=vec2f(0.));
  return pack2x16snorm(select(fold,p.xy,p.z>=0.));
}

@compute @workgroup_size(128)
fn form(@builtin(global_invocation_id) index:vec3u){
  let i=index.x;
  if(i>=job.count){return;}
  let source=2u*(job.base+i);
  let geometry=sourceShape[source];
  let attributes=sourceShape[source+1u];
  let k=attributes.x>>24u;
  var p=bitcast<vec3f>(geometry.xyz);
  var n=unpackNormal(unpack2x16snorm(geometry.w));
  if((k>=59u&&k<=62u)||k==137u){
    let hinge=bitcast<vec2f>(attributes.zw);
    let angle=.657*popup(vec4f(6.,0.,f32(job.slot),0.));
    p=vec3f(p.x,roll(p.yz-hinge,angle)+hinge);
    n=vec3f(n.x,roll(n.yz,angle));
  }
  let sheet=formPanel(p,n,job.slot);
  pressed[job.first+i]=vec4u(bitcast<vec3u>(sheet.p),octahedron(sheet.n));
}
