// DB: the hero. Loads the light copy of the reel mascot and moves it with hand-written poses.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/addons/loaders/GLTFLoader.js';
import { patch } from '../engine/clay.js';
export const HERO_S = .655;
const B = ['root', 'hips', 'chest', 'head', 'upperL', 'foreL', 'handL', 'upperR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
const ease = (a, b, t) => a + (b - a) * t, sin = Math.sin, cos = Math.cos, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export async function loadLook(buf) { 
  // <img> textures instead of fetch(blob:), which strict hosts refuse
  const L = new GLTFLoader(); L.register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'img-textures' }; }); return new Promise((ok, no) => L.parse(buf, '', ok, no)); }

export class Mascot {
  constructor() { this.g = new THREE.Group(); this.in = new THREE.Group(); this.g.add(this.in); this.in.scale.setScalar(HERO_S); this.b = {}; this.cur = {}; this.tgt = {}; for (const k of B) { this.cur[k] = [0, 0, 0]; this.tgt[k] = [0, 0, 0]; } this.off = new THREE.Vector3(); this.offT = new THREE.Vector3(); this.ph = 0; this.sp = 0; this.face = { laugh: 0, ooh: 0, blink: 0 }; this.faceT = { laugh: .12, ooh: 0 }; this.nb = 2; this.act = null; this.actT = 0; this.state = 'free'; this.lookY = 0; this.lookX = 0; this.sq = 0; this.sqv = 0; this.bite = 0; }
  use(gltf) {
    if (this.model) this.in.remove(this.model); const m = this.model = gltf.scene; this.hands = {}; this.b = {}; this.morph = [];
    m.traverse(o => { const n = o.name.replace(/[._]/g, ''); if (o.isBone) { const k = n.replace(/^(DB)?/, ''); if (B.includes(k)) this.b[k] = o; } if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const s = o.material; if (!s.userData.p) { const q = new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normalMap, roughnessMap: s.roughnessMap, roughness: 1, metalness: 0, envMapIntensity: .8 }); q.normalScale.set(.8, .8); if (q.map) q.map.anisotropy = 8; s.userData.p = patch(q, { noFx: true, see: false, key: 'hero' }); } o.material = s.userData.p; if (o.morphTargetDictionary && Object.keys(o.morphTargetDictionary).length) this.morph.push(o); const h = o.name.match(/^hand_(\w+)_([LR])/) || (o.parent && o.parent.name.match(/^hand_(\w+)_([LR])/)); if (h) (this.hands[h[2]] ||= {})[h[1]] = o; } });
    m.updateMatrixWorld(true); this.rest = {}; const root = m.matrixWorld.clone().invert(), Q = new THREE.Quaternion(), T = new THREE.Vector3(), S = new THREE.Vector3(); for (const k in this.b) { const o = this.b[k]; new THREE.Matrix4().multiplyMatrices(root, o.parent.matrixWorld).decompose(T, Q, S); this.rest[k] = { q: o.quaternion.clone(), p: Q.clone(), pi: Q.clone().invert(), pos: o.position.clone(), s: S.x }; }
    this.in.add(m); this.hand('relax', 'relax'); return this;
  }
  hand(l, r) { this.hl = l; this.hr = r; for (const [s, k] of [['L', l], ['R', r]]) { const H = this.hands[s] || {}; const want = H[k] ? k : 'relax'; for (const n in H) H[n].visible = n === want; } }
  set(k, x = 0, y = 0, z = 0) { const t = this.tgt[k]; t[0] = x; t[1] = y; t[2] = z; }
  play(name, dur = 2.4) { this.act = name; this.actT = 0; this.actD = dur; }
  stop() { this.act = null; }
  get busy() { return !!this.act; }
  blinkNow() { this.nb = 0; }
  pose(dt, t) {
    const S = this.set.bind(this), mv = clamp(this.sp / 5.5, 0, 1), rn = clamp((this.sp - 5.5) / 5, 0, 1), A = this.act, a = this.actT; const O = this.offT; O.set(0, 0, 0); let hl = 'relax', hr = 'relax', fl = .12, fo = 0, aL = 1, aR = 1; let fast = 16;
    // ---- breathing idle mixed with a bouncy walk and a leaning run
    const br = sin(t * 2.1), p = this.ph, s1 = sin(p), c1 = cos(p), am = ease(.62, .98, rn) * mv, idle = 1 - mv;
    S('hips', ease(0, .05, mv) + rn * .10, s1 * .10 * mv, c1 * .045 * mv + sin(t * .8) * .018 * idle); O.y = (Math.abs(c1) * (.10 + rn * .10) - .05) * mv + br * .008 * idle; O.x = sin(t * .8) * .02 * idle;
    S('chest', br * .015 * idle + rn * .10 + .03 * mv, -s1 * .16 * mv, -c1 * .035 * mv); S('head', -.05 * mv - rn * .16 + br * .012 + this.lookX, s1 * .06 * mv + this.lookY, sin(p + .6) * .05 * mv + sin(t * .9 + 1) * .02 * idle);
    for (const [L, k] of [['L', 1], ['R', -1]]) { const q = s1 * k, z = -k; S('thigh' + L, -q * am, 0, 0); S('shin' + L, Math.max(0, cos(p + (k > 0 ? 0 : PI)) * .9 + .25) * am * 1.05, 0, 0); S('foot' + L, clamp(q * .5, -.3, .35) * mv, 0, 0); S('upper' + L, q * am * .95 + .06, 0, z * (.58 - rn * .22 + br * .012)); S('fore' + L, -(.18 + mv * .35 + rn * .95), 0, z * .04); S('hand' + L, 0, 0, 0); }
    if (this.state === 'air') { const u = clamp(this.vy / 7, -1, 1); S('thighL', -.75 - u * .2); S('thighR', .15 + u * .1); S('shinL', .95); S('shinR', .7); S('upperL', -.3, 0, .55 + u * .25); S('upperR', -.3, 0, -.55 - u * .25); S('foreL', -.4); S('foreR', -.4); S('head', -.1); hl = hr = 'open'; fl = .75; }
    if (this.state === 'sit') { O.set(0, -.34, -.06); S('hips', 0, 0, sin(t * .9) * .02); for (const L of ['L', 'R']) { S('thigh' + L, -1.5, 0, L === 'L' ? .1 : -.1); S('shin' + L, 1.35 + sin(t * 1.8 + (L === 'L' ? 0 : 1.7)) * .16); S('foot' + L, .1); S('upper' + L, -.42, 0, L === 'L' ? -.5 : .5); S('fore' + L, -.75, 0, L === 'L' ? -.2 : .2); } S('chest', .04 + br * .02); fl = .3; }
    if (this.state === 'ride') { O.set(0, -.30, -.05); for (const [L, k] of [['L', 1], ['R', -1]]) { S('thigh' + L, -1.35, 0, k * .16); S('shin' + L, 1.2); S('upper' + L, -1.02, 0, -k * .32); S('fore' + L, -.52, 0, -k * .1); S('hand' + L, .1); } S('chest', .08); S('head', this.lookX, this.lookY - this.steer * .3, 0); S('hips', 0, 0, this.steer * .08); fl = .45; }
    if (this.state === 'cycle') { O.set(0, .28, -.18); const q = this.ph; S('hips', .16, 0, sin(q) * .05); S('chest', .22, 0, 0); S('head', -.3, this.lookY - this.steer * .3, 0); for (const [L, k] of [['L', 1], ['R', -1]]) { const w = q + (k > 0 ? 0 : PI); S('thigh' + L, -1.0 - sin(w) * .42, 0, k * .05); S('shin' + L, 1.05 + cos(w) * .42); S('foot' + L, .05); S('upper' + L, -1.02, 0, -k * .36); S('fore' + L, -.3); } fl = .5; }
    if (this.hold && !A) { S('upperR', -.62, .1, -.12); S('foreR', -1.2, 0, .12); S('handR', .1); }
    // ---- one-off actions
    if (A) { const u = a / this.actD, w = sin(a * 11);
      if (A === 'wave') { S('upperR', .6, 0, -1.08); S('foreR', .25, 0, -.62 + w * .42); aR = 1.24; S('handR', 0, 0, w * .2); S('chest', 0, 0, .07); S('head', 0, -.1, -.12); hr = 'open'; fl = .85; }
      if (A === 'selfie') { S('upperR', -2.0, 0, -.42); S('foreR', -.1); aR = 1.3; S('upperL', -.55, 0, .62); S('foreL', -1.65, 0, .35); S('head', -.06, -.16, .14 + sin(a * 3) * .02); S('chest', -.05, -.2, .05); S('thighL', -.18, 0, .05); S('shinL', .3); hl = 'peace'; fl = .65 + .25 * sin(a * 4); }
      if (A === 'cheer') { O.y = Math.abs(sin(a * 7)) * .34; for (const [L, k] of [['L', 1], ['R', -1]]) { S('upper' + L, .6, 0, k * (1.12 + sin(a * 14) * .16)); S('fore' + L, .2, 0, k * .6); aL = aR = 1.26; S('thigh' + L, -.3 * Math.abs(sin(a * 7))); S('shin' + L, .55 * Math.abs(sin(a * 7))); } S('head', -.2, 0, sin(a * 7) * .1); hl = hr = 'open'; fl = 1; }
      if (A === 'eat') { const m = .5 + .5 * sin(a * 5.2); S('upperR', -.95, .25, .12); S('foreR', -1.35 - m * .42, 0, .3); S('handR', -.2); S('upperL', -.45, 0, -.42); S('foreL', -1.1); S('head', .12 * m, 0, .04); fo = m > .7 ? .5 : .05; fl = .35 + .35 * sin(a * 10) * (m < .5 ? 1 : 0); this.bite = m; }
      if (A === 'kick') { const k = clamp(u * 1.6, 0, 1), q = k < .35 ? k / .35 : 1 - (k - .35) / .65; S('thighR', k < .35 ? .8 * q : -1.45 * clamp((k - .35) * 5, 0, 1) * (1 - clamp((k - .7) / .3, 0, 1))); S('shinR', k < .35 ? 1.1 * q : .15); S('upperL', -.6, 0, .5); S('upperR', .5, 0, -.3); S('chest', -.12); fl = .6; fast = 26; }
      if (A === 'pick') { const q = sin(PI * clamp(u, 0, 1)); O.y = -.28 * q; S('hips', .55 * q); for (const L of ['L', 'R']) { S('thigh' + L, -.95 * q); S('shin' + L, 1.1 * q); S('upper' + L, -1.0 * q, 0, L === 'L' ? -.4 : .4); } fl = .5; }
      if (A === 'pull') { for (const [L, k] of [['L', 1], ['R', -1]]) { S('upper' + L, -1.3 + sin(a * 7 + k) * .34, 0, -k * .35); S('fore' + L, -.9 - sin(a * 7 + k) * .4); S('thigh' + L, k > 0 ? -.35 : .25); } S('hips', -.16); S('chest', -.12); S('head', -.32); fl = .5; fo = .3; }
      if (A === 'star') { O.y = sin(PI * clamp(a * 1.4, 0, 1)) * .4; S('upperR', .6, 0, -1.22); S('foreR', .25, 0, -.72); aR = 1.36; S('upperL', -.1, 0, .7); S('foreL', -1.4, 0, .3); S('head', -.26, 0, .1); S('thighL', -.5, 0, .1); S('shinL', .9); hr = 'open'; hl = 'peace'; fl = 1; }
      if (A === 'thumb') { S('upperR', -1.05, 0, -.62); S('foreR', -.55, 0, -.2); aR = 1.25; S('head', .06, -.08, -.12); hr = 'thumb'; fl = .9; }
      if (A === 'shrug') { const q = Math.min(1, a * 5) * Math.min(1, (this.actD - a) * 5); for (const [L, k] of [['L', 1], ['R', -1]]) { S('upper' + L, -.35 * q, 0, -k * (.6 - .25 * q)); S('fore' + L, -1.15 * q, 0, k * .75 * q); } S('head', .02, 0, .16 * q); hl = hr = 'open'; fo = .25; }
      if (A === 'sing') { S('upperR', -1.0, .2, .2); S('foreR', -1.55, 0, .35); S('upperL', -.6 + sin(a * 3) * .3, 0, .5); S('foreL', -.6); S('head', -.16, sin(a * 1.6) * .22, sin(a * 3) * .1); S('hips', 0, 0, sin(a * 3) * .1); fo = .35 + .4 * Math.abs(sin(a * 6.3)); fl = .3; hl = 'open'; }
      if (A === 'strum') { const q = sin(a * 12.5); S('upperR', -.42 + q * .07, 0, -.1); S('foreR', -1.25 + q * .22, 0, .55); S('upperL', -.62, 0, .62); S('foreL', -1.0, 0, .1); S('hips', 0, 0, sin(a * 3.1) * .1); S('chest', 0, sin(a * 3.1) * .1, 0); S('head', -.05, .12, sin(a * 3.1) * .15); O.y = -Math.abs(sin(a * 3.1)) * .05; fl = .55; fo = .25 + .35 * Math.abs(sin(a * 5)); }
      if (A === 'curl') { for (const [L, k] of [['L', 1], ['R', -1]]) { const q = .5 + .5 * sin(a * 5 + (k > 0 ? 0 : PI)); S('upper' + L, -.2 - q * .2, 0, k * .28); S('fore' + L, -.35 - q * 1.75, 0, k * .12); } S('hips', 0, 0, sin(a * 5) * .04); S('chest', -.08); S('head', -.06, sin(a * 5) * .16, 0); fl = .35; fo = .15 + .3 * Math.abs(sin(a * 5)); }
      if (A.startsWith('dance')) { const n = +A[5] || 1, b = a * 2 * PI * 1.9 / 2, q = sin(b), h2 = Math.abs(sin(b)); fl = .9; hl = hr = 'open';
        if (n === 1) { O.y = -h2 * .10; O.x = q * .16; S('hips', 0, q * .25, q * .16); S('chest', .05, -q * .3, -q * .14); S('head', .05, q * .2, q * .12); for (const [L, k] of [['L', 1], ['R', -1]]) { S('upper' + L, -.5, 0, k * (.55 + .55 * sin(b * 2 + k))); S('fore' + L, -.75, 0, k * (.9 + .3 * q)); aL = aR = 1.18; S('thigh' + L, -.28 * h2 - (k * q > 0 ? .3 : 0)); S('shin' + L, .55 * h2 + (k * q > 0 ? .4 : 0)); } } // bhangra shoulders
        else if (n === 2) { O.y = Math.abs(sin(b)) * .22; S('hips', 0, a * 0, 0); const up = sin(b * .5) > 0 ? 1 : -1; S('upperR', up > 0 ? .55 : -.4, 0, up > 0 ? -1.15 : .3); S('foreR', -.2, 0, up > 0 ? -.8 : 0); S('upperL', up > 0 ? -.4 : .55, 0, up > 0 ? -.3 : 1.15); S('foreL', -.2, 0, up > 0 ? 0 : .8); if (up > 0) aR = 1.3; else aL = 1.3; S('chest', 0, up * .2, up * -.12); S('head', -.1, up * .2, up * .1); S('thighL', up > 0 ? -.9 : 0); S('shinL', up > 0 ? 1.1 : 0); S('thighR', up < 0 ? -.9 : 0); S('shinR', up < 0 ? 1.1 : 0); }
        else { O.x = sin(b * .5) * .3; O.y = -h2 * .06; S('hips', .1, 0, sin(b * .5) * .18); for (const [L, k] of [['L', 1], ['R', -1]]) { S('upper' + L, -.9 + sin(b + k) * .5, 0, -k * .2); S('fore' + L, -1.3); S('thigh' + L, -.35 - sin(b + (k > 0 ? 0 : PI)) * .3); S('shin' + L, .7); } S('head', 0, sin(b) * .3, sin(b * .5) * .16); } }
      this.actT += dt; if (this.actT > this.actD) { this.act = null; } }
    else this.bite = 0;
    if (hl !== this.hl || hr !== this.hr) this.hand(hl, hr); this.armT = [aL, aR]; this.faceT.laugh = fl; this.faceT.ooh = fo; return fast;
  }
  update(dt, t) {
    this.ph += dt * (this.sp > .1 ? 4.2 + this.sp * .92 : 0) * (this.state === 'cycle' ? .55 : 1); const f = this.pose(dt, t), k = 1 - Math.exp(-dt * f);
    for (const n in this.b) { const c = this.cur[n], g = this.tgt[n]; c[0] += (g[0] - c[0]) * k; c[1] += (g[1] - c[1]) * k; c[2] += (g[2] - c[2]) * k; const r = this.rest[n]; eu.set(c[0], c[1], c[2]); q1.setFromEuler(eu); this.b[n].quaternion.copy(r.pi).multiply(q1).multiply(r.p).multiply(r.q); }
    this.arm ||= [1, 1]; for (const i of [0, 1]) { this.arm[i] += (this.armT[i] - this.arm[i]) * k; const o = this.b[i ? 'upperR' : 'upperL']; if (o) o.scale.setScalar(this.arm[i]); }
    this.off.lerp(this.offT, k); if (this.b.hips) { const r = this.rest.hips; v1.copy(this.off).applyQuaternion(r.pi).multiplyScalar(1 / r.s); this.b.hips.position.copy(r.pos).add(v1); }
    this.sqv += (-this.sq * 260 - this.sqv * 17) * dt; this.sq += this.sqv * dt; const q = clamp(this.sq, -.3, .3); this.in.scale.set(HERO_S * (1 - q * .5), HERO_S * (1 + q), HERO_S * (1 - q * .5));
    this.nb -= dt; let bl = 0; if (this.nb < .16) { bl = sin(PI * clamp(1 - this.nb / .16, 0, 1)); if (this.nb <= 0) this.nb = 1.6 + Math.random() * 3.4; } const fk = 1 - Math.exp(-dt * 18); this.face.laugh += (this.faceT.laugh - this.face.laugh) * fk; this.face.ooh += (this.faceT.ooh - this.face.ooh) * fk; this.face.blink = bl; for (const m of this.morph) for (const n in this.face) { const i = m.morphTargetDictionary[n]; if (i !== undefined) m.morphTargetInfluences[i] = this.face[n]; }
  }
  handPos(side, out) { const h = this.hands[side]; let o = h && (h.relax || Object.values(h)[0]); const b = this.b['hand' + side]; if (b) { b.updateWorldMatrix(true, false); return out.setFromMatrixPosition(b.matrixWorld); } return out.copy(this.g.position); }
}
const eu = new THREE.Euler(), q1 = new THREE.Quaternion(), v1 = new THREE.Vector3();
