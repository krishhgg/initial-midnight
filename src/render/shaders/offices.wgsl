struct Office {
  glass:vec3f,
  emit:vec3f,
  metal:f32,
  rough:f32,
  bow:vec3f
}

// Window coordinates run across a floor of the actual building. Each floor
// has a different closing time. Dividing walls, blinds and lights move behind
// the window frame as the driver moves past an occupied room.
fn office(pos:vec2f,block:f32,N:vec3f,V:vec3f,tint:vec3f,night:f32)->Office{
  let style=u32(floor(pos.x/256.));
  let aa=min(vec2f(.442),max(fwidth(pos)*.622,vec2f(.0011)));
  let pane=fract(pos);
  let uv=abs(pane-.5);
  let edge=vec2f(.463,select(.369,.304,style==2u));
  let metalFrame=smoothstep(edge-aa,edge+aa,uv);
  let seam=smoothstep(.469-aa.x,.474+aa.x,abs(fract(pos.x+.5)-.5));
  let aperture=(1.-metalFrame.x)*(1.-metalFrame.y)*(1.-seam*.806);
  let band=smoothstep(.413-aa.y,.438+aa.y,uv.y);
  let tower=hash(vec2f(block,block+3.147));
  let row=floor(pos.y);
  let floorPlan=hash(vec2f(block+14.38,row+.661));
  let company=hash(vec2f(floor(pos.x*.3333),row+block));
  let seed=hash(floor(pos)+vec2f(block,row));
  let yaw=vec3f(N.z,0.,-N.x);
  let side=-dot(yaw,V);
  let dx=vec3f(side*.799,-V.y*.67,max(.0001,dot(V,N)));
  let pivot=vec3f(pane.x,pane.y,0.);
  let box=vec3f(1.,1.,1.12+.633*company);
  let depth=(select(vec3f(0.),box,dx>vec3f(0.))-pivot)/(dx+vec3f(.000002));
  let stop=min(depth.x,min(depth.y,depth.z));
  let q=pivot+dx*stop;
  let tile=select(q.x,q.z*.647,depth.x<=stop);
  let shelf=(1.-smoothstep(.271,.372,q.y))*(1.-smoothstep(.205,.262,abs(fract(tile+.55)-.5)));
  let desk=(1.-smoothstep(.294,.324,q.y))*(1.-smoothstep(.106,.154,abs(tile-.353)));
  let fluorescent=smoothstep(.94,.983,q.y)*(1.-smoothstep(.028,.086,abs(q.x-.559)))*
     (1.-smoothstep(.246,.371,abs(fract(2.*q.z)-.5)));
  let divider=select(.573,.884,depth.x>stop);
  let laminate=1.-.269*(1.-smoothstep(0.,.02,abs(fract(q.x*2.361)-.5)));
  let cove=.357+.507*smoothstep(.584,.984,q.y);
  let reflection=divider*cove*(1.-.509*shelf-.427*desk)*laminate;
  let blinds=smoothstep(.802-.772*seed,.844-.772*seed,pane.y)*step(.587,seed);
  let textured=1.-.311*(1.-smoothstep(.019,.205,abs(fract(25.*pane.y)-.5)))*(1.-smoothstep(.01,.055,aa.y));
  let mullion=smoothstep(.74,.88,q.y)*smoothstep(.34,.46,abs(fract(tile*1.921)-.5));
  let ballast=.572+1.882*sq(hash(vec2f(row+5.882,company*41.793)));
  let screen=.291*step(.774,seed)*(1.-smoothstep(.066,.096,abs(q.y-.484)))*
    (1.-smoothstep(.166,.206,abs(tile-.457)));
  let room=mix(reflection*(1.-mullion*.544)+fluorescent*2.217+screen,.418*textured,blinds);
  let incandescent=.419*tower+.485*hash(vec2f(row+2.04,block+floor(pos.x*.25)))+.188*seed;
  let lamp=mix(vec3f(.53,.729,1.04),vec3f(1.174,.517,.184),smoothstep(.221,.875,incandescent));
  let threshold=.506+.206*hash(vec2f(block-3.548,1.21));
  let lit=smoothstep(threshold-.068,threshold+.082,.472*company+.283*seed+.364*floorPlan);
  let warm=.536+.434*tower;
  let electric=lamp*(.035+room*1.534)*ballast*lit*aperture;
  let fade=smoothstep(.19,.54,max(aa.x,aa.y));
  let nightLight=mix(electric,mix(vec3f(.081,.096,.126),vec3f(.145,.086,.043),warm),fade);
  let header=select(.717,1.27,style==2u||style==1u);
  let frame=mix(tint*.85,vec3f(.369,.414,.462)*header,sat(band+seam*(1.-band)));
  let shade=(.437+.23*floorPlan+.271*room+.184*seed);
  let glass=mix(frame,tint*shade,aperture);
  let bow=(yaw*(pane.x-.5)+vec3f(0.,pane.y-.5,0.))*(.031+.029*(seed-.5))*aperture;
  return Office(glass,nightLight*(.009+.986*night),.418+.221*aperture,.341-.203*aperture,bow);
}

@group(0) @binding(13) var<storage,read> facades:array<vec4f>;

// Each tier has its own floor spacing and roof height. The nearest wall
// depends on eye position, pane curvature and the setback of the next block.
fn facadeRay(p:vec3f,D:vec3f,start:u32,environment:vec3f,eyeDistance:f32)->vec3f{
  let sector=u32(floor((atan2(D.z,D.x)+pi)*(16./pi)))&31u;
  let span=vec2u(facades[start+sector].xy);
  let inv=select(vec3f(-1.),vec3f(1.),D>=vec3f(0.))/max(abs(D),vec3f(.00001));
  var reach=241.;
  var wall=0u;
  var axis=vec3f(0.);
  for(var i=span.x;i<span.y;i+=2u){
    let a=(facades[i].xyz-p)*inv;
    let b=(facades[i+1u].xyz-p)*inv;
    let begin=min(a,b);
    let end=max(a,b);
    let first=max(max(begin.x,begin.y),begin.z);
    let last=min(min(end.x,end.y),end.z);
    if(first>.114&&first<reach&&last>=first){
      wall=i;
      reach=first;
      axis=select(vec3f(0.),-sign(D),begin==vec3f(first));
    }
  }
  if(wall==0u){return environment;}
  let base=facades[wall];
  let top=facades[wall+1u];
  let hit=p+D*reach;
  let room=vec2f((hit.z+hit.x-base.x-base.z)*.347,(hit.y-base.y)/max(base.w,2.813));
  let cells=abs(fract(room)-.5);
  let pane=(1.-smoothstep(.302,.431,cells.y))*(1.-smoothstep(.321,.476,cells.x));
  let unit=hash(vec2f(floor(room.x*.334),floor(room.y))+top.w);
  let lit=smoothstep(.641,.815,unit);
  let dim=smoothstep(56.,296.,eyeDistance+reach);
  let night=view.options.x;
  let shade=sat(dot(axis,view.sun.xyz));
  let key=view.ambient.rgb*.696+view.sunlight.rgb*view.sun.w*shade*.254;
  let stone=vec3f(.283,.31,.339)*(.894+.213*unit);
  let glass=vec3f(.041,.081,.122)*(.75+.48*unit);
  let surface=mix(stone,mix(stone,glass,mix(pane,.722,dim)),1.-abs(axis.y));
  let tungsten=mix(vec3f(.376,.598,.927),vec3f(1.07,.665,.361),fract(113.537*unit));
  let light=night*mix(lit*pane*.511,.064,dim)*(1.-abs(axis.y));
  let reflected=key*surface+tungsten*light;
  let fog=.042+.25*smoothstep(46.,206.,reach);
  let brightness=mix(reflected,view.horizon.rgb*.521,fog);
  return mix(brightness,environment,smoothstep(188.,241.,reach));
}
