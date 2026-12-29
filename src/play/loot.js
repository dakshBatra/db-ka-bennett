// Guns and magazines left on the ground by guards, police and soldiers. Whoever is knocked down drops one thing; DB picks it up by walking over it.
import * as THREE from 'three';
import { U } from '../engine/clay.js';
import { floorY } from './floor.js';
import { blocked } from '../world/layout.js';
import { make } from './rides.js';
import { glowMat } from './things.js';
import { buildGun } from './gunmodels.js';
import { GUNS } from './guns.js'; import { ART } from '../ui/gunicons.js';
const R = Math.random, MAX = 10, LIFE = 45, SOFT = 7, CALM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ROUNDS = { pistol: 30, smg: 60, shotgun: 12, rifle: 60, rocket: 2, twins: 80, lmg: 80 }, WORD = { pistol: 'Pistol ammo', smg: 'SMG ammo', shotgun: 'Shotgun shells', rifle: 'Rifle ammo', rocket: 'Rockets', twins: 'Twin SMG ammo', lmg: 'LMG ammo' }, ALSO = { pistol: 'akimbo', smg: 'twins', twins: 'smg' }; // the same rounds fit the other gun too
const one = L => { let s = 0; for (const [, w] of L) s += w; s *= R(); for (const [id, w] of L) if ((s -= w) <= 0) return id; return L[0][0]; };
const shells = () => make(b => { b.box(0, 0, 0, .13, .055, .085, '#9b2e24', { r: .005 }).box(0, .012, .0428, .10, .030, .001, '#e6d3a4', { hard: 1 }); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) b.tube([[-.048 + i * .024, .05, -.026 + j * .026], [-.048 + i * .024, .072, -.026 + j * .026]], .0088, '#c79a4a', { n: 9, mat: 'metal' }); });
export class Loot {
  constructor(G) { this.G = G; this.L = []; this.T = {}; this.k = 0; this.full = 0; }
  // what it looks like on the ground: a gun on its side, or two magazines. Made once per kind, all copies share it
  look(id, gun) {
    const key = id + (gun ? 'g' : 'm'); if (this.T[key]) return this.T[key].clone(); const t = new THREE.Group(), i = new THREE.Group(), d = GUNS[id], o = id === 'shotgun' && !gun ? null : (this.M ||= {})[id] ||= buildGun(id, d.size); t.add(i);
    const mag = (x, z, a) => { const m = o.P.mag.clone(); m.visible = true; m.position.copy(o.at.mag).divideScalar(-o.scale); const h = new THREE.Group(); h.add(m); if (m.children[1]) m.children[1].visible = false; h.scale.setScalar(o.scale * (id === 'rocket' ? .9 : 1.25)); h.rotation.set(id === 'rocket' ? 0 : .1, a, id === 'rocket' ? 0 : 1.35); h.position.set(x, 0, z); i.add(h); };
    if (!o) { const a = shells(), b = a.clone(); a.scale.setScalar(1.7); b.scale.setScalar(1.7); b.position.set(.20, 0, .10); b.rotation.y = .6; i.add(a, b); } else if (gun || !o.P.mag) { const g = o.g.clone(); g.visible = true; g.rotation.z = 1.22; g.scale.setScalar(1.12); i.add(g); } else { mag(-.09, 0, .25); mag(.11, .05, -.35); }
    const B = new THREE.Box3().setFromObject(i); i.position.set(-(B.min.x + B.max.x) / 2, -B.min.y, -(B.min.z + B.max.z) / 2); t.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } }); this.T[key] = t; return t.clone(); }
  glow() { // a soft golden ring on the ground
    if (this.gm) return; const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), e = g.createRadialGradient(64, 64, 0, 64, 64, 63); for (const [a, o] of [[0, .34], [.45, .26], [.70, .40], [.80, .95], [.87, .80], [1, 0]]) e.addColorStop(a, `rgba(255,205,96,${o})`); g.fillStyle = e; g.fillRect(0, 0, n, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.gm = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); this.geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); }
  // one place on the ground: used again and again, the oldest goes first
  slot() { let s = this.L.find(s => !s.on); if (s) return s; if (this.L.length < MAX) { this.glow(); const g = new THREE.Group(), r = new THREE.Mesh(this.geo, this.gm.clone()), h = new THREE.Sprite(glowMat().clone()); r.material.map = this.gm.map; r.renderOrder = 3; h.renderOrder = 5; h.material.color.set('#ffc96a'); g.add(r, h); g.visible = false; this.G.scene.add(g); s = { g, r, h, m: null, on: false }; this.L.push(s); return s; } return this.L.reduce((a, b) => a.t > b.t ? a : b); }
  put(id, gun, x, z, q) { const s = this.slot(); if (s.m) s.g.remove(s.m); s.m = this.look(id, gun); s.g.add(s.m); Object.assign(s, { on: true, id, gun, x, z, x0: q ? q.x : x, z0: q ? q.z : z, t: 0, f: q ? 0 : 1, a: R() * 6, told: 0, y: floorY(x, z) }); s.g.visible = true; this.place(s, 0); return s; }
  // person q was knocked down. Once per fall, and not again for a while
  drop(q) {
    const G = this.G, X = G.arms.X, now = G.t; if (!q || !(q.guard || q.cop || q.mil) || now < (q.lootT || 0)) return; q.lootT = now + 25; const own = X.owned(), has = id => own.includes(id); let id, gun;
    if (q.mil) { id = one([['rifle', 45], ['smg', 30], ['lmg', 16], ['rocket', GUNS.rocket ? 14 : 0], ['twins', has('twins') ? 12 : 0]]); gun = R() < .3; } else if (q.cop) { id = q.parts && q.parts.includes('gunr') ? 'rifle' : R() < .62 ? 'pistol' : 'shotgun'; gun = R() < .6; } else { id = 'pistol'; gun = R() < .25; }
    if (!has(id)) gun = true; let x = q.x, z = q.z; const a0 = Math.atan2(G.p.x - q.x, G.p.z - q.z) + (R() < .5 ? 1 : -1) * (.6 + R() * .7); for (let i = 0; i < 9; i++) { const a = a0 + i * .7, X1 = q.x + Math.sin(a) * 1.15, Z1 = q.z + Math.cos(a) * 1.15; if (!blocked(X1, Z1, .35)) { x = X1; z = Z1; break; } } return this.put(id, gun, x, z, q); }
  home() { for (const s of this.L) this.hide(s); }
  hide(s) { s.on = false; s.g.visible = false; }
  place(s, dt) { const G = this.G, f = s.f, dx = s.x - G.cam.position.x, dz = s.z - G.cam.position.z, b = (dx * dx + dz * dz) * U.uBend.value, x = s.x0 + (s.x - s.x0) * f, z = s.z0 + (s.z - s.z0) * f, up = f < 1 ? .85 * (1 - f) + Math.sin(f * Math.PI) * .5 : .035 + (CALM ? 0 : Math.sin(s.t * 2) * .012);
    s.a += dt * .9; s.g.position.set(x, s.y, z); s.m.position.y = up; s.m.rotation.y = s.a; const left = LIFE - s.t, w = left < SOFT ? CALM ? Math.max(0, left / SOFT) : (.62 + .38 * Math.cos((SOFT - left) * 5)) * Math.min(1, left / .8) : 1, k = f * w; s.m.scale.setScalar(left < .4 ? Math.max(.01, left / .4) : .9 + .1 * w);
    s.r.position.y = .03 - b; s.r.scale.setScalar(1.5 + (CALM ? 0 : Math.sin(s.t * 2.2) * .05)); s.r.material.opacity = .85 * k; s.h.position.y = .32 - b; s.h.scale.setScalar(1.9); s.h.material.opacity = .75 * k; }
  // DB takes it
  take(s) {
    const G = this.G, X = G.arms.X, id = s.id, d = GUNS[id], n = ROUNDS[id], own = X.owned().includes(id); if (!own && !s.gun) return false; const T = G.ui.touch;
    if (!own) { X.lend(id, n + (s.gun ? d.clip : 0)); G.ui.toast(ART[id], `${d.name}: yours until it is empty`, T ? 'Hold the weapon button to pick it' : 'Hold Tab to pick it', '#e3b653', 4); }
    else { const k = X.add(id, n), o = ALSO[id], e = o && X.owned().includes(o) ? X.add(o, n) : 0; if (!k && !e) { if (!s.told && G.t > this.full) { s.told = 1; this.full = G.t + 8; G.ui.tip(`${WORD[id]}: you cannot carry more.`, 2.5); } return false; } G.ui.toast(ART[id], `${WORD[id]} +${k || e}`, `${X.mag[id]} in the gun, ${X.spare[id]} more with you`, '#e3b653', 2.6); }
    G.sfx(s.gun ? 'g_draw' : 'g_magin', .6, 1); G.sfx('latch', .35, 1.3); if (X.id === id) X.hud.flash('+' + n); X.save(); this.hide(s); return true; }
  update(dt) {
    const G = this.G, p = G.p, C = G.crowd; if ((this.k -= dt) < 0) { this.k = .12; if (C) for (const q of C.L) { if (!(q.guard || q.cop || q.mil)) continue; const dn = !q.hide && q.busy === 'down'; if (dn && !q.fell) this.drop(q); q.fell = dn; } }
    const free = !G.busy && !G.lock && !G.inside && !p.seat, car = p.ride, r = car ? car.kind === 'car' ? 2.3 : 1.5 : 1.05, slow = !car || p.sp < 5 && Math.hypot(car.vx || 0, car.vz || 0) < 5;
    for (const s of this.L) { if (!s.on) continue; s.t += dt; s.f = Math.min(1, s.f + dt / .45); if (s.t >= LIFE) { this.hide(s); continue; } this.place(s, dt); if (free && slow && s.f >= 1 && (p.x - s.x) ** 2 + (p.z - s.z) ** 2 < r * r) this.take(s); } }
}
