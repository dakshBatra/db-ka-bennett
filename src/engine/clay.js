// The one material that everything in the campus wears (each thing says what it is made of), plus the values all shaders share.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uBend: { value: 0 },
  uAO: { value: null }, uLamp: { value: null }, uGlow: { value: .55 }, uAORect: { value: new THREE.Vector4(-200, -170, 400, 330) }, uAOk: { value: 1 },
  uRim: { value: new THREE.Color('#ffe6c8') }, uRimK: { value: 0.35 },
  uCam: { value: new THREE.Vector3() }, uHero: { value: new THREE.Vector3() }, uSee: { value: 1 }, uWind: { value: 1 }, uLit: { value: 0.62 },
  uFlash: { value: 0 }, uIn: { value: 0 },
  tA: { value: null }, tN: { value: null }, tLeaf: { value: null }, uMP: { value: [] }, uMean: { value: [] },
  uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uHaze: { value: new THREE.Vector4(60, 300, .4, 0) }, uSkyA: { value: new THREE.Color() }, uSplit: { value: 14 },
};
export const Q = { low: false };                          // low: fewer picture look-ups, for phones

const VHEAD = `
attribute vec4 fx;              // x: glows at night  y: moves in the wind  z: gloss  w: random id
uniform float uTime,uBend,uWind; varying vec3 vW; varying vec4 vFx; varying vec3 vWN; varying vec3 vL; varying vec3 vLN; flat varying float vMat; flat varying vec3 vR0; flat varying vec3 vR1; flat varying vec3 vR2; varying vec2 vLU;
`;
const VSWAY = `
#include <begin_vertex>
vFx=fx; vL=transformed; vLN=objectNormal; 
if(fx.y>0.001){
  vec3 wp0=(modelMatrix*
  #ifdef USE_INSTANCING
   instanceMatrix*
  #endif
   vec4(transformed,1.)).xyz;
  float ph=uTime*1.15+wp0.x*.13+wp0.z*.11; float gust=.55+.45*sin(uTime*.31+wp0.x*.031+wp0.z*.027);
  float a=fx.y*uWind*gust;
  transformed.x+=a*(sin(ph)*.20+sin(ph*2.7+wp0.y*1.3)*.07+sin(uTime*5.1+wp0.x*2.1+wp0.y*3.)*.022);
  transformed.z+=a*(cos(ph*.9)*.14+sin(ph*2.1+wp0.y)*.06+cos(uTime*4.6+wp0.z*2.3+wp0.y*2.6)*.022);
}`;
export const PROJ = `
vec4 mvPosition=vec4(transformed,1.);
mat3 rot_=mat3(modelMatrix);
#ifdef USE_BATCHING
 mvPosition=batchingMatrix*mvPosition;
#endif
#ifdef USE_INSTANCING
 mvPosition=instanceMatrix*mvPosition; rot_=rot_*mat3(instanceMatrix); vL*=length(instanceMatrix[1].xyz); vWN=mat3(instanceMatrix)*vWN; vL.xz+=instanceMatrix[3].xz*.37;
#endif
mvPosition=modelMatrix*mvPosition; vW=mvPosition.xyz; rot_=mat3(viewMatrix)*rot_; vR0=normalize(rot_[0]); vR1=normalize(rot_[1]); vR2=normalize(rot_[2]);
mvPosition=viewMatrix*mvPosition;
gl_Position=projectionMatrix*mvPosition;`;
const FHEAD = `
precision highp sampler2DArray;
uniform float uTime,uNight,uAOk,uRimK,uSee,uLit,uIn,uSplit; uniform sampler2D uAO,uLamp; uniform float uGlow; uniform vec4 uAORect; uniform vec3 uRim,uCam,uHero; varying vec3 vW; varying vec4 vFx; varying vec3 vWN; varying vec3 vL; varying vec3 vLN; flat varying float vMat; flat varying vec3 vR0; flat varying vec3 vR1; flat varying vec3 vR2; varying vec2 vLU;
uniform sampler2DArray tA,tN; uniform sampler2D tLeaf; uniform vec4 uMP[17]; uniform vec3 uMean[17]; uniform vec3 uSun,uSunC,uSkyA; uniform vec4 uHaze;
float gShadow=1.; vec3 gN; float gRough=.8, gMetal=0., gCav=1.; vec3 gGlow=vec3(0.); float gLeaf=0.; float gBank=1.; float gCloth=0.;
float hash1(float n){ return fract(sin(n*91.345)*47453.5453); } float hash2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 haze(vec3 c,vec3 w,float d){ vec3 v=(w-uCam)/max(d,.01); float x=max(0.,d-uHaze.x)/uHaze.y; float f=1.-exp(-x*x*2.2-x*.55); f*=mix(1.,.55,clamp(v.y*3.,0.,1.)); float s=max(dot(v,uSun),0.); vec3 h=uSkyA+uSunC*(pow(s,6.)*.10+pow(s,40.)*.18)*uHaze.z; return mix(c,h,clamp(f,0.,1.)); }
// one surface picture, laid along the two sides that face us most
void lay(int i,vec3 p,vec3 n,float s,out vec3 al,out vec3 g,out float h){
  vec3 a=abs(n); float L=float(i); vec2 ua=p.zy*s, ub=p.xz*s, uc=p.xy*s; 
  #ifdef LOWQ
   vec4 t,q; if(a.y>=a.x&&a.y>=a.z){ t=texture(tA,vec3(ub,L)); q=texture(tN,vec3(ub,L)); g=vec3(q.r-.5,0.,q.g-.5); } else if(a.x>=a.z){ t=texture(tA,vec3(ua,L)); q=texture(tN,vec3(ua,L)); g=vec3(0.,q.g-.5,q.r-.5); } else { t=texture(tA,vec3(uc,L)); q=texture(tN,vec3(uc,L)); g=vec3(q.r-.5,q.g-.5,0.); }
   al=t.rgb; h=t.a;
  #else
   vec3 w=pow(a,vec3(7.)); w=max(w-.02,0.); w/=(w.x+w.y+w.z); al=vec3(0.); g=vec3(0.); h=0.; vec2 dax=dFdx(ua),day=dFdy(ua),dbx=dFdx(ub),dby=dFdy(ub),dcx=dFdx(uc),dcy=dFdy(uc);
   if(w.x>.01){ vec4 t=textureGrad(tA,vec3(ua,L),dax,day), q=textureGrad(tN,vec3(ua,L),dax,day); al+=t.rgb*w.x; h+=t.a*w.x; g+=vec3(0.,q.g-.5,q.r-.5)*w.x; }
   if(w.y>.01){ vec4 t=textureGrad(tA,vec3(ub,L),dbx,dby), q=textureGrad(tN,vec3(ub,L),dbx,dby); al+=t.rgb*w.y; h+=t.a*w.y; g+=vec3(q.r-.5,0.,q.g-.5)*w.y; }
   if(w.z>.01){ vec4 t=textureGrad(tA,vec3(uc,L),dcx,dcy), q=textureGrad(tN,vec3(uc,L),dcx,dcy); al+=t.rgb*w.z; h+=t.a*w.z; g+=vec3(q.r-.5,q.g-.5,0.)*w.z; }
  #endif
}
// a room behind the glass: floor, ceiling, back wall, found by following the look into a box
vec3 room(vec3 p,vec3 n,vec3 v,float id,out float lit){
  bool ax=abs(n.x)>abs(n.z); vec3 q=ax?vec3(p.z,p.y,0.):vec3(p.x,p.y,0.); vec3 d=ax?vec3(v.z,v.y,-v.x*sign(n.x)):vec3(v.x,v.y,-v.z*sign(n.z)); d.z=max(d.z,.02);
  vec3 B=vec3(3.3,2.9,4.6); float fl=floor((q.y-.6)/B.y), cx=floor(q.x/B.x); vec3 o=vec3(q.x-cx*B.x,q.y-.6-fl*B.y,0.); vec3 iv=1./d; vec3 t3=(step(vec3(0.),d)*B-o)*iv; float t=min(t3.z,min(t3.x>0.?t3.x:1e3,t3.y>0.?t3.y:1e3)); vec3 h=o+d*t; float r=hash2(vec2(cx,fl)+id*7.); lit=step(r,uLit);
  vec3 wall=mix(vec3(.62,.58,.50),mix(vec3(.55,.62,.62),vec3(.66,.52,.40),hash1(r*9.)),hash1(r*5.)); vec3 c; float dn=h.z/B.z; if(t==t3.y) c=d.y>0.?vec3(.70)+3.*step(abs(h.x-B.x*.5),.55)*step(abs(h.z-1.9),.09)*lit:vec3(.34,.29,.24); else if(t==t3.z){ c=wall; vec2 k=h.xy/B.xy; c=mix(c,vec3(.25,.17,.11),step(abs(k.x-.25-.5*r),.14)*step(k.y,.70)); c=mix(c,vec3(.32,.36,.42)*(.6+.8*hash1(r*3.)),step(abs(k.x-.80),.14)*step(.35,k.y)*step(k.y,.62)); } else c=wall*.86;
  { float cr=hash1(r*31.+fl); vec3 cp=o+d*(.18/d.z); float cx2=cp.x/B.x; float on=step(cr,.52)*step(abs(cx2-(cr<.26?.16:.84)),.17+.22*fract(cr*37.))*step(0.,cx2)*step(cx2,1.); vec3 cc=mix(vec3(.62,.56,.46),mix(vec3(.40,.50,.60),vec3(.62,.36,.30),step(.5,fract(cr*91.))),step(.4,fract(cr*53.))); c=mix(c,cc*(.72+.28*sin(cp.x*34.)),on); if(on>.5) dn=0.; }
  float fall=mix(1.,.45,dn)*(.55+.45*smoothstep(0.,.5,h.y/B.y)); return c*fall; }
`;
const SURF = (o) => `
  { vec3 ln=normalize(vLN); gN=normalize(vNormal); int id=int(vMat+.5); vec3 p=vL; float dist=length(vW-uCam);
    ${o.world === false ? '' : `diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.30,.59,.11))),diffuseColor.rgb,.80)*.86;`}
    if(id<17){ vec4 mp=uMP[id]; vec3 al,g; float h; lay(id,p,ln,mp.x,al,g,h); vec3 rel=al/max(uMean[id],vec3(.004));
      ${o.ground ? `{ // big uneven patches, so the picture does not repeat
        vec3 a2,g2; float h2; vec2 r=vec2(.8,.6); vec3 p2=vec3(dot(p.xz,r),p.y,dot(p.xz,vec2(-r.y,r.x)))*.31+7.3; lay(id,p2,ln,mp.x,a2,g2,h2); float m1=texture(tA,vec3(p.xz*.021,10.)).a-.33, m2=texture(tA,vec3(p.zx*.0071+.3,1.)).a-.5;
        if(id==15){ rel=mix(rel,a2/uMean[15],.35); vec3 so,sg; float sh; lay(10,p,ln,uMP[10].x,so,sg,sh); float bare=smoothstep(.10,.26,m1+m2*.9+(h-.27)*-.35); rel*=mix(vec3(1.),vec3(1.22,1.10,.78),clamp(.5+m1*3.2+m2*2.,0.,1.)); diffuseColor.rgb*=mix(rel,vec3(1.),0.); diffuseColor.rgb=mix(diffuseColor.rgb,so*.78,bare*.75); g=mix(g,sg,bare); rel=vec3(1.); }
        else rel*=1.+m1*.42+m2*.30; }` : ''}
      ${o.world === false ? '' : `if(id==1||id==2){ float w=texture(tA,vec3((abs(ln.x)>.5?vW.z:vW.x)*.09,vW.y*.021,10.)).a; float foot=smoothstep(.75,.0,vW.y+w*1.1-.32); rel*=mix(vec3(1.),vec3(.76,.72,.65),foot*.45); rel*=1.-.055*smoothstep(.36,.66,w)*step(abs(ln.y),.5); }`}
      diffuseColor.rgb*=rel; gRough=mp.y; gMetal=mp.w; float k=mp.z*1.9*(1.-.88*smoothstep(.3,.65,vFx.z)); g-=ln*dot(g,ln); vec3 nn=normalize(ln-g*k); gN=normalize(vR0*nn.x+vR1*nn.y+vR2*nn.z); gCav=mix(1.,clamp(.55+h*.9,0.,1.),min(1.,mp.z*.7)); 
      if(id==11) gCloth=1.; gRough=mix(gRough,.14,vFx.z); if(id==0&&vFx.z>.3) gMetal=0.; }
    else if(id==20){ vec3 v=normalize(vW-uCam); float lit; vec3 wn=normalize(vWN); vec3 tint=diffuseColor.rgb; float ro=floor(vFx.w*255.+.5); vec3 rc=vec3(.05); lit=0.; 
      #ifndef NOROOM
      if(uIn<.5) rc=room(vW,wn,v,ro,lit); 
      #endif
      float nv=abs(dot(v,wn)); float on=step(hash1(ro),uLit); if(ro<1.) on=1.; gGlow=rc*vec3(1.,.80,.54)*uNight*on*mix(.35,1.,lit)*(.45+1.5*hash1(ro*3.7+1.)); gGlow*=mix(vec3(1.),vec3(.86,1.02,1.28),step(.72,hash1(ro*5.1+2.))); diffuseColor.rgb=mix(rc*.20,tint*.42,.55)*(1.-uNight*.5); gRough=.05; gMetal=.62; vec3 w=vec3(sin(vW.y*1.3+vW.x*.7+vW.z*.9),sin(vW.x*1.1+vW.z*1.7),0.)*.004+(vec3(hash2(floor(vW.xy*.42)+floor(vW.z*.3)),hash2(floor(vW.zy*.42)+3.),0.)-.5)*.010; gN=normalize(gN+w); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.50,.56)*(.5+tint),.55); }
    else if(id==21){ gRough=.80; gLeaf=1.; }
    else if(id==22){ gRough=.62; gMetal=0.; }
  }`;
const LIGHTS = () => { const c = THREE.ShaderChunk.lights_fragment_begin, i = c.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), j = c.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); return c.slice(0, i) + `
#if NUM_DIR_LIGHTS > 0
  { DirectionalLight dl=directionalLights[0]; getDirectionalLightInfo(dl,directLight); float sh=1.;
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 1
    if(receiveShadow){ vec3 a=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w; vec2 e=abs(a.xy-.5)*2.; float w=1.-smoothstep(.80,.97,max(e.x,e.y)); if(a.z>1.) w=0.; float s0=1.,s1=1.;
      if(w>0.) s0=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,1.,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
      if(w<1.){ s1=getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,1.,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]); }
      sh=mix(s1,s0,w); }
   #elif defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if(receiveShadow) sh=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,1.,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
   #endif
   gShadow=sh; directLight.color*=sh; RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
   if(gCloth>.5&&uIn<.5){ float dn=saturate(-vWN.y*1.5); reflectedLight.indirectDiffuse+=dl.color*diffuseColor.rgb*dn*max(0.,uSun.y+.12)*.16; }
   if(gLeaf>.5){ float th=pow(saturate(dot(-geometryViewDir,directLight.direction)),2.5)*.7+.55*saturate(.55-dot(geometryNormal,directLight.direction)); reflectedLight.directDiffuse+=directLight.color*sh*diffuseColor.rgb*vec3(1.2,1.3,.42)*th*.36; reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.55,.60,.30)*.17*uSunC*max(0.,uSun.y+.25)*(1.-uNight); } }
#endif
` + c.slice(j); };

// opts: ground (soft baked shade), see (fades when it hides the hero), noFx (mesh has no fx attribute), world:false (keeps its own colours: people, DB), plant (leaf cards)
export function patch(mat, opts = {}) {
  mat.defines = { ...(mat.defines || {}), ...(Q.low ? { LOWQ: '' } : {}) };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    let v = s.vertexShader, f = s.fragmentShader; const plain = opts.noFx;
    if (plain) v = v.replace('#include <common>', '#include <common>\n' + VHEAD.replace('attribute vec4 fx;', 'const vec4 fx=vec4(0.);'));
    else v = v.replace('#include <common>', '#include <common>\n' + VHEAD);
    v = v.replace('#include <begin_vertex>', VSWAY).replace('#include <project_vertex>', PROJ);
    if (!plain) v = v.replace('#include <color_vertex>', `
        vColor=vec4(pow(color.rgb,vec3(2.2)),1.); vMat=${opts.mat ?? 'floor(color.a*255.+.5)'};
       #ifdef USE_INSTANCING_COLOR
        vColor.rgb*=instanceColor.rgb;
       #endif
       ${opts.plant ? 'vLU=uv;' : 'vLU=vec2(0.);'}`); else v = v.replace('#include <color_vertex>', 'vMat=99.; vLU=vec2(0.);');
    v = v.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vWN=mat3(modelMatrix)*objectNormal;');
    f = f.replace('#include <common>', '#include <common>\n' + FHEAD).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n if(gLeaf>.5){ material.specularColor=vec3(.014); material.specularF90=.25; }').replace('#include <lights_fragment_begin>', LIGHTS());
    f = f.replace('#include <color_fragment>', `${plain ? '#include <color_fragment>' : `${opts.plant ? `diffuseColor.rgb*=vColor.rgb; if(vMat>20.5&&vMat<21.5){ vec4 t=texture2D(tLeaf,vLU); vec2 dx=dFdx(vLU)*2048.,dy=dFdy(vLU)*2048.; float mip=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))); float al=t.a*(1.+mip*.28); al=(al-.42)/max(fwidth(al),.0001)+.5; if(al<.5) discard; if(vFx.z>.5) diffuseColor.rgb=mix(vec3(1.),diffuseColor.rgb,smoothstep(.10,.35,min(t.r,min(t.g,t.b)))); diffuseColor.rgb*=t.rgb; }` : opts.sign ? '#include <color_fragment>' : 'diffuseColor.rgb*=vColor.rgb;'}`}
      ${opts.see === false ? '' : `{ // things between the camera and the hero turn see-through
        vec3 d=uHero-uCam; float L=length(d); vec3 dn=d/max(L,.001); float t=dot(vW-uCam,dn);
        float r=length(vW-uCam-dn*t); float near=1.-smoothstep(.6,1.0,length(vW-uCam));
        float k=max(near, step(.3,t)*(1.-smoothstep(L-1.8,L-1.0,t))*(1.-smoothstep(1.5,1.85,r)) );
        float cut=clamp(uSee-1.,0.,1.); k=max(k,cut*step(t,L-.55)*step(.2,vW.y));
        k*=step(.1,vW.y); if(uSee>.5 && k*1.06>fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard; }`}
      ${plain ? '' : SURF(opts)}
      ${opts.ground ? `{ vec2 q=(vW.xz-uAORect.xy)/uAORect.zw; float ao=texture2D(uAO,q).r; gCav*=mix(1.,mix(.34,1.,ao),uAOk); }` : `{ float g=smoothstep(-.15,1.1,vW.y); gCav*=mix(.62,1.,g); }`}`);
    if (!plain) f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=gN; vec3 nonPerturbedNormal=normal;');
    f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { ${plain ? '' : `if(vMat<19.5||vMat>20.5){ float on=step(hash1(floor(vFx.w*255.+.5)),uLit); if(vFx.w<.002) on=1.; totalEmissiveRadiance+=diffuseColor.rgb*vFx.x*4.6*max(uNight,uIn*.0)*on; } else totalEmissiveRadiance+=gGlow;`}
        if(uAOk>.5&&uNight>.02){ vec3 lp=texture2D(uLamp,(vW.xz-uAORect.xy)/uAORect.zw).rgb; float up=clamp(vWN.y,-.4,1.)*.35+.65; totalEmissiveRadiance+=diffuseColor.rgb*lp*vec3(.86,.56,.28)*(.25+.75*lp.r)*uNight*up*gCav*mix(1.,.10,smoothstep(1.2,8.,vW.y));
          vec3 hd=vW-uHero; totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.7)*uGlow*max(0.,uNight-.35)*exp(-dot(hd,hd)*.05)*up*.7; } }`);
    f = f.replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=gCav; reflectedLight.indirectSpecular*=mix(1.,gCav,.8)*mix(1.,.35+.65*gShadow,step(gMetal,.3)); reflectedLight.directDiffuse*=mix(1.,gCav,.35);`);
    f = f.replace('#include <opaque_fragment>', `
      ${opts.world === false || plain ? `{ float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); outgoingLight+=uRim*fr*uRimK*(diffuseColor.rgb*.75+.06)*(.35+.65*gShadow); }` : ''}
      #include <opaque_fragment>`).replace('#include <fog_fragment>', 'gl_FragColor.rgb=haze(gl_FragColor.rgb,vW,length(vW-uCam));');
    if (opts.extra) [v, f] = opts.extra(v, f, s);
    s.vertexShader = v; s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'real' + JSON.stringify({ g: !!opts.ground, s: opts.see, n: !!opts.noFx, w: opts.world, p: !!opts.plant, k: opts.key || '', q: Q.low });
  return mat;
}
// shadow pass for leaf cards: the clear parts let light through
export function leafDepth() { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 fx; attribute vec4 color; uniform float uTime,uWind; varying vec2 vLU; flat varying float vMat; vec4 vFx; vec3 vL; vec3 vLN; const vec3 objectNormal=vec3(0.);').replace('#include <begin_vertex>', VSWAY + '\nvLU=uv; vMat=color.a*255.;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tLeaf; varying vec2 vLU; flat varying float vMat;').replace('#include <map_fragment>', 'if(vMat>20.5&&vMat<21.5&&texture2D(tLeaf,vLU).a<.4) discard;'); }; m.defines = { USE_UV: '' }; return m; }

export const M = {};
export function makeMaterials(signTex) {
  const S = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 1, ...o });
  M.clay = patch(S()); M.clayFar = patch(S(), { see: false, key: 'far' });            // the far one never turns see-through, so the graphics chip can skip what is hidden
  M.ground = patch(S(), { ground: true, key: 'g', see: false });
  M.clayIn = patch(S(), { see: false, world: false, key: 'in' });                     // people, carried things
  M.plant = patch(S({ side: THREE.DoubleSide }), { plant: true, key: 'plant' }); M.plantDepth = leafDepth();
  M.sign = patch(new THREE.MeshStandardMaterial({ vertexColors: true, map: signTex, alphaTest: .35 }), { key: 'sign', sign: true, world: false });
  M.water = patch(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .93 }), {
    key: 'water', see: false, mat: '99.', extra: (v, f) => [v, f.replace('vec3 normal=gN;', `vec3 normal=gN; 
      { vec2 p=vW.xz; float a=uTime, wd=length(vW-uCam); vec2 e=vec2(0.); for(int i=0;i<5;i++){ float fi=float(i); vec2 d=vec2(cos(fi*2.4+.3),sin(fi*2.4+.3)); float k=1.1+fi*1.35; float ph=dot(p,d)*k+a*(.7+.35*fi)+sin(dot(p,d.yx)*.7+a*.3); e+=d*cos(ph)*k*(.020/(1.+fi*.9))*exp(-wd*k*.018); } vec2 r=(texture(tN,vec3(p*.21+a*.021,10.)).rg-.5)*.13+(texture(tN,vec3(p*.33-a*.017,10.)).rg-.5)*.10; e+=r;
        vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), V=normalize(vViewPosition); normal=normalize((viewMatrix*vec4(normalize(vec3(-e.x,1.,-e.y)),0.)).xyz);
        vec3 rf=reflect(-V,normal); float ry=dot(rf,up); gBank=ry; if(ry<.17){ rf=normalize(rf+up*(.17-ry)); normal=normalize(V+rf); } }`)
      .replace('float roughnessFactor=gRough;', 'float roughnessFactor=.05;').replace('float metalnessFactor=gMetal;', 'float metalnessFactor=.0; diffuseColor.rgb*=.55;')
      .replace('#include <opaque_fragment>', `{ float fr=.03+.97*pow(1.-saturate(dot(normal,normalize(vViewPosition))),5.); diffuseColor.a=mix(.86,1.,fr); float hi=vW.x<0.?.20:.045; float tr=1.-smoothstep(-hi*.1,hi*1.7,gBank+.03*(texture(tA,vec3(vW.xz*.05,10.)).a-.35)*(vW.x<0.?1.:0.)); vec3 bank=vec3(.046,.055,.036)*(uSkyA*1.4+uSunC*max(0.,uSun.y)*1.6)*(1.-uNight*.85); outgoingLight=mix(outgoingLight,bank+outgoingLight*.18,tr*min(1.,fr*2.2+.12)); }\n#include <opaque_fragment>`)] });
  return M;
}
