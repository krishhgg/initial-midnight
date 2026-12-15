// Both beams share the depth array with the long sun cascade. The two
// scissor rectangles are separated so PCF can never leak into the other eye.
fn popup(flags:vec4f)->f32{
  if(flags.x==5.&&flags.w< -.5){return 0.;}
  let i=select(0u,u32(flags.z),flags.x==6.);
  if(i>=4u){return view.lampState[i-4u];}
  return view.popups[i];
}
fn lensClip(pt:vec3f,i:u32)->vec4f{
  return view.beams[i].clip*vec4f(pt-view.beams[i].origin.xyz,1.);
}
fn candlePower(q:vec4f)->f32{
  if(q.w<=.206||q.w>=98.||any(abs(q.xy)>=vec2f(q.w))){return 0.;}
  let angle=q.xy/q.w*vec2f(.716,.358)-vec2f(0.,.10438);
  let x=angle.x;
  let y=angle.y;
  // The shield inside the reflector cuts the top of the dipped beam.
  // Its step is to the left, lighting the verge on left-driving roads.
  let lip=-.011+.036*smoothstep(.021,.199,-x);
  let shutter=1.-smoothstep(lip-.009,lip+.015,y);
  let lobe=1./(1.+sq((x+.023)*6.18)+sq((y+.037)*12.47));
  let halo=1./(1.+sq(x*2.894)+sq(y*4.122));
  let shoulder=1.-smoothstep(.44,.695,abs(x));
  let dip=(.953*lobe+.424*halo)*shutter;
  let spill=.048*halo*(1.-smoothstep(.01,.199,y));
  let high=1.81/(1.+sq(8.817*x)+sq(16.13*y))*(1.-smoothstep(.047,.263,y));
  let vertical=smoothstep(-.457,-.179,angle.y)*(1.-smoothstep(.181,.252,angle.y));
  let fade=vertical*smoothstep(.229,1.347,q.w)*(1.-smoothstep(79.,98.,q.w));
  return (dip+spill+view.lensColor.w*high)*shoulder*fade*128./(14.817+q.w*q.w);
}
fn lampVisibility(map:texture_depth_2d_array,cmp:sampler_comparison,q:vec4f,i:u32,soft:bool)->f32{
  let f=view.lampState.z;
  if(f<.5){return 1.;}
  let lo=vec2f(0.,f32(i)*.5);
  let extent=vec2f(f,f*.5);
  let uv=clamp(lo+toUV(q)*extent,lo+.0017,lo+extent-.0017);
  let z=(q.z-.000762)/q.w-.000012;
  if(!soft){return textureSampleCompareLevel(map,cmp,uv,1,z);}
  let a=vec2f(.773,.226)/1536.;
  let b=vec2f(-a.y,a.x);
  return .25*(textureSampleCompareLevel(map,cmp,uv+a,1,z)+textureSampleCompareLevel(map,cmp,uv-a,1,z)
    +textureSampleCompareLevel(map,cmp,uv+b,1,z)+textureSampleCompareLevel(map,cmp,uv-b,1,z));
}
