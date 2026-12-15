// Signed joint IDs distinguish the limbs on the two sides of the body.
// Place each ankle on the ground, then bend the knee to reach it.
struct JointResult { p:vec3f, n:vec3f }
struct ResidentPose { p:vec3f, n:vec3f, uv:vec2f }
fn resident(point:vec3f,normal:vec3f,rig:vec2f,data:vec4f,observer:vec2f,carHeight:f32,kind:u32)->ResidentPose{
  var uv=rig;
  var p=point;
  var n=normal;
  let id=i32(round(abs(rig.x)));
  let side=sign(rig.x);
  let t=view.eye.w;
  let phase=data.y;
  let walk=data.x==11.;
  let seated=data.w==3.;
  let rail=data.w>=4.;
  let stance=select(0.,fract(phase*54.87)*2.-1.,rail);
  let clock=t*(.546+.134*fract(phase*3.41))+phase;
  let travel=2.36*sin(clock);
  let direction=cos(clock);
  let moving=smoothstep(.079,.406,abs(direction))*select(0.,1.,walk);
  let grade=select(data.w,0.,data.w>=.5);
  let rain=data.w<.5&&view.weather.y>.206+.168*fract(phase*2.);
  if(((id==8||id==11)&&!rain) || (id==3&&side>0.&&rain)){
    return ResidentPose(vec3f(0.),normal,uv);
  }
  let turn=select(0.,pi*.5*(1.-tanh(direction*9.42)),walk);
  let stride=travel*sign(direction)/1.286;
  let heel=cos(stride*2.*pi);
  if(kind==232u){
    let hanging=1.-smoothstep(1.101,1.404,p.y);
    p.x+=hanging*(.0096*sin(phase+t*1.981)+.018*heel*moving);
    p.z+=hanging*.013*sq(sin(phase+t*2.77));
  }
  if(id==5&&(kind==129u||kind==231u)){
    let fringe=1.-smoothstep(1.431,1.584,p.y);
    let bundle=2.6*t+phase+9.*p.z;
    let wind=sin(bundle)+.411*sin(bundle*1.32);
    p.x+=fringe*(.0046*wind-.024*moving*heel);
    p.z-=fringe*(.0023*cos(bundle)+.022*moving);
  }
  let lift=moving*(-.018-.043*heel*heel);
  var sway=.019*sin(t*.844+phase)+.007*sin(t*.331+phase*.63);
  if(walk){sway=.028*moving*heel;}
  if(id==9){
    p.z+=select(0.,travel,walk);
    if(rail){p.y=.003;}
    p.y-=grade*select(0.,p.z,walk);
    return ResidentPose(p,n,uv);
  }
  if((id==1||id==2)&&seated){
    // Rotate the thigh about the hips, then blend through the knee
    // into an upright shin. The soles remain planted on the deck.
    let pivot=vec2f(.911,-.018);
    let thigh=roll(p.yz-pivot,-1.406)+pivot-vec2f(.369,0.);
    let ankle=vec2f(.112,-.013);
    let angle=.138+.043*sin(phase*7.3);
    let foot=ankle+vec2f(0.,.366+.024*side);
    let calf=foot+roll(p.yz-ankle,angle);
    let shoe=p.yz+foot-ankle;
    let w=smoothstep(.403,.536,p.y);
    let cuff=smoothstep(.123,.188,p.y);
    let bend=mix(shoe,mix(calf,thigh,w),cuff);
    let twist=select(mix(0.,mix(angle,-1.406,w),cuff),0.,id==2);
    let pose=mix(p.yz-vec2f(.369,0.),select(bend,shoe,id==2),rig.y);
    p=vec3f(p.x,pose);
    n=vec3f(n.x,roll(n.yz,twist*rig.y));
  }else if((id==1||id==2)&&walk){
    let stepPhase=fract(stride+select(.0,.5,side>0.));
    let swing=sat((stepPhase-.523)/.477);
    let liftOff=sq(sin(swing*pi));
    let toeHeight=.106*liftOff;
    let reach=select(.337-stepPhase*1.286,-.336+smoothstep(.0,1.,swing)*.673,stepPhase>.523);
    let hip=vec2f(.911+lift,-.018);
    let ankle=vec2f(.112+toeHeight,reach-.013);
    let lengthY=hip.x-ankle.x;
    let lengthZ=ankle.y-hip.y;
    let a=-atan2(lengthZ,lengthY);
    let bend=acos(clamp(distance(hip,ankle)/.812,.35,.9999));
    let thigh=a-bend+.089;
    let shin=a+bend-.089;
    let foot=.328*sin(swing*2.*pi)*liftOff;
    let upper=hip+roll(p.yz-vec2f(.911,-.018),thigh);
    let lower=ankle+roll(p.yz-vec2f(.112,-.013),shin);
    let shoe=ankle+roll(p.yz-vec2f(.112,-.013),foot);
    let w=smoothstep(.394,.568,p.y);
    let cuff=smoothstep(.123,.185,p.y);
    let leg=mix(shoe,mix(lower,upper,w),cuff);
    let angle=select(mix(foot,mix(shin,thigh,w),cuff),foot,id==2);
    p=vec3f(p.x,mix(p.yz+vec2f(lift,0.),select(leg,shoe,id==2),rig.y*moving));
    n=vec3f(n.x,roll(n.yz,angle*moving));
    // The planted foot remains level while the hips settle between strides.
    p.y-=lift*(1.-moving);
  }else{
    if(id==15){
      // The ratchet pivots about the lug nut. The palm follows the handle
      // exactly while the elbow takes up the changing reach.
      let pull=t*3.784+phase;
      let rest=smoothstep(-.887,-.339,sin(.977*t+phase));
      let angle=(.172+.371*sin(pull+.27*sin(pull)))*rest;
      let joint=vec2f(0.,1.176);
      let load=smoothstep(.023,.371,p.z);
      p=vec3f(roll(p.xy-joint,angle*load)+joint,p.z);
      n=vec3f(roll(n.xy,angle*load),n.z);
      p.x-=sway*load;
      p.y-=.007*sin(t*2.37+phase)*load;
    }else if(id==3){
      if(seated){
        let curl=-.967*(1.-smoothstep(1.023,1.147,p.y));
        let elbow=vec2f(1.089,.03);
        p=vec3f(p.x,roll(p.yz-elbow,curl)+elbow);
        n=vec3f(n.x,roll(n.yz,curl));
        p.x-=side*.147*smoothstep(.06,.397,p.z);
      }
      let angle=side*rig.y*(.029*sin(t*1.76+phase)+.461*heel*moving);
      let joint=vec2f(1.332,.004);
      p=vec3f(p.x,roll(p.yz-joint,angle)+joint);
      n=vec3f(n.x,roll(n.yz,angle));
    }else if(id==4){
      let joint=vec2f(.414,1.433);
      let angle=(.113+.431*sin(t*4.3+phase))*smoothstep(1.387,1.53,p.y)*smoothstep(.279,.398,p.x);
      p=vec3f(roll(p.xy-joint,angle)+joint,p.z);
      n=vec3f(roll(n.xy,angle),n.z);
    }else if(id==7){
      let a=.128*sin(1.227*t+phase)*smoothstep(.908,1.276,p.y);
      let joint=vec2f(1.123,.103);
      p=vec3f(p.x,roll(p.yz-joint,a)+joint);
      n=vec3f(n.x,roll(n.yz,a));
    }else if(id>=18&&id<=20){
      let excite=(1.-smoothstep(11.,38.,length(observer)))*(.44+.56*smoothstep(2.,12.,view.drive.x));
      if(id==18){
        let tempo=(14.38+2.37*fract(phase*4.44))*t+phase+.466*sin(t*2.62+phase);
        let gap=.5+.5*cos(tempo);
        let angle=side*mix(-.251,.096-.473*gap,excite)*smoothstep(.167,.29,p.z);
        let arm=vec2f(side*.179,1.119);
        p=vec3f(roll(p.xy-arm,angle)+arm,p.z);
        n=vec3f(roll(n.xy,angle),n.z);
      }else if(id==19){
        let raise=smoothstep(1.386,1.769,p.y);
        let energy=.17+.83*excite;
        let angle=.171*energy*raise*sin(t*4.671+phase);
        let lift=raise*(.032*energy*sin(t*8.21+phase)-.077*(1.-excite));
        p=vec3f(roll(p.xy-vec2f(0.,1.386),angle)+vec2f(0.,1.386+lift),p.z);
        n=vec3f(roll(n.xy,angle),n.z);
      }else{
        let angle=(.231+(.183+.384*excite)*sin(t*3.464+phase))*smoothstep(.172,.327,p.z);
        let grip=vec2f(.256,1.281);
        p=vec3f(roll(p.xy-grip,angle)+grip,p.z);
        n=vec3f(roll(n.xy,angle),n.z);
      }
    }
    if(id==5||id==6||id==12||id==13||id==16||id==17){
      let cornea=kind==133u||kind==134u;
      if(id==12||id==13){
        let cycle=fract(t*(.216+.085*fract(phase*6.84))+phase*.754);
        let blink=smoothstep(.0,.021,cycle)*(1.-smoothstep(.026,.062,cycle));
        let amount=blink*select(rig.y,1.,cornea);
        let seam=1.593+.0014*clamp((abs(p.x)-.032)/.015,-1.,1.);
        p.y=mix(p.y,seam,amount);
        p.z+=select(-.00178,.00186,id==13)*amount;
      }
      let local=roll(observer-vec2f(0.,select(0.,travel,walk)),-turn);
      let dist=length(local);
      let bearing=-atan2(local.x,local.y+.00001);
      let camera=id==6||id==16||id==17;
      let neck=select(rig.y,smoothstep(1.438,1.524,point.y),kind==231u);
      let weight=select(select(1.,neck,id==5),smoothstep(.026,.173,p.z),camera);
      let focus=(1.-smoothstep(9.,32.,dist))*(1.-smoothstep(1.17,2.13,abs(bearing)));
      let attention=(.483+.517*smoothstep(1.,16.,view.drive.x))*focus*(1.-.721*data.z)*select(1.,.624,walk);
      let glance=.152*(sin(t*.81+phase)+.347*sin(t*1.71+phase*.83));
      // The photographer's viewfinder and face share a pivot. Bend the
      // arms progressively so the wrists follow the lens at hairpins.
      let following=data.w==4.||data.w==5.;
      let track=(1.-smoothstep(22.,53.,dist))*(1.-smoothstep(1.449,2.23,abs(bearing)));
      let targetYaw=clamp(bearing,-.867,.867);
      let yaw=weight*select(mix(glance,clamp(bearing,-.967,.967),attention),mix(glance,targetYaw,track),following);
      let targetPitch=clamp(atan2(.927-carHeight,max(1.,dist)),-.276,.393);
      let pitch=select(.041*sin(t*1.361+phase)+.297*data.z+attention*.115,
        mix(.028*cos(t*1.526+phase),targetPitch,track),following);
      if(cornea){
        // The eyes can lead a turn of the neck, then hold fixation until
        // the car passes. Rapid saccades alternate with longer pauses.
        let dwell=t*(.783+.396*fract(phase*4.731))+phase;
        let moment=floor(dwell)+smoothstep(.006,.076,fract(dwell));
        let glanceAt=sin(moment*4.731+phase*3.67);
        let interested=select(focus,track,following);
        let dx=clamp((yaw-bearing)*10.6,-3.72,3.72);
        let dy=clamp((pitch-targetPitch)*8.17,-1.712,1.824);
        let shift=mix(vec2f(1.29*glanceAt,.713*sin(2.236*moment)),vec2f(dx,dy),interested);
        let iris=vec2f(32.*(rig.y-.5),1000.*(point.y-1.595)-.49);
        uv=iris-shift+vec2f(.184*side,.44*data.z);
      }
      if(id==5&&(kind==128u||kind==129u)&&point.z>.053&&point.y>1.47){
        let q=(point-vec3f(0.,1.595,0.))*1000.;
        let ax=abs(q.x);
        let spectator=select(.31,.96,rail||data.x==10.);
        let smile=(.357+.34*sin(phase*6.76)+.559*attention+track*.349)*spectator;
        // Corners of the mouth follow the contracting zygomatic muscle.
        // A smaller secondary arc lifts the cheeks below the lower lids.
        let corners=exp(-sq((ax-24.)*.076)-sq((q.y+61.)*.078));
        let cheeks=exp(-sq((ax-38.)*.051)-sq((q.y+33.)*.053));
        let facial=smoothstep(74.,91.,q.z);
        let cheek=smile*facial;
        p.x+=sign(q.x)*cheek*(.00278*corners+.00056*cheeks);
        p.y+=cheek*(.0058*corners+.0028*cheeks);
        p.z+=cheek*(-.00183*corners+.00092*cheeks);
        let brow=exp(-sq((q.y-19.)*.132)-sq((ax-23.)*.042));
        p.y+=facial*.00275*brow*(.53*attention+.413*glance+smile);
      }
      let nod=pitch*select(smoothstep(1.441,1.529,p.y),weight,camera);
      p=vec3f(p.x,roll(p.yz-vec2f(1.447,0.),nod)+vec2f(1.447,0.));
      n=vec3f(n.x,roll(n.yz,nod));
      p=vec3f(roll(p.xz,yaw).x,p.y,roll(p.xz,yaw).y);
      n=vec3f(roll(n.xz,yaw).x,n.y,roll(n.xz,yaw).y);
    }
    if(seated){p.y-=.369;}
    p.y+=lift+.007*sin(t*2.37+phase)*smoothstep(.947,1.305,p.y);
  }
  if(rail){
    // One leg carries more weight. Keep the shoulder rig together so
    // the hands stay on a camera or on the ends of a scarf.
    let sideStep=side*stance;
    let resting=smoothstep(.113,.906,p.y);
    let slope=.043*stance+.022*sin(t*.722+phase*3.911);
    let lean=.056*stance+.019*sin(t*.76+phase);
    let angle=resting*(.108*stance+.047*sin(.871*t+phase));
    if(id==1||id==2){
      let space=(1.-smoothstep(.142,.881,p.y));
      p.x+=side*space*(.026+.04*abs(stance));
      p.z+=space*.127*sideStep;
      if(id==1){
        p.z+=.052*sin(pi*sat((p.y-.092)/.746))*max(0.,-sideStep);
      }
    }
    p.x+=resting*(.104*stance-.61*(p.y-.899)*lean);
    p.z+=smoothstep(.317,1.441,p.y)*(.079+.09*slope);
    p.y-=.01+abs(lean)*.18*resting;
    let turned=roll(p.xz,angle);
    let axis=roll(n.xz,angle);
    p=vec3f(turned.x,p.y,turned.y);
    n=vec3f(axis.x,n.y,axis.y);
  }
  p.x+=sway*smoothstep(.112,.886,p.y);
  if(walk){
    let q=roll(p.xz,turn);
    let r=roll(n.xz,turn);
    p=vec3f(q.x,p.y-grade*(q.y+travel),q.y+travel);
    n=vec3f(r.x,n.y,r.y);
  }
  return ResidentPose(p,n,uv);
}
