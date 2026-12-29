// Getting into the car and out of it: walk to the door, hand on the handle, door open, one leg after the other, door shut. Out again any time, also while it rolls: then DB jumps and tumbles, and the car rolls on alone.
import { blocked } from '../world/layout.js'; import { resolve } from '../world/layout.js'; import { floorY } from './floor.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;
const SPOT = [1.78, -1.08], SILL = [1.18, -.50], WIDE = 1.08, IN = { open: .20, step: .58, sit: 1.28, shut: 1.16, end: 1.62 }, OUT = { step: .30, down: 1.02, shut: 1.06, end: 1.36 }, q = { x: 0, z: 0 };
export class GetIn {
  constructor(G) { this.G = G; this.m = null; }
  // a point beside the car: a to its left, b forward
  at(C, a, b) { const s = Math.sin(C.ry), c = Math.cos(C.ry); return [C.x + a * c + b * s, C.z - a * s + b * c]; }
  get held() { return !!(this.m && this.m.ph); }
  mine() { const M = this.G.M; return M.has('car') || !!(M.cur && M.cur.j.drive); }
  near(r = 5.6, any) { const G = this.G, p = G.p; let b = null, m = r; if (!p.ride) for (const C of G.rides) if (C.kind === 'car' && !C.mil && Math.abs(C.sp) < 3) { const d = hyp(C.x - p.x, C.z - p.z); if (d < m && (C === G.M.car ? this.mine() : any || !C.lock)) { m = d; b = C; } } return b; }
  key() { const G = this.G, p = G.p; if (G.lock || G.busy || G.pmode || G.inside) return false; if (p.ride && p.ride.kind === 'car') { this.out(); return true; } if (this.m && !this.m.ph) { this.stop(); G.pl.auto = null; return true; } if (this.m) return true; const C = this.near(5.6, 1); if (!C) return false; if (C.lock) { G.garage.key(C); return true; } this.go(C); return true; }
  side(C, first) { for (const k of first > 0 ? [1, -1] : [-1, 1]) { const [x, z] = this.at(C, k * (C.spot || SPOT)[0], (C.spot || SPOT)[1]), [u, v] = this.at(C, k * 1.7, -.2); if (!blocked(x, z, .34) && !blocked(u, v, .2)) return k; } return 0; }
  // ---------------------------------------------------------------- in
  go(C) {
    const G = this.G, p = G.p; if (this.m || p.ride || G.lock) return; if (C.run) { C.run = 0; C.free(false); } if (p.seat) G.pl.stand(); G.drop(); const k = this.side(C, 1); if (!k) return G.mount(C); const s = Math.sin(C.ry), c = Math.cos(C.ry), dx = p.x - C.x, dz = p.z - C.z, a = dx * c - dz * s, b = dx * s + dz * c, way = []; G.pl.crouch = false;
    if (a * k < 1.3) { const e = b > 0 ? 3.35 : -3.35; if (Math.abs(b) < 2.9 && a * k < -.6) way.push(this.at(C, -k * 1.75, e)); if (b > -2.6) way.push(this.at(C, k * 1.85, e)); else way.push(this.at(C, k * 1.85, -3)); } way.push(this.at(C, k * (C.spot || SPOT)[0], (C.spot || SPOT)[1]));
    this.m = { k, C, ph: 0, t: 0 }; G.pl.auto = way; G.pl.autoRun = hyp(dx, dz) > 4.2; G.mark(null); }
  // ---------------------------------------------------------------- out
  out(why) {
    const G = this.G, p = G.p, C = p.ride; if (!C || C.kind !== 'car' || G.lock || this.m) return; const v = hyp(C.vx, C.vz); if (v > 2.6 || why === 'jump') return this.jump(C, v); const k = this.side(C, 1); if (!k) return G.dismount(); C.door(k, WIDE); G.sfx('latch', .5, .9); G.pl.look = 0; this.m = { k, C, ph: 3, t: 0 }; }
  jump(C, v) { const G = this.G, p = G.p, k = this.side(C, 1) || 1, vx = C.vx, vz = C.vz, w = C.w, st = C.sS; C.door(k, WIDE * .9, 2); G.sfx('door', .5, 1.35); G.dismount(true); const [x, z] = this.at(C, k * 1.95, -.4); q.x = x; q.z = z; resolve(q, .42); p.x = q.x; p.z = q.z; C.coast(vx, vz, w, st); this.tumble(vx * .82 + Math.cos(C.ry) * k * 1.6, vz * .82 - Math.sin(C.ry) * k * 1.6, .8); this.lag = [x, z]; if (v > 6) G.hp.hurt((v - 5) * 1.25, { k: 'fall' }); }
  // DB rolls over the ground and gets up again
  tumble(vx, vz, up = .6) { const G = this.G, p = G.p, v = hyp(vx, vz); if (p.ride || G.lock) return; G.pl.auto = null; G.pl.va = null; G.arms.on = false; if (p.seat) G.pl.stand(); G.hero.stop(); this.m = { ph: 9, t: 0, T: clamp(.62 + v * .030, .7, 1.45), vx, vz, n: Math.max(1, Math.round(v * .10)), ry: v > .6 ? Math.atan2(vx, vz) : p.ry, y: 0, vy: 1.6 * up, r0: p.ry }; }
  stop() { const m = this.m; if (!m) return; this.m = null; const h = this.G.hero; if (m.ph === 9) { h.g.rotation.order = 'XYZ'; h.g.rotation.x = 0; } h.reach1 = 0; }
  // from anywhere else (a fade, a mission, a guard): everything back to normal
  reset() { const C = this.m && this.m.C || this.G.M.car; this.stop(); if (C) { C.door(1, 0); C.door(-1, 0); } }
  // ---------------------------------------------------------------- the clock. Runs after the player has moved, so it has the last word on where the body is
  after(dt) {
    const m = this.m, G = this.G, p = G.p, h = G.hero, pl = G.pl; if (!m) return; const C = m.C; if (m.ph === 9) return this.roll(dt); m.t += dt; const g = h.g;
    if (m.ph === 0) { const [x, z] = this.at(C, m.k * (C.spot || SPOT)[0], (C.spot || SPOT)[1]), d = hyp(x - p.x, z - p.z); if (d < .42 || !pl.auto && d < .8) { m.ph = 1; m.t = 0; m.x = p.x; m.z = p.z; m.tx = x; m.tz = z; pl.auto = null; } else if (!pl.auto) { if (d < 1.5 && !(m.again > 1)) { m.again = (m.again || 0) + 1; pl.auto = [[x, z]]; } else this.stop(); } else if (m.t > 5) { this.stop(); pl.auto = null; } return; }
    const face = C.ry - m.k * .95;
    if (m.ph === 1) { // at the door
      const e = ss(m.t / .22); p.x = m.x + (m.tx - m.x) * e; p.z = m.z + (m.tz - m.z) * e; p.sp = 0; p.ry += wrap(face - p.ry) * (1 - Math.exp(-dt * 13)); pl.md = p.ry; h.reach1 = ss(m.t / .18) * (1 - ss((m.t - .50) / .14)); h.reachK = m.k; if (m.t > IN.open && !m.o) { m.o = 1; C.door(m.k, WIDE); G.sfx('latch', .55, 1); G.sfx('door', .35, 1.45, .2); }
      if (m.t > IN.step) { m.ph = 2; m.x = g.position.x; m.z = g.position.z; m.y = g.position.y; m.r = g.rotation.y; h.reach1 = 0; G.mount(C, true); } return; }
    if (m.ph === 2) { const u = clamp((m.t - IN.step) / (IN.sit - IN.step), 0, 1); this.pass(m, C, u, dt); if (m.t > IN.shut && !m.s) { m.s = 1; C.door(m.k, 0, 1.5); setTimeout(() => { G.sfx('door', .6, 1.05); C.rollV += m.k * .10; }, 210); } if (m.t > IN.end) this.stop(); return; }
    if (m.ph === 3) { const u = 1 - clamp((m.t - OUT.step) / (OUT.down - OUT.step), 0, 1); if (!m.r) { const [x, z] = this.at(C, m.k * (C.spot || SPOT)[0], (C.spot || SPOT)[1]); m.x = x; m.z = z; m.y = floorY(x, z); m.r = C.ry - m.k * .3; } this.pass(m, C, u, dt); if (u <= 0) { G.dismount(true); p.x = m.x; p.z = m.z; p.ry = m.r; pl.md = p.ry; m.ph = 4; g.position.set(m.x, m.y, m.z); g.rotation.set(0, p.ry, 0); h.state = 'free'; } return; }
    if (m.ph === 4) { p.sp = 0; if (!m.s && m.t > OUT.shut) { m.s = 1; C.door(m.k, 0, 1.4); setTimeout(() => { G.sfx('door', .6, 1); C.rollV += m.k * .10; }, 220); } h.reach1 = ss((m.t - OUT.down) / .10) * (1 - ss((m.t - OUT.end + .10) / .16)); h.reachK = -m.k; if (m.t > OUT.end) this.stop(); } }
  // the way between the spot on the ground (u = 0) and the seat (u = 1)
  pass(m, C, u, dt) { const G = this.G, h = G.hero, P = h.g.position, R = h.g.rotation, [sx, sz] = this.at(C, m.k * (C.sill || SILL)[0], (C.sill || SILL)[1]), e = ss(u), a = (1 - e) * (1 - e), b = 2 * e * (1 - e), c = e * e, X = P.x, Y = P.y, Z = P.z; const x = m.x * a + sx * b + X * c, z = m.z * a + sz * b + Z * c, y = m.y * (1 - ss(u * 1.1 - .1)) + Y * ss(u * 1.1 - .1) + Math.sin(u * Math.PI) * .16; P.set(x, y, z); R.y = m.r + wrap(R.y - m.r) * ss(u * 1.25 - .1); R.x *= e; R.z *= e; if (u < 1) { h.state = 'board'; h.bu = u; h.bk = m.k; } const o = G.pl.co; o[0] = x - X; o[1] = (y - Y) * .5; o[2] = z - Z; }
  roll(dt) {
    const m = this.m, G = this.G, p = G.p, h = G.hero, g = h.g, E = Math.exp(-dt * (m.t < m.T * .7 ? 1.7 : 5)); m.t += dt; const u = clamp(m.t / m.T, 0, 1); m.vx *= E; m.vz *= E; q.x = p.x + m.vx * dt; q.z = p.z + m.vz * dt; q.hit = false; const X = q.x, Z = q.z; if (resolve(q, .42)) { const a = q.x - X, b = q.z - Z, l = hyp(a, b) || 1, n = (m.vx * a + m.vz * b) / l; if (n < 0) { m.vx -= 1.3 * n * a / l; m.vz -= 1.3 * n * b / l; } } p.x = q.x; p.z = q.z; m.vy -= 9.8 * dt; m.y = Math.max(0, m.y + m.vy * dt); if (m.y === 0 && m.vy < -1) { m.vy *= -.25; G.sfx('thump', .3, 1.2, .1); G.pl.shake(.12); } p.y = floorY(p.x, p.z); p.vy = 0; p.g = true; p.sp = 0; G.pl.md = p.ry = m.r0 + wrap(m.ry - m.r0) * ss(m.t * 7); G.pl.hy = p.y;
    if (u < 1) { h.state = 'roll'; const a = ss(u * 1.04) * Math.PI * 2 * m.n, H = .56, k = ss(m.t * 8) * (1 - ss((u - .86) / .14)); g.rotation.order = 'YXZ'; g.rotation.set(a, p.ry, 0); g.position.set(p.x - Math.sin(p.ry) * Math.sin(a) * H * k, p.y + m.y + (H - Math.cos(a) * H) * k, p.z - Math.cos(p.ry) * Math.sin(a) * H * k); if (Math.random() < dt * 22 && hyp(m.vx, m.vz) > 2) G.fx.add({ x: p.x, y: .1, z: p.z, vx: m.vx * .3, vy: .5, vz: m.vz * .3, s0: .1, s1: .5, d: .6, c: '#d9cdb4', al: .3, dr: 3 }); return; }
    this.stop(); g.rotation.set(0, p.ry, 0); h.state = 'free'; h.fresh = true; h.give(5); G.pl.slow = .6; }
}
