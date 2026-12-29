// The extra passes of the Ultra setting: a copy of the last picture with its depth (mirrors look into it), finer contact shade, and light in the air.
import * as THREE from 'three';
import { U } from './clay.js'; import { HEADS } from '../world/lamplight.js';
const IGN = 'float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }';
// half-size copy: colour in rgb, distance from the camera in a
const COPY = `varying vec2 v; uniform sampler2D t,d; uniform vec2 px; uniform float n,f; void main(){ vec3 c=texture2D(t,v).rgb; if(!(c.r+c.g+c.b<1e5)) c=vec3(0.); float q=texture2D(d,v+px*.5).r*2.-1.; gl_FragColor=vec4(min(c,vec3(24.)),2.*n*f/(f+n-q*(f-n))); }`;
// contact shade: for six directions, how high the surroundings rise over the surface, near and wide
const AO = `varying vec2 v; uniform sampler2D h; uniform vec2 px; uniform float fy,asp; ${IGN}
  float z(vec2 u){ return textureLod(h,u,0.).a; } vec3 P(vec2 u){ float w=z(u); return vec3((u*2.-1.)*vec2(asp,1.)*fy*w,w); }
  void main(){ vec3 p=P(v); if(p.z>130.){ gl_FragColor=vec4(1.,p.z,0.,1.); return; } vec3 l=p-P(v-vec2(px.x,0.)),r=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(0.,px.y)),t=P(v+vec2(0.,px.y))-p; vec3 N=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t)); if(N.z>0.) N=-N;
    vec2 g=mod(floor(gl_FragCoord.xy),4.); float a=(g.x*4.+g.y)/16.; float j=fract(a*7.+.37*g.x); float R=1.25, rr=min(R/(p.z*fy*2.),.28), s=0.; p*=.998;
    for(int i=0;i<5;i++){ float th=(float(i)+a)*1.2566371; vec2 o=vec2(cos(th)/asp,sin(th)); float m=.10, w=0.; for(int k=0;k<4;k++){ float e=(float(k)+j*.9+.12)/4.; e*=e; vec3 q=P(v+o*max(rr*e,px.y*(float(k)+1.)))-p; float L=length(q); float c=dot(q,N)/(L+.001)*(1.-smoothstep(R*.35,R,L)); if(c>m){ w+=(c-m)*(.55+.45*(1.-L/R)); m=c; } } s+=w; }
    gl_FragColor=vec4(clamp(1.-s/5.*1.38,0.,1.),p.z,0.,1.); }`;
const BLUR = `varying vec2 v; uniform sampler2D t; uniform vec2 dir; uniform float k; void main(){ vec4 c=texture2D(t,v), a=c; float w=1.; for(int i=1;i<=3;i++) for(int s=-1;s<=1;s+=2){ vec4 q=texture2D(t,v+dir*float(i*s)); float g=exp(-float(i*i)*.10)/(1.+abs(q[DZ]-c[DZ])*k/(.4+c[DZ]*.06)); a+=q*g; w+=g; } a/=w; a[DZ]=c[DZ]; gl_FragColor=a; }`;
// light in the air: walk along the look, ask the wide shadow map whether the sun gets there; lamps are added by formula
const AIR = `varying vec2 v; uniform sampler2D h,sm; uniform mat4 cw,smm; uniform float fy,asp,dens,fall,sunK,lampK,uTime,on; uniform vec3 sunC,sd; uniform vec4 lp[8]; uniform vec3 lc[8]; ${IGN}
  float up(vec4 c){ return dot(c,vec4(255./256.,255./65536.,255./16777216.,1./16777216.)); }
  void main(){ float z=texture2D(h,v).a; vec3 e=vec3((v*2.-1.)*vec2(asp,1.)*fy,-1.); float el=length(e); vec3 d=mat3(cw)*(e/el), o=cw[3].xyz; float T=min(z*el,96.); vec3 I=vec3(0.); float tr=1.;
    if(on>.5&&sunK>0.){ float j=ign(gl_FragCoord.xy); float cs=dot(d,sd); float ph=.10+.9*(1.-.58)/pow(1.+.58*.58-2.*.58*cs,1.5)*.30; float s0=0.,vis=0.; const int N=20; for(int i=0;i<N;i++){ float u=(float(i)+j)/float(N); float s=T*u*u, ds=T*2.*u/float(N); vec3 p=o+d*s; float q=dens*exp(-max(p.y,0.)*fall)*smoothstep(1.,16.,s); vec4 c=smm*vec4(p,1.); float lit=1.; if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.) lit=step(c.z-.0008,up(texture2D(sm,c.xy))); I+=lit*q*ds*tr; tr*=exp(-q*ds); } I*=sunC*sunK*ph; }
    if(lampK>0.) for(int i=0;i<8;i++){ if(lp[i].w<=0.) continue; vec3 q=o-lp[i].xyz; float b=dot(d,q), c=dot(q,q); float s=1./sqrt(max(c-b*b,.02)); float g=s*(atan((min(z*el,140.)+b)*s)-atan(b*s)); vec3 m=q+d*clamp(-b,0.,z*el); float dn=-m.y/max(length(m),.05); float cone=smoothstep(-.10,.62,dn+.16*smoothstep(.6,.0,length(m))); I+=lc[i]*lp[i].w*g*(.10+.90*cone)*lampK*exp(-max(0.,length(m)-1.)*.16); }
    gl_FragColor=vec4(I,z); }`;
// the eight lamps nearest to where we look; each one fades in and out by distance, so none ever pops
// corners of the same lamp head count as one light
let L = null; const heads = () => { const o = []; for (const h of HEADS) { const e = o.find(q => Math.abs(q[0] / q[7] - h[0]) < 1.1 && Math.abs(q[1] / q[7] - h[1]) < 1.1 && Math.abs(q[2] / q[7] - h[2]) < 1); if (e) { for (let i = 0; i < 7; i++) e[i] += h[i]; e[7]++; } else o.push([...h.slice(0, 7), 1]); } return o.map(q => q.slice(0, 7).map(v => v / q[7])); };
const near = [], dist = new Float32Array(9);
export function lamps(cam, k) {
  U.uLampK.value = k; if (k <= 0) return; const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, x = cam.position.x - e[8] / l * 9, z = cam.position.z - e[10] / l * 9; dist.fill(46); near.length = 0; for (let i = 0; i < 9; i++) near.push(null);
  L ||= heads(); for (const h of L) { const d = Math.hypot(h[0] - x, h[1] - z); if (d >= dist[8]) continue; let i = 8; while (i > 0 && dist[i - 1] > d) { dist[i] = dist[i - 1]; near[i] = near[i - 1]; i--; } dist[i] = d; near[i] = h; }
  const D = dist[8]; for (let i = 0; i < 8; i++) { const h = near[i], v = U.uLP.value[i], c = U.uLC.value[i]; if (!h) { v.w = 0; continue; } const f = Math.min(1, Math.max(0, (1 - dist[i] / D) * 4)); v.set(h[0], h[2], h[1], Math.min(1, h[3]) * f * f * (3 - 2 * f)); c.set(h[4], h[5] * .82, h[6] * .58); }
}
export class Ultra {
  constructor(P, pass, rt) {
    this.P = P; this.rt = rt; const T = () => ({ value: null }), V = () => ({ value: new THREE.Vector2() }), N = (v = 1) => ({ value: v });
    this.copy = pass(COPY, { t: T(), d: T(), px: P.px, n: N(), f: N() }); this.ao = pass(AO, { h: T(), px: V(), fy: N(), asp: N() }); this.blA = pass(BLUR.replaceAll('DZ', '1'), { t: T(), dir: V(), k: N(5) }); this.blV = pass(BLUR.replaceAll('DZ', '3'), { t: T(), dir: V(), k: N(2) });
    this.air = pass(AIR, { h: T(), sm: T(), cw: { value: new THREE.Matrix4() }, smm: { value: new THREE.Matrix4() }, fy: N(), asp: N(), dens: N(0), fall: N(.12), sunK: N(0), lampK: N(0), on: N(0), uTime: U.uTime, sunC: U.uSunC, sd: U.uSun, lp: U.uLP, lc: U.uLC });
  }
  size(W, H) { const a = W >> 1, b = H >> 1, near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; this.hist = this.rt(a, b, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.a0 = this.rt(a, b, near); this.a1 = this.rt(a, b, near); const c = Math.round(W / 3), d = Math.round(H / 3); this.v0 = this.rt(c, d); this.v1 = this.rt(c, d); U.uHistK.value = 0; return [this.hist, this.a0, this.a1, this.v0, this.v1]; }
  // before the picture: what mirrors look into
  before() { U.tHist.value = this.hist.texture; }
  after(cam, F) {
    const P = this.P, m = P.main, fy = Math.tan(cam.fov * Math.PI / 360), c = this.copy.uniforms, w = this.hist.width, h = this.hist.height; c.t.value = m.texture; c.d.value = m.depthTexture; c.n.value = cam.near; c.f.value = cam.far; P.go(this.copy, this.hist); U.uPV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uHistK.value = 1;
    const A = this.ao.uniforms; A.h.value = this.hist.texture; A.px.value.set(1 / w, 1 / h); A.fy.value = fy; A.asp.value = cam.aspect; P.go(this.ao, this.a0); const B = this.blA.uniforms; B.t.value = this.a0.texture; B.dir.value.set(1 / w, 0); P.go(this.blA, this.a1); B.t.value = this.a1.texture; B.dir.value.set(0, 1 / h); P.go(this.blA, this.a0); F.ao.value = this.a0.texture;
    const s = P.airs, V = this.air.uniforms; F.airK.value = s && (V.sunK.value > 0 || V.lampK.value > 0) ? 1 : 0; if (!F.airK.value) return; V.h.value = this.hist.texture; V.cw.value.copy(cam.matrixWorld); V.fy.value = fy; V.asp.value = cam.aspect; const sm = s.far.shadow; V.on.value = sm.map ? 1 : 0; if (sm.map) { V.sm.value = sm.map.texture; V.smm.value.copy(sm.matrix); }
    P.go(this.air, this.v0); const C = this.blV.uniforms; C.t.value = this.v0.texture; C.dir.value.set(1 / this.v0.width, 0); P.go(this.blV, this.v1); C.t.value = this.v1.texture; C.dir.value.set(0, 1 / this.v0.height); P.go(this.blV, this.v0); F.air.value = this.v0.texture;
  }
}
