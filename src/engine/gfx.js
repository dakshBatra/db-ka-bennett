// The Graphics setting: Auto, Low, Medium, High and Ultra, and getting every shader and shape ready before it is needed.
import * as THREE from 'three';
import { U, Q, setUltra } from './clay.js';
//          full pipeline, share of the screen's pixels
const LV = [[0, .55], [0, .7], [0, .85], [0, 1], [1, .85], [1, 1]], AT = { low: 1, medium: 3, high: 5, ultra: 5 }, KEY = 'bennett-walk-gfx', FINE = [1, .9, .8, .7], wait = ms => new Promise(r => setTimeout(r, ms));
export class Gfx {
  constructor(G, r, scene, cam, P, phone) {
    Object.assign(this, { G, r, scene, cam, P, phone }); this.names = phone ? ['auto', 'low', 'medium', 'high'] : ['auto', 'low', 'medium', 'high', 'ultra']; let s = {}; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { } this.mode = this.names.includes(s.mode) ? s.mode : 'auto'; this.lv = this.auto = Number.isInteger(s.lv) && s.lv >= 0 && s.lv < 6 ? s.lv : phone ? 3 : 5; if (this.mode !== 'auto') this.lv = AT[this.mode];
    this.hold = false; this.T = new Float32Array(240); this.fresh();
  }
  fresh() { this.n = 0; this.sum = 0; this.rest = 4000; this.good = 0; this.was = 0; this.top = 5; this.block = 0; this.slow = 0; this.fine = 1; this.ft = 0; }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ mode: this.mode, lv: this.auto })); } catch (e) { } }
  apply() { const [hd, k] = LV[this.lv]; this.P.hd = !!hd; this.P.ultra = Q.ultra; this.P.scale = Q.ultra ? FINE[this.fine] : k; this.G.resize(); }
  // pixels per point: Ultra uses the screen's own, within reason on very large screens
  ratio(w, h) { const d = devicePixelRatio || 1; return this.phone ? Math.min(d, 1.5) : Q.ultra ? Math.min(d, 2, Math.max(1, Math.sqrt(5.3e6 / (w * h)))) : Math.min(d, 1.75); }
  parts(on) { setUltra(on); this.G.sky.setUltra(on); this.G.W.ultra(on); this.sharp(on ? 16 : 0); }
  sharp(a) { // finer textures at a slant, without sending them again
    const gl = this.r.getContext(), e = this.r.extensions.get('EXT_texture_filter_anisotropic'); if (!e) return; const max = this.r.capabilities.getMaxAnisotropy(); for (const [u, usual] of [['tA', 8], ['tN', 8], ['tLeaf', 4]]) { const t = U[u].value; if (!t) continue; const v = Math.min(max, a || usual), p = this.r.properties.get(t).__webglTexture; t.anisotropy = v; if (!p) continue; const ty = t.isDataArrayTexture ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D; this.r.state.activeTexture(gl.TEXTURE0); this.r.state.bindTexture(ty, p); gl.texParameterf(ty, e.TEXTURE_MAX_ANISOTROPY_EXT, v); }
  }
  async set(mode) {
    if (!this.names.includes(mode) || mode === this.mode) return; this.mode = mode; this.lv = mode === 'auto' ? this.auto : AT[mode]; this.fresh(); this.save(); if (this.busy) return; this.busy = true;
    try { for (;;) { const want = this.mode === 'ultra'; if (want !== Q.ultra) { this.hold = true; this.G.ui.toast('🖥️', want ? 'Ultra graphics' : 'Changing the picture', 'One moment…', '#8a63d2', 1.6); await wait(60); this.parts(want); this.apply(); await this.ready(); } else this.apply(); if ((this.mode === 'ultra') === Q.ultra) break; } } finally { this.hold = !!this.dead; this.busy = false; this.fresh(); }
  }
  // every shader made and every shape drawn once, so nothing has to be prepared in the middle of a walk
  async ready(tick) {
    if (this.dead) return;
    this.late(); const { r, scene, cam, P } = this, old = r.getRenderTarget(); r.setRenderTarget(P.main); r.compile(scene, cam); r.setRenderTarget(old); const t0 = performance.now(); this.took = [0, 0, 0]; while (performance.now() - t0 < (this.phone ? 5000 : 12000) && r.info.programs.some(p => !p.isReady())) { await wait(16); tick && tick(); }
    if (this.dead) return; this.took[1] = Math.round(performance.now() - t0); this.show(); this.free(); this.took[2] = Math.round(performance.now() - t0);
  }
  // what flies about when a gun fires is made now, not at the first shot; its sounds still wait for the first gun
  late() { const X = this.G.arms && this.G.arms.X; if (!X || !X.kit || X.marks) return; const k = X.kit; try { k.call(X); X.one('pistol'); for (const id of this.G.arms.owned()) X.one(id); } catch (e) { console.warn(e); } X.kit = () => { k.call(X); if (X.sounds) X.sounds(); }; }
  // the big pictures are on the graphics chip now: their second copy in the page's own memory can go
  free() { const F = this.G.crowd && this.G.crowd.F, u = F && F.u || {}; for (const e of [U.tA, U.tN, u.tBd, u.tHd]) { const t = e && e.value, i = t && t.image; if (i && i.data && this.r.properties.get(t).__version === t.version) t.image = { width: i.width, height: i.height, depth: i.depth, data: null }; } }
  show() {
    const { r, scene, cam, P } = this, back = []; scene.traverse(o => { if (o.isLight) return; const e = [o, o.visible, o.frustumCulled, o.count, o.geometry && o.geometry.instanceCount]; back.push(e); o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && !o.count) o.count = 1; if (o.geometry && o.geometry.isInstancedBufferGeometry && !o.geometry.instanceCount) o.geometry.instanceCount = 1; });
    const sky = this.G.sky; if (sky) sky.far.shadow.needsUpdate = true; r.setRenderTarget(P.main); r.setScissor(0, 0, 2, 2); r.render(scene, cam); r.setRenderTarget(null); for (const [o, v, f, c, i] of back) { o.visible = v; o.frustumCulled = f; if (o.isInstancedMesh) o.count = c; if (i !== undefined) o.geometry.instanceCount = i; } if (sky) sky.fp.x = 1e4;
  }
  // Auto follows what this machine can do: down soon, up again rarely, and never back and forth
  frame(ms) {
    const G = this.G; if (!G.live || document.hidden || ms > 250 || this.hold) return; const o = G.p; if (Math.abs(o.x - this.px) + Math.abs(o.z - this.pz) > .004 && !G.busy) this.idle = 0; else this.idle = (this.idle || 0) + ms; this.px = o.x; this.pz = o.z;
    if (this.up) { if (this.mode !== 'auto') this.up = 0; else if (this.idle > 900) { this.up = 0; this.lv = this.auto = Math.min(5, this.lv + 1); this.rest = 3000; this.apply(); this.save(); } else if (this.rest <= 0 && this.n > 230) this.n = this.sum = 0; } if (this.rest > 0) { this.rest -= ms; this.n = this.sum = 0; return; } this.T[this.n++] = ms; this.sum += ms; if (this.sum < 1800 && this.n < 240) return;
    const a = this.T.subarray(0, this.n).sort(), med = a[this.n >> 1], hi = a[Math.floor(this.n * .9)]; this.n = this.sum = 0;
    if (this.mode === 'ultra' && !this.still) { // Ultra keeps every effect; only its sharpness gives way a little when the screen's rhythm is missed
      const to = (d, rest) => { this.fine += d; this.rest = rest; this.good = 0; this.apply(); }; if (this.block > 0) this.block--; const w = this.was; this.was = 0;
      if (w && med > w * .93) { this.block = 60; to(-1, 2500); return; } if (med > 20 && this.fine < 3 && !this.block) { if (++this.ft > 1) { this.ft = 0; this.was = med; to(1, 1200); return; } } else this.ft = 0;
      if (med < 17.2 && hi < 18.5) this.good++; else this.good = 0; if (this.good > 34 && this.fine && (this.ups = (this.ups || 0) + 1) < 3) { to(-1, 1500); return; } }
    if (this.mode === 'ultra') { if (med > 35) this.slow++; else this.slow = 0; if (this.slow > 2 && !this.told) { this.told = true; G.ui.toast('🖥️', 'Want it smoother?', 'High runs faster on this laptop. It’s in Settings.', '#8a63d2', 7); } return; }
    if (this.mode !== 'auto') return; this.block -= 1; // a richer level makes the graphics chip start over for a moment, so that waits until DB stands still
    const go = (d, rest) => { if (d < 0 || w) this.lv = this.auto = Math.max(0, Math.min(5, this.lv + d)); this.rest = rest; this.good = 0; if (d < 0) this.up = 0; else if (!w) { this.up = 1; return; } this.apply(); this.save(); }, w = this.was;
    if (w) { this.was = 0; if (med > w * .93) { this.block = 400; return go(1, 3000); } } // fewer pixels did not help (a 30 fps battery saver, say): put the nicer picture back
    this.bad = med > 21.5 ? (this.bad || 0) + 1 : 0; // one bad moment (another program busy, say) is no reason yet
    if (this.bad > 1 && this.lv > 0 && this.block <= 0) { this.bad = 0; this.was = med; this.top = this.lv - 1; this.tries = (this.tries || 0) + 1; this.good = 0; return go(-1, 1500); }
    if (med < 17.6 && hi < 20) this.good++; else this.good = 0; if (this.good >= (this.lv < this.top ? 6 : 30) && this.lv < 5 && (this.lv < this.top || (this.tries || 0) < 2)) { if (this.lv >= this.top) this.top = this.lv + 1; go(1, 1500); }
  }
}
