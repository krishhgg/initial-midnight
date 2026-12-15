// Each transverse beam carries a pair of linear lamps. Use the local
// slab elevation in this light field so the cones don't cross a floor.
struct DeckLight {
  diffuse:vec3f,
  specular:vec3f,
}
fn parkRows(p:vec3f)->f32{
  return select(select(507.5,528.166667,p.z>517.26),486.833333,p.z<495.63);
}
fn rampAt(x:f32,row:f32)->f32{
  return select(0.,parkRise(x),row<490.);
}
fn deckIllumination(p:vec3f,n:vec3f,V:vec3f,rough:f32)->DeckLight{
  var diffuse=vec3f(0.);
  var spec=vec3f(0.);
  let row=parkRows(p);
  let ramp=rampAt(p.x,row);
  let base=12.+4.8*floor((p.y-11.853-ramp)/4.8);
  let local=p.y-ramp-base;
  let valid=base>14.||row<490.;
  let canopy=base>30.5&&row<490.;
  let mid=row>500.&&row<515.;
  let height=base+ramp;
  let window=max(abs(p.x-1810.5)-69.,abs(p.z-507.5)-28.46);
  let beam=clamp(floor((p.x-1743.)/9.),0.,14.);
  let neutral=vec3f(.841,.939,1.);
  if(valid&&height<35.6&&(!canopy||p.x<1789.)){
    for(var i=0;i<2;i++){
      let x=1743.+9.*(beam+f32(i));
      if((mid&&x>=1770.&&x<=1851.)||(canopy&&x>1787.)){continue;}
      let dy=base+3.871+select(rampAt(x,row),0.,canopy)-p.y;
      // Simpson integration along a two-tube diffuser.
      for(var j=0;j<2;j++){
        let z=row+select(-3.914,3.914,j==1);
        let v=vec3f(x-p.x,dy,z-p.z);
        let d=dot(v,v);
        let up=sat(dy*inverseSqrt(d+.025));
        let a=v+vec3f(0.,0.,1.156);
        let b=v-vec3f(0.,0.,1.156);
        let E=(sat(dot(n,normalize(a)))+4.*sat(dot(n,normalize(v)))+sat(dot(n,normalize(b))))/6.;
        let falloff=sq(sat(1.-d/157.));
        let warm=fract(beam*.375+f32(i)*.375+base*.43)>.72;
        let light=select(neutral,vec3f(.992,.893,.718),warm);
        diffuse+=light*(E*6.696*falloff*(.251+.749*up)/(2.428+d));
      }
    }
    let ray=reflect(-V,n);
    let slope=select(0.,.06760563*smoothstep(0.,10.,min(p.x-1770.,1851.-p.x)),row<490.&&!canopy);
    let rate=ray.y-ray.x*slope;
    if(rate>.019&&rough<.76&&local<3.863){
      let level=base+select(ramp,0.,canopy)+3.872;
      let d=(level-p.y)/rate;
      let h=p.xz+d*ray.xz;
      let x=1743.+9.*round((h.x-1743.)/9.);
      let z=row+select(-3.914,3.914,h.y>row);
      // Filter a reflected rectangle by its angular size at the surface.
      let spread=.021+.165*d*rough*rough;
      let area=vec2f(.079,1.178);
      let blur=vec2f(spread)+d*.00097+abs(ray.xz)*spread*min(2.4,.266/rate);
      let alpha=area/(area+blur);
      let uv=abs(h-vec2f(x,z));
      let lens=max(uv-area,vec2f(0.))/blur;
      let fade=(1.-smoothstep(21.,53.,d))*smoothstep(0.,.116,rate);
      let present=(x>=1743.&&x<=1878.&&(!mid||x<1770.||x>1851.)&&(!canopy||x<1788.));
      let integral=alpha.x*alpha.y/sq(1.+dot(lens,lens));
      spec+=select(vec3f(0.),neutral*fade*integral*5.273,present);
    }
  }
  // Approximate the sky irradiance admitted by the long ventilated
  // openings and reflected by the soffit above each edge beam.
  let toward=select(vec3f(0.,0.,sign(p.z-507.5)),vec3f(sign(p.x-1810.5),0.,0.),
      abs(p.x-1810.5)-69.>abs(p.z-507.5)-28.46);
  let sky=view.ambient.rgb*vec3f(.791,.907,1.);
  let depth=smoothstep(-19.6,1.,window);
  let aperture=depth*depth*(.371+.629*sat(.224+dot(n,toward)+.352*abs(n.y)));
  diffuse+=sky*aperture*1.268;
  diffuse+=vec3f(.073,.077,.073)*(.654+.346*sat(-n.y));
  return DeckLight(diffuse,spec);
}
