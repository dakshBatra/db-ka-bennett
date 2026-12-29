// All the cars on campus that DB can take: normal ones for anybody, and hidden supercars that need the Key Cloner.
import { Racer } from './racer.js'; import { Q } from '../engine/clay.js'; import { at as big } from '../world/spread.js'; import { LOT } from '../world/cars.js';
import cloneSnd from '../../audio/c_clone.mp3'; import wrenchSnd from '../../audio/c_wrench.mp3';
const KEY = 'bennett-garage', hp = Math.PI / 2, hyp = Math.hypot;
const NORMAL = { sc: 1.1, tk: .86, tops: [0, 8, 14, 20, 27, 36], pull: [0, 8.4, 6.6, 5.2, 4.1, 3.2], drag: .003, back: 11, max: 25, boost: 29, grip: .84, turn: 4.3, soft: 1.7, hum: .8, pops: 0 };
const SUPER = { body: 'race', roof: 1, sc: 1.24, tk: 1.09, wide: 1.05, tops: [0, 14, 23, 32, 42, 60], pull: [0, 14.2, 12, 10.4, 9.2, 8.2], drag: .0019, back: 18, max: 48, boost: 58, grip: 1.12, soft: .7 };
const bay = i => { const p = (LOT.z1 - LOT.z0 - .8) / 11, l = i < 11; return [l ? LOT.x0 + 2.75 : LOT.x1 - 2.75, LOT.z0 + .4 + (i % 11 + .5) * p, l ? hp : -hp]; };
// small-plan coordinates; the first place with room is taken
const FREE = [
  { body: 'hatch', col: '#7c2320', dot: '#b4574f', name: 'Red Hatchback', tk: .84, at: [bay(2), bay(5), bay(9)] }, { body: 'sedan', col: '#23344a', dot: '#5b86bd', name: 'Blue Sedan', max: 28, at: [bay(16), bay(13), bay(20)] },
  { body: 'suv', col: '#d8d9d6', dot: '#9aa3a8', name: 'White SUV', tk: .89, at: [[97.2, -34.8, Math.PI], [97.2, -52, Math.PI], [97.2, 38, Math.PI]] }, { body: 'hatch', col: '#c98f2b', dot: '#d9a441', name: 'Yellow Hatchback', tk: .84, at: [[43.1, 101.5, Math.PI], [43.1, 84.4, Math.PI], [43.1, 200, Math.PI]] },
  { body: 'sedan', col: '#8d9195', dot: '#8d9195', name: 'Silver Sedan', max: 28, at: [[24.9, -184.5, 0], [24.9, -216, 0], [24.9, -202, 0]] }, { body: 'suv', col: '#2c4a38', dot: '#4d8064', name: 'Green SUV', tk: .89, at: [[-61.2, 28, 0], [-61.2, -40, 0], [-61.2, 46, 0]] },
  { body: 'sedan', col: '#1c1e21', dot: '#6b7076', name: 'Black Sedan', max: 28, at: [[43.1, 300, Math.PI], [43.1, 326, Math.PI], [43.1, 372, Math.PI]] }];
const HIDDEN = [{ id: 'comet', name: 'Comet', col: '#b8570c', dot: '#f08a24', nose: .045, tail: .01, rim: '#33363a', where: 'behind N Block', at: [-104, 53] }, { id: 'falcon', name: 'Falcon', col: '#0d2f6e', dot: '#3f86dc', nose: .055, tail: .03, slim: 1, wing: 2, rim: '#c9a24a', where: 'behind C12, in the far north-east', at: [143, -226] },
  { id: 'monsoon', name: 'Monsoon', col: '#3a1557', dot: '#9a63d6', nose: .05, tail: .04, wing: 1, rim: '#c4c7ca', where: 'by the west road, past the Running Track', at: [-126, 205] }, { id: 'kestrel', name: 'Kestrel', col: '#d5d8d6', dot: '#8f9a9e', nose: .06, tail: .015, slim: 1, rim: '#1f2124', where: 'deep inside the Container Yard', at: [86, 424] }];
export class Garage {
  constructor(G) { this.G = G; this.L = []; this.open = new Set(); this.hid = false; this.cl = null; }
  build() {
    const G = this.G, add = (o, x, z, ry) => { const r = new Racer(G.scene, x, z, ry, o); r.home = [x, z, ry]; r.id = o.id; r.where = o.where; this.L.push(r); G.rides.push(r); return r; }, fits = (x, z, ry) => G.M.car.fits(x, z, ry);
    for (const o of Q.low ? FREE.slice(0, 4) : FREE) for (const [x, z, ry] of o.at) { const [X, Z] = big(x, z); if (!fits(X, Z, ry)) continue; add({ ...NORMAL, ...o }, X, Z, ry); break; }
    // hidden: near the wished place, where the car can also roll out forwards
    for (const o of HIDDEN) { const [x, z] = big(...o.at); let b = null; for (let i = 0; i < 260 && !b; i++) { const a = i * 2.4, d = i * .09, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; for (let k = 0; k < 8 && !b; k++) { const ry = k * Math.PI / 4; if ([0, 3, 6, 9].every(q => fits(X + Math.sin(ry) * q, Z + Math.cos(ry) * q, ry)) && G.nav.path(G.p.x, G.p.z, X, Z)) b = [X, Z, ry]; } } if (b) { const r = add({ ...SUPER, ...o }, ...b); r.lock = r.hush = true; } }
    try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && Array.isArray(s.open)) for (const r of this.L) if (r.id && s.open.includes(r.id)) { this.open.add(r.id); r.lock = r.hush = false; } } catch (e) { } }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, open: [...this.open] })); } catch (e) { } }
  wipe() { this.open.clear(); this.cl = null; for (const r of this.L) { if (r.id) r.lock = r.hush = true; r.put(...r.home); } try { localStorage.removeItem(KEY); } catch (e) { } }
  // what DB can do next to one of these cars
  prompt(r) {
    if (this.wr && this.wr.r === r && this.wr.t > .35) return { icon: '🔧', label: `Repairing ${Math.min(99, Math.floor(this.wr.t / 3 * 10) * 10)}%`, sub: 'stand still', key: 'F', act: () => { } };
    if (r === this.G.M.car) return null; const act = () => this.key(r); if (this.cl && this.cl.r === r) return { icon: '📡', label: `Copying the key ${Math.min(99, Math.floor(this.cl.t / 2 * 5) * 20)}%`, sub: 'stand still', key: 'F', act: () => { } };
    if (r.lock) return this.G.M.has('cloner') ? { icon: '📡', label: 'Copy the key', sub: r.name, key: 'F', act } : { icon: '🔒', label: 'Locked', sub: 'needs the Key Cloner', key: 'F', act }; return { icon: r.id ? '🏎️' : '🚗', label: r.dead ? 'Broken' : 'Get in', sub: r.dead ? 'find another one' : r.name, key: 'F', act: () => this.G.ent.go(r) }; }
  key(r) {
    const G = this.G, M = G.M, p = G.p; if (this.cl || !r.lock) return; if (M.has('cloner')) { if (p.seat) return; this.cl = { r, t: 0, x: p.x, z: p.z, n: 0 }; G.pl.auto = null; return; }
    const j = M.job('clone'), t = M.job('test'), first = !M.has('car'); G.ui.dialog({ name: 'Claude', color: '#d97757', text: `A ${r.name}, and nobody else knows it is here. It is locked, and only a Key Cloner opens it. You win one in the mission Signal Hunt.${first ? ' For that you need your own sports car first: win the Test Drive.' : ' It is a hard one.'}`, choices: [{ t: 'Show me the way', fn: () => { if (!M.cur) M.way(first ? t : j); } }, { t: 'Later' }] }); }
  beep(v, r) { const G = this.G, S = G.S; if (!this.asked && S.x) { this.asked = 1; (async () => { try { const f = cloneSnd, a = typeof f === 'string' ? await (await fetch(f)).arrayBuffer() : f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength); S.buf.c_clone = await S.x.decodeAudioData(a); S.play('c_clone', v, r, .1); } catch (e) { } })(); } else S.play('c_clone', v, r, .1); }
  // the wrench: stand still beside a damaged car and it gets repaired
  tool(v, r) { const S = this.G.S; if (S.buf && S.buf.c_wrench) return S.play('c_wrench', v, r, .1); if (this.ask2 || !S.x) return; this.ask2 = 1; (async () => { try { const f = wrenchSnd, a = typeof f === 'string' ? await (await fetch(f)).arrayBuffer() : f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength); S.buf.c_wrench = await S.x.decodeAudioData(a); S.play('c_wrench', v, r, .1); } catch (e) { } })(); }
  mend(dt) {
    const G = this.G, p = G.p, h = G.hero, w = this.wr, drop = () => { if (this.wr) { this.wr = null; h.reach1 = 0; } }; if (!(G.M.has('wrench') || this.lend) || p.ride || p.seat || G.lock || G.busy || this.cl || p.sp > .3) return drop();
    let b = null, m = 3.3; for (const r of G.rides) { if (r.kind !== 'car' || r.lock || !(r.dead || r.hp < 75)) continue; const d = hyp(r.x - p.x, r.z - p.z); if (d < m) { m = d; b = r; } } if (!b) return drop(); if (!w || w.r !== b) { this.wr = { r: b, t: 0, n: 0 }; return; }
    w.t += dt; if (w.t < .35) return; h.reach1 = Math.min(1, (w.t - .35) * 4); h.reachK = 1; if (w.t > .4 + w.n * .8) { w.n++; this.tool(.55, .95 + w.n * .04); } if (w.t < 3) return; drop(); b.hp = 100; b.dead = 0; G.sfx('latch', .6, 1); G.S.sparkle(.5); G.ui.toast('🔧', 'Good as new', b.name || 'Your car is repaired', '#4d8f5b', 2.6); }
  copy(dt) {
    const G = this.G, c = this.cl, p = G.p, h = G.hero, stop = () => { this.cl = null; h.reach1 = 0; }; if (p.ride || G.lock || G.busy) return stop(); if (hyp(p.x - c.x, p.z - c.z) > .6) { stop(); return G.ui.tip('Stand still while the key is being copied.', 3); }
    c.t += dt; h.reach1 = Math.min(1, c.t * 5); h.reachK = 1; if (c.t > c.n * .7) { c.n++; this.beep(.6, 1 + c.n * .06); } if (c.t < 2) return; stop(); const r = c.r; r.lock = r.hush = false; r.wink = 1; this.open.add(r.id); this.save(); G.sfx('latch', .6, .9); G.S.sparkle(.6); G.ui.toast(r.o.wing ? '🏁' : '🏎️', `The ${r.name} is yours`, 'It stays yours, and it is on your map', r.col, 4.5); }
  update(dt) {
    const G = this.G, p = G.p, m = G.ent.m, me = p.ride; if (this.cl) this.copy(dt); this.mend(dt);
    // inside a closed car nobody can be seen
    const hid = !!(me && me.shut && !(m && (m.ph === 2 && m.t < 1.12 || m.ph === 3 && m.t > .52))); if (hid !== this.hid) { this.hid = hid; G.claude.g.visible = !hid; }
    for (const r of this.L) { const d = hyp(r.x - p.x, r.z - p.z), on = d < (r.g.visible ? 145 : 138); if (on !== r.g.visible) r.g.visible = on; r.swing(dt); if (r.run) r.roll(dt, G); if (r.wink) { r.wink = Math.max(0, r.wink - dt); r.lH.g.visible = Math.sin(r.wink * 12) > 0 && r.wink > 0; r.lH.m.opacity = 1; } if (r.dead && r !== me && d > 90 && !G.law.shown(r.x, r.z)) r.put(...r.home); }
  }
}
