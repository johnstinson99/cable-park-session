/* The cable lake and the scored lap. No drawing here.
   Shapes were traced by eye from an aerial view (north up): 1 traced unit = 0.744 m. x = east, z = south, in metres from the island. */
(function (root) {
const { thingHit, LINKS, RR, mad, Sim, Pilot, TRICKS, DT, D, CABLE_H, KICKS, ramp, rail, nameTrick, lockU, BOXES } = root.Wake, U = .744, OX = 322, OY = 410, ROPE = 15, DECK = .42;
const m = ([x, y]) => [(x - OX) * U, (y - OY) * U], clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const LAKE = [[46, 292], [46, 268], [60, 248], [85, 238], [125, 247], [160, 262], [200, 275], [245, 285], [290, 297], [330, 310], [375, 325], [420, 340], [465, 350], [505, 358], [538, 372], [563, 388], [588, 402], [606, 396], [632, 388], [656, 394], [674, 420], [676, 456], [660, 492], [628, 514], [596, 524], [568, 522], [545, 512], [510, 518], [485, 528], [462, 545], [440, 560], [425, 572], [405, 570], [385, 555], [355, 535], [330, 515], [300, 500], [265, 480], [235, 462], [205, 445], [175, 425], [150, 405], [125, 388], [105, 370], [88, 345], [76, 325], [60, 310]].map(m);
const NORTH = [[25, 150], [50, 126], [130, 121], [220, 136], [300, 150], [380, 168], [450, 194], [520, 234], [590, 272], [640, 300], [636, 334], [585, 330], [520, 318], [450, 300], [380, 284], [330, 268], [270, 246], [220, 226], [170, 206], [120, 194], [60, 196]].map(m);
const ISLAND = [[302, 398], [312, 390], [330, 393], [344, 404], [343, 422], [330, 436], [312, 436], [300, 420]].map(m);
const FLOATS = [[[299, 396], [288.4, 384.8], [269.7, 371.4], [250.6, 356.3], [232.5, 347], [219.6, 342.2], [198.8, 336.2], [165.1, 327.1]], [[345.0, 428.0], [364.6, 436.8], [378.8, 448.0], [391.3, 453.5], [404.1, 456.0], [418.9, 456.7], [429.5, 453.7], [437.2, 450.4], [444.3, 454.5], [448.4, 462.7], [455.0, 467.6], [465.5, 468.9], [474.9, 463.2], [480.0, 458.0]]].map(l => l.map(m));        // both traced from drone photos of the real lake, each from the island outwards
/* six: the dock, then anticlockwise. These are the pulleys. The mast of corner one stands on the north bank, corner two's in the water behind the white walkway, half way along it, and corner three's on the bank by its far end. The far end turns the wire through 166 degrees, so shared evenly the angles at those three are 125, 123 and 125, as wide as they can be */
const TOWERS = [[552, 408], [125, 274], [94, 298], [97, 338], [432, 535], [548, 468]].map(m), NT = TOWERS.length;
/* anticlockwise from the dock, corners rounded */
const PATH = (() => {
  const q0 = TOWERS[0], q1 = TOWERS[1], ql = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]), start = [q0[0] + (q1[0] - q0[0]) / ql * 17, q0[1] + (q1[1] - q0[1]) / ql * 17], P = [start, ...TOWERS.slice(1), TOWERS[0], start], r = .6, corners = [], pts = [], seg = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .5); for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  let at = P[0]; for (let i = 1; i < P.length - 1; i++) { const n = q => { const l = Math.hypot(...q); return [q[0] / l, q[1] / l]; }, a = n([P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]]), b = n([P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]]), turn = Math.acos(clamp(a[0] * b[0] + a[1] * b[1], -1, 1)), t = r * Math.tan(turn / 2);
    const A = [P[i][0] - a[0] * t, P[i][1] - a[1] * t], sg = Math.sign(a[0] * b[1] - a[1] * b[0]) || 1, c = [A[0] - a[1] * r * sg, A[1] + a[0] * r * sg]; seg(at, A); const i0 = pts.length; const N = Math.ceil(r * turn / .5), a0 = Math.atan2(A[1] - c[1], A[0] - c[0]); for (let j = 0; j < N; j++) { const q = a0 + sg * turn * j / N; pts.push([c[0] + r * Math.cos(q), c[1] + r * Math.sin(q)]); } at = [c[0] + r * Math.cos(a0 + sg * turn), c[1] + r * Math.sin(a0 + sg * turn)]; corners.push({ i0, i1: pts.length, T: P[i], A, E: at, d1: a, d2: b, turn }); }
  seg(at, P[P.length - 1]);
  const s = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; s.push(s[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const T = s[pts.length]; for (const c of corners) { c.sa = s[c.i0]; c.se = s[c.i1]; } return { pts, s, T, corners };
})();
const TOTAL = PATH.T;
/* The corners, as West Rock's "Corners Demystified" explains them: as the carrier goes round a pulley its pull swings from one straight to the next.
   The sweet spot is where the rope pulls evenly along both, so it stays tight. The two red buoys sit just inside it. */
const REACH = Math.sqrt(ROPE * ROPE - (CABLE_H - .95) ** 2) + .15;
const CORNERS = PATH.corners.map(c => { const q = .43 * c.turn, a = Math.atan2(c.d1[1], c.d1[0]) - q, u = [Math.cos(a), Math.sin(a)], g = [c.T[0] - u[0] * REACH, c.T[1] - u[1] * REACH], h = a + .30 * q, n = [-Math.sin(h), Math.cos(h)]; return { ...c, gate: g, across: n, buoys: [-2.2, 2.2].map(k => [g[0] + n[0] * k, g[1] + n[1] * k]) }; });
/* a place on the bank: d metres back from the water nearest q, with the heading that looks out over the lake */
const onBank = (q, dd) => { const [x, z] = m(q); let b = null; LAKE.forEach((p, i) => { const n = LAKE[(i + 1) % LAKE.length], dx = n[0] - p[0], dz = n[1] - p[1], l = Math.hypot(dx, dz), t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / l / l, 0, 1), px = p[0] + dx * t, pz = p[1] + dz * t, d = Math.hypot(x - px, z - pz); if (!b || d < b.d) b = { d, px, pz, nx: -dz / l, nz: dx / l }; }); const s = Math.sign(b.nx * -b.px + b.nz * -b.pz) || 1, ix = b.nx * s, iz = b.nz * s; return [b.px - ix * dd, b.pz - iz * dd, Math.atan2(iz, ix)]; };
/* cars parked nose to the water; the path the dog is walked along; places to lie in the sun: x, z, heading */
const CARS = [[52, 285], [212, 449], [322, 510], [500, 520], [182, 268], [240, 284]].map(q => onBank(q, 6.5)), WALK = [[530, 367], [505, 358], [465, 350], [420, 340], [375, 325], [330, 310], [290, 297]].map(q => onBank(q, 3.9)), SUNNY = [[443, 336], [349, 531], [146, 402], [404, 336]].map(q => onBank(q, 7.2));
/* the way round on foot, back to the dock: along the north bank, over the white walkway behind the far towers, along the south bank and over the white walkway by the dock. x, z, height, and it closes on itself at the dock */
const WAY = [[88, 238], [62, 312]].map(m), ROUND = (() => {
  const near = p => { let b = 0, d = 1e9; LAKE.forEach((q, i) => { const e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; b = i; } }); return b; }, U = p => [(p[0] - m([0, 0])[0]) / (m([1, 0])[0] - m([0, 0])[0]), (p[1] - m([0, 0])[1]) / (m([0, 1])[1] - m([0, 0])[1])];
  const shore = (a, b) => { const i = near(a), j = near(b), n = LAKE.length, f = (j - i + n) % n, step = f <= n / 2 ? 1 : -1, l = []; for (let k = i; k !== j; k = (k + step + n) % n) l.push(LAKE[k]); return l.slice(1).map(p => { const q = onBank(U(p), 2.9); return [q[0], q[1], .5]; }); }, P = (l, y) => l.map(q => [...m(q), y]);
  return [...P([[568, 398], [563, 381]], .95), ...P([[555, 377]], .5), ...shore(m([545, 372]), WAY[0]), [...WAY[0], .33], [...WAY[1], .33], ...shore(WAY[1], m([549, 515])), ...P([[549, 515], [578, 476], [588, 418]], .33), ...P([[588.8, 406]], .45), ...P([[588.8, 402], [568, 398]], .95)];
})();
/* solid ground: the banks and the island slope up out of the water, the terrace by the dock is a flat lawn with a wall round it. d is how far inside the nearest one a point is, (nx, nz) the way further in */
const TERRACE = [[562, 374], [560, 396], [570, 403], [590, 405], [603, 398], [606, 384], [598, 370], [575, 366]].map(m), LAND = [{ p: LAKE, in: false, top: .5, k: .30 }, { p: ISLAND, in: true, top: .55, k: .30 }, { p: TERRACE, in: true, top: .95, k: 0 }], setShore = (lake, island) => { LAND[0].p = lake; LAND[1].p = island; };
/* the grassy banks stand taller along the first straight, round the far end and down the first third of the back straight. How much higher than the rest of the ground it is at x, z. No survey of them could be found, so the height is by eye */
const HILL = 3, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, off2 = (P, x, z) => { let b = 1e9, c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const A = P[j], B = P[i], ex = B[0] - A[0], ez = B[1] - A[1], t = clamp(((x - A[0]) * ex + (z - A[1]) * ez) / (ex * ex + ez * ez || 1), 0, 1), dx = x - A[0] - ex * t, dz = z - A[1] - ez * t, q = dx * dx + dz * dz; if (q < b) b = q; if ((A[1] > z) !== (B[1] > z) && x < ex * (z - A[1]) / (ez || 1e-9) + A[0]) c = !c; } return c ? -Math.sqrt(b) : Math.sqrt(b); };
const rise = (x, z) => { const u = x / U + OX, v = z / U + OY, w = v < 310 + (u - 60) * .22 ? 1 - sm(480, 525, u) : 1 - sm(205, 262, u); if (w <= 0 || u < -60 || v > 520 || v < 60) return 0; const a = off2(LAND[0].p, x, z); if (a < 1.6 || a > 60) return 0; const d = Math.min(a, off2(NORTH, x, z)); return d < 1.6 ? 0 : HILL * w * sm(1.6, 9, d) * (1 - sm(24, 58, a)); };
const START = 10.96, AHEAD = 3.6, SIDE = 8.7, STATIONS = [];
/* the start dock's own frame: its origin and direction, the pads, and what stands where on it, in metres. x towards the first straight, z back from the water */
const DOCK = (() => { const k = CORNERS[NT - 1], D = k.d2; return { x: k.E[0] + D[0] * AHEAD, z: k.E[1] + D[1] * AHEAD, d: D, ry: Math.atan2(-D[1], D[0]), e0: START - 1.05, top: START - .15, slide: 3.4, floor: .74, cabin: [-4.55, START + 1.95], stools: [17.3, 18.2, 19.1, 20].map(z => [-1.5, z]), pink: [-.35, 3.65], grn: [-4.35, -.4], places: { pink: [2.95, 1.65, .35], green: [-2.35, -1.05, -3.65] }, at(x, z) { return [this.x + D[0] * x - D[1] * z, this.z + D[1] * x + D[0] * z]; }, h: Math.atan2(D[1], D[0]) }; })(), STALL = [179.2, -13.1];
/* the tables: a deck with a picket fence round it, open where people walk through to the start dock, the pontoon and the boardwalk. Red inflatables float against the front of the terrace, a canopy covers the middle, and the flags stand round the outside: x, z, colour, height of the foot */
const YARD = [[177.9, -23.9], [177.45, -10.6], [184.65, -5.55], [199.3, -4.05], [208.7, -9.1], [209.9, -15.6], [194.6, -18.2], [194.4, -22.4]], FENCE = [[[177.8, -19.4], [177.45, -10.6], [184.65, -5.55], [197.1, -4.3]], [[199.9, -4.35], [208.7, -9.1], [209.3, -12.4]], [[177.9, -23.9], [194.4, -22.4], [194.5, -20.4]]],
  pillow = (a, b, s, l) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]), ax = (b[0] - a[0]) / n, az = (b[1] - a[1]) / n; return { x: a[0] + ax * (s + l / 2) - az * .66, z: a[1] + az * (s + l / 2) + ax * .66, ax, az, l }; }, PILLOWS = [pillow(TERRACE[1], TERRACE[2], 1.6, 6.2), pillow(TERRACE[2], TERRACE[3], .5, 5.9), pillow(TERRACE[2], TERRACE[3], 6.5, 5.9)],
  CANOPY = { x: 188.6, z: -12.6, a: 6.6, b: 4.7, r: .12 }, FLAGS = [[174.4, -24.6, 'b'], [172.2, -28.6, 'r'], [167.4, -27.9, 'r'], [179.0, -25.0, 'r', .95], [202.9, -6.6, 'r', .97], [209.9, -16.2, 'r', .95], [224.6, -8.05, 'r', 1.04], [238.4, 1.15, 'r', 1.04]];
const ground = (x, z) => { let g = null; for (const L of LAND) { const P = L.p; let c = false, b = 1e9, nx = 0, nz = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const A = P[j], B = P[i], ex = B[0] - A[0], ez = B[1] - A[1], t = clamp(((x - A[0]) * ex + (z - A[1]) * ez) / (ex * ex + ez * ez || 1), 0, 1), dx = x - A[0] - ex * t, dz = z - A[1] - ez * t, q = dx * dx + dz * dz; if (q < b) { b = q; nx = dx; nz = dz; } if ((A[1] > z) !== (B[1] > z) && x < ex * (z - A[1]) / (ez || 1e-9) + A[0]) c = !c; }
    const r = Math.sqrt(b), inn = c === L.in, d = inn ? r : -r, s = (inn ? 1 : -1) / (r || 1); if (d > -3 && (!g || (L.k ? d > g.d && !g.wall : d > -1.5))) g = { d, nx: nx * s, nz: nz * s, top: L.top, k: L.k, wall: !L.k }; } if (g && !g.wall && g.d > 1.6) g.top += rise(x, z); return g; };
const clearBank = (x, z, r) => { for (const W of [WALK, ROUND]) for (let i = 0; i < W.length - 1; i++) { const [a, b] = W[i], dx = W[i + 1][0] - a, dz = W[i + 1][1] - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(x - a - dx * t, z - b - dz * t) < 1 + r * 1.7) return false; } return !SUNNY.some(q => { const f = (x - q[0]) * Math.cos(q[2]) + (z - q[1]) * Math.sin(q[2]), o = Math.abs(-(x - q[0]) * Math.sin(q[2]) + (z - q[1]) * Math.cos(q[2])); return f > -2 - r * 1.5 && o < 3 + r * 1.5; }); };
const lerpN = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/* where the cable is after s metres: position, direction of travel, how hard it is bending to the left */
function along(s) {
  s = ((s % TOTAL) + TOTAL) % TOTAL; let a = 0, b = PATH.pts.length; while (b - a > 1) { const c = (a + b) >> 1; PATH.s[c] <= s ? a = c : b = c; }
  const n = PATH.pts.length, g = i => PATH.pts[((i % n) + n) % n], p = g(a), q = g(a + 1), t = (s - PATH.s[a]) / (PATH.s[a + 1] - PATH.s[a]);
  const w = (i, k) => { const u = g(i - k), v = g(i + k), l = Math.hypot(v[0] - u[0], v[1] - u[1]); return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; }, h0 = w(a, 5), h1 = w(a + 1, 5), hx = h0[0] + (h1[0] - h0[0]) * t, hz = h0[1] + (h1[1] - h0[1]) * t, l = Math.hypot(hx, hz), e = w(a - 6, 5), f = w(a + 6, 5);
  return { x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, dx: hx / l, dz: hz / l, bend: Math.asin(clamp(e[1] * f[0] - e[0] * f[1], -1, 1)) / 6 };
}
/* track to lake: s metres along the cable, o metres to the right of it */
const place = (s, o) => { const p = along(s); return { x: p.x - p.dz * o, z: p.z + p.dx * o, dx: p.dx, dz: p.dz }; };
const nearest = q => { const [x, z] = m(q); let b = 0, d = 1e9; PATH.pts.forEach((p, i) => { const e = Math.hypot(p[0] - x, p[1] - z); if (e < d) { d = e; b = i; } }); return PATH.s[b]; };
/* pairs down each side, as in the aerial. out = right of travel (shore side), in = left (island side). rail n = length, kicker k = size */

const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }, EDGE = new Map();
const edgeAt = (s, sd) => { const k = sd * (Math.round(s) + 1); if (!EDGE.has(k)) { let o = 6; for (; o < 34; o += .5) { const p = place(Math.round(s), sd * o); if (!inPoly(LAKE, p.x, p.z) || inPoly(ISLAND, p.x, p.z)) break; } EDGE.set(k, o); } return EDGE.get(k); };
/* ---------- the park ----------
   A park is a list of features, each with what it is, which side of the wire (l or r, as you ride) and where its middle is, in metres round from the dock. They can be staggered any way you like.
   Every feature is laid along the wire with its ramp towards the riders, so it always faces the way they come */
const WHAT = { flatbar: { b: 'flatbar' }, flatlong: { b: 'flatlong' }, bent: { b: 'bent', flip: 1 }, longa: { b: 'longa' }, pipe3: { b: 'pipe3' }, pipes1: { b: 'pipes' }, pipes2: { b: 'pipes' }, rainbow: { b: 'rainbow' }, step: { b: 'step', hw: 2, parts: [['stepB', 1.6, -1.1], ['stepB', 1.6, 1.1]] }, transfer: { b: 'transfer', flip: 1, hw: 1.75, off: 1.5, parts: [['transferB', 3.9, -1.75]] }, wall: { b: 'wall', flip: 1, hw: 1.9, off: 1.6, parts: [['wallB', 3.5, -1.9]] },
  r14: { n: 14 }, k1: { k: 1 }, k2: { k: 2 }, k3: { k: 3 }, wedge: { k: 4 }, bump: { k: 5 }, bump2: { k: 5 }, pipe: { b: 'pipe' }, techrail: { b: 'techrail' }, rooftop: { b: 'rooftop' }, dancefloor: { b: 'dancefloor' }, dancefloorT: { b: 'dancefloorT' }, funbox: { b: 'funbox' }, claudia: { b: 'claudia' }, claudiaF: { b: 'claudiaF' }, poolgap: { b: 'poolgap' } }, GAP = 22, MOST = 30;
const lenOf = c => { const f = WHAT[c]; return !f ? 0 : f.k ? KICKS[f.k - 1].l : f.b ? BOXES[f.b].L : f.n; };
/* the stretches between the towers where a feature can stand: room to edge out before it, and to land and set up for the corner after it */
const ROOM = [{ l: 43, r: 24, hi: 14 }, null, null, { l: 16, r: 25, hi: 16 }, { l: 14, r: 31, hi: 12 }, { l: 17, hi: 9 }], LEGS = CORNERS.map((c, i) => { const s = i ? CORNERS[i - 1].se : 0, q = ROOM[i]; return { i, s, e: c.sa, l: q && q.l ? s + q.l : 1e9, r: q && q.r ? s + q.r : 1e9, hi: q ? c.sa - q.hi : -1 }; });
/* the nearest place to s where it fits, leaving the others where they are; null if there is none */
function slot(list, c, w, s, give = 0) {
  const h = lenOf(c) / 2, mine = list.filter(q => q.w === w); let b = null; for (const g of LEGS) for (let q = Math.ceil(g[w] + h); q <= g.hi - h; q++) { if (b !== null && Math.abs(q - s) >= Math.abs(b - s)) continue; if (mine.every(o => Math.abs(o.s - q) >= h + lenOf(o.c) / 2 + GAP - give)) b = q; } return b;
}
/* two features can stand side by side on the same side of the wire, level or staggered. A short one can start, and even finish, just before the other begins, up to 3 m apart: d says which of them this is, a nearer the wire, b further out */
const NIGH = 3.6, front = q => q.s - lenOf(q.c) / 2, tail = q => front(q) + lenOf(q.c) + (q.c === 'poolgap' ? 5.3 : 0), beyond = (p, q) => Math.max(front(p) - tail(q), front(q) - tail(p)), twin = (l, q) => q.d ? l.find(o => o !== q && o.w === q.w && o.d && o.d !== q.d && beyond(o, q) < NIGH) : undefined, halfW = (c, out) => { const f = WHAT[c], w = REACHES[c]; return w ? w[out ? 1 : 0] : f.hw ? f.hw : f.k ? KICKS[f.k - 1].w / 2 : f.b ? BOXES[f.b].w / 2 : .25; };
/* how far the plastic reaches from its middle at the water, towards the wire and away from it, for the ones that are lopsided or narrower than the width he can land on */
const REACHES = { flatbar: [.3, .3], flatlong: [.3, .3], longa: [.35, .35], pipes1: [.45, .45], pipes2: [.45, .45], bent: [.3, 1.6], techrail: [1.2, .25], claudia: [1.65, .8], claudiaF: [2.4, 2.4] };
/* how far out each of the two stands: just touching, and both on the water. null if the lake is too narrow there */
const pairAt = (a, b) => { const A = halfW(a.c), B = halfW(b.c, 1), gap = halfW(a.c, 1) + halfW(b.c) + .02, S = Math.min(front(a), front(b)), L = Math.max(tail(a), tail(b)) - S, sd = a.w === 'l' ? -1 : 1; let e = 99; for (let q = 0; q <= L + 2; q += 2) e = Math.min(e, edgeAt(S + q, sd)); const out = Math.min(SIDE + gap / 2, e - B - .6), inn = out - gap; return inn - A < 2.6 ? null : [inn, out]; };
const span = q => q.len ?? lenOf(q.c), units = l => l.filter(q => !(q.d === 'b' && twin(l, q))).map(q => { const t = twin(l, q); if (!t) return q; const a = Math.min(front(q), front(t)), b = Math.max(tail(q), tail(t)), s = (a + b) / 2; return { w: q.w, len: b - a, s, was: s, it: [q, t] }; }), apart = l => l.flatMap(u => u.it ? u.it.map(t => ({ ...t, s: t.s + u.s - u.was })) : [u]);
/* stand one next to another that is already there, with its middle as near s as it can be while they still overlap. Nearly level counts as level. Returns the same as squeeze, or null if there is no room */
function beside(list, q, c, d, s = q.s) {
  if (twin(list, q)) return null; const h = lenOf(c) / 2, more = z => z === 'poolgap' ? 5.3 : 0; s = Math.round(clamp(s, front(q) - 3 - h - more(c), tail(q) + 3 + h)); if (Math.abs(s - h - front(q)) < .8) s = front(q) + h; let at = { c, w: q.w, s, d }, o = { c: q.c, w: q.w, s: q.s, d: d === 'a' ? 'b' : 'a' }; const [u] = units([at, o]), n = squeeze(list.filter(z => z !== q), '', q.w, u.s, u.len); if (!n) return null; const by = n.at.s - u.s; at = { ...at, s: Math.round((at.s + by) * 100) / 100 }; o = { ...o, s: Math.round((o.s + by) * 100) / 100 };
  if (!pairAt(d === 'a' ? at : o, d === 'a' ? o : at)) return null; return { at, list: [...n.list.filter(z => z !== n.at), at, o].sort((a, b) => a.s - b.s) };
}
/* put one down as near to s as it can go, in line order with the others on that side, and move the others along just enough to make room. Gives the whole new list and where it went, or null if that straight is full. len: how long it is, if it is a pair */
function squeeze(list, c, w, s, len = lenOf(c)) {
  const h = len / 2; let g = null, far = 1e9; for (const q of LEGS) { if (q.hi - h < q[w] + h) continue; const d = Math.max(q[w] + h - s, s - q.hi + h, 0); if (d < far) { far = d; g = q; } } if (!g || far > 30) return null;
  const me = { len }, mine = list.filter(q => q.w === w && q.s > g.s && q.s < g.e), here = units(mine).sort((a, b) => a.s - b.s), rest = list.filter(q => !mine.includes(q)), L = here.filter(q => q.s <= s), R = here.filter(q => q.s > s), gap = (a, b) => span(a) / 2 + span(b) / 2 + GAP;
  let lo = Math.ceil(g[w] + (L[0] ? span(L[0]) / 2 : h)); L.forEach((q, i) => { lo = Math.ceil(lo + gap(q, L[i + 1] || me)); });
  const T = [...R].reverse(); let hi = Math.floor(g.hi - (T[0] ? span(T[0]) / 2 : h)); T.forEach((q, i) => { hi = Math.floor(hi - gap(q, T[i + 1] || me)); });
  if (lo > hi) return null; const at = { c, w, s: clamp(Math.round(s), lo, hi) }, out = [...rest, at], put = { len, s: at.s }; let p = put; for (const q of [...L].reverse()) { p = { ...q, s: Math.min(q.s, Math.floor(p.s - gap(p, q))) }; out.push(p); } p = put; for (const q of R) { p = { ...q, s: Math.max(q.s, Math.ceil(p.s + gap(p, q))) }; out.push(p); }
  return { at, list: apart(out).sort((a, b) => a.s - b.s) };
}
/* anything can arrive from storage or from a friend, so only known features and sensible numbers get through. Parks saved as nine pairs are turned into the new kind */
const PAIRS = [[462, 372], [376, 349], [291, 326], [227, 308], [160, 362], [236, 411], [306, 455], [350, 483], [481, 507]], HOME = PAIRS.map(nearest);
const cleanPark = p => { if (!Array.isArray(p)) return null; const one = c => /^r1[026]$/.test(c) ? 'r14' : c === 'claudiaL' ? 'claudia' : c, l = []; if (p.length === 9 && p.every(q => q && typeof q === 'object' && 'l' in q)) p = p.flatMap((q, i) => [{ c: q.l, w: 'l', s: HOME[i] + (+q.d || 0) }, { c: q.r, w: 'r', s: HOME[i] + (+q.d || 0) }]);
  for (const q of p.slice(0, 60)) { if (!q || typeof q !== 'object') continue; const c = one(String(q.c)), w = q.w === 'l' ? 'l' : 'r', at = Math.round(q.s * 100) / 100; if (!Object.hasOwn(WHAT, c) || !isFinite(at) || l.length >= MOST || l.some(o => c === 'claudiaF' ? o.c === 'claudia' : c === 'claudia' && o.c === 'claudiaF')) continue;        // the two halves, or the whole Claudia, never both
    const two = q.d === 'a' || q.d === 'b' ? { c, w, s: at, d: q.d } : null, t = two && l.find(o => o.w === w && o.d && o.d !== two.d && beyond(o, two) < NIGH && !twin(l, o));
    if (t) { if (l.every(o => o === t || o.w !== w || Math.abs(o.s - two.s) >= (lenOf(c) + lenOf(o.c)) / 2 + GAP - 2) && pairAt(two.d === 'a' ? two : t, two.d === 'a' ? t : two)) { l.push(two); continue; } }
    const s = slot(l, c, w, at, 2); if (s !== null && Math.abs(s - at) < 45) l.push(two ? { c, w, s: Math.abs(s - at) < 1.01 ? at : s, d: two.d } : { c, w, s }); } for (const q of l) if (q.d && !twin(l, q)) q.lone = 1; for (const q of l) if (q.lone) { delete q.d; delete q.lone; } return l.sort((a, b) => a.s - b.s); };
/* the far towers were moved, which changed the distance round. Past them, everything keeps its place on the water. Layouts saved before that are brought up to date once */
const MOVED = Math.round(TOTAL - 830.17); try { if (localStorage.getItem('wake-cable') !== '2') { const up = l => Array.isArray(l) ? l.map(q => q && +q.s > 370 ? { ...q, s: +q.s + MOVED } : q) : l, a = JSON.parse(localStorage.getItem('wake-park')), b = JSON.parse(localStorage.getItem('wake-layouts')); if (a) localStorage.setItem('wake-park', JSON.stringify(up(a))); if (Array.isArray(b)) localStorage.setItem('wake-layouts', JSON.stringify(b.map(q => q && q.p ? { ...q, p: up(q.p) } : q))); localStorage.setItem('wake-cable', '2'); } } catch (x) {}
/* the course as it is laid out at the real park, with more at the far end of the two long straights */
const ORIGINAL = cleanPark([['k1', 'l', 46], ['claudiaF', 'r', 66], ['rooftop', 'l', 92], ['r14', 'r', 117], ['techrail', 'l', 146], ['k1', 'r', 160], ['k2', 'l', 184], ['pipe', 'r', 196], ['r14', 'l', 214], ['k2', 'r', 226], ['dancefloor', 'l', 250], ['r14', 'r', 258],
  ['k3', 'r', 452], ['r14', 'l', 462], ['dancefloor', 'r', 494], ['k2', 'l', 502], ['r14', 'l', 548], ['poolgap', 'r', 560], ['k2', 'r', 690], ['k3', 'l', 690], ['r14', 'l', 782]].map(([c, w, s]) => ({ c, w, s: s > 400 ? s + 12 + MOVED : s })));
function setPark(p) {
  p = cleanPark(p) || ORIGINAL; STATIONS.length = 0; p.forEach((q, i) => { const w = q.w === 'l' ? 'in' : 'out', f = { ...WHAT[q.c], c: q.c, id: i, lane: w, s: q.s }; if (f.flip && w === 'in') f.b += 'L'; if ((q.c === 'claudia' || q.c === 'techrail') && w === 'out') f.b = q.c + 'L';        // the kicker side of a half Claudia and the curved side of the tech rail always face the running wire
    f.len = lenOf(q.c); f.s0 = q.s - f.len / 2; f.o = w === 'out' ? SIDE : -SIDE; { const t = twin(p, q), z = t && pairAt(q.d === 'a' ? q : t, q.d === 'a' ? t : q); if (z) { f.o = Math.sign(f.o) * z[q.d === 'a' ? 0 : 1]; f.d = q.d; f.pr = Math.min(i, p.indexOf(t)); } } if (f.off) f.o += Math.sign(f.o) * f.off; if (f.parts) f.pr ??= i; STATIONS.push(f); });
  /* the ones made of more than one thing to ride: each part is a feature of its own beside the main one, so he can take whichever he lines up with, and jump across. They come after the rest, so a feature's number is still its place in the park */
  for (const f of STATIONS.slice()) for (const [b, dx, dz] of f.parts || []) STATIONS.push({ b, c: f.c, id: STATIONS.length, lane: f.lane, len: BOXES[b].L, s0: f.s0 + dx, s: f.s0 + dx + BOXES[b].L / 2, o: f.o + Math.sign(f.o) * dz, pr: f.pr, part: f.id }); return p; }
setPark(ORIGINAL);

/* everything solid that a rider could meet, in lake coordinates. Things that stand on the ground have floor set: there is no getting underneath */
const SOLID = [], box = (x, z, ax, az, a, b, y0, y1, name, floor) => { SOLID.push({ x, z, ax, az, b: [a, b], y0, y1, name, floor, R: Math.hypot(a, b) }); }, run = (p, q, w, y0, y1, name) => { const dx = q[0] - p[0], dz = q[1] - p[1], n = Math.hypot(dx, dz); box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, dx / n, dz / n, n / 2 + w * .3, w, y0, y1, name); }, ball = (x, y, z, r, h, name) => { SOLID.push({ x, y, z, r: [r, h], name, R: r }); };
{ const L = [[588, 418], [578, 476], [549, 515]].map(m); run(L[0], L[1], 1.0, -.1, .34, 'the white walkway'); run(L[1], L[2], 1.0, -.1, .34, 'the white walkway'); run(WAY[0], WAY[1], 1.0, -.1, .34, 'the white walkway'); run(m([589, 404]), L[0], 1.2, .15, .45, 'the pontoon'); run(m([603, 391]), m([622, 396]), 1.3, .92, 1.04, 'the boardwalk'); run(m([622, 396]), m([676, 432]), 1.3, .92, 1.04, 'the boardwalk');
  for (const [x, z] of [[562, 389], [568, 392], [575, 396], [582, 399], [590, 400], [597, 397], [577, 388], [567, 382]]) { const q = m([x, z]), t = -(x % 3), c = Math.cos(t), s = Math.sin(t); box(q[0], q[1], c, s, .85, .40, 1.61, 1.69, 'a table'); box(q[0], q[1], c, s, .85, .85, 1.34, 1.40, 'a table'); }
  for (const p of PILLOWS) box(p.x, p.z, p.ax, p.az, p.l / 2, .55, -.1, .95, 'a red inflatable barrier'); for (const l of FENCE) for (let i = 0; i < l.length - 1; i++) run(l[i], l[i + 1], .05, .95, 1.9, 'the picket fence');
  { const c = m([591, 382]), d = m([571, 374]); box(c[0], c[1], Math.cos(.15), -Math.sin(.15), 5, 3, .9, 3.9, 'the clubhouse', 1); box(d[0], d[1], Math.cos(.3), Math.sin(.3), 1.7, 1.5, .9, 3.4, 'the hut', 1); const g = DOCK.at(...DOCK.cabin); box(g[0], g[1], DOCK.d[0], DOCK.d[1], 1.1, 1.15, .2, 2.9, 'the operator’s cabin', 1); box(STALL[0], STALL[1], DOCK.d[0], DOCK.d[1], 1.25, 1.25, .9, 3.4, 'the shop', 1); } for (const c of CARS) box(c[0], c[1], Math.cos(c[2]), Math.sin(c[2]), 2.2, .9, .4, 1.9, 'a car', 1); }
/* the start dock, which is wider when there are more of you */
const startDock = n => { const k = CORNERS[NT - 1], D = k.d2, a = AHEAD - .35, o = START - 1.05 + 5.3; return { x: k.E[0] + D[0] * a - D[1] * o, z: k.E[1] + D[1] * a + D[0] * o, ax: D[0], az: D[1], b: [4.0, 5.3], y0: .21, y1: DECK, name: 'the start dock', R: 7 }; };

/* ---------- points ---------- */
const held = r => !r.grab ? 0 : (r.grabs && r.grabs.length > 1 ? r.grabs : [r.grab]).reduce((a, g, i) => a + 70 + (i ? 90 : 0) + 260 * Math.min(1.6, (r.grabT || {})[g] || 0), 0);        // several grabs in one jump all count, with extra for each one after the first
//        // the longer he holds it, the more it is worth
function points(r, name, seen) {
  let p = 0; if (r.kick) { const n = Math.abs(r.spin || 0) / 180; p = 100 + (r.to === 'the down ramp' ? 120 : r.to === 'the far side' ? 220 : r.to === 'the tech rail' || r.to === 'the pool' ? 180 : r.to === 'the side bank' || r.to === 'the bank' ? 80 : 0) + 70 * Math.max(0, r.peak - .8) + held(r) + n * 120 + (n > 1 ? 80 : 0) + (r.flips || 0) * 320 + (r.flips > 1 ? 250 : 0) + (r.grab && r.tweak > .15 ? 60 + 120 * Math.min(1, r.tweak) : 0) + (r.timing === 'good' ? 50 : 0); }
  else { const a = Math.abs(r.on), z = Math.abs(lockU(r)) > .34, board = (r.side === 'fs') === (r.on < 0), o = Math.abs(r.off || 0); p = a === 0 ? (z ? 180 : 100) : a === 90 ? (z ? (board ? 330 : 350) : board ? 220 : 270) : a === 180 ? 200 : 450; const ex = a % 180 === 0 ? o : Math.max(0, o - 90); p += ex / 90 * 90 + (r.blind ? 80 : 0); p += held(r) + (r.poke > .25 ? 40 + 60 * Math.min(1.5, r.poke) : 0); p *= .5 + .5 * clamp(r.dist / (r.full * .55), 0, 1); p *= 1 - clamp((r.maxErr - 12) / 120, 0, .3); }
  const again = seen[name] || 0; seen[name] = again + 1; return { pts: Math.round(p / Math.pow(2, again) / 10) * 10, again };
}
const RAIL_FS = ['fifty', 'fboard', 'flip', 'nosep', 'fblunt', 'tailp', 'fbpretz'], RAIL_BS = ['bboard', 'blip', 'bnose', 'btail', 'bbfakie', 'bnblunt', 'blip270'], KICK = ['air', 'indy', 'k_fs180', 'tailg', 'stale', 'k_bs180', 'method', 'k_fs360', 'tantrum', 'k_bs360', 'ffront'];

/* the Claudia's real surface, measured from the model. x along it; a: how far out past the edge of the flat middle, where the side kicker and then the long curved bank are */
const CDECK = BOXES.claudia.p, CBANK = [[-.05, 1.35], [.10, 1.11], [.30, .85], [.50, .59], [.70, .35], [.90, .16], [1.10, .03], [1.25, 0]], pick = (P, x) => { let i = 1; while (i < P.length - 1 && P[i][0] < x) i++; const p = P[i - 1], q = P[i]; return p[1] + (q[1] - p[1]) * clamp((x - p[0]) / (q[0] - p[0]), 0, 1); };
const claudiaTop = (x, a) => { if (x < 0 || x > 15.8 || a > 1.25) return null; const d = pick(CDECK, x); return a <= 0 ? d : x < 3.55 ? null : Math.min(d, .36 * (x - 3.55), pick(CBANK, a)); };

/* the tech rail: the round top, and the long curved bank down the side that faces the wire */
const TBANK = [[-.05, 1.03], [.05, 1.02], [.20, .80], [.40, .61], [.60, .43], [.80, .27], [1.0, .12], [1.18, 0]], techTop = (x, a) => x < 0 || x > 20.4 || a > 1.18 ? null : Math.min(pick(BOXES.techrail.p, x), pick(TBANK, a));

/* the pool gap from above: up the front, over the lip, and the water inside it. a: how far from the middle */
const poolTop = (x, a) => x < 0 || x > 12.94 || a > 2 ? null : pick(BOXES.poolgap.p, x);

/* any feature from above: how high it is x metres along, how wide, and what to call it when he has flown over it */
const RK = {}, topF = (f, x) => f.k ? (RK[f.k] || (RK[f.k] = ramp({ kick: f.k }))).top(x) || 0 : f.b ? pick(BOXES[f.b].p, x) : .8, wideF = f => (f.k ? KICKS[f.k - 1].w : (BOXES[f.b] || { w: .4 }).w || 1) / 2;
const OVER = { flatbar: 'flat bar', flatlong: 'long flat bar', bent: 'kinked rail', longa: 'long A-frame', pipe3: 'round pipe', pipes1: 'small pipe', pipes2: 'small pipe', rainbow: 'rainbow', step: 'C&B Stepdown', transfer: 'A-frame transfer', wall: 'Trump wall', r14: 'handrail', k1: 'small kicker', k2: 'large kicker', k3: 'XL kicker', wedge: 'wedge', bump: 'bump', bump2: 'bump', pipe: 'pipe', techrail: 'tech rail', rooftop: 'rooftop', dancefloor: 'dance floor', dancefloorT: 'tall dancefloor', funbox: 'funbox', claudia: 'Claudia', claudiaF: 'Claudia', poolgap: 'pool gap' };

const TO = { transferB: 'box', wallB: 'box', stepB: 'wedge', transfer: 'A-frame', transferL: 'A-frame', wall: 'wall', wallL: 'wall', step: 'rail' };
const NARROW = { flatbar: .3, flatlong: .3, bent: .3, longa: .35, transfer: .25, wall: .3, step: .2, pipes: .45 };
class Lap extends Sim {
  /* flying over something on an ollie or a raley */
  flyOver() {
    if (this.phase !== 'air' || !this.olly || this.starting || this.corner) { if (this.phase !== 'air') this.overF = null; return; } const o = (this.z + this.zf) * this.mir, S = this.S0 - Math.floor(this.S0 / TOTAL) * TOTAL;
    for (const f of STATIONS) { const x = S - f.s0; if (x < 0 || x > f.len || Math.abs(o - f.o) > Math.max(.3, wideF(f))) continue; const h = Math.max(.3, topF(f, x)); if (this.y > topF(f, x) && (!this.overF || h > this.overF.h)) this.overF = { f, h }; }
  }
  /* ---------- the Claudia ---------- */
  claudia(f) { if (f && f.b === 'poolgap') return { s0: this.s0, o: f.o, id: f.id, len: f.len, f, tech: 1, pool: 1, sd: 1 }; if (f && f.b && f.b.startsWith('techrail')) return { s0: this.s0, o: f.o, id: f.id, len: f.len, f, tech: 1, sd: f.b === 'techrail' ? 1 : -1 }; return f && f.b && f.b.startsWith('claudia') ? { s0: this.s0, o: f.o, id: f.id, len: f.len, full: f.b === 'claudiaF', sd: f.b === 'claudia' ? 1 : -1 } : null; }
  /* how far out past the flat middle a point across the lake is. w: across from the middle of the feature, right is plus */
  outBy(c, w) { return c.pool ? Math.abs(w) : c.tech ? (w * c.sd < -.95 ? 9 : w * c.sd) : c.full ? Math.abs(w) - 1.15 : w * c.sd < -.78 ? 9 : w * c.sd - .4; }
  top_(c, x, a) { return c.pool ? poolTop(x, a) : c.tech ? techTop(x, a) : claudiaTop(x, a); }
  claudiaAt(x, z) { const c = this.cl, w = (z + this.zf) * this.mir - c.o; return this.top_(c, x + this.s0 - c.s0, this.outBy(c, w)); }
  /* coming at the short kicker down the side: from here on it is a kicker like any other */
  sideKick() {
    const c = this.claudia(this.feature); if (!c || c.tech || this.phase !== 'water' || this.exited || this.landT || this.corner || this.x < -.6 || this.x > 3.4) return; const w = (this.z + this.zf) * this.mir - c.o, g = c.full ? Math.sign(w) : c.sd, a = this.outBy(c, w); if (a < .02 || a > 1.35 || a > 8) return;
    const L = this.load, h = this.held; this.cl = c; c.g = g; c.from = 'side'; this.setFeature({ k: 6, id: c.id, o: c.o + g * ((c.full ? 1.15 : .4) + .52), s0: c.s0 + 3.55, len: c.len - 3.55, sub: 1 }, this.lane); this.aim = true; this.load = L; this.held = h;
  }
  /* carving at the side kicker but cutting across in front of it: the middle of the Claudia is still there, and he rides up onto it */
  intoDeck() {
    const c = this.cl; if (!c || c.tech || c.from !== 'side' || c.done || this.onS || this.corner || this.phase !== 'water' && !(this.phase === 'air' && this.vy < 0)) return; const X = this.x + this.s0 - c.s0, w = (this.z + this.zf) * this.mir - c.o, a = this.outBy(c, w); if (X < .1 || X > 15.4 || a > .02 || this.phase === 'air' && this.exited) return; const h = this.top_(c, X, Math.min(a, 0)); if (h == null || this.y > h) return;
    const y = this.y, v = this.vx, vz = this.vz; this.cl = null; this.onS = false; this.setFeature({ ...c.f, s0: c.s0 }, this.lane); this.aim = true; this.free = false; this.vx = v; this.vz = vz; this.y = y; if (h - y > .95) { this.phase = 'water'; this.bail('You rode into the side of it. Line up with the ramp, or let go of Space to jump on.'); } else this.lock(0, h);
  }
  /* popping on the up ramp: off he goes, over the flat, with the down ramp to land on */
  offClaudia(pop, i) {
    const c = this.claudia(this.feature); if (c && c.pool) return this.poolJump(pop, i, c); if (!c || this.x < (c.tech ? .3 : .9) || this.x > (c.tech ? 3 : 4.3)) return false; const v = this.vx, y = this.y, x = this.x; this.cl = c; c.g = 0; c.from = c.tech ? 'tech' : 'up'; const off = !i.auto && Math.abs(i.edge || 0) > (c.tech ? .9 : .6) ? Math.sign(i.edge) * this.mir : 0; if (c.tech) c.to = off === c.sd ? c.sd * .75 : off ? off * 2.2 : 0; else if (off) c.to = off * (c.full ? 1.65 : off === c.sd ? 1.0 : 1.9); this.setFeature({ k: c.tech ? 8 : 7, id: c.id, o: c.o, s0: c.s0, len: c.len, sub: 1 }, this.lane); this.aim = true;
    this.phase = 'air'; this.exited = true; this.y = y; this.vx = v; this.vy = lerpN(5.0, 6.0, clamp((pop - 2) / 2.7, 0, 1)); this.t0 = this.t; this.thLock = 0; this.pt = .05; this.ext = 0; this.load = 0; this.res.launch = .42; this.res.x0 = this.x; this.res.timing = 'good'; this.res.idle = false; this.hit = .2; this.hitT = 0; return true;
  }
  /* a big ollie, properly bent for: off the lake, over the lip and into the pool, or out of the pool and off the far end. A small one still takes the round rail, or just hops */
  poolJump(pop, i, c) {
    const wet = this.phase === 'water', x = this.x, v = Math.max(6, this.vx); if (pop < (wet ? 4.25 : 3.9) || Math.abs((this.z + this.zf) * this.mir - c.o) > 1.9 || (wet ? x < -8 || x > -.9 : x < 4 || x > 12.2 || this.rail.sel || Math.abs(i.edge || 0) > .3 && !i.auto)) return false;
    const T = (5.8 - x) / v, y = this.y; this.cl = c; c.from = 'tech'; c.to = 0; c.g = 0; this.setFeature({ k: 9, id: c.id, o: c.o, s0: c.s0, len: c.len, sub: 1 }, this.lane); this.aim = true; this.phase = 'air'; this.exited = true; this.y = y; this.vx = v; this.vy = wet ? clamp(1.22 / T + 4.75 * T, 5.4, 7.6) : lerpN(5.0, 6.2, clamp((pop - 3.9) / .8, 0, 1)); this.t0 = this.t; this.thLock = 0; this.pt = .05; this.ext = this.load = this.pushT = 0; this.res.launch = .3; this.res.x0 = this.x; this.res.timing = 'good'; this.res.idle = false; this.res.gap = wet ? 'in' : 'out'; this.hit = .2; this.hitT = 0; return true;
  }
  /* the pool gap's up ramp is a kicker: bend, push anywhere on the way up, and the lip throws him into the pool with time for a trick. No push, and he just drops in off the lip */
  offLip(pop) {
    if (this.rail.box !== 'poolgap' || this.rail.sel || this.rail.bar || this.x > 3.35 || this.x < 0) { this.lipPop = 0; return false; } if (pop) this.lipPop = pop; if (this.x < 2.9) return true;
    const c = this.claudia(this.feature), q = this.lipPop || (this.pushT ? this.pushV : this.load > .3 ? .8 * (1.5 + 3.2 * Math.sqrt(this.load)) : 0), x = this.x, y = this.y, v = clamp(this.vx, 5.8, 7.6); this.lipPop = 0; if (!c) return false; this.cl = c; c.from = 'tech'; c.to = 0; c.g = 0; this.setFeature({ k: 9, id: c.id, o: c.o, s0: c.s0, len: c.len, sub: 1 }, this.lane); this.aim = true;
    this.phase = 'air'; this.exited = true; this.x = x; this.y = y; this.vx = v; this.vy = q ? lerpN(3.9, 5.4, clamp((q - 1.5) / 3.2, 0, 1)) : 2.1; this.t0 = this.t; this.thLock = 0; this.pt = .05; this.ext = this.load = this.pushT = 0; this.res.launch = .42; this.res.x0 = x; this.res.timing = 'good'; this.res.idle = !q; this.res.gap = 'in'; this.hit = .2; this.hitT = 0; return true;
  }
  /* in the air over it. Which way he was steering as he left decides where he comes down: straight on for the down ramp, across for the far side of a full one, or away onto the water */
  overClaudia(i) {
    const c = this.cl; if (!c) return; const X = this.x + this.s0 - c.s0, w = (this.z + this.zf) * this.mir - c.o; if (X > (c.tech ? 21 : 17) || this.corner || (this.phase === 'water' && !this.onS && (this.exited || this.landT)) || (this.phase === 'bail' && this.bt > 6)) { if (this.phase !== 'bail') { this.cl = null; this.onS = false; } return; }
    if (this.phase === 'water' && this.onS && c.lock && !c.pool) { this.bankZ = 0; this.vz += clamp(40 * -w * this.mir - 11 * this.vz, -30, 30) * DT; return; }        // down on top of the tech rail: he stays there until he is riding it
    if (this.phase === 'water' && this.onS) { const a = this.outBy(c, w); this.bankZ = a > .02 ? (c.full ? Math.sign(w) : c.sd) * this.mir : 0; return; }
    if (c.done) return;
    if (this.phase !== 'air' || !this.exited) { this.stw = this.phase === 'ramp' && !i.auto ? (i.edge || 0) * this.mir : 0; return; }
    if (c.to === undefined) { { const t = (this.vy + Math.sqrt(this.vy * this.vy + 17 * Math.max(0, this.y - .7))) / 8.5; c.big = X + t * 6.4 > 14 && this.vy > 5.3; } const s = Math.abs(this.stw || 0) > .6 ? Math.sign(this.stw) : 0, mid = c.full ? 0 : -.17 * c.sd; c.to = c.from === 'up' ? (s ? s * (c.full ? 1.65 : 1.3) : mid) : s === c.g ? c.g * 3.6 : s === -c.g && c.full ? -c.g * 1.65 : c.full ? c.g * .5 : mid; }
    c.h = c.big ? 0 : c.pool ? (c.f && this.res.gap === 'in' ? 1.22 : 0) : c.tech ? (c.to ? .3 : 1.02) : X < 13 ? .78 : 0;        // how high up he will come down, so a spin or flip is finished in time
    /* a tidy landing: unless he was thrown right over by a good push, he carries just far enough for the down ramp */
    if (!c.big && c.from !== 'tech') { const y1 = c.full && Math.abs(c.to) > 1.2 ? .55 : .80, X1 = c.full && Math.abs(c.to) > 1.2 ? 12.4 : 12.9, t = (this.vy + Math.sqrt(Math.max(0, this.vy * this.vy + 17 * (this.y - y1)))) / 8.5; if (t > .08 && X < X1) this.vx += clamp(clamp((X1 - X) / t, 5.2, 10.5) - this.vx, -14 * DT, 14 * DT); if (this.vy < 0 && X > 11 && X < 15) this.vy -= 7 * DT; }
    const left = Math.max(.12, this.air() - .15); this.vz += clamp(clamp((c.to - w) / left, -4.5, 4.5) * this.mir - this.vz, -30 * DT, 30 * DT);
    const a0 = this.outBy(c, w), aL = c.tech && !c.pool && !c.to && a0 > 0 ? Math.max(0, a0 - .4) : a0;        // going for the top of the tech rail, near enough counts as on it
    const h = this.top_(c, X, aL); if (h != null && h > .05 && this.vy < 0 && this.y <= h) { const a = aL, r = this.res; r.to = c.pool ? 'the pool' : c.tech ? (a > .12 ? 'the bank' : 'the tech rail') : a > .05 ? (c.from === 'side' && Math.sign(w) !== c.g ? 'the far side' : 'the side bank') : X > 9.6 ? 'the down ramp' : 'the flat'; this.slick = !c.pool || X < 3.3; this.splash(); this.slick = false; if (this.phase === 'water') { this.y = h; this.onS = true; this.bankZ = 0; if (r.to === 'the tech rail' || (c.pool && X > 3.3)) c.lock = true; } }
  }
  /* he has landed his trick on top of the tech rail: once it is scored he is riding the rail, and can slide, press and hop as usual */
  onTech() { const c = this.cl; if (!c || !c.lock || !this.scored && !this.res.idle && !this.over && this.feature.sub && this.techWait < 40) return; const th = this.th; this.cl = null; this.onS = false; if (Math.abs(Math.round(this.thT / Math.PI)) % 2) this.flipStance(); this.setFeature({ ...c.f, s0: c.s0 }, this.lane); this.aim = true; this.lock(0, this.rail.top(clamp(this.x, 0, this.rail.L))); }
  /* the tech rail and the rope. How he came at it decides how long he stays on: dead straight and the rope draws him in, down the curved bank. With a cut held and eased in good time he is balanced against it, on top with a full pull.
     Still carving out hard as he gets there, he rides it for a while and then goes off the back, on the outside */
  ropeSide() {
    const f = this.feature, c = f && f.b && f.b.startsWith('techrail') ? this.claudia(f) : null, m = this.mir; if (!this.loose || !c || this.corner) { if (this.phase === 'water') this.mount = null; return; } const out = -c.sd * m;
    if (this.fallOut) { if (this.phase === 'air') this.vz = out * 1.9; else if (this.phase !== 'water' || this.x < -2) this.fallOut = false; return; }
    if (this.phase === 'water' && !this.exited && !this.cl) { if (this.edge * out > .22) { this.cutH = (this.t - (this.cutL || -9) < .5 ? this.cutH || 0 : 0) + DT; this.cutL = this.t; } this.cutV = this.vz * out; this.mount = null; this.wetT = this.t; return; }
    if (this.phase !== 'rail') { this.slipS = 0; return; }
    if (!this.mount) { const cut = this.wetT - (this.cutL || -9) < 1.4 && this.cutH > .25; this.mount = this.cutV > 2.5 ? 'out' : cut ? 'top' : 'in'; this.slipS = 0; this.slipT = 0; }
    if (this.x < 2.7 || this.x > this.rail.L - 1.2) return; this.slipT += DT;
    if (this.mount === 'top') { this.vx += Math.max(0, this.v0 * 1.05 - this.vx) * 1.6 * DT; return; }
    const wait = this.mount === 'in' ? .30 : .6, dir = this.mount === 'in' ? -out : out, edge = this.mount === 'in' ? .36 : .56; if (this.slipT < wait) return;
    this.slipV = this.slipS ? Math.min(1.5, this.slipV + 1.5 * DT) : .15; this.slipS = Math.min(edge, this.slipS + this.slipV * DT); this.z += (dir * this.slipS - this.z) * Math.min(1, 14 * DT); this.phi += (-dir * .10 - this.phi) * Math.min(1, 3 * DT);
    if (this.slipS < edge) return; if (Math.abs(Math.sin(this.th)) > .5) { this.thT = Math.round(this.thT / Math.PI) * Math.PI; return; }        // across the rail: he swings the board straight first
    this.slipT = 0; this.slipS = 0; this.ropeSaid = this.t; this.ropeWhy = this.mount; if (this.mount === 'in') { this.toBank(c); return; }
    const r = this.res; this.fallOut = true; this.phase = 'air'; this.exited = true; this.hop = false; r.held = this.thLock = Math.round(this.th / (90 * D)) * 90; if (r.on == null) r.on = r.held; r.u = lockU(r); this.vy = .5; this.vz = out * 1.9; this.pt = 0;
  }
  /* how high the plastic is where he is, x along it and w to the right of its middle, or null if there is none there */
  inside(f, x, w) {
    if (f.n || x < 0 || x > f.len) return null; const b = f.b || ''; if (b.startsWith('claudia')) { const a = b === 'claudiaF' ? Math.abs(w) - 1.15 : (b === 'claudia' ? w : -w) < -.7 ? 9 : (b === 'claudia' ? w : -w) - .4; return a < -.08 ? claudiaTop(x, a) : null; } if (b.startsWith('techrail')) return Math.abs(w) < .2 ? pick(BOXES.techrail.p, x) : null; if (b === 'poolgap') return Math.abs(w) < 2.5 ? pick(BOXES.poolgap.p, x) : null;
    if (b && BOXES[b].bend) { const [p, q, s] = BOXES[b].bend; w -= s * clamp((x - p) / (q - p), 0, 1); } const h = f.k ? KICKS[f.k - 1].w / 2 : NARROW[b.replace(/L$/, '')] ?? BOXES[b].w / 2; return Math.abs(w) < h - .08 ? topF(f, x) : null;
  }
  /* the last word on every step: nothing can be ridden through. At the foot of a ramp he rides up it. Nearly level with the top, he comes down on it. Anywhere else he has hit the side */
  solid() {
    if (this.phase !== 'water' && this.phase !== 'air' || this.starting || this.corner || this.wall || this.fallOut) return; const o = (this.z + this.zf) * this.mir, k = Math.floor(this.S0 / TOTAL) * TOTAL;
    for (const f of STATIONS) { const x = this.S0 - k - f.s0; if (x < .12 || x > f.len - .2) continue; const h = this.inside(f, x, o - f.o); if (h == null || this.y > h - .26) continue; const { y, vx, vy, vz, phase } = this;
      if (this.feature.id !== f.id || this.feature.sub) { this.cl = null; this.onS = false; if (this.s3) this.s3 = 0; this.setFeature({ ...f, s0: f.s0 + k }, f.o > 0 ? 'out' : 'in'); Object.assign(this, { y, vx, vy, vz, phase }); } this.aim = true; this.free = false; this.cross = null; this.hopZ = 0;
      if (x < 1.3 || h - y < .42 && vy <= 1.5) { this.landT = 0; if (f.k) { this.slideOn(); this.exited = false; this.ext = 0; this.phase = 'ramp'; this.chiV = 0; this.hit = .3; this.hitT = 0; } else { this.vy = 0; this.lock(0, h); } } else { this.phase = 'water'; this.bail(f.k ? 'You rode into the side of the kicker. Line up with the ramp, or jump clear of it.' : 'You rode into the side of it. Line up with the ramp, or let go of Space to jump on.'); } return; }
  }
  /* jumping sideways off one part of a feature onto the one beside it: hold that way as you pop */
  across(i) {
    const f = this.feature, steer = this.lean9 && this.t - this.lean9.t < .45 ? this.lean9.e : 0, drift = !steer && !(this.outT && this.t - this.outT < 1.6), e = steer || (drift ? -Math.sign(f.o) : 0); if (f.pr == null || !e || this.x < .5) return; const g = Math.sign(e), at = this.S0, lap = this.s0 - STATIONS[f.id].s0; let t = null;
    for (const q of STATIONS) if (steer && q.b === 'poolgap' && q.pr === f.pr && q.id !== f.id && (q.o - f.o) * g > 0) { const side = -g, X = at - q.s0 - lap, top = side < 0 ? pick([[10.6, 1.25], [11.6, 1.30], [12.6, 1.66], [13.1, 1.63], [18.2, .55]], X + 4.6) : 1.75; if (X < 6.6 || X > 12.4) return; const y = this.y, vx = this.vx, T = .6, name = 'Transfer to the pool gap rail', n = this.seen[name] || 0; this.seen[name] = n + 1; this.hop = false; this.setFeature({ ...q, s0: q.s0 + lap }, this.lane); this.rail.sel = side; this.rail.paid = true;
      Object.assign(this, { phase: 'air', y, vx, vy: clamp((top - y + .55 + 4.45 * T * T) / T, 2.4, 6.2), vz: 0, exited: false, free: false, aim: true, pt: 0, thLock: 0, load: 0, hopZ: 0 }); this.crossT = this.t + .9; this.cross = { t: this.t + T, y: Math.max(1.05, top - .1) }; this.add(name, Math.max(10, Math.round(300 / Math.pow(2, n) / 10) * 10), { again: n, bonus: 0, hop: 1 }); return; }
    for (const q of STATIONS) if (q.pr === f.pr && q.b !== 'poolgap' && q.id !== f.id && (q.o - f.o) * g > 0 && Math.abs(q.o - f.o) < (drift ? 2.6 : 3.4) && at > q.s0 + lap - 2.5 && at < q.s0 + lap + q.len - 1.5 && (!t || Math.abs(q.o - f.o) < Math.abs(t.o - f.o))) t = q; if (!t) return;
    const y = this.y, vx = this.vx, X = at - t.s0 - lap, up = topF(t, clamp(X + 4, .3, t.len - .3)) - y > .4, side = Math.abs(t.o - f.o), T = up ? .62 : Math.min(.5, .20 + .17 * side), top = topF(t, clamp(X + vx * T, .3, t.len - .3)), h = top - y, vy = clamp((h + (up ? .55 : side < 1.3 ? .10 : .30) + 4.45 * T * T) / T, .9, 6.2), fly = (vy + Math.sqrt(Math.max(0, vy * vy - 17.8 * h))) / 8.9; if (X + vx * fly > t.len - .3 || drift && up) return; const name = `Transfer to the ${TO[t.b] || OVER[t.c] || 'next one'}`, n = this.seen[name] || 0; this.seen[name] = n + 1; this.hop = false; this.setFeature({ ...t, s0: t.s0 + lap }, this.lane);
    Object.assign(this, { phase: 'air', y, vx, vy, vz: 0, exited: false, free: false, aim: true, pt: 0, thLock: 0, load: 0, hopZ: 0 }); this.crossT = this.t + .9; this.cross = { t: this.t + T, y: top }; this.add(name, Math.max(10, Math.round(160 / Math.pow(2, n) / 10) * 10), { again: n, bonus: 0, hop: 1 });
  }
  /* the kinked rail cannot be ridden on a flat board. He has to cut into it, ride the first straight with his weight over one foot and the other leg out long, and swap feet as it kinks: left then right where it kinks to the right, the other way round where it kinks to the left. Held all the way to the end, that is a full pull */
  kinkFoot(x = this.x) { const b = this.rail.bend ? BOXES[this.rail.box].bend : null; if (!b) return 0; const right = (x < (b[0] + b[1]) / 2 ? -1 : 1) * Math.sign(b[2]); return right * -this.mir; }        // 1: over the nose, -1: over the tail
  kinkRail() {
    if (!this.rail.bend || !this.feature || this.feature.sub || this.corner) { this.kk_ = null; return; } const q = this.kk_ || (this.kk_ = { cut: 0, last: -9 }), away = Math.sign(this.feature.o) * this.mir;
    if (this.fallOut) { if (this.phase === 'air') this.vz = -away * 1.9; else { this.fallOut = false; this.kk_ = null; } return; }
    if (this.phase === 'water' && !this.exited) { if (this.edge * away > .2) { q.cut = (this.t - q.last < .6 ? q.cut : 0) + DT; q.last = this.t; } q.on = null; q.wet = this.t; return; }
    if (this.phase !== 'rail') return; if (!q.on) q.on = { x: this.x, ok: q.cut > .25 && (q.wet ?? this.t) - q.last < 1.5, bad: 0, paid: false }; const on = q.on; if (this.x < 2.2) return;
    const b = BOXES[this.rail.box].bend, mid = (b[0] + b[1]) / 2, sec = this.x < mid ? 1 : 2; if (on.sec !== sec) { on.sec = sec; on.bad = 0; } on.bad = this.u * this.kinkFoot() > .11 ? 0 : on.bad + DT;
    if (this.x > this.rail.L - .7) { if (!on.paid && on.ok && on.x < 3.2) { on.paid = true; const name = 'Full pull on the kinked rail', n = this.seen[name] || 0; this.seen[name] = n + 1; this.add(name, Math.max(10, Math.round(400 / Math.pow(2, n) / 10) * 10), { again: n, bonus: 0, hop: 1 }); } return; }
    if (on.ok && on.bad < .55 || !on.ok && this.x < 6) return; const r = this.res; this.ropeSaid = this.t; this.ropeWhy = !on.ok ? 'kink0' : 'kink' + sec; this.fallOut = true; this.phase = 'air'; this.exited = true; this.hop = false; r.held = this.thLock = Math.round(this.th / (90 * D)) * 90; if (r.on == null) r.on = r.held; r.u = lockU(r); this.vy = .5; this.vz = -away * 1.9; this.pt = 0;
  }
  /* steering off the top towards the curved side takes him down the bank to the water */
  downBank(i) {
    const f = this.feature; if (!f || !f.b || !f.b.startsWith('techrail') || i.auto || this.x < 2.6 || this.x > this.rail.L - 1.5) { this.bankT = 0; return false; } const c = this.claudia(f), e = (i.edge || 0) * this.mir * c.sd; this.bankT = e > .6 ? (this.bankT || 0) + DT : 0; if (this.bankT < .22) return false;
    this.bankT = 0; return this.toBank(c);
  }
  toBank(c) {
    const y = this.y; c.from = 'tech'; c.done = true; this.cl = c; this.exited = true; this.thLock = Math.round(this.th / Math.PI) * 180; if (this.res.on == null) this.res.on = this.thLock; this.res.u = lockU(this.res); this.res.to = 'the bank'; this.vy = -.2; this.slick = true; this.splash(); this.slick = false; if (this.phase !== 'water') return true; this.y = y; this.onS = true; this.vz = c.sd * this.mir * 1.6; this.bankZ = c.sd * this.mir; return true;
  }

  /* team: which rider he is, how many ride, which pad he starts from and his place on it, of three. Everyone hangs from the same carrier. The nearer the pulley he stands, the longer his rope, so that all those on one pad are pulled off together */
  constructor(cfg, goofy, team) {
    super(cfg, 'fs', false); this.crew = team ? team.n : 1; const i = team ? team.i : 0, still = 8.2 * 8.2 + START * START, reach = r => Math.sqrt(r * r - still); this.green = !!(team && team.green); const P = DOCK.places[this.green ? 'green' : 'pink'], at = P[(team && team.place) || 0]; this.ahead = AHEAD + at; this.rope = this.crew > 1 ? Math.sqrt(still + (reach(ROPE) + Math.max(...P) - at) ** 2) : ROPE; this.rest = team ? (i - (team.n - 1) / 2) * 1.5 : 0; this.base = this.cfg; this.mir = goofy ? -1 : 1; this.s0 = 0; this.zf = 0; this.score = 0; this.bites = []; this.log = []; this.seen = {}; this.streak = 0; this.st = -1; this.flash = 0; this.lap = true; this.laps = 0; this.lane = 'out';
    this.epoch = 0; this.leg = 0; this.setLeg(); this.aimFor('out'); this.toDock(this.crew > 1 ? 1.5 : .5);
  }
  /* the straight he is on: leg n leaves corner n-1 and ends at corner n, counting on through the laps */
  setLeg() { const n = this.leg, a = CORNERS[(n + NT - 1) % NT], b = CORNERS[n % NT], k = Math.floor(n / NT) * TOTAL; this.L0 = { o: a.E, s: a.se + (n % NT ? k : k - TOTAL), d: a.d2 }; this.next_ = { ...b, sa: b.sa + k, se: b.se + k }; const y = Math.atan2(a.d2[1], a.d2[0]); this.yaw = this.yaw == null ? y : this.yaw + wrap(y - this.yaw); }
  world() { if (this.corner) return this.wp; const { o, s, d } = this.L0, a = this.S0 - s, b = (this.z + this.zf) * this.mir; return [o[0] + d[0] * a - d[1] * b, o[1] + d[1] * a + d[0] * b]; }
  /* what is living in the pool gap. Two piranhas on the first lap. They breed every lap and sharks join them, and from the third lap the water is thrashing with fish. Bits: 1 piranhas, 2 sharks */
  fish() { return this.laps ? 3 : 1; }
  school() { const n = this.laps, p = this.fish(); return { kind: p, sharks: p & 2 ? Math.min(6, 2 * n) : 0, piranhas: [2, 18][n] || 64, wild: [1, 1.2, 1.7, 1.85][n] || Math.min(2.2, 1.6 + .1 * n) }; }
  /* they go for the board. He keeps riding, short of a mouthful, and it is worth points */
  nibble() {
    const p = this.fish(); if (!p || this.over || this.phase === 'bail') { return; } const c = this.cl && this.cl.pool ? this.cl : this.feature && this.feature.b === 'poolgap' ? { s0: this.s0, o: this.feature.o } : null; if (!c) return; const X = this.x + this.s0 - c.s0, n = this.laps, wt = (this.z + this.zf) * this.mir - c.o;
    if (X < 3.8 || X > 11.8 || Math.abs(wt) > 1.9 || this.y < 1 || this.y > 1.22 + Math.min(2.6, .16 + .30 * n)) return; if (this.gapN !== n) { this.gapN = n; this.gapB = 0; } if (this.gapB >= 1 + Math.floor(n / 3) || this.bites.length >= 9 || this.t - (this.bitT || -9) < .28) return;
    if (Math.random() > DT * [.35, .9, 1.7, 2.3, 2.7, 3][Math.min(5, n)]) return; const shark = p === 2 || p === 3 && Math.random() < .4; let b = null; for (let k = 0; k < 12; k++) { b = [shark ? 1 : 0, Math.round((Math.random() * 1.7 - .85) * 100), Math.random() < .5 ? -1 : 1]; if (!this.bites.some(q => q[2] === b[2] && Math.abs(q[1] - b[1]) < 26)) break; }
    this.bites.push(b); this.gapB++; this.bitT = this.t; this.add(shark ? 'Shark bit a chunk out of your board' : 'Piranha bit a chunk out of your board', Math.round((shark ? 300 : 150) * (1 + .25 * (n - 1)) / 10) * 10, { again: 0, bonus: 0, hop: 1 });
  }
  /* the solid things near him, turned into his own directions */
  things() {
    const w = this.world(); if (!this.close || Math.hypot(w[0] - this.close.x, w[1] - this.close.z) > 3) { const d = this.dockAt || (this.dockAt = startDock(this.crew)); this.close = { x: w[0], z: w[1], l: [d, ...SOLID].filter(q => Math.hypot(q.x - w[0], q.z - w[1]) < q.R + 6.5) }; } if (!this.close.l.length) return null;
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), g = this.mir; return this.close.l.map(q => { const dx = q.x - w[0], dz = q.z - w[1], o = { ...q, x: this.x + dx * c + dz * s, z: this.z + (-dx * s + dz * c) * g }; if (q.b) { o.ax = q.ax * c + q.az * s; o.az = (-q.ax * s + q.az * c) * g; } return o; });
  }
  /* riding or in the air: does any of him, or the board, meet something solid? He leaves the start dock over its end, so that is let off until he is away */
  meets() {
    if (this.phase !== 'water' && this.phase !== 'air' || this.starting) return;
    /* a feature he was not riding for is just as solid: if he runs into it, it becomes the one he is on */
    if (!this.corner && !this.cl && !this.sub) { const o = (this.z + this.zf) * this.mir, k = Math.floor(this.S0 / TOTAL) * TOTAL; for (const f of STATIONS) { const x = this.S0 - k - f.s0; if (x < .1 || x > f.len - .4 || f.id === this.feature.id && !this.feature.none && Math.abs(f.s0 + k - this.s0) < 1 || f.pr != null && f.pr === this.feature.pr && (this.t < (this.crossT || 0) || this.inside(f, x, o - f.o) == null && Math.abs(o - f.o) + .02 >= Math.abs(o - this.feature.o) && this.x > -.5 && this.x < this.rail.L)) continue; const w = (f.k ? KICKS[f.k - 1].w : (BOXES[f.b] || { w: .4 }).w || 1) / 2; if (Math.abs(o - f.o - (BOXES[f.b]?.bend ? BOXES[f.b].bend[2] * clamp((x - BOXES[f.b].bend[0]) / (BOXES[f.b].bend[1] - BOXES[f.b].bend[0]), 0, 1) : 0)) > w + .1 || this.phase === 'air' && this.y > topF(f, x) + .15) continue; if (this.feature.sub && this.feature.id === f.id) continue; const y = this.y, vy = this.vy, ph = this.phase, vx = this.vx; if (this.s3) this.s3 = 0; this.setFeature({ ...f, s0: f.s0 + k }, f.o > 0 ? 'out' : 'in'); this.aim = true; this.free = false; Object.assign(this, { y, vy, vx, phase: ph }); return; } }
    const l = this.things(); if (!l) return; const p = this.pts, X = [...p.slice(1, 16), mad(p[0], p[18], .62), mad(p[0], p[18], -.62)]; for (const v of X.slice(15)) v[1] += .03; let h = null; const see = (v, r) => { if (!h) for (const q of l) { const d = thingHit([q], v, r); if (d && d[0] > .03) { h = q; return; } } };
    X.forEach((v, i) => see(v, RR[i] * .8)); for (const [i, j, r] of LINKS) if (i < X.length && j < X.length) for (const t of [.33, .67]) see(X[i].map((a, c) => a + (X[j][c] - a) * t), r * .8); if (h) { this.chiV = 2.2; this.bail(`You rode into ${h.name}. Hold your edge on the cable side of it.`); }
  }
  /* the ground near a fallen rider, turned into his own directions */
  shore() { const w = this.world(), g = ground(w[0], w[1]); if (!g) return null; const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return { ...g, nx: g.nx * c + g.nz * s, nz: (-g.nx * s + g.nz * c) * this.mir }; }
  geo() { const w = this.world(); return [w[0], w[1], this.yaw, this.epoch, this.corner ? this.sc : this.xc + this.s0, 1, this.corner && !this.gate && !this.click ? this.yaw0 : this.yaw, this.corner ? (this.phase === 'dock' && !this.clicked ? 2 : 1) : 0]; }
  /* ---------- a corner: his own heading, the carrier's real path, and whatever the rope makes of it ---------- */
  cornerIn() { const w = this.world(); this.corner = this.next_; this.wp = w; this.sc = this.cs ?? this.xc + this.s0; this.bent = false; this.yr = this.edge * this.mir * 1.15; this.click = 0; this.gate = this.S0 > this.next_.sa - 24 ? 1 : 0; this.slackest = 0; this.yaw0 = this.yaw; this.aim = false; this.cut = null; }
  /* a feature close before a tower: the carrier may be round the pulley while he is still on it, so the rope pulls the way the wire really runs */
  wire() { if (this.corner) { this.cs = null; return; } if (this.cs == null) this.cs = this.xc + this.s0; this.cs += this.v0 * DT; this.bent = this.cs > this.next_.sa; if (!this.bent) return; const C = along(this.cs), { o, s, d } = this.L0, a = C.x - o[0], b = C.z - o[1], e = this.cs > this.next_.se ? this.next_.d2 : this.next_.d1; this.xc = s + a * d[0] + b * d[1] - this.s0; this.cz = (-a * d[1] + b * d[0]) * this.mir - this.zf; this.cvx = this.v0 * (e[0] * d[0] + e[1] * d[1]); this.cvz = this.v0 * (-e[0] * d[1] + e[1] * d[0]) * this.mir; }
  cornerStep(i) {
    const c = this.corner, wet = this.phase === 'water', h = (i.turn || 0) * this.mir; this.wantT = h; this.sc += this.v0 * DT; const C = along(this.sc), y1 = this.yaw0, y2 = y1 - c.turn, rope = Math.atan2(C.z - this.wp[1], C.x - this.wp[0]), done = this.sc > c.se;
    if (done && !this.click) { this.click = this.t; }
    if (wet || this.starting) {
      /* the board points where he steers it; nothing turns it for him */
      const off = wrap(y2 - this.yaw), old = done ? this.t - this.click : 0; let w = h * 1.15 * (1 + .25 * this.load); if (this.atStart && !h) w = clamp((Math.abs(off) < .75 ? off * 1.5 + .12 * Math.sign(off) : wrap(rope - this.yaw) * 2.6), -1.9, 1.9); else if (h * -c.turn > 0) w *= 1.35; else if (h && !done) w *= clamp((this.rope + .75 - (this.L || 0)) / .7, 0, 1);        // on a tight rope he can lean out as hard as he likes, but the rope stops him turning any further away
      if (!this.atStart && done && !h && (Math.abs(off) < .16 || old > 3.2)) w = clamp(off * 3, -.6, .6);      // only the last few degrees settle by themselves
      this.yr += (w - this.yr) * Math.min(1, DT * 7); let da = this.yr * DT; if ((da > 0 && this.yaw + da > y1 + 1.0) || (da < 0 && this.yaw + da < y2 - .45)) da = 0; this.yaw += da;
      const cs = Math.cos(da), sn = Math.sin(da), v = this.vx, u = this.vz * this.mir; this.vx = v * cs + u * sn; this.vz = (-v * sn + u * cs) * this.mir;
    }
    const f = [Math.cos(this.yaw), Math.sin(this.yaw)], rx = C.x - this.wp[0], rz = C.z - this.wp[1]; this.xc = this.x + rx * f[0] + rz * f[1]; this.cz = this.z + (-rx * f[1] + rz * f[0]) * this.mir;
    const e = (done ? c.d2 : c.d1); this.cvx = this.v0 * (e[0] * f[0] + e[1] * f[1]); this.cvz = this.v0 * (-e[0] * f[1] + e[1] * f[0]) * this.mir;
    /* the edge is the player's for as long as he holds it. Hanging right out on a tight rope he stays on it, and the rope decides how wide he goes */
    const E = this.atStart || !h ? clamp((this.yr / 1.15) * this.mir, -1, 1) : i.turn; if (!this.atStart && E * (this.cz - this.z) < 0) this.hold = clamp((this.rope + .75 - (this.L || 0)) / .7, 0, 1);
    return { ...i, auto: false, edge: E };
  }
  cornerAfter(x0, z0) {
    const c = this.corner, f = [Math.cos(this.yaw), Math.sin(this.yaw)], dx = this.x - x0, dz = (this.z - z0) * this.mir, p = this.wp; const q = [p[0] + f[0] * dx - f[1] * dz, p[1] + f[1] * dx + f[0] * dz];
    /* between the buoys? */
    if (!this.gate) { const u = v => (v[0] - c.gate[0]) * -c.across[1] + (v[1] - c.gate[1]) * c.across[0], a = u(p), b = u(q); if (a * b <= 0 && a !== b) { const o = (q[0] - c.gate[0]) * c.across[0] + (q[1] - c.gate[1]) * c.across[1]; this.gate = o > -2.2 ? 1 : -1; this.gateBy = o; } }
    this.wp = q; if (this.phase === 'bail') return; if (this.atStart) { if (this.phase === 'water' && wrap(this.yaw0 - c.turn - this.yaw) > -.03) this.cornerOut(); return; }
    /* slack, then snap: the faster the rope is running out when it goes tight, the harder it hits */
    if (!this.click) this.slackest = 0; else if (this.L < this.rope - .05) this.slackest = Math.max(this.slackest, this.rope - this.L); else { if (this.slackest > .5) { this.snap = Math.max(this.snap || 0, this.rate); if (this.rate > this.v0 * (this.gate === 1 ? .5 : .2) && this.phase === 'water') { this.chiV = 2.6; return this.bail('The rope went slack as the wire turned, then snapped tight. Carve out right between the red buoys, then turn in as the carrier rounds the pulley.'); } } this.slackest = 0; }
    if (this.click && this.t - this.click > .5 && this.L > this.rope + 2.8 && !(this.wantT * -c.turn > 0) && this.phase === 'water') { this.chiV = 2.6; return this.bail('You kept carving out and the cable whipped you round. Turn in to follow the new straight once you are past the buoys.'); }
    if (this.click && this.phase === 'water' && Math.abs(wrap(this.yaw0 - c.turn - this.yaw)) < .012) this.cornerOut();
  }
  cornerOut() {
    const w = this.wp; this.corner = null; if (this.atStart) this.atStart = false; else { this.leg++; if (this.leg % NT === 0) { this.laps++; this.seen = {}; this.done_ = {}; } } this.setLeg(); const { o, s, d } = this.L0, a = w[0] - o[0], b = w[1] - o[1], S = s + a * d[0] + b * d[1], out = (-a * d[1] + b * d[0]) * this.mir, dx = S - this.s0 - this.x, dz = out - this.zf - this.z;
    this.x += dx; this.z += dz; this.xc = this.sc - this.s0; this.cz = -this.zf; for (const k of ['pts', 'pts0']) if (this[k]) this[k] = this[k].map((v, i) => i < 18 ? [v[0] + dx, v[1], v[2] + dz] : v); if (this.lastH) this.lastH = [this.lastH[0] + dx, this.lastH[1], this.lastH[2] + dz];
    this.epoch++; this.settle = true; this.corners = (this.corners || 0) + 1;
  }
  get S0() { return this.x + this.s0; }
  /* he stands on the bank level with the pulley, 90 degrees to the left of the way he will ride, looking straight at it. c: how far back the carrier is */
  toDock(wait) {        // wait: seconds from the start until the carrier rounds the pulley and picks up his rope
    const k = CORNERS[NT - 1], y2 = Math.atan2(k.d2[1], k.d2[0]), a = this.ahead, c = wait * this.v0 - (k.se - k.sa); this.leg = 0; this.yaw = null; this.setLeg(); const y = this.yaw;
    this.corner = { ...k, sa: k.sa - TOTAL, se: k.se - TOTAL }; this.atStart = true; this.yaw0 = y + k.turn; this.yaw = y - Math.PI / 2; this.wp = [k.E[0] + k.d2[0] * a - k.d2[1] * START, k.E[1] + k.d2[1] * a + k.d2[0] * START]; this.sc = this.corner.sa - c; this.yr = 0; this.click = 0; this.gate = 1; this.slackest = 0;
    Object.assign(this, { phase: 'dock', x: k.se - TOTAL + a - this.s0, y: DECK, z: this.mir * START - this.zf, vx: 0, vy: 0, vz: 0, load: 0, pushT: 0, th: 0, thT: 0, om: 0, handK: 0, lead: 1, chi: -.03, phi: 0, edge: 0, tight: 0, let: 0, u: 0, tip: 0, nol: false, clicked: 0, early: 0, dig: 0, pw: 0, left: 9, flipH: 0, noFlip: 0, startGood: false, doll: null, hFree: null, how: '', ready: false, wrongPad: -9, trick0: null, lift: 0, fl: 0, exited: false, starting: false, slide: false, low: false, going: null, rock: 0, tail: 0, landT: 0, S: {}, vyB: 0, T: 0, hitT: 9 }); this.pts0 = null; this.dockPose();
  }
  /* the loose end of his rope hangs from the pulley until the carrier takes it round */
  dockPose() {
    const k = this.corner, C = this.clicked ? along(this.sc) : { x: k.T[0], z: k.T[1] }, f = [Math.cos(this.yaw), Math.sin(this.yaw)], rx = C.x - this.wp[0], rz = C.z - this.wp[1], cz = this.cz, xc = this.xc, p = this.phase; this.xc = this.x + rx * f[0] + rz * f[1]; this.cz = this.z + (-rx * f[1] + rz * f[0]) * this.mir;
    const e = [this.xc, CABLE_H, this.cz]; this.xc = this.x + 15; this.cz = this.z; this.phase = 'water'; this.dockY = 1; this.pose(); this.dockY = 0; this.phase = p; this.xc = xc; this.cz = cz; this.pts[17] = e;
  }
  /* the next feature on one side that he has not yet passed, however the two sides are staggered. from: how far round he is */
  upcoming(lane, from = this.S0) { const l = STATIONS.filter(f => f.lane === lane && f.part == null); if (!l.length) return null; for (let k = Math.max(0, Math.floor(from / TOTAL)); ; k++) for (const f of l) if (f.s0 + f.len + k * TOTAL > from && !(f.pr != null && this.feature && this.feature.pr === f.pr && this.feature.id !== f.id && Math.abs(this.s0 - f.s0 - k * TOTAL) < 30)) return { f, s0: f.s0 + k * TOTAL }; }
  aimFor(lane, from) { const u = this.upcoming(lane, from); this.setFeature(u ? { ...u.f, s0: u.s0 } : { none: true, id: -1, len: 0, o: lane === 'out' ? 60 : -60, s0: Math.max(0, this.S0) + 900 }, lane); }
  setFeature(f, lane) { if (!this.feature || f.id !== this.feature.id) { this.fallOut = false; this.mount = null; }
    const z = this.mir * f.o, dx = this.s0 - f.s0, dz = this.zf - z;
    this.x += dx; this.xc += dx; this.z += dz; this.s0 = f.s0; this.zf = z; this.cz = -z; this.st = f.id; this.lane = lane; this.feature = f;
    for (const k of ['pts', 'pts0']) if (this[k]) this[k] = this[k].map((v, i) => i < 18 ? [v[0] + dx, v[1], v[2] + dz] : v); if (this.lastH) this.lastH = [this.lastH[0] + dx, this.lastH[1], this.lastH[2] + dz];
    this.kick = !!f.k; this.cfg = { ...this.base, length: f.n || 10, kick: f.k || 2, box: f.b }; this.rail = this.kick ? ramp(this.cfg) : rail(this.cfg); this.rail.tech = !!f.b && f.b.startsWith('techrail'); this.sg = Math.sign(this.cz); this.side = this.sg < 0 ? 'fs' : 'bs'; this.cut = null; this.scored = false; this.early = 0;
    const n = Math.round(this.thT / (2 * Math.PI)); this.th -= n * 2 * Math.PI; this.handK += n; this.thT = 0;     // riding switch: swing back to regular
    Object.assign(this, { exited: false, landT: 0, ext: 0, held: 0, hop: false, queue: 0, fl: 0, flT: 0, flV: 0, gk: this.g > .05 ? this.gk : null, olly: false });
    this.res = { side: this.side, kick: this.kick, spin: 0, flips: 0, grab: null, grabT: {}, peak: 0, on: null, off: null, u: 0, locked: 0, dist: 0, maxErr: 0, path: [], fail: null, full: f.len || 10 };
  }
  /* steer towards a sideways speed v, allowing for the pull of the rope */
  steer(v, k) { return clamp(((v - this.vz) * k + 2.4 * this.vz - this.T * (this.cz - this.z) / this.rope / 80) / 6.5, -1, 1); }
  lineEdge() {
    /* a real rider steers for himself. Hands off, the rope gradually draws him back under the running wire. Nothing lines him up with a feature or takes him round one */
    if (this.loose && this.aim && !this.landT && this.x > -32 && this.x < this.rail.L + 3) { this.cut = null; return this.steer(clamp((this.cz + this.rest * this.mir - this.z) * .32, -1.25, 1.25), 2.5); }
    /* flat board: the rope draws him back under the running wire */
    if (!this.aim || this.landT || this.x < -15) { this.cut = null; return this.steer(clamp((this.cz + this.rest * this.mir - this.z) * 1.05, -2.7, 2.7), 2.5); }
    /* last few metres: if he is near enough to the feature he lines the board up with it */
    const kk = this.wide, x1 = kk ? -1 : this.takeoff();
    if (this.x > x1 - .45) return 0; const c = this.cut || (this.cut = [this.x, this.z, this.vz / this.vx]), z1 = kk ? 0 : this.sg * .62, m1 = -this.sg * (kk ? .3 : 1) / this.v0;
    const X = x1 - c[0], t = clamp((this.x - c[0]) / X, 0, 1), t2 = t * t, t3 = t2 * t, z = (2 * t3 - 3 * t2 + 1) * c[1] + (t3 - 2 * t2 + t) * X * c[2] + (-2 * t3 + 3 * t2) * z1 + (t3 - t2) * X * m1, dz = ((6 * t2 - 6 * t) * c[1] + (3 * t2 - 4 * t + 1) * X * c[2] + (-6 * t2 + 6 * t) * z1 + (3 * t2 - 2 * t) * X * m1) / X * this.vx;
    return this.steer(dz + (z - this.z) * 3, 5);
  }
  /* swap which foot leads: called when the board has come round 180, so nothing on screen moves */
  flipStance() {
    this.sw = !this.sw; this.mir *= -1; for (const k of ['z', 'vz', 'zf', 'cz', 'phi', 'phiV', 'edge', 'om', 'u', 'tip', 'lead', 'lead0', 'lean', 'handK', 'sg']) if (this[k]) this[k] *= -1;
    let t = Math.PI - this.th; const n = Math.round(t / (2 * Math.PI)); t -= n * 2 * Math.PI; this.handK += n; this.th = t; this.thT = 0; this.queue = 0; this.cut = null;
    this.melt = 1; this.posed = false; this.pts = this.mirrorPts(this.pts); this.meltFrom = this.pts.map(v => [...v]); if (this.pts0) this.pts0 = this.mirrorPts(this.pts0); if (this.lastH) this.lastH = [this.lastH[0], this.lastH[1], -this.lastH[2]];
    const S = this.S, o = { ...S }, neg = q => q && [Array.isArray(q[0]) ? [-q[0][0], q[0][1], q[0][2]] : -q[0], Array.isArray(q[0]) ? q[1] : -q[1]];
    for (const k of ['yo', 'tw2', 'phi', 'tw', 'bp', 'nup', 'tip', 'u', 'ld', 'hd', 'hL0', 'hR0']) if (S[k]) o[k] = neg(S[k]);
    for (const [a, b] of [['gL', 'gR'], ['hL0', 'hR0'], ['hL1', 'hR1'], ['hL2', 'hR2']]) [o[a], o[b]] = [o[b], o[a]]; [o.eL, o.eR] = [neg(S.eR), neg(S.eL)]; for (const k in o) if (!o[k]) delete o[k]; this.S = o;
  }
  wideNow() { const f = this.feature; return f.k ? KICKS[f.k - 1].w / 2 : f.b ? (BOXES[f.b].w || 1) / 2 : .3; }
  /* which side he is on decides which feature he meets; far enough out and he is lined up for it */
  sideNow() {
    if (this.phase !== 'water' || this.landT || this.rev || this.starting) return; const o = (this.z + this.zf) * this.mir, a = Math.abs(o); if (this.corner) return; if (this.settle) { if (a < 1.5 || this.x > -26 || this.edge * this.mir * o > .3) this.settle = false; else return; }        // out of a corner or off the dock: as soon as he steers out, or the feature is near, it counts
    const w = o > 0 ? 'out' : 'in'; if (a > .8 && w !== this.lane && (this.x < -3 || this.x > this.rail.L + .5 || a > 3)) this.aimFor(w); if (this.feature.pr != null && (this.x < -2.5 || Math.abs(a - Math.abs(this.feature.o)) > this.wideNow() + .08 && !this.exited && !this.landT)) { const f = this.feature, t = STATIONS.reduce((b, q) => q.pr === f.pr && q.id !== f.id && (!b || Math.abs(a - Math.abs(q.o)) < Math.abs(a - Math.abs(b.o))) ? q : b, null), k = Math.round((this.s0 - f.s0) / TOTAL) * TOTAL, home = STATIONS[f.id].s0; if (t && (this.x < -2.5 || this.x + home - t.s0 < -1) && Math.abs(a - Math.abs(t.o)) + .04 < Math.abs(a - Math.abs(f.o))) { const am = this.aim; this.setFeature({ ...t, s0: this.s0 + t.s0 - home }, this.lane); this.aim = am; } }        /* two side by side: he is riding for whichever he is nearer */
    const SIDE = Math.abs(this.feature.o); if (this.x < -9) { if (this.feature.none) this.aim = false; else if (Math.abs(a - SIDE) < 2.5) this.aim = true; else if (Math.abs(a - SIDE) > 3) this.aim = false; }
  }
  /* waiting on the dock, handle in hand: the carrier comes round the corner, takes up the slack, and you jump as it goes tight */
  dock(i) {
    /* CLICK: the carrier comes round and picks up his rope. BEND: knees and elbows. JUMP: with the pull, as the last of the slack goes.
       Weight on the nose as he goes makes it a nollie start: roll over the nose, tail up, push off the front leg */
    { const w = i.nose ? 'nollie' : i.flip ? 'flip' : i.rotL ? 'left' : i.rotR ? 'right' : ''; if (w && !this.going) { if (this.green && w !== 'nollie') this.wrongPad = this.t; else this.how = w; } } if (!this.going) this.nol = this.how === 'nollie'; /* one press picks the start, any time before the rope goes tight */ this.rock = clamp((this.rock || 0) + (this.going ? DT / .20 : this.nol ? (this.rock < .3 + .5 * this.load ? DT / .30 : 0) : -DT / .22), 0, 1);
    { const r = this.rock * this.rock * (3 - 2 * this.rock); this.u = .56 * Math.min(1, r * 1.6); this.tip = -44 * D * r; this.y = DECK + .05 * (this.u / .71) ** 2 + (this.lift || 0); }        // up onto the nose, tail right off the boards
    this.t += DT; this.sc += this.v0 * DT; if (!this.clicked && this.sc >= this.corner.se) { this.clicked = this.t; this.ticks = (this.ticks || 0) + 1; }
    this.load = clamp(this.load + (i.load ? DT / .32 : -DT / .25), 0, 1); this.dockPose(); { const p = this.pts, low = Math.min(p[0][1] - Math.abs(p[18][1]) * .62, p[0][1]); this.lift = this.nol ? 0 : clamp((this.lift || 0) + (DECK - low) * .5, 0, .12); }        // the board rests on the planks, not in them
    const h = this.pts[16], e = this.pts[17], hz = Math.sqrt(Math.max(0, this.rope * this.rope - (CABLE_H - h[1]) ** 2)), d = Math.hypot(e[0] - h[0], CABLE_H - h[1], e[2] - h[2]); this.slack = clamp(this.rope - d, 0, 9); if (!this.tight && this.clicked && d > this.rope - .12) this.tight = this.t;
    /* a flip has to be earned: held right down and fully bent for a moment after the click, then let go just as the rope comes tight. Easing off cancels it */
    if (!this.going) { if (this.how === 'flip' && !i.flip && i.load) this.how = ''; this.flipH = this.how === 'flip' && this.clicked && this.load > .9 && i.flip ? (this.flipH || 0) + DT : this.how === 'flip' ? this.flipH || 0 : 0; }
    this.left = Math.max(0, (Math.sqrt(Math.max(0, hz * hz - (e[0] - h[0]) ** 2)) - (this.sc - this.corner.se)) / this.v0);      // seconds until it goes tight
        let jump = false; if (!this.going && this.was && !i.load && this.load > .3) { if (!this.tight && this.left > .42) this.early = this.t; else jump = true; } this.was = i.load;
    if (this.how && this.how !== 'flip' && !jump && !this.going && this.clicked && (this.tight || this.left < .05)) jump = true;        // a start he has asked for goes by itself as the rope comes tight
    if (jump && this.how === 'flip' && (this.flipH < .3 || (this.tight ? this.t - this.tight : this.left) > .2)) { this.how = ''; this.noFlip = this.t; }        // not wound up, or let go at the wrong moment: just a jump
    /* a nollie finishes rocking over the nose first, then he springs off it */
    if (jump && this.nol) { this.going = { q: this.tight ? this.t - this.tight : -this.left }; jump = false; }
    if (this.going) { if (this.rock < 1 || (this.going.n = (this.going.n || 0) + 1) < 11) return; jump = true; }
    if (this.green && jump && !this.nol) { jump = false; this.ready = true; } if (this.green && !this.nol && this.load > .3) this.ready = true;        // on the green pad he only has to be low: the rope does the rest
    if (this.tight && (this.green ? this.ready && !this.nol : i.load && this.load > .5) && !jump) {                   // stayed low: the rope slides him off the end of the dock
      Object.assign(this, { phase: 'air', starting: true, exited: true, slide: true, low: true, lowT: 0, vy: 0, vx: 2.6, y: DECK, pt: 0, thLock: 0, nol: false, startT: 0, startGood: false }); return; }
    if (jump || this.tight) { const q = this.going ? this.going.q : this.tight ? this.t - this.tight : -this.left; if (jump) { if (this.nol) { this.y += this.u * Math.sin(-this.tip); this.tail = 1; } const good = Math.abs(q) < .2; this.phase = 'air'; this.starting = true; this.exited = true; this.vy = (this.nol ? 2.45 : 2.7) + (good ? .5 : 0); if (this.how && !this.nol) { const v = this.how === 'flip' ? 5.0 : 4.0; this.vy = v; this.trick0 = { kind: this.how, t: 0, T: (v + Math.sqrt(v * v + 19.6 * DECK)) / 9.81 * .86 }; } this.vx = good ? 3.4 : 2.4; this.pt = 0; this.load = 0; this.thLock = 0; this.startT = q; this.startGood = good; } else if (this.tight && this.t > this.tight + .6) { this.vx = 4.5; this.vy = .4; this.chiV = 2.2; this.bail('The rope went tight while you were standing up, and pulled you in. Bend your knees at the click, then jump, or stay low and slide.'); } }
  }
  splash() {
    if (this.olly) { const r = this.res, ov = r.wall ? null : this.overF; this.overF = null; super.splash(); if (this.phase === 'bail') return; this.res = this.resF; this.olly = false; this.exited = false; this.landT = 0; this.landO = this.t; if (Math.abs(Math.round(this.thT / Math.PI)) % 2) this.oddT = this.t; else { const n = Math.round(this.thT / (2 * Math.PI)); this.th -= n * 2 * Math.PI; this.thT = 0; this.handK += n; }
      if (ov) { r.over = OVER[ov.f.c] || 'feature'; this.streak++; } const run = ov ? Math.min(5, this.streak - 1) * 10 : 0, name = (this.sw ? 'Switch ' + nameTrick(r).toLowerCase() : nameTrick(r)) + (ov ? ` over the ${r.over}` : ''), n = Math.abs(r.spin) / 180, again = this.seen[name] || 0; this.seen[name] = again + 1; const two = n > 0 && this.both(name); this.add(name, Math.max(10, Math.round(((n ? [0, 120, 300, 520][n] || 700 : r.wall ? 140 : 30) + (r.ral ? 380 + 420 * r.flips + 60 * n : 0) + (ov ? 170 + 130 * ov.h : 0) + 70 * Math.max(0, r.peak - .8) + (r.blind ? 80 : 0) + held(r)) / Math.pow(2, again) * (this.sw ? 1.3 : 1) * (two ? 1.5 : 1) * (1 + run / 100) / 10) * 10), { again, bonus: run, two, res: r, olly: 1, overId: ov ? ov.f.part ?? STATIONS.indexOf(ov.f) : -1, held: r.grab ? r.grabT[r.grab] : 0, peak: r.peak }); if (this.oddT) { this.oddT = 0; this.flipStance(); } return; }
    if (!this.starting) return super.splash(); const soft = this.slide; { const q = this.trick0; if (q) { this.fl = 0; const n = Math.round(this.th / (2 * Math.PI)); this.th -= n * 2 * Math.PI; this.handK += n; } const n = this.slide ? this.green ? 'Slide start' : 'Pulled off the pad' : q ? q.kind === 'flip' ? 'Back flip start' : '360 start' : this.nol ? 'Nollie start' : 'Ollie start', p = this.slide ? this.green ? 20 : 0 : (q ? q.kind === 'flip' ? 300 : 200 : this.nol ? 100 : 0) + (this.startGood ? 30 : 0); this.trick0 = null; this.how = ''; this.slide = false; if (p) this.add(n, p, { st: -1, again: 0, bonus: 0 }); }  Object.assign(this, { nol: false, going: null, rock: 0, tail: 0, starting: false, exited: false, phase: 'water', y: 0, hit: soft ? 0 : .7, hitT: 0, landT: 0, thT: 0, om: 0, vy: 0 }); }
  again() { this.corner = null; this.atStart = false; this.settle = false; this.flash++; this.aim = false; this.aimFor(this.lane); this.toDock(.5); }          // missed the start: straight back to the dock
  next() { if (this.s3) return; if (Math.abs(Math.round(this.thT / Math.PI)) % 2) this.flipStance(); this.aim = false; this.aimFor(this.lane, Math.max(this.S0, this.s0 + this.feature.len + .1)); }
  /* different tricks one straight after another are worth more: each has to begin within three seconds of landing the last. A small plain hop between them neither counts nor breaks the chain */
  add(name, pts, more) {
    const r = more.res || {}, took = r.s3 ? 1 : r.kick || more.olly ? r.airT || 0 : (r.dist || 0) / Math.max(4, this.vx || 8), c = this.chain || (this.chain = { t: -99, names: [] }); if (pts >= 60) { if (this.t - took - c.t < 3 && !c.names.includes(name)) c.names.push(name); else c.names = [name]; c.t = this.t; const n = c.names.length; if (n > 1) { more.link = n; more.extra = Math.min(150, 30 * (n - 1)); pts = Math.round(pts * (1 + more.extra / 100) / 10) * 10; } }
    this.score += pts; this.log.push({ name, pts, t: this.t, lap: this.laps, st: this.st, lane: this.lane, s: this.S0, ...more });
  }
  overDock() { const k = this.corner; return !!k && (this.wp[0] - k.E[0]) * -k.d2[1] + (this.wp[1] - k.E[1]) * k.d2[0] > START - 1.0; }
  step(i) {
    if (this.slide && this.green && this.phase === 'air') { const k = this.corner, l = k ? (this.wp[0] - k.E[0]) * -k.d2[1] + (this.wp[1] - k.E[1]) * k.d2[0] : 0, q = (DOCK.top - l) / DOCK.slide, w = k ? (this.wp[0] - k.E[0]) * k.d2[0] + (this.wp[1] - k.E[1]) * k.d2[1] - AHEAD : 9; if (q < 1.02 && w < DOCK.grn[1] + .25) { this.y = Math.max(.01, DECK - (DECK + .02) * clamp(q, 0, 1)); this.vy = q > 0 ? -.2 : .06; this.tip += ((q > 0 ? -.13 : 0) - this.tip) * Math.min(1, 9 * DT); } else this.vy = Math.min(this.vy, -.3); }        // down the green slope and into the water
    else if (this.slide && this.phase === 'air') { if (this.overDock()) { this.y = DECK; this.vy = .06; } else { this.vy = Math.min(this.vy, -.5); this.tip -= 1.5 * DT; } }          // flat along the boards, then the nose tips off the end into the water
    /* a slide start is never a jump: he stays down on bent knees into the water, and only stands up once he is riding */
    if (this.low) { if (this.phase === 'water' && !this.lowT) this.lowT = this.t; if (this.lowT && this.t > this.lowT + .9 && !i.load) { this.low = false; } i = { ...i, load: false }; }
    if (this.phase === 'dock') { this.done = false; return this.dock(i); }
    { const q = this.trick0; if (q && this.starting && this.phase === 'air') { q.t += DT; const k = Math.min(1, q.t / q.T), a = 2 * Math.PI * (k * k * (3 - 2 * k) * .5 + k * .5); if (q.kind === 'flip') this.fl = a; else { this.th = this.thT = (q.kind === 'left' ? 1 : -1) * a; this.om = 0; } } }
    if (this.starting || this.S0 < 8) i = { ...i, rotL: false, rotR: false, flip: false, grab: null };
    if (this.cross) { if (this.phase !== 'air' || this.t > this.cross.t + .7) this.cross = null; else { const dz = this.z - (this.rail.sel ? this.rail.sel * 2.25 * this.mir : 0), a = Math.abs(dz), w = this.y < this.cross.y + .05 && a < (this.rail.sel ? .55 : this.rail.w / 2 + .5) ? 0 : -dz / Math.max(.14, this.cross.t - this.t); this.vz += clamp(clamp(w, -8, 8) - this.vz, -90 * DT, 90 * DT); } }        // over to the part beside it: up first, then across
    this.loose = !!i.loose; this.sideNow(); this.free = this.phase === 'water' && (this.x < (this.aim ? -19 : 30) || this.landT > 0 || this.S0 < 8);
    const wet = this.phase === 'water', far = wet && (this.x < -15 || this.landT > 0 || !this.aim), carve = far || (wet && this.x < -6 && !i.load && !this.pushT);
    const here = !this.feature.none && this.s0 < this.next_.sa && this.x < this.rail.L && (this.aim || Math.abs(this.z + this.zf) > 4.5 || this.S0 < this.next_.sa - 46);        // still riding for a feature on this straight
    if (!this.corner && !this.s3 && wet && !this.landT && !this.starting && !here && this.S0 > this.next_.sa - 46 && (this.x < -9 || this.x > this.rail.L)) this.cornerIn(); this.wire();
    this.hot = !this.corner && this.leg % NT > 3 ? 1 : 0;        // the last two straights run in to the motor tower, where the wire is tightest
    this.hold = 1; if (this.corner) i = this.cornerStep(i);
    else if (carve) { const h = i.turn || 0, out = this.z + this.zf, a = Math.abs(out);
      if (h && this.S0 > 6) i = { ...i, auto: !i.loose && out * h > 0 && this.aim && this.x > -13 && a > SIDE - .4, edge: h }; if (out * h > 0) this.hold = clamp((i.loose ? 12.9 - a : 11.77 - a) / 1.6, 0, 1); }        // hold a turn to carve, with or without a crouch; out at the feature the line holds itself
    /* a surface 180 between features changes which foot leads */
    if (wet && this.x < -20 && i.swap && !this.wasT && !this.landT && !this.rev && !this.load && this.S0 > 8) this.rev = 1; this.wasT = i.swap;
    if (this.rev) { if (this.phase !== 'water') { this.rev = 0; } else { this.thT = Math.min(Math.PI, this.thT + 7 * DT); i = { ...i, load: false, rotL: false, rotR: false }; if (this.th > Math.PI - .04) { this.rev = 0; this.flipStance(); } } }
    /* the spray: down and a turn together. He lays it over, kicks the tail out and throws a wall of water off the outside of the corner */
    { const on = wet && !this.starting && !this.atStart && this.S0 > 12 && !this.s3 && i.tail && Math.abs(i.turn || 0) > .5 && this.vx > 4; this.spry = clamp((this.spry || 0) + (on ? DT / .16 : -DT / .25), 0, 1); if (!this.corner) this.slT = 0; else if (on) { this.slT = (this.slT || 0) + DT; if (this.slT > .45 && this.slC !== this.corner) { this.slC = this.corner; const k = this.seen['Corner spray'] || 0; this.seen['Corner spray'] = k + 1; this.add('Corner spray', Math.max(20, Math.round(120 / Math.pow(2, k / 3) / 10) * 10), { again: k, bonus: 0, hop: 1 }); } } }
    /* a 360 with the board flat on the water. He lets the rope draw him in towards the cable and keeps his weight on the trailing edge, his toes when he rides back with the cable behind him, so the leading edge stays clear */
    const clear = wet && !this.corner && !this.starting && !this.rev && !this.pushT && this.S0 > 12 && this.S0 < this.next_.sa - 55 && (!this.aim || this.x < -15 || this.x > this.rail.L + 1) && !(this.landT && this.landT < .25);
    if (i.spin && !i.tail) this.ask3 = { d: Math.sign(i.spin), t: this.t };
    if (i.half && !i.tail) { const d = Math.sign(i.half); if (this.s3 && this.s3.half && this.s3.d === d) { this.s3.n = 2 * Math.PI; this.s3.half = false; } else if (!this.s3) this.ask3 = { d, t: this.t, half: true }; }        // one quick swipe is a 180. A second the same way while it turns, or just after, takes it on round to a 360 if (this.ask3 && this.t - this.ask3.t > .45) this.ask3 = 0;
    if (this.ask3 && !this.s3 && clear) { this.s3 = { d: this.ask3.d, a: 0, t: 0, w: 0, n: this.ask3.half ? Math.PI : 2 * Math.PI, half: !!this.ask3.half, sw: this.sw }; this.ask3 = 0; }
    if (this.s3) { const s = this.s3; if (this.phase !== 'water' || this.corner) { this.s3 = 0; const n = Math.round(this.th / (2 * Math.PI)); this.th -= n * 2 * Math.PI; this.handK += n; this.thT = 0; }
      else { s.t += DT; const left = s.n - s.a; s.w += clamp(Math.min(8.2, .5 + Math.sqrt(2 * 26 * left)) - s.w, -60 * DT, 38 * DT); const a = Math.min(s.n, s.a + s.w * DT), q = s.n - a < .02 ? 1 : 0; this.th += s.d * (a - s.a); s.a = a; this.thT = this.th; i = { ...i, load: false, rotL: false, rotR: false, auto: false, turn: 0, edge: .24 * Math.sign(this.z + this.zf || 1) }; this.hold = 0; if (Math.abs(this.z + this.zf) > 1.5) this.vz += (-1.6 * Math.sign(this.z + this.zf) - this.vz) * Math.min(1, 3.2 * DT);
        if (q >= 1 && s.half) { this.s3 = 0; this.th = this.thT = s.d * Math.PI; const L = this.half0, two = L && this.t - L.t < .95 && L.d === -s.d; this.half0 = two ? null : { d: s.d, t: this.t };
          const name = two ? `Surface ${L.d > 0 ? 'frontside' : 'backside'} 360` : `${s.sw ? 'Switch surface' : 'Surface'} ${s.d > 0 ? 'frontside' : 'backside'} 180`, k = this.seen[name] || 0; this.seen[name] = k + 1; this.flipStance(); this.thT = 0; this.add(name, Math.max(10, Math.round((two ? 160 : 60) / Math.pow(2, k) / 10) * 10), { again: k, bonus: 0, hop: 1, ...(two ? { res: { spin: 360 * L.d, flips: 0, peak: 0, path: [], s3: 1 } } : {}) }); }
        else if (q >= 1) { this.s3 = 0; const n = Math.round(this.th / (2 * Math.PI)); this.th -= n * 2 * Math.PI; this.handK += n; this.thT = 0; const name = `${s.sw ? 'Switch surface' : 'Surface'} ${s.d > 0 ? 'frontside' : 'backside'} 360`, k = this.seen[name] || 0, two = this.both(name); this.seen[name] = k + 1; this.add(name, Math.max(10, Math.round(220 * (s.sw ? 1.3 : 1) * (two ? 1.5 : 1) / Math.pow(2, k) / 10) * 10), { again: k, bonus: 0, two, hop: 1, res: { spin: 360 * s.d, flips: 0, peak: 0, path: [], s3: 1 } }); } } }
    /* not loading means not hitting it: he pulls out and rides past */
    if (this.phase === 'water' && !this.corner && !this.wide && !this.landT && i.auto && !i.load && !this.pushT && this.x > this.lineX() - .4 && this.x < 1 && !i.loose) this.vz += (this.sg * 2.6 - this.vz) * Math.min(1, 10 * DT);
    this.sideKick(); const x0 = this.x, z0 = this.z, on = this.phase === 'rail'; if (this.phase === 'water' && this.edge * this.mir * Math.sign(this.z + this.zf) * this.mir > .3 && this.x > -16) this.outT = this.t; if (on && this.feature.pr != null && !i.auto && Math.abs(i.edge || 0) > .4) this.lean9 = { e: i.edge * this.mir, t: this.t }; super.step(i); if (on && this.phase === 'air' && this.vy > 1.2) this.across(i); this.done = false; this.meets(); this.intoDeck(); this.overClaudia(i); this.ropeSide(); this.kinkRail(); this.flyOver(); this.nibble(); this.solid(); if (this.cl && this.cl.lock) this.techWait = (this.techWait || 0) + 1; else this.techWait = 0; if (this.techWait > 2) this.onTech();
    if (this.hopped) { const q = this.hopped, n = (this.sw ? 'Switch rail hop' : 'Rail hop') + (q.spin ? (q.spin > 0 ? ' front ' : ' back ') + Math.abs(q.spin) : '') + (q.grab ? ' ' + (q.grabs.length ? q.grabs : [q.grab]).map(g => ({ indy: 'indy', stale: 'stalefish', method: 'method', tailg: 'tail grab', noseg: 'nose grab' })[g]).join(' to ') : ''), a = this.seen[n] || 0; this.seen[n] = a + 1; this.hopped = null;
      this.add(n, Math.max(10, Math.round((60 + 70 * q.h + Math.abs(q.spin) / 90 * 90 + (q.grab ? 90 + 260 * Math.min(1.2, q.held) : 0)) * (this.sw ? 1.3 : 1) / Math.pow(2, a) / 10) * 10), { again: a, bonus: 0, held: q.held, hop: 1 }); } if (this.corner) this.cornerAfter(x0, z0);
    if (this.rail.sel && this.phase === 'rail' && this.x > 11.5 && !this.rail.paid) { this.rail.paid = true; this.add('Pool gap to ' + (this.rail.sel < 0 ? 'left' : 'right') + ' rail', 300, { again: 0, bonus: 0, hop: 1 }); }
    const r = this.res;
    if (this.phase === 'bail') {                                    // a fall ends the run, unless he never got off the dock
      const dockFall = !this.laps && this.S0 < 14; if (dockFall) { if (this.bt > 2) this.again(); }
      else { if (!this.scored && this.bt > .5) { this.scored = true; this.add(r.taco ? 'Taco' : r.edge, 0, { fail: r.fail, res: r }); } if (this.bt > 24) this.done = true; this.over = this.over || this.t; }
    }
    else if (this.phase === 'water' && !this.over) {
      if (r.landed && !this.scored && r.idle && Math.abs(r.spin) < 90 && !r.flips && !r.grab) { this.scored = true; this.streak = 0; }      // just rolled over it: nothing scored
      if (r.landed && !this.scored) { this.scored = true; const name = (this.sw ? 'Switch ' : '') + (n => this.sw ? n[0].toLowerCase() + n.slice(1) : n)(nameTrick({ ...r, u: lockU(r) }).replace(r.gap ? /^Straight air$/ : /^$/, 'Big ollie')) + (r.to && r.to !== 'the flat' ? r.gap === 'in' ? ' into the pool gap' : ' to ' + r.to : r.gap === 'out' ? ' out of the pool gap' : ''), p = points(r, name, this.seen); if (this.sw) p.pts = Math.round(p.pts * 1.3 / 10) * 10; this.streak++; const bonus = Math.min(5, this.streak - 1) * 10, two = this.both(name); this.add(name, Math.round(p.pts * (1 + bonus / 100) * (two ? 1.5 : 1) / 10) * 10, { again: p.again, bonus, two, res: r, dist: r.dist, held: r.grab ? r.grabT[r.grab] : 0, peak: r.kick ? r.peak : 0 }); }
      if (!this.corner && (this.landT > 1.1 || this.x > this.rail.L + 7)) this.next();
    }
  }
  /* the same trick landed both regular and switch in one run is worth half as much again, once each way round */
  both(name) { const b = name.replace(/^Switch /, '').toLowerCase(), w = this.ways || (this.ways = {}), m = w[b] || (w[b] = {}); m[this.sw ? 's' : 'r'] = 1; if (m.s && m.r && !m.paid) { m.paid = 1; return true; } return false; }
  suggest() { if (this.coach && !this.focus) { const c = this.coach(); if (c) return c; } const F = this.focus && TRICKS[this.focus]; if (F && !F.flat && !!F.k === this.kick && (F.k && !F.flip || F.side === this.side)) return this.focus;       // the trick he picked, wherever it fits
    const l0 = this.kick && (this.feature.k === 4 || this.feature.k === 5) ? ['air', 'indy', 'k_fs180', 'tailg'] : this.kick ? (this.side === 'fs' ? KICK.filter(q => q !== 'ffront').map(q => q === 'tantrum' ? 'tsroll' : q) : KICK) : this.side === 'fs' ? RAIL_FS : RAIL_BS, done = this.done_ || (this.done_ = {}), key = this.st + this.lane, l = l0.map((_, i) => l0[(i + this.laps * 2) % l0.length]); if (!done[key]) { const used = Object.values(done); done[key] = l.find(k => !used.includes(k)) || l[l.length - 1]; } return done[key]; }
}
/* which way a good rider would be steering right now: out to the gap, then in. + is right */
function cornerHint(s, lead = 0) {
  if (!s.corner) return 0; const c = s.corner, w = s.wp, y2 = s.yaw0 - c.turn, dx = c.gate[0] - w[0], dz = c.gate[1] - w[1], d = Math.hypot(dx, dz), ahead = dx * Math.cos(s.yaw) + dz * Math.sin(s.yaw);
  const want = s.gate || s.click || d < 3.2 + lead || ahead < 0 ? y2 : Math.atan2(dz, dx) + .16, e = wrap(want - s.yaw); return Math.abs(e) < .05 ? 0 : clamp(e * 3, -1, 1);
}
class LapPilot {
  /* want: which features he is after. Otherwise he takes whatever he can reach next */
  constructor(s) { this.s = s; this.want = null; this.key = ''; this.go = null; }
  plan() { const s = this.s, S = s.S0, now = (s.z + s.zf) * s.mir; if (this.go && this.go.end > S && !(s.landT && S > this.go.s0)) return this.go; let b = null; for (const f of STATIONS) { if (f.part != null || this.want && !this.want(f)) continue; const L = f.s0 + Math.floor(S / TOTAL) * TOTAL; for (const s0 of [L, L + TOTAL]) { const d = s0 - S, far = Math.abs(f.o - now); if (d < 15 + far * 1.75 || (b && s0 >= b.s0)) continue; b = { f, s0, end: s0 + f.len }; } } return this.go = b; }
  input() {
    const s = this.s; if (s.corner && !s.atStart && s.phase !== 'bail' && s.phase !== 'dock') return { auto: false, edge: 0, lean: 0, turn: cornerHint(s) * s.mir };
    if (s.phase === 'dock') return { load: !!s.clicked && s.t > s.clicked + .15 && s.left > .06 && !s.tight, nose: !!s.nollie && !!s.clicked }; const k = s.laps + '.' + s.st + s.lane; if (k !== this.key) { this.key = k; this.p = new Pilot(s, TRICKS[s.suggest()]); } const i = this.p.input(), g = this.plan(), on = g && s.feature.id === g.f.id && s.aim; if (s.phase === 'water' && !on) i.load = false;
    if (g && s.phase === 'water' && !s.landT && !s.starting && !s.rev) { const d = g.s0 - s.S0, sd = Math.sign(g.f.o), o = (s.z + s.zf) * s.mir * sd; if (d > 14 && d < 24 + (SIDE - o) * 2.3 && o < SIDE) i.turn = sd * s.mir; } return i;
  }
}
/* maps draw features further from the wire than they are, so they can be told apart. Never so far that one lands on the bank or the island: want is how far, half is how wide its mark is, both in metres */
const mapOut = (f, want, half) => { const sd = f.o > 0 ? 1 : -1; let e = 99; for (let q = -f.len / 2; q <= f.len / 2 + .1; q += Math.max(1, f.len / 6)) e = Math.min(e, edgeAt(f.s + q, sd)); if (f.d) { const out = Math.max(half * 2 + 4, Math.min(want + half, e - half)); return sd * (f.d === 'b' ? out : out - 2 * half); } return sd * Math.max(7, Math.min(want, e - half)); };
root.Lake = { rise, HILL, DOCK, STALL, YARD, FENCE, PILLOWS, CANOPY, FLAGS, mapOut, beside, beyond, units, twin, front, lenOf, SOLID, ball, box, startDock, ground, setShore, TERRACE, WAY, CARS, WALK, ROUND, SUNNY, clearBank, CORNERS, cornerHint, LAKE, NORTH, ISLAND, FLOATS, TOWERS, PATH, TOTAL, along, place, STATIONS, ORIGINAL, WHAT, HOME, LEGS, MOST, slot, squeeze, lenOf, cleanPark, setPark, SIDE, START, AHEAD, DECK, Lap, LapPilot, U, OX, OY, m, points };
})(typeof window === 'undefined' ? globalThis : window);
