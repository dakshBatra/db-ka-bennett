// The one material that everything in the campus wears (each thing says what it is made of), plus the values all shaders share.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uBend: { value: 0 },
  uAO: { value: null }, uLamp: { value: null }, uGlow: { value: .55 }, uCar: { value: new THREE.Vector4(0, 0, 0, 0) }, uCarB: { value: new THREE.Vector2(0, 0) }, uAORect: { value: new THREE.Vector4(-250, -318, 500, 616) }, uAOk: { value: 1 },
  uRim: { value: new THREE.Color('#ffe6c8') }, uRimK: { value: 0.35 },
  uCam: { value: new THREE.Vector3() }, uHero: { value: new THREE.Vector3() }, uSee: { value: 1 }, uWind: { value: 1 }, uLit: { value: 0.62 },
  uFlash: { value: 0 }, uIn: { value: 0 }, uWet: { value: 0 }, uCloud: { value: 0 },   // wet ground after rain, and cloud shadows drifting over it
  tA: { value: null }, tN: { value: null }, tLeaf: { value: null }, uMP: { value: [] }, uMean: { value: [] },
  uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uHaze: { value: new THREE.Vector4(60, 300, .4, 0) }, uSkyA: { value: new THREE.Color() }, uSplit: { value: 14 },
  // Ultra only: the last picture with its depth, the camera it was taken with, the two sun maps for smooth look-ups, and the nearest lamps
  tHist: { value: null }, uPV: { value: new THREE.Matrix4() }, uHistK: { value: 0 }, tSh0: { value: null }, tSh1: { value: null }, uShW: { value: new THREE.Vector4(30, 184, 2048, 2048) },
  uLP: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uLC: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, uLampK: { value: 0 },
};
export const Q = { low: false, ultra: false };            // low: fewer picture look-ups, for phones; ultra: the laptop runs the Ultra setting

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
#ifdef ULTRA
 #define LAMPS mix(1.,.45,uLampK)
#else
 #define LAMPS 1.
#endif
uniform float uTime,uNight,uAOk,uRimK,uSee,uLit,uIn,uSplit,uWet,uCloud; uniform sampler2D uAO,uLamp; uniform float uGlow; uniform vec4 uCar; uniform vec2 uCarB; uniform vec4 uAORect; uniform vec3 uRim,uCam,uHero; varying vec3 vW; varying vec4 vFx; varying vec3 vWN; varying vec3 vL; varying vec3 vLN; flat varying float vMat; flat varying vec3 vR0; flat varying vec3 vR1; flat varying vec3 vR2; varying vec2 vLU;
uniform sampler2DArray tA,tN; uniform sampler2D tLeaf; uniform vec4 uMP[17]; uniform vec3 uMean[17]; uniform vec3 uSun,uSunC,uSkyA; uniform vec4 uHaze;
float gMir=0.; float gShadow=1.; vec3 gN; float gRough=.8, gMetal=0., gCav=1.; vec3 gGlow=vec3(0.); float gLeaf=0.; float gBank=1.; float gCloth=0.;
float hash1(float n){ return fract(sin(n*91.345)*47453.5453); } float hash2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y); }
vec3 haze(vec3 c,vec3 w,float d){ vec3 v=(w-uCam)/max(d,.01); float x=max(0.,d-uHaze.x)/uHaze.y; float f=1.-exp(-x*x*2.2-x*.55); f=mix(f*mix(1.,.55,clamp(v.y*3.,0.,1.)),f,smoothstep(.88,.99,f)); float s=max(dot(v,uSun),0.); vec3 h=uSkyA+uSunC*(pow(s,6.)*.10+pow(s,40.)*.18)*uHaze.z; return mix(c,h,clamp(f,0.,1.)); }
// how far to the nearest edge between irregular plates, for cracks
float plates(vec2 p){ vec2 i=floor(p),f=p-i; float a=9.,b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)); vec2 o=g+vec2(hash2(i+g),hash2(i+g+17.3))*.86+.07-f; float d=dot(o,o); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return (sqrt(b)-sqrt(a)); }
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
  vec3 B=vec3(3.3,2.9,4.6); float y0=id<.5?.05:.6; float fl=floor((q.y-y0)/B.y), cx=floor(q.x/B.x); vec3 o=vec3(q.x-cx*B.x,q.y-y0-fl*B.y,0.); vec3 iv=1./d; vec3 t3=(step(vec3(0.),d)*B-o)*iv; float t=min(t3.z,min(t3.x>0.?t3.x:1e3,t3.y>0.?t3.y:1e3)); vec3 h=o+d*t; float r=hash2(vec2(cx,fl)+id*7.); lit=step(r,uLit);
  vec3 wall=mix(vec3(.62,.58,.50),mix(vec3(.55,.62,.62),vec3(.66,.52,.40),hash1(r*9.)),hash1(r*5.)); vec3 c; float dn=h.z/B.z; if(t==t3.y) c=d.y>0.?vec3(.70)+3.*step(abs(h.x-B.x*.5),.55)*step(abs(h.z-1.9),.09)*lit:vec3(.34,.29,.24); else if(t==t3.z){ c=wall; vec2 k=h.xy/B.xy; c=mix(c,vec3(.25,.17,.11),step(abs(k.x-.25-.5*r),.14)*step(k.y,.70)); c=mix(c,vec3(.32,.36,.42)*(.6+.8*hash1(r*3.)),step(abs(k.x-.80),.14)*step(.35,k.y)*step(k.y,.62)); } else c=wall*.86;
  { float cr=hash1(r*31.+fl); vec3 cp=o+d*(.18/d.z); float cx2=cp.x/B.x; float on=step(cr,.52)*step(abs(cx2-(cr<.26?.16:.84)),.17+.22*fract(cr*37.))*step(0.,cx2)*step(cx2,1.); vec3 cc=mix(vec3(.62,.56,.46),mix(vec3(.40,.50,.60),vec3(.62,.36,.30),step(.5,fract(cr*91.))),step(.4,fract(cr*53.))); c=mix(c,cc*(.72+.28*sin(cp.x*34.)),on); if(on>.5) dn=0.; }
  float fall=mix(1.,.45,dn)*(.55+.45*smoothstep(0.,.5,h.y/B.y)); return c*fall; }
`;
// Ultra: mirrors that look into the last picture, sun shadows that get softer with distance from what throws them, and real lamp light
// how many looks must stand in the shader as fixed numbers: with a variable count this one piece costs four times as much
const SUN = `float NAME(sampler2D m,sampler2DShadow c,vec4 q,float wide,float sz,float bias,float seek){ const int nb=NB,nt=NT; vec3 a=q.xyz/q.w; a.z+=bias; if(a.z>1.||a.x<0.||a.x>1.||a.y<0.||a.y>1.) return 1.; float an=ign(gl_FragCoord.xy)*6.2831853, sn=sin(an), cn=cos(an); mat2 ro=mat2(cn,sn,-sn,cn); float R=seek/wide, n=0.,z=0.;
  for(int i=0;i<nb;i++){ if(i==4&&n<.5) break; float f=float(i); vec2 o=ro*(vec2(cos(f*2.39996),sin(f*2.39996))*sqrt((f+.5)/float(nb))); float d=dot(textureLod(m,a.xy+o*R,0.),vec4(255./256.,255./65536.,255./16777216.,1./16777216.)); if(d<a.z){ n+=1.; z+=d; } }
  float tx=.75/sz; if(n<.5) return (texture(c,vec3(a.xy+vec2(-tx,-tx),a.z))+texture(c,vec3(a.xy+vec2(tx,-tx),a.z))+texture(c,vec3(a.xy+vec2(-tx,tx),a.z))+texture(c,vec3(a.xy+tx,a.z)))*.25; float pen=clamp((a.z-z/n)*319.*.0085/wide,1.1/sz,R); float s=0.; for(int i=0;i<nt;i++){ float f=float(i); vec2 o=ro*(vec2(cos(f*2.39996),sin(f*2.39996))*sqrt((f+.5)/float(nt))); s+=textureLod(c,vec3(a.xy+o*pen,a.z),0.); } return s/float(nt); }`;
const UHEAD = `
#ifdef ULTRA
precision highp sampler2DShadow;
uniform sampler2D tHist; uniform mat4 uPV; uniform float uHistK,uLampK; uniform sampler2DShadow tSh0,tSh1; uniform vec4 uShW; uniform vec4 uLP[8]; uniform vec3 uLC[8]; float gAl=1.;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec4 ssr(vec3 w,vec3 r,float ro){ ivec2 sz=textureSize(tHist,0); vec2 fs=vec2(sz); float j=ign(gl_FragCoord.xy), s=.10+.16*j, st=.22, pv=0.; 
  for(int i=0;i<30;i++){ vec4 c=uPV*vec4(w+r*s,1.); if(c.w<.15) break; vec2 u=c.xy/c.w*.5+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) break; float z=texelFetch(tHist,ivec2(u*fs),0).a, dz=c.w-z;
    if(dz>.02+c.w*.002&&dz<st*1.7+.25){ float a=pv,b=s; for(int k=0;k<5;k++){ float m=(a+b)*.5; vec4 q=uPV*vec4(w+r*m,1.); vec2 e=q.xy/q.w*.5+.5; if(q.w-texelFetch(tHist,ivec2(e*fs),0).a>0.){ b=m; u=e; } else a=m; }
      vec2 ed=smoothstep(vec2(0.),vec2(.10,.05),u)*smoothstep(vec2(0.),vec2(.10,.08),1.-u); return vec4(textureLod(tHist,u,clamp(ro*b*.9,0.,1.)*3.+ro*5.).rgb,ed.x*ed.y); }
    pv=s; s+=st; st*=1.19; } return vec4(0.); }
vec3 sky(vec3 d){ return mix(uSkyA,uSkyA*.62,smoothstep(.0,.8,d.y)); }
// plants and far things: four soft looks, turned per pixel; the search below is for what is near and solid
float sunP(sampler2DShadow c,vec4 q,float sz,float bias,float wd){ vec3 a=q.xyz/q.w; a.z+=bias; if(a.z>1.||a.x<0.||a.x>1.||a.y<0.||a.y>1.) return 1.; float an=ign(gl_FragCoord.xy)*1.5707963; vec2 o=vec2(cos(an),sin(an))*wd/sz, r=vec2(-o.y,o.x); return (textureLod(c,vec3(a.xy+o,a.z),0.)+textureLod(c,vec3(a.xy-o,a.z),0.)+textureLod(c,vec3(a.xy+r,a.z),0.)+textureLod(c,vec3(a.xy-r,a.z),0.))*.25; }
${[['sunN',7,10],['sunF',4,6]].map(([a,b,c])=>SUN.replace('NAME',a).replace('NB',b).replace('NT',c)).join('\n')}
#endif
`;
const SURF = (o) => `
  { vec3 ln=normalize(vLN); gN=normalize(vNormal); int id=int(vMat+.5); vec3 p=vL; float dist=length(vW-uCam);
    ${o.world === false ? '' : `diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.30,.59,.11))),diffuseColor.rgb,.80)*.86;`}
    if(id<17){ vec4 mp=uMP[id]; vec3 al,g; float h; ${o.ground ? `
      #ifdef ULTRA
      if(dist<11.&&ln.y>.95&&id!=15){ // stones and gravel stand up: walk down into the height picture
        vec3 e=(uCam-vW)/dist; float dp=(id==4?.030:id==10?.034:id==6?.012:.020)*(1.-smoothstep(6.,11.,dist)); vec2 st=e.xz/max(e.y,.22)*dp/6., q=p.xz; float ld=log2(max(dist*mp.x*1.1,.001)); float lv=1., a=1., ah=1.; for(int i=0;i<6;i++){ float hh=textureLod(tA,vec3(q*mp.x,float(id)),ld).a; if(hh>=lv){ float k=(hh-lv)/max(hh-lv+(a-ah),.0005); q+=st*k; break; } a=lv; ah=hh; lv-=1./6.; q-=st; } p.xz=q; }
      #endif
      ` : ''}lay(id,p,ln,mp.x,al,g,h); vec3 rel=al/max(uMean[id],vec3(.004));
      ${o.ground ? `{ // big uneven patches, so the picture does not repeat
        vec3 a2,g2; float h2; vec2 r=vec2(.8,.6); vec3 p2=vec3(dot(p.xz,r),p.y,dot(p.xz,vec2(-r.y,r.x)))*.31+7.3; lay(id,p2,ln,mp.x,a2,g2,h2); float m1=texture(tA,vec3(p.xz*.021,10.)).a-.33, m2=texture(tA,vec3(p.zx*.0071+.3,1.)).a-.5;
        if(id==15){ rel=mix(rel,a2/uMean[15],.35); vec3 so,sg; float sh; lay(10,p,ln,uMP[10].x,so,sg,sh); float bare=smoothstep(.10,.26,m1+m2*.9+(h-.27)*-.35); rel*=mix(vec3(1.),vec3(1.22,1.10,.78),clamp(.5+m1*3.2+m2*2.,0.,1.)); diffuseColor.rgb*=mix(rel,vec3(1.),0.); diffuseColor.rgb=mix(diffuseColor.rgb,so*.78,bare*.75); g=mix(g,sg,bare); rel=vec3(1.); }
        else rel*=1.+m1*.42+m2*.30; }` : ''}
      ${o.world === false ? '' : `if(id==1||id==2){ float w=texture(tA,vec3((abs(ln.x)>.5?vW.z:vW.x)*.09,vW.y*.021,10.)).a; float foot=smoothstep(.75,.0,vW.y+w*1.1-.32); rel*=mix(vec3(1.),vec3(.76,.72,.65),foot*.45); rel*=1.-.055*smoothstep(.36,.66,w)*step(abs(ln.y),.5); if(vFx.w>.004&&vFx.x<.01){ float uu=abs(ln.x)>.5?vW.z:vW.x; float s1=texture(tA,vec3(uu*.62,vW.y*.017+.4,10.)).a, s2=texture(tA,vec3(uu*.17+.3,vW.y*.011,10.)).a; float st=vFx.w*(.22+.95*smoothstep(.22,.62,s1)*smoothstep(.10,.55,s2)); rel*=mix(vec3(1.),mix(vec3(.60,.575,.51),vec3(.62,.36,.19),clamp(vFx.z*85.,0.,1.)),clamp(st,0.,.85)); } }`}
      ${o.ground ? `vec3 am=texture2D(uAO,(vW.xz-uAORect.xy)/uAORect.zw).rgb; float dirt=clamp(1.-am.g/max(am.r,.02),0.,1.), path=clamp(1.-am.b/max(am.r,.02),0.,1.); float n1=vnoise(p.xz*.85), n2=vnoise(p.xz*4.3+3.);
        if(id==6&&dot(diffuseColor.rgb,vec3(.333))>.34){ float w=smoothstep(.36,.66,h*.42+n2*.34+n1*.42-.02); diffuseColor.rgb=mix(diffuseColor.rgb*.92,vec3(.135,.13,.122),w*.80); }
        #ifndef LOWQ
        if((id==6||id==13)&&dist<46.){ float cm=smoothstep(.54,.74,vnoise(p.xz*.075+2.)*.75+n1*.25)*(1.-smoothstep(24.,46.,dist)); if(cm>.01){ float e=plates(p.xz*(id==6?.55:.34)+vec2(vnoise(p.xz*1.3),vnoise(p.zx*1.3+5.))*.42+vec2(n2,vnoise(p.zx*4.3))*.10); float fw=max(fwidth(e),.004); float cr=(1.-smoothstep(.004,.010+fw*1.3,e))*min(1.,.014/fw)*smoothstep(.30,.62,n2*.6+n1*.55); rel*=1.-cr*cm*.58; g*=1.-cr*cm*.5; } }
        #endif
        ` : ''}diffuseColor.rgb*=rel; ${o.ground ? `if(dirt>.01&&id!=15){ float k2=smoothstep(.12,.75,dirt*1.15+(n2-.5)*.45+(n1-.5)*.45+(h-.5)*-.3); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.225,.180,.122)*(.62+.6*n2),k2*.74); }
        if(path>.01&&id==15){ vec3 so,sg; float sh; lay(10,p,ln,uMP[10].x*1.3,so,sg,sh); float k3=smoothstep(.18,.62,path+(n2-.5)*.34+(n1-.5)*.30); diffuseColor.rgb=mix(diffuseColor.rgb,so*.92,k3*.88); g=mix(g,sg*.7,k3); }` : ''} gRough=mp.y; gMetal=mp.w; float k=mp.z*1.9*(1.-.88*smoothstep(.3,.65,vFx.z)); g-=ln*dot(g,ln); vec3 nn=normalize(ln-g*k); gN=normalize(vR0*nn.x+vR1*nn.y+vR2*nn.z); gCav=mix(1.,clamp(.55+h*.9,0.,1.),min(1.,mp.z*.7)); 
      if(id==11) gCloth=1.; gRough=mix(gRough,.14,vFx.z);
      ${o.world === false ? '' : `if(uWet>.01&&uIn<.5){ float up=smoothstep(.55,.95,ln.y); ${o.ground ? `float hard=id==15||id==10?.35:1.; vec2 w=vW.xz; float pn=vnoise(w*.17)*.62+vnoise(w*.61+9.)*.38-h*.07; float pud=smoothstep(.535,.60,pn)*step(.9,hard)*up*uWet; diffuseColor.rgb*=mix(1.,.58,uWet*up*mix(.6,1.,hard)); gRough=mix(gRough,.36,uWet*up*hard*.8); 
        if(pud>.01){ vec2 e=vec2(0.); for(int i=0;i<2;i++){ vec2 c=w*(1.5+float(i)*.7)+float(i)*3.7, ci=floor(c); float r=hash2(ci+float(i)*17.); float t=fract(uTime*(.75+.5*r)+r*7.); vec2 o=fract(c)-.5-(vec2(hash2(ci+3.1),hash2(ci+5.7))-.5)*.5; float l=length(o); float x=l-t*.46; e+=o/max(l,.01)*sin(x*46.)*exp(-x*x*380.)*(1.-t)*.30; } vec3 pu=normalize((viewMatrix*vec4(e.x,1.,e.y,0.)).xyz); gN=normalize(mix(gN,pu,pud)); gRough=mix(gRough,.045,pud); diffuseColor.rgb*=mix(1.,.62,pud); gCav=mix(gCav,1.,pud*.6); } gMir=max(pud,.30*uWet*up*step(.9,hard));` : `diffuseColor.rgb*=mix(1.,.74,uWet*up); gRough=mix(gRough,.30,uWet*up*.7);`} }`} if(id==0&&vFx.z>.3) gMetal=0.; }
    else if(id==20){ vec3 v=normalize(vW-uCam); float lit; vec3 wn=normalize(vWN); vec3 tint=diffuseColor.rgb; float ro=floor(vFx.w*255.+.5); vec3 rc=vec3(.05); lit=0.; 
      #ifndef NOROOM
      if(uIn<.5) rc=room(vW,wn,v,ro,lit); 
      #endif
      float nv=abs(dot(v,wn)); float on=step(hash1(ro),uLit); if(ro<1.) on=1.; gGlow=rc*vec3(1.,.80,.54)*uNight*on*mix(.35,1.,lit)*(.45+1.5*hash1(ro*3.7+1.)); gGlow*=mix(vec3(1.),vec3(.86,1.02,1.28),step(.72,hash1(ro*5.1+2.))); diffuseColor.rgb=mix(rc*.20,tint*.42,.55)*(1.-uNight*.5); gRough=.05; gMetal=.62; vec3 w=vec3(sin(vW.y*1.3+vW.x*.7+vW.z*.9),sin(vW.x*1.1+vW.z*1.7),0.)*.004+(vec3(hash2(floor(vW.xy*.42)+floor(vW.z*.3)),hash2(floor(vW.zy*.42)+3.),0.)-.5)*.010; gN=normalize(gN+w); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.50,.56)*(.5+tint),.55); }
    else if(id==21){ gRough=.80; gLeaf=1.; }
    else if(id==22){ gRough=.62; gMetal=0.; }
  }`;
const MIRROR = `
#if defined(ULTRA) && defined(RE_IndirectSpecular)
 if(uHistK>.5&&material.roughness<.40&&gLeaf<.5&&gMir<.02){ vec3 wn=inverseTransformDirection(normal,viewMatrix), e=normalize(vW-uCam); vec4 h=ssr(vW+wn*.025,reflect(e,wn),material.roughness); radiance=mix(radiance,h.rgb,h.a*smoothstep(.40,.24,material.roughness)); }
#endif
`;
const LIGHTS = () => { const c = THREE.ShaderChunk.lights_fragment_begin, i = c.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), j = c.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); return c.slice(0, i) + `
#if NUM_DIR_LIGHTS > 0
  { DirectionalLight dl=directionalLights[0]; getDirectionalLightInfo(dl,directLight); float sh=1.;
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 1
    if(receiveShadow){ vec3 a=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w; vec2 e=abs(a.xy-.5)*2.; float w=1.-smoothstep(.80,.97,max(e.x,e.y)); if(a.z>1.) w=0.; float s0=1.,s1=1.;
     #ifdef ULTRA
      vec3 gN_=geometryNormal; if(gLeaf<.5&&dot(gN_,directLight.direction)<=0.) s0=s1=0.; 
     #ifdef PLANT
      else { if(w>0.) s0=sunP(tSh0,vDirectionalShadowCoord[0],uShW.z,directionalLightShadows[0].shadowBias,1.6); if(w<1.) s1=sunP(tSh1,vDirectionalShadowCoord[1],uShW.w,directionalLightShadows[1].shadowBias,1.2); }
     #else
      else if(length(vW-uCam)>34.){ s0=1.; w=0.; s1=sunP(tSh1,vDirectionalShadowCoord[1],uShW.w,directionalLightShadows[1].shadowBias,1.3); }
      else { if(w>0.) s0=sunN(directionalShadowMap[0],tSh0,vDirectionalShadowCoord[0],uShW.x,uShW.z,directionalLightShadows[0].shadowBias,.15);
      if(w<1.) s1=sunF(directionalShadowMap[1],tSh1,vDirectionalShadowCoord[1],uShW.y,uShW.w,directionalLightShadows[1].shadowBias,.34); }
     #endif
     #else
      if(w>0.) s0=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,1.,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
      if(w<1.){ s1=getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,1.,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]); }
     #endif
      sh=mix(s1,s0,w); }
   #elif defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if(receiveShadow) sh=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,1.,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
   #endif
   if(uCloud>.01&&uIn<.5){ vec2 cq=vW.xz*.0105+uTime*vec2(.030,.012); float cl=vnoise(cq)*.62+vnoise(cq*2.7+4.)*.27+vnoise(cq*6.1)*.11; sh*=1.-uCloud*smoothstep(.52,.70,cl); }
   gShadow=sh; directLight.color*=sh; RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
   if(gCloth>.5&&uIn<.5){ float dn=saturate(-vWN.y*1.5); reflectedLight.indirectDiffuse+=dl.color*diffuseColor.rgb*dn*max(0.,uSun.y+.12)*.16; }
   if(gLeaf>.5){ float th=pow(saturate(dot(-geometryViewDir,directLight.direction)),2.5)*.7+.55*saturate(.55-dot(geometryNormal,directLight.direction)); reflectedLight.directDiffuse+=directLight.color*sh*diffuseColor.rgb*vec3(1.2,1.3,.42)*th*.36; reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.55,.60,.30)*.17*uSunC*max(0.,uSun.y+.25)*(1.-uNight); } }
#endif
#ifdef ULTRA
  if(uLampK>.01){ for(int i=0;i<8;i++){ vec3 L=uLP[i].xyz-vW; float d2=dot(L,L); if(uLP[i].w<=0.||d2>420.) continue; float d=sqrt(d2); L/=d; float dn=smoothstep(-.05,.55,L.y); directLight.direction=normalize((viewMatrix*vec4(L,0.)).xyz); directLight.color=uLC[i]*uLP[i].w*uLampK*dn*3.4*(1.-smoothstep(9.,20.,d))/(1.+d2*.075); directLight.visible=true; RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); } }
#endif
` + c.slice(j); };

// opts: ground (soft baked shade), see (fades when it hides the hero), noFx (mesh has no fx attribute), world:false (keeps its own colours: people, DB), plant (leaf cards)
const ALL = [];
// switch every material between the usual and the Ultra shaders
export function setUltra(on) { if (Q.low || Q.ultra === on) return; Q.ultra = on; for (let i = ALL.length; i--;) { const m = ALL[i].deref(); if (!m) { ALL.splice(i, 1); continue; } if (on) m.defines.ULTRA = ''; else delete m.defines.ULTRA; if (m.defines.PLANT !== undefined) m.alphaToCoverage = on; m.needsUpdate = true; } }
export function patch(mat, opts = {}) {
  mat.defines = { ...(mat.defines || {}), ...(Q.low ? { LOWQ: '' } : {}), ...(Q.ultra ? { ULTRA: '' } : {}) }; if (opts.plant) { mat.defines.PLANT = ''; mat.alphaToCoverage = Q.ultra; } if (!Q.low) ALL.push(new WeakRef(mat));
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
    f = f.replace('#include <common>', '#include <common>\n' + FHEAD + UHEAD).replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + MIRROR).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n if(gLeaf>.5){ material.specularColor=vec3(.014); material.specularF90=.25; }').replace('#include <lights_fragment_begin>', LIGHTS());
    f = f.replace('#include <color_fragment>', `${plain ? '#include <color_fragment>' : `${opts.plant ? `diffuseColor.rgb*=vColor.rgb; if(vMat>20.5&&vMat<21.5){ vec4 t=texture2D(tLeaf,vLU); float ts=float(textureSize(tLeaf,0).x); vec2 dx=dFdx(vLU)*ts,dy=dFdy(vLU)*ts; float mip=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))); float al=t.a*(1.+mip*.28); al=(al-.42)/max(fwidth(al),.0001)+.5;
#ifdef ULTRA
 if(al<.03) discard; gAl=min(1.,al);
#else
 if(al<.5) discard;
#endif
 if(vFx.z>.5) diffuseColor.rgb=mix(vec3(1.),diffuseColor.rgb,smoothstep(.10,.35,min(t.r,min(t.g,t.b)))); diffuseColor.rgb*=t.rgb; }` : opts.sign ? '#include <color_fragment>' : 'diffuseColor.rgb*=vColor.rgb;'}`}
      ${opts.see === false ? '' : `{ // things between the camera and the hero turn see-through
        vec3 d=uHero-uCam; float L=length(d); vec3 dn=d/max(L,.001); float t=dot(vW-uCam,dn);
        float r=length(vW-uCam-dn*t); float near=1.-smoothstep(.28,.5,length(vW-uCam)), R=min(1.5,.25+.13*L);
        float k=max(near, step(.3,t)*(1.-smoothstep(L-1.8,L-1.0,t))*(1.-smoothstep(R,R*1.24,r)) );
        float cut=clamp(uSee-1.,0.,1.); k=max(k,cut*step(t,L-.55)*step(.2,vW.y));
        k*=step(.1,vW.y); if(uSee>.5 && k*1.06>fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard; }`}
      ${plain ? '' : SURF(opts)}
      ${opts.ground ? `{ vec2 q=(vW.xz-uAORect.xy)/uAORect.zw; float ao=texture2D(uAO,q).r;  gCav*=mix(1.,mix(.34,1.,ao),uAOk); }` : `{ float g=smoothstep(-.15,1.1,vW.y); gCav*=mix(.62,1.,g); }`}`);
    if (!plain) f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=gN; vec3 nonPerturbedNormal=normal;');
    f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { ${plain ? '' : `if(vMat<19.5||vMat>20.5){ float on=step(hash1(floor(vFx.w*255.+.5)),uLit); if(vFx.w<.002) on=1.; totalEmissiveRadiance+=diffuseColor.rgb*vFx.x*4.6*max(uNight,uIn*.0)*on; } else totalEmissiveRadiance+=gGlow;`}
        if(uAOk>.5&&uNight>.02){ vec3 lp=texture2D(uLamp,(vW.xz-uAORect.xy)/uAORect.zw).rgb; float up=clamp(vWN.y,-.4,1.)*.35+.65; totalEmissiveRadiance+=diffuseColor.rgb*lp*LAMPS*vec3(.86,.56,.28)*(.25+.75*lp.r)*uNight*up*gCav*mix(1.,.10,smoothstep(1.2,8.,vW.y));
          vec3 hd=vW-uHero; totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.86,.7)*uGlow*max(0.,uNight-.35)*exp(-dot(hd,hd)*.05)*up*.7;
          if(uCar.w+uCarB.x+uCarB.y>.01){ vec2 cv=vW.xz-uCar.xy, cd=vec2(sin(uCar.z),cos(uCar.z)); float cf=dot(cv,cd)-2.5, cl=cv.x*cd.y-cv.y*cd.x, ch=max(0.,vW.y-.65-max(0.,cf)*.05), cg=.3+.7*clamp(max(vWN.y,-dot(vWN.xz,cd)),0.,1.); if(cf>0.&&cf<48.){ float cw=.75+cf*.27; totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.93,.80)*uCar.w*uNight*cg*smoothstep(0.,2.4,cf)*exp(-cf*.062)*(exp(-pow((cl-.75)/cw,2.))+exp(-pow((cl+.75)/cw,2.)))*exp(-ch*ch*1.6)*1.15; } else if(cf<-5.&&cf>-14.){ float cb=-cf-5.; totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.95,.07,.04)*uCarB.x+vec3(.8,.8,.75)*uCarB.y)*uNight*cg*exp(-cb*.5)*exp(-pow(cl/(1.1+cb*.4),2.))*.8; } } } }`);
    f = 'uniform vec4 uMz;\n' + f.replace('#include <aomap_fragment>', '{ if(uMz.w>.001){ vec3 mz=uMz.xyz-vW; float md=dot(mz,mz); if(md<180.) totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.70,.38)*uMz.w*(.12+.88*max(0.,dot(normal,(viewMatrix*vec4(mz/sqrt(md+.0001),0.)).xyz)))*(1.-md/180.)*4.6/(1.+md*.62); } }\n#include <aomap_fragment>'); // the flash of a gun (guns.js) lights up what is near
    f = f.replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=gCav; reflectedLight.indirectSpecular*=mix(1.,gCav,.8)*mix(1.,.35+.65*gShadow,step(gMetal,.3)); reflectedLight.directDiffuse*=mix(1.,gCav,.35);`);
    f = f.replace('#include <opaque_fragment>', `
      ${opts.world === false || plain ? `{ float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); outgoingLight+=uRim*fr*uRimK*(diffuseColor.rgb*.75+.06)*(.35+.65*gShadow); }` : ''}
      ${opts.ground ? `#ifdef ULTRA
      if(gMir>.02&&uHistK>.5&&uIn<.5){ vec3 e=normalize(vW-uCam), wn=inverseTransformDirection(normal,viewMatrix); wn=normalize(mix(vec3(0.,1.,0.),wn,mix(.05,1.,smoothstep(.35,.9,gMir)))); vec3 rd=reflect(e,wn); float mr=mix(.28,.02,smoothstep(.35,.9,gMir)); vec4 h=ssr(vW+vec3(0.,.02,0.),rd,mr); h.rgb=mix(sky(rd),h.rgb,h.a); float fr=.10+.90*pow(1.-clamp(-e.y,0.,1.),2.6); outgoingLight=mix(outgoingLight,h.rgb,clamp(gMir*fr*1.15,0.,.92)*uWet); }
      #endif` : ''}
      #include <opaque_fragment>`).replace('#include <fog_fragment>', 'gl_FragColor.rgb=haze(gl_FragColor.rgb,vW,length(vW-uCam));' + (opts.ground ? '\n#ifndef ULTRA\n if(uWet>.01) gl_FragColor.a=1.-gMir;\n#endif\n' : opts.plant ? '\n#ifdef ULTRA\n gl_FragColor.a=gAl;\n#endif\n' : ''));
    if (opts.extra) [v, f] = opts.extra(v, f, s);
    s.vertexShader = v; s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'real' + JSON.stringify({ g: !!opts.ground, s: opts.see, n: !!opts.noFx, w: opts.world, p: !!opts.plant, k: opts.key || '', q: Q.low, u: Q.ultra });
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
