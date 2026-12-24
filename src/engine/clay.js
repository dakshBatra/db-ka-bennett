// The one "clay" material that everything in the campus wears, plus the values all shaders share.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uBend: { value: 0.00030 },
  uAO: { value: null }, uLamp: { value: null }, uGlow: { value: .55 }, uAORect: { value: new THREE.Vector4(-200, -170, 400, 330) }, uAOk: { value: 1 },
  uRim: { value: new THREE.Color('#ffe6c8') }, uRimK: { value: 0.35 },
  uCam: { value: new THREE.Vector3() }, uHero: { value: new THREE.Vector3() }, uSee: { value: 1 }, uWind: { value: 1 }, uLit: { value: 0.72 },
  uFlash: { value: 0 },
};

const VHEAD = `
attribute vec4 fx;              // x: glows at night  y: moves in the wind  z: gloss  w: random id
uniform float uTime,uBend,uWind; varying vec3 vW; varying vec4 vFx; varying vec3 vWN;
`;
const VSWAY = `
#include <begin_vertex>
vFx=fx;
if(fx.y>0.001){
  vec3 wp0=(modelMatrix*
  #ifdef USE_INSTANCING
   instanceMatrix*
  #endif
   vec4(transformed,1.)).xyz;
  float ph=uTime*1.7+wp0.x*.21+wp0.z*.17;
  float a=fx.y*uWind;
  transformed.x+=a*(sin(ph)*.22+sin(ph*2.3+wp0.y)*.09);
  transformed.z+=a*(cos(ph*.9)*.16+sin(ph*1.9+wp0.y)*.07);
}`;
export const PROJ = `
vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_BATCHING
 mvPosition=batchingMatrix*mvPosition;
#endif
#ifdef USE_INSTANCING
 mvPosition=instanceMatrix*mvPosition;
#endif
mvPosition=modelMatrix*mvPosition; vW=mvPosition.xyz;
mvPosition=viewMatrix*mvPosition;
{ vec3 up_=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; vec3 hz=mvPosition.xyz-up_*dot(mvPosition.xyz,up_); mvPosition.xyz-=up_*dot(hz,hz)*uBend; }
gl_Position=projectionMatrix*mvPosition;`;
const FHEAD = `
uniform float uTime,uNight,uAOk,uRimK,uSee,uLit; uniform sampler2D uAO,uLamp; uniform float uGlow; uniform vec4 uAORect; uniform vec3 uRim,uCam,uHero; varying vec3 vW; varying vec4 vFx; varying vec3 vWN;
float bayer(vec2 p){ p=floor(mod(p,4.)); float a=mod(p.x+p.y*2.,4.); return fract((p.x*5.+p.y*7.+floor(p.x*.5)*3.+a*2.)/16.); }
float hash1(float n){ return fract(sin(n*91.345)*47453.5453); }
`;

// opts: ground (soft baked shade), see (fades when it hides the hero), noFx (mesh has no fx attribute), lit
export function patch(mat, opts = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    let v = s.vertexShader, f = s.fragmentShader;
    if (opts.noFx) v = v.replace('#include <common>', '#include <common>\n' + VHEAD.replace('attribute vec4 fx;', 'const vec4 fx=vec4(0.);'));
    else v = v.replace('#include <common>', '#include <common>\n' + VHEAD);
    v = v.replace('#include <begin_vertex>', VSWAY).replace('#include <project_vertex>', PROJ);
    if (!opts.noFx) v = v.replace('#include <color_vertex>', `
      #if defined(USE_COLOR_ALPHA)||defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)
       #ifdef USE_COLOR_ALPHA
        vColor=vec4(1.);
       #else
        vColor=vec3(1.);
       #endif
       #if defined(USE_COLOR_ALPHA)||defined(USE_COLOR)
        vColor.rgb*=pow(color.rgb,vec3(2.2));
       #endif
       #ifdef USE_INSTANCING_COLOR
        vColor.rgb*=instanceColor.rgb;
       #endif
      #endif`);
    v = v.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vWN=mat3(modelMatrix)*objectNormal;');
    f = f.replace('#include <common>', '#include <common>\n' + FHEAD);
    f = f.replace('#include <color_fragment>', `#include <color_fragment>
      ${opts.see === false ? '' : `{ // things between the camera and the hero turn see-through
        vec3 d=uHero-uCam; float L=length(d); vec3 dn=d/max(L,.001); float t=dot(vW-uCam,dn);
        float r=length(vW-uCam-dn*t); float near=1.-smoothstep(.6,1.0,length(vW-uCam));
        float k=max(near, step(.3,t)*(1.-smoothstep(L-1.8,L-1.0,t))*(1.-smoothstep(1.5,1.85,r)) );
        float cut=clamp(uSee-1.,0.,1.); k=max(k,cut*step(t,L-.55)*step(.2,vW.y));
        k*=step(.1,vW.y); if(uSee>.5 && k*1.06>fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard; }`}
      ${opts.ground ? `{ vec2 q=(vW.xz-uAORect.xy)/uAORect.zw; float ao=texture2D(uAO,q).r; diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.50,.42,.52),vec3(1.),ao),uAOk); }`
        : `{ float g=smoothstep(-.1,1.5,vW.y); diffuseColor.rgb*=mix(vec3(.80,.76,.80),vec3(1.),g); }`}`);
    f = f.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.16,vFx.z);`);
    f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float on=step(hash1(floor(vFx.w*255.+.5)),uLit); if(vFx.w<.002) on=1.; totalEmissiveRadiance+=diffuseColor.rgb*vFx.x*4.*uNight*on;
        if(uAOk>.5&&uNight>.02){ vec3 lp=texture2D(uLamp,(vW.xz-uAORect.xy)/uAORect.zw).rgb; float up=clamp(vWN.y,-.4,1.)*.35+.65; totalEmissiveRadiance+=diffuseColor.rgb*lp*vec3(.60,.42,.24)*(.25+.75*lp.r)*uNight*up*mix(1.,.12,smoothstep(1.5,9.,vW.y));
          vec3 hd=vW-uHero; totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.7)*uGlow*max(0.,uNight-.35)*exp(-dot(hd,hd)*.05)*up; } }`);
    f = f.replace('#include <opaque_fragment>', `
      { float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); outgoingLight+=uRim*fr*uRimK*(diffuseColor.rgb*.75+.12)*${opts.ground ? '.15' : '1.'}; }
      #include <opaque_fragment>`);
    if (opts.extra) [v, f] = opts.extra(v, f, s);
    s.vertexShader = v; s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'clay' + JSON.stringify({ g: !!opts.ground, s: opts.see, n: !!opts.noFx, k: opts.key || '' });
  return mat;
}

export const M = {};
export function makeMaterials(signTex) {
  M.clay = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0, envMapIntensity: .55 }));
  M.clayIn = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, envMapIntensity: .55 }), { see: false });   // people, carried things
  M.sign = patch(new THREE.MeshStandardMaterial({ vertexColors: true, map: signTex, roughness: .7, envMapIntensity: .4, alphaTest: .35 }), { key: 'sign' });
  M.water = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .08, metalness: .0, envMapIntensity: 1.3, transparent: true, opacity: .88 }), {
    key: 'water', see: false, extra: (v, f) => [v, f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 p=vW.xz*1.6; float a=uTime*1.1; vec3 n=vec3(sin(p.x+a)+sin(p.y*1.7-a*1.2)*.6,0.,cos(p.y+a*.8)+sin(p.x*1.4+a)*.6); normal=normalize(normal+(viewMatrix*vec4(n,0.)).xyz*.05); }`)
      .replace('#include <opaque_fragment>', `{ vec2 p=vW.xz; float c=sin(p.x*2.1+uTime*1.3+sin(p.y*1.7+uTime))*sin(p.y*2.3-uTime*1.1+sin(p.x*1.9)); outgoingLight+=vec3(.9,1.,1.)*smoothstep(.72,1.,c)*.22*(1.-uNight*.7); }\n#include <opaque_fragment>`)] });
  return M;
}
