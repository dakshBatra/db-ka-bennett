// What has happened so far in this browser: distances, races, matches and so on. Kept only on this device, shown as a page in the passport.
import { REVISION } from 'three';
import { PLACES, BUILDINGS } from '../world/layout.js';
const KEY = 'bennett-stats', hyp = Math.hypot, NF = new Intl.NumberFormat('en-IN'), num = n => NF.format(Math.round(n || 0)), rs = n => '₹' + num(n);
const el = h => { const d = document.createElement('template'); d.innerHTML = h.trim(); return d.content.firstElementChild; };
export const far = m => m < 1000 ? `${num(m)} m` : `${(m / 1000).toFixed(m < 1e5 ? 2 : 1)} km`;
export const span = s => { s = Math.floor(s || 0); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h} h ${m} min` : m ? `${m} min` : `${s} s`; };
const lap = t => t > 0 ? `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}` : '–';
export class Stats {
  constructor(G) {
    this.G = G; this.d = {}; this.dirty = 0; this.st = 0; this.x = null; this.last = 0; try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.d) for (const k in o.d) if (Number.isFinite(o.d[k])) this.d[k] = o.d[k]; } catch (e) { }
    if (!this.d.since) this.d.since = Date.now(); const s = () => this.save(); addEventListener('pagehide', s); document.addEventListener('visibilitychange', () => { if (document.hidden) s(); }); }
  get(k) { return this.d[k] || 0; }
  add(k, n = 1) { if (n > 0 && Number.isFinite(n)) { this.d[k] = this.get(k) + n; this.dirty = 1; } }
  max(k, n) { if (Number.isFinite(n) && n > this.get(k)) { this.d[k] = n; this.dirty = 1; } }
  save() { if (!this.dirty) return; this.dirty = 0; try { localStorage.setItem(KEY, JSON.stringify({ v: 1, d: this.d })); } catch (e) { } }
  wipe() { this.d = { since: Date.now() }; this.dirty = 0; this.x = null; try { localStorage.removeItem(KEY); } catch (e) { } }
  // every frame while the game runs. Play time is real time; a gap of a second or more means the page was hidden or stopped
  update(dt) {
    const G = this.G, now = performance.now(), gap = (now - this.last) / 1000; this.last = now; if (gap < 1 && !document.hidden) this.add('time', gap);
    const r = G.p.ride, o = r || G.p, car = r && r.kind === 'car', k = car ? 'driven' : r ? 'cycled' : 'walked'; if (this.x !== null && this.on === o) { const d = hyp(o.x - this.x, o.z - this.z); if (d > 1e-4 && d < (car ? 90 : 30) * dt + .05) this.add(k, d); /* more than that is a jump to another place */ } this.on = o; this.x = o.x; this.z = o.z; if (car) this.max('top', Math.abs(r.sp) * 3.6);
    if ((this.st += dt) > 5) { this.st = 0; this.save(); } }
  // [title, icon, rows], all read at the moment the page is opened
  groups() {
    const G = this.G, g = k => this.get(k), M = G.M, b = G.race?.best || {}, sh = g('shots'), st = G.story, ch = st && Number.isFinite(st.ch) ? st.ch : null, fr = M.parts().find(p => p[0] === 'Friends');
    return [
      ['On the move', '🧭', [['Walked and run', far(g('walked'))], ['Driven', far(g('driven'))], ['Cycled', far(g('cycled'))], ['Top speed', `${num(g('top'))} km/h`]]],
      ['Missions', '🎯', [['Missions done', `${M.done.size} of ${M.JOBS.length}`], ch !== null && ['Story chapters done', `${num(ch)} of 8`], ['Hidden stars', `${G.stars.size} of ${G.STARS.length}`], ['Army base raids', num(g('raids'))]]],
      ['Campus life', '🎪', [['Places visited', `${G.stamps.size} of ${PLACES.length}`], ['Friends made', `${fr[1]} of ${fr[2]}`], ['Foods tasted', `${G.ate.size} of ${G.MENU.length}`], ['Snacks eaten', num(g('foods'))], ['Fest nights', num(g('fests'))], ['Dance battles won', num(g('dances'))]]],
      ['Cricket', '🏏', [['Matches played', num(g('matches'))], ['Matches won', num(g('cricket'))], ['Highest score', `${num(g('score'))} runs`]]],
      ['Races', '🏁', [['Races finished', num(g('races'))], ['Races won', num(G.race?.won)], ['Best, Race Circuit', lap(b.circuit)], ['Best, Campus Streets', lap(b.campus)], ['Best, Outer Road', lap(b.outer)]]],
      ['Money', '💰', [['Earned', rs(g('earned'))], ['Spent', rs(g('spent'))], ['In the pocket', rs(G.money.cash)]]],
      ['Action', '⭐', [['Highest wanted level', `${num(g('wanted'))} of 6`], ['Got away', num(g('escaped'))], ['Knocked out', num(g('kos'))], ['Shots fired', num(sh)], ['Shots on target', sh ? `${Math.min(100, Math.round(g('hits') / sh * 100))}%` : '–'], ['Rockets', num(g('rockets'))], ['Grenades and sticky bombs', num(g('nades') + g('stickies'))], ['Heavy targets destroyed', num(g('wrecks'))]]],
      g('replays') && ['Replay camera', '🎬', [['Replays watched', num(g('replays'))]]] ].filter(Boolean); }
  page(s) {
    const G = this.G, g = k => this.get(k), M = G.M, w = el('<div class="stat"></div>'), top = [[span(g('time')), 'play time'], [`${M.pct()}%`, 'of the game completed'], [far(g('walked') + g('cycled')), 'on foot and cycle'], [far(g('driven')), 'driven']];
    w.append(el(`<div class="big4">${top.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>`), el(`<div class="grp">${this.groups().map(([n, i, R]) => `<section><h3><i>${i}</i>${n}</h3><dl>${R.filter(Boolean).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>`).join('')}</div>`),
      el(`<section class="about"><h3>About this game</h3><p>Bennett Walk is a fan-made 3D game of the campus, not an official university page. It runs right in the browser, on a laptop or a phone, with nothing to install.</p><ul><li><b>${PLACES.length}</b> places to visit</li><li><b>${BUILDINGS.length}</b> buildings</li><li><b>${M.JOBS.length}</b> missions</li><li><b>${G.MENU.length}</b> foods to taste</li></ul><p>Made with JavaScript and three.js (release ${REVISION}). The campus is built from code when the game starts, and DB was modelled in Blender.</p><p class="note">Counted since ${new Date(g('since')).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}, only in this browser. Nothing is sent anywhere.</p></section>`)); s.replaceChildren(w); }
}
