// Use max blending to join short capsules without seams, regardless of
// display rate. The next passage of a tire refreshes an existing impression.
struct Impression{
  @builtin(position) pos:vec4f,
  @location(0) local:vec2f,
  @location(1) @interpolate(flat) state:vec4f,
  @location(2) @interpolate(flat) track:vec2f
}
@vertex fn imprint(@builtin(vertex_index) i:u32,@location(0) coords:vec4f,@location(1) state:vec4f)->Impression{
  let corner=array<vec2f,6>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(-1.,1.),vec2f(-1.,1.),vec2f(1.,-1.),vec2f(1.,1.))[i];
  let delta=coords.zw-coords.xy;
  let span=length(delta);
  let tangent=delta/max(span,.0001);
  let lateral=vec2f(tangent.y,-tangent.x);
  let age=floor(.5*state.y)/120.;
  let wake=state.y-2.*floor(.5*state.y);
  let pad=state.x+.071+select(.0,.075+.374*age,wake>.008&&age<1.2);
  let local=vec2f(pad+span*.5,pad)*corner;
  let pt=(coords.xy+coords.zw)*.5+tangent*local.x+lateral*local.y;
  return Impression(vec4f(pt*vec2f(1.,-1.)/32.,0.,1.),local,vec4f(state.x,wake,state.zw),vec2f(span*.5,age));
}
@fragment fn depositTrack(p:Impression)->@location(0) vec4f{
  let distanceToAxle=length(vec2f(max(abs(p.local.x)-p.track.x,0.),p.local.y));
  let age=p.track.y;
  let edge=distanceToAxle-p.state.x;
  let mass=1.-smoothstep(-.036,.026,edge);
  let wave=(1.-smoothstep(.007,.078+.041*age,abs(edge-.374*age)))*p.state.y*(1.-smoothstep(.071,1.108,age));
  let groove=1.-.239*(1.-smoothstep(.001,.034,abs(distanceToAxle-.037)));
  let drain=mass*p.state.y;
  let blue=select(mass*p.state.z,-p.state.z,p.state.z<0.);
  return vec4f(drain,wave,blue,mass*groove*p.state.w);
}
