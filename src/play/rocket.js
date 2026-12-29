// The Rocket Launcher's rocket: it flies slowly enough to be seen, leaves smoke behind and explodes where it lands (G.boom, or a small flash of its own).
import * as THREE from 'three';
import { Q, U } from '../engine/clay.js';
import { mkHit } from './gunease.js'; import { warhead } from './gunmodels.js'; import { glowMat } from './things.js';
const R = Math.random, rnd = k => (R() - .5) * 2 * k, Z1 = new THREE.Vector3(0, 0, 1), v = new THREE.Vector3(), H = mkHit();
export class Rockets {
  constructor(X, G) { this.X = X; this.G = G; this.L = []; this.fl = 0; }
  one() { let r = this.L.find(r => !r.on); if (r) return r; if (this.L.length > 3) { r = this.L[0]; this.end(r); return r; } const m = this.m0 ? this.m0.clone() : this.m0 = warhead(true); r = { m, s: new THREE.Sprite(glowMat().clone()), d: new THREE.Vector3(), on: 0 }; r.s.material.color.set('#ffb060'); r.s.scale.setScalar(1.1); this.G.scene.add(m, r.s); this.L.push(r); return r; }
  end(r) { r.on = 0; r.m.visible = r.s.visible = false; }
  fire(a, to, cut, o) {
    const G = this.G; if (cut) return this.boom(a.x, a.y, a.z, o); const r = this.one(); r.d.set(to.x - a.x, to.y - a.y, to.z - a.z).normalize(); r.x = a.x; r.y = a.y; r.z = a.z; r.v = o ? o.v : 13; r.o = o || null; r.t = r.go = r.k = 0; r.on = 1; r.m.quaternion.setFromUnitVectors(Z1, r.d); r.m.visible = r.s.visible = true; this.set(r);
    for (let i = 0; i < (Q.low ? 5 : 10); i++) G.fx.add({ x: a.x - r.d.x * 1.1, y: a.y - r.d.y * 1.1, z: a.z - r.d.z * 1.1, vx: -r.d.x * (2 + R() * 4) + rnd(.8), vy: .4 + R() * .5, vz: -r.d.z * (2 + R() * 4) + rnd(.8), s0: .10, s1: .7, d: .8 + R() * .7, c: '#ffffff', al: .26, dr: 2.4 }); }
  set(r) { const c = this.G.cam.position; r.m.position.set(r.x, r.y, r.z); r.s.position.set(r.x - r.d.x * .3, r.y - r.d.y * .3 - ((r.x - c.x) ** 2 + (r.z - c.z) ** 2) * U.uBend.value, r.z - r.d.z * .3); }
  update(dt) {
    if (this.fl > 0) { this.fl -= dt; const k = Math.max(0, this.fl / .45); this.F.material.opacity = k * k; this.F.scale.setScalar(5 + (1 - k) * 5); if (this.fl <= 0) this.F.visible = false; }
    for (const r of this.L) { if (!r.on) continue; r.t += dt; if (!r.o) r.v = Math.min(46, r.v + 38 * dt); const s = r.v * dt, b = Math.min(.8, r.go), W = this.G.arms.ray(r.x - r.d.x * b, r.y - r.d.y * b, r.z - r.d.z * b, r.d.x, r.d.y, r.d.z, s + b, .10, 0, H, false, .02); if (W.n || W.who || W.tgt) { this.end(r); this.boom(W.x - r.d.x * .1, W.y, W.z - r.d.z * .1, r.o); continue; }
      r.x += r.d.x * s; r.y += r.d.y * s; r.z += r.d.z * s; r.go += s; r.k += s; this.set(r); r.m.rotateZ(dt * 7); const gap = Q.low ? 1.3 : .6; for (let i = 0; r.k > gap && i < 5; i++) { r.k -= gap; const q = .5 + i * gap; this.G.fx.add({ x: r.x - r.d.x * q, y: r.y - r.d.y * q, z: r.z - r.d.z * q, vx: rnd(.25), vy: .25, vz: rnd(.25), s0: .12, s1: .55, d: 1.1 + R() * .6, c: '#ffffff', al: .30, dr: 1 }); } if (r.t > 4) { this.end(r); this.boom(r.x, r.y, r.z, r.o); } } }
  boom(x, y, z, o) {
    const G = this.G; if (G.boom) return G.boom(x, y, z, { r: o ? o.r : 6, dmg: o ? o.dmg : 260, by: 'db' }); const p = G.p; // no big explosions in this build: a flash, smoke, and people nearby are knocked over
    if (!this.F) { this.F = new THREE.Sprite(glowMat().clone()); this.F.material.color.set('#ffc070'); this.F.renderOrder = 6; G.scene.add(this.F); } const c = G.cam.position; this.F.position.set(x, y + .6 - ((x - c.x) ** 2 + (z - c.z) ** 2) * U.uBend.value, z); this.F.visible = true; this.fl = .45; const D = Math.hypot(x - p.x, z - p.z); G.sfx('g_boom', Math.max(.12, 1 - D / 90), .95 + R() * .1); G.pl.shake(Math.max(0, .7 - D * .02));
    G.fx.burst(x, y + .2, z, 16, ['#ffb51f', '#ff7a2a'], { v: 9, s: .10, up: 3, d: .8 }); for (let i = 0; i < (Q.low ? 8 : 18); i++) G.fx.add({ x: x + rnd(1), y: y + .3 + R(), z: z + rnd(1), vx: rnd(3), vy: 1 + R() * 2.4, vz: rnd(3), s0: .5, s1: 2.2, d: 1.6 + R() * 1.4, c: i % 3 ? '#8a8a8a' : '#3b3b3d', al: .4, dr: 1.6 });
    if (y < 1.6 && this.X.marks) this.X.marks.add(x, .03, z, 0, 1, 0, 5, 3.2); if (D < 4) G.hp.hurt(34 * (1 - D / 5), { x, z }); else if (D < 6) G.hp.hurt(5, { x, z });
    let q1 = null; for (const q of G.crowd.L) if (!q.hide && !q.in && Math.hypot(q.x - x, q.z - z) < 6 && G.crowd.react(q, 'down', { x, z, f: 1 })) q1 = !q1 || q.guard ? q : q1; if (q1) G.law.hurt(q1, 'rocket');
    for (const t of [...G.arms.T]) { const d = Math.hypot(t.x - x, t.y - y, t.z - z); if (t.dead || d > 6 + t.r) continue; if (t.kind === 'veh') t.onhit && t.onhit(t, 260 * Math.max(.25, 1 - Math.max(0, d - t.r) / 6)); else G.arms.strike(t, { x: (t.x - x) / (d || 1), z: (t.z - z) / (d || 1) }, null); }
    for (const c of G.rides) if (c.kind === 'car' && !c.mil && !c.dead) { const e = Math.hypot(c.x - x, c.z - z); if (e < 7) { G.hp.ding(c === p.ride ? 75 * (1 - e / 8) : 130 * (1.1 - e / 7), c, 1); if (c.nudge) c.nudge(1 - e / 8); } } }
}
