fn festivalSpark(star:vec3f,uv:vec2f,start:f32,origin:vec3f,axis:mat3x3f)->vec3f{
  let age=(view.eye.w+27.-start)%27.;
  let seed=hash(star.xz);
  let life=1.766+seed*1.144;
  if(age>life || view.fair.w<.005){return vec3f(0.);}
  let t=max(0.,age-uv.x*(.317+.482*seed));
  let fall=exp(-t*.742);
  let v=star*fall-vec3f(0.,t*8.437,0.);
  let center=star*(1.-fall)/.742+vec3f(.463*t*t,-4.218*t*t,0.);
  let d=transpose(axis)*(origin-view.eye.xyz);
  let width=mix(.546,.156,smoothstep(.0,.26,uv.x))*(1.-smoothstep(.314,1.,uv.x))+.031;
  let side=normalize(cross(v,d));
  return center+side*uv.y*width;
}
fn sparkLight(vel:vec3f,start:f32,uv:vec2f,tint:vec3f)->vec3f{
  let age=(view.eye.w+27.-start)%27.;
  let seed=hash(vel.xz);
  let life=1.766+seed*1.144;
  let burn=max(0.,age-uv.x*(.317+.482*seed));
  let power=smoothstep(.0,.104,age)*(1.-smoothstep(.721,life,age));
  let flicker=.314+.686*sq(cos(37.*burn+seed*157.));
  let trail=(1.-uv.x)*mix(.574,flicker,uv.x);
  let white=vec3f(1.,.926,.791);
  let color=mix(tint,white,(1.-smoothstep(.113,.51,age))*.595+.217*(1.-uv.x));
  return view.fair.w*color*power*trail*(.954+12.392*exp(-4.1*uv.x));
}
