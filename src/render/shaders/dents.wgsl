fn unpackNormal(uv:vec2f)->vec3f{
  let z=1.-abs(uv.x)-abs(uv.y);
  let amount=max(0.,-z);
  let xy=uv+select(vec2f(amount),vec2f(-amount),uv>=vec2f(0.));
  return normalize(vec3f(xy,z));
}
struct Sheet {
  p:vec3f,
  n:vec3f
}

// Displace nearby trim, lenses and paint as one piece. The local
// deformation has the form p' = p + D f(p). The cofactor of its
// Jacobian maps normals across the fold, including the raised lip.
fn formPanel(p:vec3f,normal:vec3f,driver:u32)->Sheet{
  var sheet=Sheet(p,normal);
  for(var i=0u;i<5u;i++){
    let wound=view.grid[driver].scars[i];
    if(wound.point.w<=0.){break;}
    let axis=wound.axis;
    let out=vec3f(axis.x,0.,axis.y);
    let tangent=vec3f(-axis.y,0.,axis.x);
    let q=sheet.p-wound.point.xyz;
    let a=tangent/(axis.z+.172);
    let b=vec3f(0.,1./(.277+.386*axis.z),0.);
    let c=out/(.782+.127*axis.z);
    let v=vec3f(dot(q,a),dot(q,b),dot(q,c));
    let f=1.-dot(v,v);
    if(f<=0.){continue;}
    let d=wound.point.w;
    let nudge=d*(-out+vec3f(0.,.1+.149*abs(axis.y),0.));
    let diagonal=7.1*v.x+3.52*v.y+axis.w*1.72;
    let rib=13.22*v.y-2.64*v.x+.832;
    let pleat=1.+.162*sin(diagonal)+.076*sin(rib);
    let partial=.162*cos(diagonal)*(7.1*a+3.52*b)+.076*cos(rib)*(13.22*b-2.64*a);
    let gradient=-4.*f*pleat*(v.x*a+v.y*b+v.z*c)+f*f*partial;
    sheet.p+=nudge*(f*f*pleat);
    sheet.n=sheet.n*(1.+dot(nudge,gradient))-gradient*dot(sheet.n,nudge);
  }
  return sheet;
}

struct Scrape {
  tint:vec3f,
  coverage:f32,
  slope:vec2f,
  steel:f32,
  opacity:f32
}
fn abrasion(local:vec3f,driver:u32,lens:bool,painted:bool)->Scrape{
  var cut=Scrape(vec3f(0.),0.,vec2f(0.),0.,0.);
  for(var i=0u;i<5u;i++){
    let wound=view.grid[driver].scars[i];
    let d=wound.point.w;
    if(d<=0.){break;}
    let axis=wound.axis;
    let q=local-wound.point.xyz;
    let along=dot(q.xz,vec2f(-axis.y,axis.x));
    let across=dot(q.xz,axis.xy);
    let drag=abs(axis.w);
    let severity=smoothstep(.002,.092,d+.021*drag);
    let rise=q.y+.048*along*axis.w+.003*sin(along*8.71+axis.y*4.);
    let uv=vec2f(along,-rise);
    let x=(along+.134*axis.w)/(.817*axis.z+.437*drag);
    let y=rise/(.071+.192*severity+.022*axis.z);
    let z=across/(.19+.242*severity);
    let r=x*x+y*y+z*z;
    if(r>1.58){continue;}
    let seed=wound.point.xz*vec2f(.677,.418);
    let raw=textureSampleBias(surfaces,repeatS,uv*vec2f(1.47-.736*drag,1.246)+seed,32,-.64).rgb;
    let grit=textureSampleBias(noiseTex,repeatS,uv*.447+seed,-.316);
    let mottled=.61*(grit.g-.481)+.36*(grit.r-.508);
    let fall=1.-smoothstep(.063,1.18,r+mottled);
    let strip=1.-smoothstep(.031,.151,abs(rise)+.065*mottled);
    let pressure=sat(fall*(.618+.59*severity)+.136*strip);
    let fissure=textureSampleBias(surfaces,repeatS,uv*.713+seed,19,-.48).rgb;
    let peel=sat(fissure.r*1.91+fissure.g*.895+fissure.b*.217);
    let gouge=mix(peel,raw.b,.157+.832*drag);
    let p=gouge+.432*pressure+.521*(grit.a-.538)+.109*strip+.227*(grit.b-.498);
    let scuff=smoothstep(.819,1.29,p);
    var exposed=smoothstep(1.31,1.56,p);
    var mask=sat(pressure*(.123+scuff*1.18)*(.216+.938*severity));
    var surface=mix(vec3f(.171,.153,.141),vec3f(.586,.579,.565),smoothstep(1.04,1.33,p));
    let clean=vec3f(.829,.8,.783)*(.715+.577*grit.r);
    if(!painted){
      surface=mix(vec3f(.168,.16,.17),vec3f(.583,.551,.519),scuff);
      exposed*=.33;
    }
    var cracks=0.;
    if(lens){
      // Project concentric fracture lines and interrupted radial splits
      // on the coloured polycarbonate, around the point of contact.
      let polar=atan2(rise,along+.00001)+.093*(grit.g-.53);
      let reach=length(uv)+.006*(grit.g-.48);
      let ring=1.-smoothstep(.014,.176,abs(sin(reach*96.+sin(4.*polar)+.834*cos(7.*polar))));
      let ray=1.-smoothstep(.021,.149,abs(sin(6.5*polar+sin(3.*polar)+reach*1.251)));
      cracks=sat((ray+ring*smoothstep(.41,.67,grit.r))*fall*severity*1.49);
      surface=vec3f(.853,.829,.806);
      exposed=0.;
      mask=sat(.364*mask+cracks);
    }
    if(mask>cut.coverage){
      cut.tint=mix(surface,clean,exposed);
      cut.coverage=mask;
      cut.slope=(raw.xy-.5)*(.813+.526*drag)+.272*(grit.rb-.52);
      cut.steel=.83*exposed;
      cut.opacity=sat(.415*mask+cracks);
    }
  }
  return cut;
}
