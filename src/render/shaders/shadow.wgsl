struct ShadowOut{
  @builtin(position) @invariant clip:vec4f,
}
struct ShadowVertex{
  @location(0) position:vec3f,
  @location(5) a:vec4f,
  @location(6) b:vec4f,
  @location(7) c:vec4f,
  @location(8) d:vec4f,
}
fn staticWorld(v:ShadowVertex)->vec3f{
  return (mat4x4f(v.a,v.b,v.c,v.d)*vec4f(v.position,1.)).xyz;
}
@vertex fn nearV(v:ShadowVertex)->ShadowOut{return ShadowOut(view.shadow*vec4f(staticWorld(v),1.));}
@vertex fn farV(v:ShadowVertex)->ShadowOut{return ShadowOut(view.farShadow*vec4f(staticWorld(v),1.));}
@vertex fn leftV(v:ShadowVertex)->ShadowOut{return ShadowOut(lensClip(staticWorld(v),0u));}
@vertex fn rightV(v:ShadowVertex)->ShadowOut{return ShadowOut(lensClip(staticWorld(v),1u));}
@vertex fn mainV(v:ShadowVertex)->ShadowOut{return ShadowOut(view.vp*vec4f(staticWorld(v)-view.eye.xyz,1.));}
