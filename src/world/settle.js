// The world has been drawn from the small plan. Now every list the game uses while running is moved to the big plan, once.
import { SP, at, rect, hold } from './spread.js';
import * as L from './layout.js'; import * as R from './registry.js';
export function settle(S) {
  const ob = (o, k = '') => { const h = o.sh; [o.x, o.z] = h ? [o.x + h[0], o.z + h[1]] : at(o.x, o.z); }, box = o => { const w = Math.max(o.x1 - o.x0, o.z1 - o.z0), h = o.sh || (w < 9 ? (a => [a[0] - (o.x0 + o.x1) / 2, a[1] - (o.z0 + o.z1) / 2])(at((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2)) : null), r = h ? [o.x0 + h[0], o.x1 + h[0], o.z0 + h[1], o.z1 + h[1]] : rect(o.x0, o.x1, o.z0, o.z1); [o.x0, o.x1, o.z0, o.z1] = r; }, any = o => o.x0 !== undefined ? box(o) : ob(o), four = a => { const r = rect(a[0], a[1], a[2], a[3]); for (let i = 0; i < 4; i++) a[i] = r[i]; };
  const fix = new Set(); for (const l of [L.BUILDINGS, L.ROADS, L.PLAZAS, L.PLACES, L.solids, R.SPOTS, R.SEATS, R.STEAM, R.DOORS, R.BARE, R.PEOPLE, S.trees, [L.CIRCLE, L.FENCE, L.FIELD, L.CRICKET, L.RANGE, L.TRACK, L.CIRCUIT, L.POOL, L.BOUNDS, L.WALL]]) for (const o of l) { if (fix.has(o)) continue; fix.add(o); any(o); }
  for (const a of L.LAWNS) four(a); for (const a of L.OUT) four(a); for (const a of R.LAMPS) [a[0], a[1]] = at(a[0], a[1]);
  for (const l of S.L.values()) for (const e of l) { const h = e[7]; [e[0], e[2]] = h ? [e[0] + h[0], e[2] + h[1]] : at(e[0], e[2]); }
  L.regrid(); SP.on = false;
}
