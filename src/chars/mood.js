// How people feel about what DB does on foot: a gun pointed at them, a gun in the hand, somebody lying on the ground, a push in the back.
import { floorY } from '../play/floor.js';
const PLEAD = ['Okay, okay! Easy!', 'Please, do not shoot!', 'Take it easy!', 'My hands are up!', 'I did not see anything!'], WARY = ['Is that real?', 'Why do they have that?', 'Let us go. Now.', 'I am leaving.'], FOUND = ['Somebody, help!', 'Oh no. Oh no!', 'Please, somebody help!', 'What happened here?'], BUMP = ['Hey! Watch it!', 'Excuse me!', 'Careful!', 'Look where you run!', 'Easy!'];
const pick = a => a[Math.random() * a.length | 0], R = Math.random, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const can = q => !(q.hide || q.dead || q.in || q.play || q.guard || q.law || q.cop || q.call || q.aid || q.hm), idle = q => can(q) && !q.busy && !(q.flee > 0);
export const mood = {
  mood(dt, G) {
    const S = G.arms && G.arms.X, P = G.p, M = this.mo ||= { q: null, t: 0, cool: 0, tick: 0, say: 0, push: 0 }; M.say = Math.max(0, M.say - dt); M.cool = Math.max(0, M.cool - dt); M.push = Math.max(0, M.push - dt);
    if (!G.live || G.lock || G.inside || G.partying || G.pmode || P.ride) { M.q = null; return; }
    const gun = S && S.id && !S.out && !G.M.cur && !S.range.inside(P.x, P.z); if (gun && S.ads > .6) this.aimed(M, dt, G); else M.q = null;
    if (P.sp > 3 && M.push <= 0) this.push(M, G); if ((M.tick -= dt) > 0) return; M.tick = .25; if (gun) this.wary(M, G); this.found(M, G);
  },
  // the one in the sights puts the hands up and keeps them up; whoever sees it gets away
  aimed(M, dt, G) {
    const e = G.cam.matrixWorld.elements, c = G.cam.position, fx = -e[8], fy = -e[9], fz = -e[10], P = G.p; let w = null, b = 17;
    for (const q of this.N) { if (!can(q) || q.busy === 'down' || q.far > 15) continue; const x = q.x - c.x, y = floorY(q.x, q.z) + (q.sit ? .8 : 1.15) - c.y, z = q.z - c.z, a = x * fx + y * fy + z * fz; if (a < 1 || a > b + 4) continue; const o = Math.hypot(x - fx * a, z - fz * a), v = Math.abs(y - fy * a); if (o > .5 || v > .95 || (q.x - P.x) * fx + (q.z - P.z) * fz < .3 || q.far >= b) continue; w = q; b = q.far; }
    if (!w || !G.law.clearLine(P.x, P.z, w.x, w.z)) { M.q = null; return; } if (w !== M.q) { M.q = w; M.t = 0; } M.t += dt; if (M.t < .28) return;
    if (w.busy === 'handsup' || w.busy === 'cower') { w.bt = Math.max(w.bt, 1.3); w.bx = P.x; w.bz = P.z; w.scared = 1; return; } if (w.busy || w.flee > 0) return;
    const far = w.far > 9 && !w.sit && !w.staff && R() < .35; if (!this.react(w, far ? 'flee' : 'handsup', { x: P.x, z: P.z, t: far ? 5 : 2.2, f: .7 })) return; w.scared = 1; if (M.say <= 0) { M.say = 2.4; G.say(w, pick(PLEAD), 2, 2); }
    if (M.cool > 0) return; M.cool = 7; let n = 0; for (const q of this.N) { if (q === w || !idle(q) || q.sit || q.staff || n >= 5 || Math.hypot(q.x - w.x, q.z - w.z) > 9) continue; n++; this.later.push({ q, k: R() < .7 ? 'flee' : 'cower', t: .25 + R() * .8, x: P.x, z: P.z }); }
  },
  // a gun in the hand, not pointed at anybody: people in front look twice, some walk off
  wary(M, G) {
    const P = G.p; for (const q of this.N) { if (q.far > 7 || !idle(q) || q.sit || q.staff || q.wr > G.t) continue; const a = Math.atan2(P.x - q.x, P.z - q.z); if (Math.abs(wrap(a - q.ry)) > 1.3) continue; q.wr = G.t + 25; const r = R(); if (r < .2) continue; q.stare = 1 + R() * 1.4; q.bx = P.x; q.bz = P.z; q.hi = 0; q.met = 16; if (M.say <= 0 && R() < .5) { M.say = 4; G.say(q, pick(WARY), 2, 2); } if (r > .5) this.later.push({ q, k: 'flee', t: q.stare, x: P.x, z: P.z }); return; }
  },
  // somebody walks by and finds a person on the ground: shock, a few stand there, one kneels down, others run
  found(M, G) {
    const D = this.D; if (!D || !D.length) return; M.i = ((M.i || 0) + 1) % D.length; const p = D[M.i]; if (p.hide || !p.dead || p.rot < 2.5 || p.bs === -1 || p.far > 60) return; let n = 0, help = 0; for (const q of this.N) { if (q.aid === p) help++; if (q.stare > 0 && q.sawB === p) n++; }
    for (const q of this.N) { if (!idle(q) || q.sit || q.staff || q.sawB === p || q.stare > 0) continue; const X = p.x - q.x, Z = p.z - q.z, d = Math.hypot(X, Z); if (d > 8 || d > 3 && Math.abs(wrap(Math.atan2(X, Z) - q.ry)) > 1.4) continue; q.sawB = p; const r = R(); if (M.say <= 0 && q.far < 26) { M.say = 3; G.say(q, pick(FOUND), 2.2, 2); }
      if (r < .3 || n > 4 || G.arms && G.arms.X.id && !G.arms.X.out && q.far < 9) this.react(q, 'flee', { x: p.x, z: p.z, t: 4 + R() * 3 }); else if (r < .5 && !help) { q.aid = p; q.at = .8; q.aq = 0; q.ak = 0; q.ag = Math.atan2(-X, -Z); } else { q.stare = 3.5 + R() * 4; q.bx = p.x; q.bz = p.z; this.later.push({ q, k: 'flee', t: q.stare + .1, x: p.x, z: p.z }); } return; }
  },
  // running into somebody: a stumble, a turn, a word. DB loses a little speed, but never in a chase or a mission
  push(M, G) {
    const P = G.p, s = Math.sin(P.ry), c = Math.cos(P.ry); for (const q of this.N) { if (q.far > .95 || q.hide || q.dead || q.in || q.play || q.guard || q.law || q.cop || q.call || q.busy || q.sit || q.staff) continue; const X = q.x - P.x, Z = q.z - P.z; if (X * s + Z * c < 0 && q.far > .45) continue; M.push = .1; const f = Math.min(.8, .12 + P.sp * .06); if (!this.react(q, 'hit', { x: P.x, z: P.z, f })) continue; q.nudge = 1; if (!G.law.level && !G.M.cur) P.sp *= .7; G.sfx('thump', .16, 1.2, .1); if (M.say <= 0) { M.say = 1.6; G.say(q, pick(BUMP), 1.8, 2); } return; }
  },
};
