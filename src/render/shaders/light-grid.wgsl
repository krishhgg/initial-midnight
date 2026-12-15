struct LightGrid {
  origin:vec2i,
  span:vec2i,
  indices:array<u32>
}
@group(0) @binding(9) var<storage,read> grid:LightGrid;
@group(0) @binding(10) var<storage,read> lamps:array<Light>;
fn zoneLights(p:vec3f,glossy:bool)->vec2u{
  let q=vec2i(floor(p.xz/6.))-grid.origin;
  if(any(q<vec2i(0)) || any(q>=grid.span)){return vec2u(0);}
  let k=u32((q.y*grid.span.x+q.x)*2);
  let first=grid.indices[k];
  return vec2u(first,grid.indices[k+select(1u,2u,glossy)]-first);
}
fn movingAt(p:vec3f)->u32{
  let q=vec2i(floor((p.xz-view.car.xz)/3.))+vec2i(12,10);
  if(any(q<vec2i(0))||any(q>=vec2i(24,20))){return view.overflow.x;}
  let tile=u32(q.y*24+q.x);
  let idx=tile/3u;
  return (view.movingCells[idx>>2u][idx&3u]>>(10u*(tile%3u)))&1023u;
}
fn beamWeight(delta:vec3f,id:u32)->f32{
  // Moving lamps come in front and rear pairs. Neither can illuminate
  // the back of its own housing or the panels behind the bulb.
  let pair=view.headings[id>>2u];
  let heading=select(pair.xy,pair.zw,(id&2u)!=0u)*select(1.,-1.,(id&1u)!=0u);
  let axial=-dot(delta.xz,heading);
  let lowBeam=(id&1u)==0u;
  let cone=smoothstep(select(.19,.477,lowBeam),select(.7,.912,lowBeam),axial*inverseSqrt(dot(delta,delta)+.076));
  let cutoff=select(1.,1.-smoothstep(.128,.579,-delta.y-.072*axial),lowBeam);
  return cone*cutoff*smoothstep(-.231,.217,axial);
}

// A louvred diffuser throws a broad pool across the ground. The solid
// back and side covers leave only a small spill above the mounting plane.
fn downlight(delta:vec3f,rr:f32)->f32{
  let cosine=delta.y*inverseSqrt(rr+.092);
  return .023+1.163*smoothstep(-.162,.452,cosine)*(.463+.526*max(cosine,0.));
}
