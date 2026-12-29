// A few extra sounds for driving and for the guards, loaded the first time one of them is needed.
import scrape from '../../audio/c_scrape.mp3'; import radio from '../../audio/c_radio.mp3'; import bash from '../../audio/c_bash.mp3'; import free from '../../audio/c_free.mp3'; import brake from '../../audio/c_brake.mp3';
const F = { scrape, radio, bash, free, brake }; let asked = false;
export function wake(G) { const S = G.S; if (asked || !S.x) return; asked = true; for (const k in F) (async () => { try { const f = F[k], ab = typeof f === 'string' ? await (await fetch(f)).arrayBuffer() : f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength); S.buf['c_' + k] = await S.x.decodeAudioData(ab); } catch (e) { } })(); }
export function hear(G, k, v = 1, rate = 1, gap = .1) { if (!asked) wake(G); if (!G.inside) G.S.play('c_' + k, v, rate, gap); }
