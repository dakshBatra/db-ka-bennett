// The campus was first drawn squeezed together. Here it is pulled apart: every building, court and stall keeps its shape,
// and only the roads, lawns and empty strips between them grow. All builders still speak the small plan; T() turns it into the big one.
const ramp = (P, v) => { if (v <= P[0][0]) return P[0][1]; const n = P.length - 1; if (v >= P[n][0]) return P[n][1]; let i = 1; while (v > P[i][0]) i++; const a = P[i - 1], b = P[i]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0] || 1); };
const W = [[-232, -115], [-216, -109], [-214, -109], [-178, -95], [-148, -95], [-138, -87], [-137.5, -87]], E = [[170.4, 45], [179, 53], [182, 53], [214, 67], [216, 67], [232, 73]], AX = [[17.5, -5], [26, 5]];
// how far things move east or west, for each row of the campus from north to south: [place in the small plan, shift]
const XR = [
  [...W, [-136, -61], [-72, -61], [-61, -21], [3, -21], [13, -5], ...AX, [29, 5], [39, 25], [103, 25], [121, 39], [165, 39], [169, 45], ...E],            // C6 to C12
  [...W, [-127, -50], [-14, -50], [-8, -5], ...AX, [28, 5], [31, 17], [97, 17], [104, 45], ...E],                                                           // cricket, food trucks, meadow
  [...W, [-135.5, -51], [-73.5, -51], [-70.2, -33], [-70, -33], [-60, -25], [-59.8, -25], [-58.4, -17], [-26.6, -17], [-17, -5], ...AX, [27, 5], [28.6, 17], [96.8, 17], [105.2, 25], [105.4, 25], [107.6, 41], [168.1, 41], ...E], // the middle
  [...W, [-129, -65], [-67, -65], [-46, -35], [-9, -35], [16, -5], ...AX, [27, 5], [29.5, 10], [44, 10], [52.4, 18], [53, 18], [56.3, 25], [115.3, 25], [118.9, 35], [139.4, 35], [142.8, 45], ...E], // sports
  [...W, [-121, -40], [21, -40], [41, 10], [44, 10], [52.4, 18], [53, 18], [65, 30], [123, 30], [169, 45], ...E],                                           // running track, D6, orchard
  [...W, [-121, -40], [21, -40], [41, 10], [44, 10], [52.4, 18], [53, 18], [56, 30], [166, 30], [169, 45], ...E],                                           // the new south side
], XB = [[-166, -155], [-82, -70.5], [66, 75.5], [133.4, 141], [249, 255]];
const N = [[-300, -109], [-286, -103], [-284, -103], [-276, -89], [-264, -89], [-254, -81], [-166, -81], [-155, -73], [-154.8, -73], [-152, -45], [-87.6, -45], [-83, -31], [-82, -31], [-70.5, -23], [-70, -23], [-66, -9]];
const S1 = [[64.8, 9], [65.9, 23], [66, 23], [75.5, 31], [76.2, 31], [81.5, 51]], S2 = [[438, 125], [448, 132], [457, 132], [465, 146], [466, 146], [480, 153]];
const SW = [...S1, [134.6, 51], [141.5, 85], [224.5, 85], [236, 118], [238, 118], [248, 125], ...S2], SE = [...S1, [123, 51], [129.8, 57], [133.2, 57], [141.5, 85], [177.8, 85], [187.2, 92], [194, 92], [236, 118], [238, 118], [248, 125], ...S2];
const mid = [[-3.4, -9], [3.4, 9]], side = [[-10.9, -9], [-8.9, 0], [8.9, 0], [10.9, 9]], ZW = [...N, ...side, ...SW], ZM = [...N, ...mid, ...SW], ZE = [...N, ...mid, ...SE], ZG = [...N, ...side, ...SE];
const mix = (a, b, t) => a + (b - a) * t, st = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
export const dx = (x, z) => { let i = 0; while (i < XB.length && z > XB[i][1]) i++; const a = ramp(XR[i], x); return i < XB.length && z > XB[i][0] ? mix(a, ramp(XR[i + 1], x), st(z, ...XB[i])) : a; };
export const dz = (x, z) => x < -60 ? mix(ramp(ZW, z), ramp(ZM, z), st(x, -70, -60)) : x < 60 ? mix(ramp(ZM, z), ramp(ZE, z), st(x, 44, 52.4)) : mix(ramp(ZE, z), ramp(ZG, z), st(x, 150, 160));
const FAR = 420;                                                                        // the rooms lie far outside the map and stay where they are
export const at = (x, z) => Math.abs(x) > FAR ? [x, z] : [x + dx(x, z), z + dz(x, z)];
export const pt = (x, z) => { const p = at(x, z); return { x: p[0], z: p[1] }; };
// while the world is being drawn SP.on is true and everything goes through here
export const SP = { on: false, hold: null, odd: null };
export const hold = (x, z, fn) => { const o = SP.hold; SP.hold = [dx(x, z), dz(x, z)]; const r = fn(); SP.hold = o; return r; };                   // everything drawn inside fn moves as one piece
// a box in the small plan: one shift if all of it moves together, otherwise null
export function whole(x0, x1, z0, z1) { if (SP.hold) return SP.hold; const a = dx(x0, z0), b = dz(x0, z0), e = .02; for (const [x, z] of [[x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) if (Math.abs(dx(x, z) - a) > e || Math.abs(dz(x, z) - b) > e) return null; return [a, b]; }
export const rect = (x0, x1, z0, z1) => { const w = whole(x0, x1, z0, z1); if (w) return [x0 + w[0], x1 + w[0], z0 + w[1], z1 + w[1]]; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; return [x0 + dx(x0, cz), x1 + dx(x1, cz), z0 + dz(cx, z0), z1 + dz(cx, z1)]; };
