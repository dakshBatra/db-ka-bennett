// Made-up toy students. One shape per hairstyle, drawn many times; the graphics chip swings their arms and legs.
import * as THREE from 'three';
import { Builder, rng, shade } from '../engine/builder.js';
import { patch, M } from '../engine/clay.js';
import { SEATS, SPOTS } from '../world/registry.js';
import { PLACES, blocked } from '../world/layout.js';
const PART = { body: 0, legL: 40, legR: 80, armL: 120, armR: 160, head: 200 }, SLOT = { none: 0, top: 50, leg: 100, skin: 150, hair: 200, acc: 250 };
const fx = (p, s, g = 0) => [0, PART[p], g, SLOT[s]];
function shape(style) {
  const b = new Builder(0), W = '#ffffff';
  for (const [s, L] of [[1, 'legL'], [-1, 'legR']]) b.rbox(s * .13, .1, 0, .2, .56, .21, W, { r: .08, n: 2, fx: fx(L, 'leg') }).rbox(s * .13, 0, .05, .2, .14, .32, W, { r: .06, n: 2, fx: fx(L, 'none') });
  b.rbox(0, .56, 0, .58, .62, .4, W, { r: .17, n: 3, fx: fx('body', 'top') }); for (const [s, L] of [[1, 'armL'], [-1, 'armR']]) b.tube([[s * .27, 1.06, 0], [s * .36, .88, .02], [s * .38, .66, .06]], () => .085, W, { n: 7, fx: fx(L, 'top') }).sph(s * .38, .6, .07, .095, .095, .095, W, { n: 8, fx: fx(L, 'skin') });
  const Y = 1.58, h = (c, s) => ({ n: c, fx: fx('head', s) }); b.sph(0, Y, 0, .45, .43, .42, W, h(14, 'skin')); for (const s of [-1, 1]) b.sph(s * .15, Y - .02, .385, .054, .074, .03, '#2a2024', { n: 8, fx: fx('head', 'none', 200) }).sph(s * .165, Y + .005, .413, .018, .022, .012, W, h(5, 'none')).sph(s * .27, Y - .13, .33, .072, .046, .03, '#f08f80', h(7, 'none')).sph(s * .44, Y - .02, 0, .07, .09, .06, W, h(7, 'skin')); b.tube([[-.075, Y - .145, .395], [0, Y - .18, .41], [.075, Y - .145, .395]], .014, '#7c3f34', { n: 4, fx: fx('head', 'none') });
  if (style !== 'turban') b.sph(0, Y + .1, -.05, .478, .41, .455, W, { n: 14, cut: -.05, rx: -.28, fx: fx('head', 'hair') });
  if (style === 'long') b.rbox(0, Y - .56, -.25, .76, .72, .32, W, { r: .15, n: 3, fx: fx('head', 'hair') }); if (style === 'bun') b.sph(0, Y + .52, -.14, .18, .17, .18, W, { n: 9, fx: fx('head', 'hair') }); if (style === 'pony') b.sph(0, Y + .1, -.5, .15, .15, .15, W, { n: 8, fx: fx('head', 'hair') }).sph(0, Y - .16, -.58, .12, .28, .12, W, { n: 9, fx: fx('head', 'hair') });
  if (style === 'curly') for (let i = 0; i < 13; i++) { const a = i * 2.4, e = .25 + (i % 4) * .33; b.sph(Math.cos(a) * Math.cos(e) * .4, Y + .12 + Math.sin(e) * .36, Math.sin(a) * Math.cos(e) * .38 - .07, .16, .15, .16, W, { n: 7, fx: fx('head', 'hair') }); }
  if (style === 'cap') b.sph(0, Y + .12, -.02, .495, .39, .475, W, { n: 14, cut: 0, fx: fx('head', 'acc') }).rbox(0, Y + .1, .43, .5, .06, .3, W, { r: .03, n: 2, fx: fx('head', 'acc') }); if (style === 'turban') b.sph(0, Y + .22, -.03, .51, .36, .48, W, { n: 14, fx: fx('head', 'acc') }).sph(0, Y + .28, .34, .17, .19, .13, W, { n: 9, fx: fx('head', 'acc') }).sph(0, Y - .18, .1, .4, .24, .34, '#2f221e', { n: 11, cut: -1, fx: fx('head', 'none') });
  if (style === 'short' || style === 'long') b.rbox(0, .62, -.27, .44, .5, .22, W, { r: .09, n: 2, fx: fx('body', 'acc') }); if (style === 'specs' || style === 'bun') for (const s of [-1, 1]) b.torus(s * .15, Y - .02, .425, .1, .016, '#3a3340', { rx: Math.PI / 2, m: 14, n: 5, fx: fx('head', 'none') });
  return [...b.S.values()][0].geometry();
}
export const STYLES = ['short', 'long', 'bun', 'pony', 'curly', 'cap', 'turban', 'specs'];
function npcMat() {
  return patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, envMapIntensity: .55 }), { see: false, key: 'npc', extra: (v, f) => {
    v = v.replace('attribute vec4 fx;', 'attribute vec4 fx; attribute vec4 an; attribute vec3 cT,cL,cS,cH,cA;').replace('vFx=fx;', `vFx=vec4(0.,0.,fx.z,0.); { float P=floor(fx.y*255./40.+.5), ph=an.x, m=an.y, sit=an.z, wv=an.w; 
      #define RX(p,a,o) { vec3 q=p-o; float c_=cos(a),s_=sin(a); p=o+vec3(q.x,c_*q.y-s_*q.z,s_*q.y+c_*q.z); vec3 n_=objectNormal; vec3 r_=vec3(n_.x,c_*n_.y-s_*n_.z,s_*n_.y+c_*n_.z); vNR=r_; }
      vec3 vNR=objectNormal; float s=sin(ph);
      if(P==1.) RX(transformed,(-s*.75*m-1.5*sit),vec3(0.,.62,0.)) else if(P==2.) RX(transformed,(s*.75*m-1.5*sit),vec3(0.,.62,0.)) else if(P==3.) RX(transformed,(s*.7*m-.7*sit),vec3(0.,1.05,0.)) else if(P==4.){ float a=-s*.7*m-.7*sit; a=mix(a,-2.75+sin(uTime*13.)*.25,wv); RX(transformed,a,vec3(0.,1.05,0.)) } else if(P==5.){ RX(transformed,(.05*sin(ph*2.)*m+.03*sin(uTime*1.7+ph)),vec3(0.,1.2,0.)) float t=.05*sin(ph)*m+wv*.1; transformed.xy=vec2(transformed.x*cos(t)-(transformed.y-1.2)*sin(t),1.2+transformed.x*sin(t)+(transformed.y-1.2)*cos(t)); }
      transformed.y+=abs(cos(ph))*.07*m+.012*sin(uTime*2.+ph)*(1.-m); }
      `).replace('if(fx.y>0.001){', 'if(false){').replace('vColor.rgb*=pow(color.rgb,vec3(2.2));', 'vColor.rgb*=pow(color.rgb,vec3(2.2)); { float S=floor(fx.w*255./50.+.5); vColor.rgb*=S==1.?cT:S==2.?cL:S==3.?cS:S==4.?cH:S==5.?cA:vec3(1.); }');
    return [v, f]; } });
}
const TOPS = ['#ff7a5c', '#ffd15c', '#4fc2b0', '#ef7d9b', '#7ab4ff', '#8a63d2', '#ffffff', '#5fb06a', '#f0a04a', '#35507f', '#fff0d0', '#e2483d'], LEGS = ['#4b5a86', '#33384e', '#7f97c4', '#c9a77a', '#6a5a72', '#ffffff'], SKIN = ['#e8b78f', '#d79a6c', '#c08457', '#a9714a', '#f0c7a3', '#8d5b3c'], HAIR = ['#2a1d1a', '#33241f', '#1f1a1c', '#4a2f24', '#5a3626'];
export const LINES = ['Bhai, chai?', 'Food trucks chalein?', 'Notes bhej dena yaar', 'Arre DB! Reel banegi?', 'Aaj mausam mast hai', 'Do minute mein aaya', 'Momo date?', 'Playlist share kar', 'Bas ek bite dena', 'Kal pakka jaldi uthunga', 'Zero Point pe milte hain', 'Charger hai kya?', 'Yaar bhook lagi hai', 'Gang kidhar hai?', 'Ek photo le le meri', 'Diet kal se', 'Football khelega?', 'Kulfi khayi kya?', 'Meme bheja hai, dekh', 'Weekend ka plan?', 'Kohra dekha subah?', 'Maggi with extra cheese', 'Star dikha kya kahin?', 'Woh kite kiski hai?'];
export class Crowd {
  constructor(scene, n = 46) {
    const R = rng(99); this.R = R; this.L = []; this.mat = npcMat(); const by = new Map(STYLES.map(s => [s, []])); const c = (h) => new THREE.Color(h);
    const seats = SEATS.filter(s => !s.used && !s.in && !(Math.abs(s.x + 27) < 12 && s.z > 94 && s.z < 108)), inner = SEATS.filter(s => s.in); for (let i = 0; i < n; i++) { const st = STYLES[(i * 5 + (i >> 3)) % STYLES.length], sitting = i < 25; const q = { style: st, x: 0, z: 0, y: 0, ry: 0, ph: R() * 6, m: 0, sit: 0, wv: 0, sp: 0, path: null, wait: R.r(0, 6), cT: c(R.pick(TOPS)), cL: c(R.pick(LEGS)), cS: c(R.pick(SKIN)), cH: c(R.pick(HAIR)), cA: c(R.pick(TOPS)), say: 0, v: R.r(1.9, 2.9), s: R.r(.98, 1.1) }; if (sitting) { const L = i < 9 ? inner : seats, s = L.splice(R.i(L.length), 1)[0]; s.used = q; q.in = !!s.in; q.seat = s; q.x = s.x; q.z = s.z; q.ry = s.ry; q.sit = 1; q.y = s.h - .44 + .0; } else { const p = R.pick(PLACES); q.x = p.x + R.r(-3, 3); q.z = p.z + R.r(-3, 3); if (blocked(q.x, q.z, .5)) { q.x = p.x; q.z = p.z; } } by.get(st).push(q); this.L.push(q); }
    this.sets = []; for (const [st, a] of by) { if (!a.length) continue; const g = shape(st), m = new THREE.InstancedMesh(g, this.mat, a.length); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; const at = (n, k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(a.length * k), k); g.setAttribute(n, b); return b; }; const an = at('an', 4); an.setUsage(THREE.DynamicDrawUsage); for (const n of ['cT', 'cL', 'cS', 'cH', 'cA']) { const b = at(n, 3); a.forEach((q, i) => b.setXYZ(i, q[n].r, q[n].g, q[n].b)); } scene.add(m); this.sets.push({ m, a, an }); }
  }
  update(dt, t, G) {
    const P = G.p; let asked = false;
    for (const q of this.L) { const dx = P.x - q.x, dz = P.z - q.z, d = Math.hypot(dx, dz); q.far = d;
      if (q.dance) { q.m = 0; q.ry += Math.sin(t * 6) * dt; q.y = Math.abs(Math.sin(t * 5.97 + q.ph)) * .16; q.wv = Math.sin(t * 2.98 + q.ph) > 0 ? 1 : 0; continue; }
      let see = d < 5.2 && G.live && !G.lock; if (see && !q.met) { q.met = 14 + this.R() * 10; q.hi = 1.9; if (this.R.chance(.62)) G.say(q, this.R.pick(LINES)); } if (q.met > 0) { q.met -= dt; if (q.met <= 0) q.met = 0; } q.hi = Math.max(0, (q.hi || 0) - dt); q.wv += ((q.hi > 0 ? 1 : 0) - q.wv) * Math.min(1, dt * 7);
      if (q.sit) continue;
      if (q.path) { const w = q.path[0], ax = w[0] - q.x, az = w[1] - q.z, L = Math.hypot(ax, az); if (L < .5) { q.path.shift(); if (!q.path.length) { q.path = null; q.wait = 3 + this.R() * 9; } } else { let sp = q.hi > .2 && d < 4 ? 0 : q.v; q.sp += (sp - q.sp) * Math.min(1, dt * 6); let vx = ax / L, vz = az / L; if (d < 1.5 && d > .01) { vx -= dx / d * .9; vz -= dz / d * .9; } q.x += vx * q.sp * dt; q.z += vz * q.sp * dt; const ty = Math.atan2(vx, vz); turn(q, q.hi > .2 && d < 5 ? Math.atan2(dx, dz) : ty, dt * 7); } } else { q.sp += (0 - q.sp) * Math.min(1, dt * 6); q.wait -= dt; if (q.hi > 0 || d < 3) turn(q, Math.atan2(dx, dz), dt * 5); if (q.wait < 0 && !asked && G.nav) { asked = true; const p = this.R.pick(PLACES); q.path = G.nav.path(q.x, q.z, p.x + this.R.r(-2.5, 2.5), p.z + this.R.r(-2.5, 2.5)); if (!q.path) q.wait = 2; } }
      q.m += (Math.min(1, q.sp / 1.6) - q.m) * Math.min(1, dt * 8); q.ph += dt * q.sp * 3.4; }
    for (const s of this.sets) { s.a.forEach((q, i) => { mt.makeRotationY(q.ry).scale(sv.setScalar(q.s)); mt.setPosition(q.x, q.y - (q.sit ? .14 : 0), q.z); s.m.setMatrixAt(i, mt); s.an.setXYZW(i, q.ph, q.m, q.sit, q.wv); }); s.m.instanceMatrix.needsUpdate = true; s.an.needsUpdate = true; }
  }
}
export function turn(q, to, k) { let d = (to - q.ry + Math.PI * 3) % (Math.PI * 2) - Math.PI; q.ry += d * Math.min(1, k); }
const mt = new THREE.Matrix4(), sv = new THREE.Vector3();
