// When the graphics chip gives up (too little memory, a driver restart): save, take one level less, open the page again and stand DB where he was.
const KEY = 'bennett-walk-back', LESS = { ultra: 'high', high: 'medium', medium: 'low', low: 'low' }, SPAN = 3e5;
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, write = o => { try { sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };
const card = (title, text, label) => { document.querySelector('.rescue')?.remove(); const d = document.createElement('div'); d.className = 'rescue'; d.setAttribute('role', 'alert'); const b = document.createElement('b'), p = document.createElement('p'); b.textContent = title; p.textContent = text; d.append(b, p); if (label) { const q = document.createElement('button'); q.textContent = label; const on = () => location.reload(); q.onclick = on; d.append(q); setTimeout(() => { q.focus(); addEventListener('pointerdown', on, true); addEventListener('keydown', e => /Enter|Space/.test(e.code) && on(), true); }, 400); } document.body.append(d); };
// the very first step: a browser that has switched 3D off for this page gets a calm word and a button, not an empty page
// "first corner decides" for flat values: Metal's own order. Without it the browser rebuilds the index list of every mesh on every draw, and that took over 10 GB of graphics memory
const first = r => { const e = r.getContext().getExtension('WEBGL_provoking_vertex'); if (e) e.provokingVertexWEBGL(e.FIRST_VERTEX_CONVENTION_WEBGL); return r; };
export const opened = make => { try { return first(make()); } catch (e) { card('Graphics are taking a break', 'Your progress is saved. Close a few other tabs, then try again.', 'Try again'); throw e; } };
export function rescue(cv, G, gfx) {
  let gone = false;
  cv.addEventListener('webglcontextlost', e => {
    e.preventDefault(); if (gone) return; gone = true; gfx.dead = gfx.hold = true; const now = Date.now(), o = read(), L = (o.at || []).filter(t => now - t < SPAN); L.push(now); let spot = G.live ? null : o.spot || null; /* lost again while opening: the first spot still counts */
    try { if (G.live) { G.save(); if (G.arms.X && G.arms.X.save) G.arms.X.save(); const p = G.inside && G.door ? G.door : G.p; spot = [p.x, p.z, G.pl.yaw, G.mood]; } } catch (q) { console.warn(q); }
    if (gfx.mode === 'auto') gfx.auto = Math.max(0, gfx.lv - 1); else gfx.mode = LESS[gfx.mode]; gfx.save(); write({ at: L, spot, now }); const loose = () => { if (G.input) G.input.resume = false; if (document.pointerLockElement) document.exitPointerLock(); }; document.addEventListener('pointerlockchange', loose); loose(); /* the mouse belongs to the card now */
    const again = L.length <= 2; card('Graphics restarted', 'Your progress is saved.', again ? '' : 'Continue'); if (again) setTimeout(() => location.reload(), 1100);
  });
}
// after such a restart: straight back into the walk, at the same spot
export function back(G) {
  const o = read(), s = o.spot; if (!s || Date.now() - o.now > 6e5) return; write({ at: o.at }); /* used once */ const q = G.free(s[0], s[1], .5), x = q.x, z = q.z; G.heroTitle = false; G.live = true; G.mood = s[3]; G.sky.to(G.mood, true); G.ui.title(false); G.ui.show(true); G.pl.put(x, z, s[2] + Math.PI); G.pl.yaw = s[2]; G.claude.x = x + 1.2; G.claude.z = z + .8; G.hud(); if (G.S.band) G.S.band.feel = G.mood; if (!G.ui.touch) G.input.resume = true;
}
