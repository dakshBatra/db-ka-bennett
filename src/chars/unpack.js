// Turns a packed .dbm model (tools/pack.py) back into a normal .glb in memory.
const NC = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
export function unpack(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), hn = dv.getUint32(0, true), { j, a, m } = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + hn))); let p = 4 + hn; const views = [], parts = []; let size = 0;
  const add = b => { const byteOffset = size, byteLength = b.byteLength, pad = (4 - byteLength % 4) % 4; parts.push([byteOffset, new Uint8Array(b.buffer, b.byteOffset, byteLength)]); size += byteLength + pad; views.push({ buffer: 0, byteOffset, byteLength }); return views.length - 1; };
  const planes = (n, c) => { const N = n * c, o = new Uint16Array(N), lo = p, hi = p + N; for (let k = 0; k < c; k++) { let v = 0; for (let i = 0, q = k * n; i < n; i++, q++) { const z = u8[lo + q] | u8[hi + q] << 8; v = v + ((z >>> 1) ^ -(z & 1)) & 65535; o[i * c + k] = v; } } p += N * 2; return o; };
  a.forEach((h, i) => {
    const { n, c, k } = h; let r;
    if (k === 'q') { const q = planes(n, c); r = new Float32Array(n * c); for (let x = 0; x < r.length; x++) r[x] = h.lo[x % c] + q[x] * h.s[x % c]; }
    else if (k === 'o') { const q = planes(n, 2); r = new Float32Array(n * 3); for (let x = 0; x < n; x++) { let X = q[x * 2] / 1023 - 1, Y = q[x * 2 + 1] / 1023 - 1; const Z = 1 - Math.abs(X) - Math.abs(Y); if (Z < 0) { const t = X; X = (1 - Math.abs(Y)) * (t >= 0 ? 1 : -1); Y = (1 - Math.abs(t)) * (Y >= 0 ? 1 : -1); } const l = Math.hypot(X, Y, Z) || 1; r[x * 3] = X / l; r[x * 3 + 1] = Y / l; r[x * 3 + 2] = Z / l; } }
    else if (k === 'w' || k === 'j') { r = k === 'w' ? new Float32Array(n * c) : new Uint8Array(n * c); const f = k === 'w' ? 1 / 255 : 1; for (let y = 0; y < c; y++) for (let x = 0; x < n; x++) r[x * c + y] = u8[p + y * n + x] * f; p += n * c; }
    else if (k === 'i') r = planes(n, c);
    else { const b = n * c * NC[h.t]; r = u8.slice(p, p + b); p += b; }
    j.accessors[i].bufferView = add(r);
  });
  (m || []).forEach((n, i) => { j.images[i].bufferView = add(u8.slice(p, p + n)); p += n; });
  j.bufferViews = views; j.buffers = [{ byteLength: size }]; const s = new TextEncoder().encode(JSON.stringify(j)), sn = s.length + 3 & ~3, out = new Uint8Array(28 + sn + size), o = new DataView(out.buffer);
  o.setUint32(0, 0x46546C67, true); o.setUint32(4, 2, true); o.setUint32(8, out.length, true); o.setUint32(12, sn, true); o.setUint32(16, 0x4E4F534A, true); out.fill(32, 20, 20 + sn); out.set(s, 20); o.setUint32(20 + sn, size, true); o.setUint32(24 + sn, 0x004E4942, true); for (const [at, b] of parts) out.set(b, 28 + sn + at); return out.buffer;
}
