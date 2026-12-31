/* Rail-riding simulation. No drawing in here: inputs go in, frames come out.
   World: x = along the rail, y = up (water is 0), z = rider's right. Units: metres, seconds, radians.
   The sim always thinks in REGULAR stance (left foot forward, toes to +z). Goofy is a mirror image, done by the view.
   th = board yaw, positive = anticlockwise from above = FRONTSIDE for a regular rider. */
(function (root) {
const x_ = s => s.x > -26 && s.x < 0 && Math.abs(s.z) < 3.2;
const D = Math.PI / 180, G = 9.81, M = 80, ROPE = 15, CABLE_H = 9.5, DT = 1 / 120;
const PUSH = .11;                                      // legs drive for this long before the board leaves
const manyFlips = window.manyFlips = n => ['', 'single', 'double', 'triple', 'quad'][n] || n + ' times', cap1 = t => t[0].toUpperCase() + t.slice(1);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = (x, y, z) => [x, y, z], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return mul(a, 1 / l); };
const mad = (a, b, s) => add(a, mul(b, s));
const rot = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a); return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c))); };

const DEFAULTS = { speed: 28, mu: 0.10, deck: 0.75, length: 10, assist: 0.8, kick: 2,
  crouch: 0, hinge: 0, shoulders: 1, handle: 0 };
const BODY = { thigh: .44, shin: .43, upper: .30, fore: .29, spine: .47, hip: .10, shoulder: .19, stance: .29 };
const HALF = .71, ROCKER = .06;                       // 142 cm board
const rocker = u => ROCKER * (u / HALF) ** 2;

/* The handrail from "handrail2 shorter.scad": flat top, 0.7 m ends sloping at 25 degrees */
/* the wide plastic ones, from your own models: the line you ride, in metres along and above the water. w: how wide the part above the water is.
   x0, z0 and sink put the model where the line is. Every one has its ramp at the near end, so it can only be met the right way round */
const BOXES = {
techrail: { x0: 2.05, z0: .2188, sink: .75, w: 1.38, p: [[0.0, 0.0], [0.45, 0.119], [0.825, 0.3125], [1.14, 0.3125], [2.26, 1.025], [20.425, 1.025]] },        // a quarter bigger than the file, all round
  rooftop: { x0: 0, z0: .75, sink: .15, w: 1.5, p: [[0, 0], [4.5, .8], [8.98, .4]] },
  dancefloor: { x0: 0, z0: .75, sink: .10, w: 1.5, p: [[0, .05], [1.2, .35], [9.98, .35]] },
  dancefloorT: { m: 'dancefloor', tall: 1.2, x0: 0, z0: .75, sink: .10, w: 1.5, p: [[0, .05], [2.4, .70], [11.18, .70]] },        // the same floor at twice the height, on a ramp twice as long so it is no steeper
  funbox: { x0: .84, z0: 0, sink: .40, w: 2.02, p: [[0, 0], [2.38, .85], [5.24, .85]] },        // drawn to go with the pool gap, so it is to the same scale and stands as deep in the water
  /* from the second folder of models. Width here is a little more than the plastic on the narrow ones, so that near enough counts */
  flatbar: { x0: 0, z0: .3, sink: .12, w: .9, p: [[0, .03], [2.76, 1.18], [12, 1.18]] }, flatlong: { x0: 0, z0: .3, sink: .12, w: .9, p: [[0, .03], [2.76, 1.18], [19, 1.18]] },
  r14: { x0: 0, z0: 0, sink: 0, w: .9, p: [[0, .03], [2.2, .75], [13.3, .75], [14, .42]] },        // the handrail: its near end comes down into the water, so he can ride straight up it
  bent: { x0: 0, z0: 0, sink: .12, w: .9, smooth: 1, grey: 1.0, bend: [8.96, 12.36, 1.3], p: [[0, .03], [2.76, 1.18], [18.06, 1.18]] }, longa: { x0: 0, z0: .35, sink: .12, w: .9, p: [[0, .03], [.9, .43], [9.8, 1.43], [20, .98]] },
  pipe3: { x0: .62, z0: 0, sink: .25, w: 1.3, smooth: 1, p: [[0, 0], [2.05, 1], [8.38, 1]] }, pipes: { x0: .45, z0: 0, sink: .18, w: 1, smooth: 1, p: [[0, 0], [1.69, .684], [5.55, .684]] }, rainbow: { x0: 0, z0: 0, sink: .15, w: 1.5, smooth: 1, p: [[0.0, 0.0], [0.75, 0.118], [1.5, 0.224], [2.25, 0.316], [3.0, 0.396], [3.75, 0.462], [4.5, 0.516], [5.25, 0.556], [6.0, 0.583], [6.75, 0.598], [7.5, 0.599], [8.25, 0.587], [9.0, 0.562], [9.75, 0.525], [10.5, 0.474], [11.25, 0.41], [12.0, 0.333]] },
  transfer: { x0: -3.9, z0: 3.25, sink: .12, w: .9, p: [[0, .03], [7.4, 2.38], [12.9, 2.38], [20.3, .88]] }, transferB: { w: 3, p: [[0, .03], [3.7, 1.58], [9, 1.58]] },
  wall: { x0: 0, z0: -.3, sink: .12, w: .9, p: [[0, .03], [4.763, 2.78], [12.5, 2.78]] }, wallB: { w: 3.2, p: [[0, .03], [3.84, 1.63], [6, 1.63]] },
  step: { x0: 0, z0: 0, sink: .12, w: .7, p: [[0, .03], [9.9, 1.33], [16.1, .88], [19.1, .88], [26.4, .43]] }, stepB: { w: 1.8, p: [[0, .03], [5.7, .83]] },
  claudia: { x0: .82, z0: .75, sink: .30, w: 2.0, p: [[0, 0], [.98, .14], [1.78, .31], [2.48, .51], [3.18, .81], [10.02, 1.31], [10.92, 1.25], [12.02, 1.05], [13.02, .79], [15.12, .17], [15.80, 0]] },
  poolgap: { x0: .71, z0: 0, sink: .40, w: 5.4, p: [[0, 0], [1.54, .56], [3.10, 1.25], [3.32, 1.25], [3.38, 1.22], [12.17, 1.22], [12.23, 1.25], [12.94, 1.25]] } };        // full of water to the brim; off the far lip you clear the steps and land in the lake
/* the Claudia comes in halves. Your file is the right half, tall side on the left. The left half is its mirror image, and the full one is both, joined along the tall sides */
for (const k of ['bent', 'transfer', 'wall']) { const b = BOXES[k]; BOXES[k + 'L'] = { ...b, m: k, half: -1, z0: -b.z0, ...(b.bend ? { bend: [b.bend[0], b.bend[1], -b.bend[2]] } : {}) }; }        // drawn for the right of the wire. On the left they are mirrored, so the same side faces the bank
BOXES.techrailL = { ...BOXES.techrail, m: 'techrail', half: -1, z0: -.2188 }; BOXES.claudiaL = { ...BOXES.claudia, m: 'claudia', half: -1, z0: -.75 }; BOXES.claudiaF = { ...BOXES.claudia, m: 'claudia', half: 2, z0: 0, w: 3.9 };
for (const k in BOXES) BOXES[k].L = BOXES[k].p[BOXES[k].p.length - 1][0];
/* the pool gap has three rails of its own: the round one up over the front into the pool, and one down each side past the steps.
   bar: he jumped onto the front rail. sel: he jumped out of the pool onto the left (-1) or right (1) rail. zt: how far across he should be */
function poolgap() {
  const b = BOXES.poolgap, line = (P, x) => { let i = 1; while (i < P.length - 1 && P[i][0] < x) i++; const a = P[i - 1], c = P[i]; return a[1] + (c[1] - a[1]) * (x - a[0]) / (c[0] - a[0]); };
  const SIDE = { '-1': [[10.6, 1.25], [11.3, 1.25], [11.6, 1.30], [12.1, 1.48], [12.59, 1.66], [13.09, 1.63], [18.2, .55]], 1: [[10.6, 1.25], [10.9, 1.25], [11.1, 1.31], [11.6, 1.50], [12.1, 1.68], [12.4, 1.75], [18.2, 1.75]] };
  const R = { box: 'poolgap', w: b.w, lip: 0, bar: false, sel: 0, lane: -.6, get L() { return this.sel ? 18.2 : b.L; }, zt(x) { return x < 3.12 ? this.bar ? .5 : this.lane : this.sel && x > 7 ? this.sel * 2.25 : 0; },
    top(x) { if (x < 0 || x > this.L) return null; if (this.bar && x < 3.12) return .68 + .287 * x; if (this.sel && x > 10.6) return line(SIDE[this.sel], x); return line(b.p, x); }, slope(x) { const f = q => { const a = this.top(clamp(q - .12, 0, this.L)), c = this.top(clamp(q + .12, 0, this.L)); return Math.abs(c - a) > .3 ? 0 : (c - a) / .24; }; return Math.atan((f(x - .2) + f(x) + f(x + .2)) / 3); } };
  return R;
}
function box(k) {
  if (k === 'poolgap') return poolgap(); const b = BOXES[k], P = b.p, at = x => { let i = 1; while (i < P.length - 1 && P[i][0] < x) i++; return i; };
  const bend = b.bend && (x => { const [a, c, s] = b.bend; return s * clamp((x - a) / (c - a), 0, 1); });
  return { ...(bend ? { zt: bend, bend } : {}), box: k, L: b.L, w: b.w, lip: P[0][1], top: x => { if (x < 0 || x > b.L) return null; const i = at(x), a = P[i - 1], c = P[i]; return a[1] + (c[1] - a[1]) * (x - a[0]) / (c[0] - a[0]); }, slope: x => { const f = q => { const i = at(clamp(q, 0, b.L)); return (P[i][1] - P[i - 1][1]) / (P[i][0] - P[i - 1][0]); }; return Math.atan((f(x - .25) + f(x) + f(x + .25)) / 3); } };
}
function rail(cfg) {
  if (cfg.box) return box(cfg.box);
  const L = cfg.length, e = .7, drop = e * Math.tan(25 * D);
  return { L, top: x => x < 0 || x > L ? null : cfg.deck - (x < e ? drop * (1 - x / e) : x > L - e ? drop * (1 - (L - x) / e) : 0),
    slope: x => x < e ? 25 * D : x > L - e ? -25 * D : 0, lip: cfg.deck - drop };
}

/* The kicker curve from "kicker2 shorter wider.scad": small, large and XL, in metres */
const KICKS = [{ l: 3.5, w: 2.4, h: .76, m: .08 }, { l: 5, w: 2.4, h: 1.3, m: .08 }, { l: 7, w: 4, h: 2.5, m: .2 },
  /* two more from his models. Both stand .15 deep. The wedge is one long gentle slope; the bump is a short steep ramp with a flat ridge behind it, and a board is longer than the ramp, so it throws him at less than its full angle */
  { l: 4.5, w: 2.4, h: .50, m: .111, m3: 'wedge' }, { l: 2.25, lip: 1.15, w: 1.3, h: .70, m: .609, up: .52, kick: 1.2, m3: 'bump' },
  /* the Claudia's own two: the short steep kicker down its side, which throws hard, and the up ramp in the middle */
  { l: 3.2, lip: 2.7, w: 1.3, h: .95, m: .36, up: .50, boost: 1.6 }, { l: 3.3, lip: 3.2, w: 2.3, h: .82, m: .27, up: .42 },
  { l: 1.9, lip: 1.8, w: 1.1, h: .82, m: .55, up: .42 }, { l: .4, lip: .3, w: .4, h: .02, m: .05, up: .05 }];        // and the tech rail's own up ramp
function ramp(cfg) { const k = KICKS[clamp(Math.round(cfg.kick), 1, KICKS.length) - 1], a = (k.h - k.m * k.l) / (k.l * k.l); if (k.lip) return { ...k, L: k.lip, short: true, top: x => x < 0 || x > k.l ? null : Math.min(k.h, k.m * x) - .02, slope: x => Math.atan(k.up * clamp((x + .5) / .8, 0, 1)) }; return { ...k, L: k.l, top: x => x < 0 || x > k.l ? null : k.m * x + a * x * x - .02, slope: x => Math.atan(k.m + 2 * a * x) }; }

const TRICKS = {
  air:     { k: 1, side: 'bs', spin: 0 },
  indy:    { k: 1, side: 'bs', spin: 0, grab: 'indy' },
  stale:   { k: 1, side: 'bs', spin: 0, grab: 'stale' },
  method:  { k: 1, side: 'bs', spin: 0, grab: 'method' },
  tailg:   { k: 1, side: 'bs', spin: 0, grab: 'tailg' },
  noseg:   { k: 1, side: 'bs', spin: 0, grab: 'noseg' },
  k_fs180: { k: 1, side: 'bs', spin: 180 },
  k_bs180: { k: 1, side: 'bs', spin: -180 },
  k_fs360: { k: 1, side: 'bs', spin: 360 },
  k_bs360: { k: 1, side: 'bs', spin: -360 },
  tantrum: { k: 1, side: 'bs', spin: 0, flip: 1 },
  tsroll:  { k: 1, side: 'fs', spin: 0, flip: 1 },
  ffront:  { k: 1, side: 'bs', spin: 0, flip: 1, front: 1 },
  o_f180:  { k: 1, flat: 1, side: 'bs', spin: 180 },
  o_b180:  { k: 1, flat: 1, side: 'bs', spin: -180 },
  o_f360:  { k: 1, flat: 1, side: 'bs', spin: 360 },
  o_b360:  { k: 1, flat: 1, side: 'bs', spin: -360 },
  fifty:   { side: 'fs', on: 0, u: 0, off: 0 },
  nosep:   { side: 'fs', on: 0, u: 1, off: 0 },
  taco:    { side: 'bs', on: 0, u: 0, off: 0, slam: 1 },
  tacoside: { side: 'bs', on: 0, u: 0, off: 0, slam: 2 },
  tailp:   { side: 'fs', on: 0, u: -1, off: 0 },
  bboard:  { side: 'bs', on: 90, u: 0, off: -90 },
  fboard:  { side: 'fs', on: -90, u: 0, off: 90 },
  flip:    { side: 'fs', on: 90, u: 0, off: -90 },
  blip:    { side: 'bs', on: -90, u: 0, off: 90 },
  bnose:   { side: 'bs', on: 90, u: 1, off: -90 },
  btail:   { side: 'bs', on: -90, u: -1, off: 90 },
  fblunt:  { side: 'fs', on: -90, u: -1, off: 90 },
  bnblunt: { side: 'bs', on: -90, u: 1, off: 90 },
  fs270:   { side: 'bs', on: 270, u: 0, off: 90 },
  bbfakie: { side: 'bs', on: 90, u: 0, off: 90 },
  blip270: { side: 'bs', on: -90, u: 0, off: -270 },
  fbpretz: { side: 'fs', on: -90, u: 0, off: 270 },
};

/* The name comes only from what happened, never from which trick was picked. */
/* where the rail sat: a press or slide on the tip counts if it was held for a good part of the rail */
function lockU(r) { const m = Math.max(.25, .35 * r.locked); return r.nT > m ? .45 : r.tT > m ? -.45 : r.n ? r.uSum / r.n : r.landU || 0; }
const GRABS = { indy: 'Indy', stale: 'Stalefish', method: 'Method', tailg: 'Tail grab', noseg: 'Nose grab' };
/* the big air tricks, thrown off a hard edge on flat water. ral: 'h' off the heels, 't' off the toes */
function airName(r) {
  const s = r.spin || 0, k = s > 0 ? 'f' + s : s < 0 ? 'b' + -s : '0', x = s ? (s > 0 ? ', frontside ' : ', backside ') + Math.abs(s) : '';
  const N = !r.flips ? { h: { 0: 'Raley', f180: 'Krypt', b180: 'Blind Judge', f360: '313', b360: '315' }, t: { 0: 'Toeside raley', f180: 'Air Krypt' } } : r.front ? { t: { 0: 'Toeside front roll', f180: 'Scarecrow', f360: 'Crow mobe' }, h: { 0: 'Heelside front roll' } } : { t: { 0: 'Toeside backroll', f180: 'Toeside roll to revert', b180: 'Toeside roll to blind', f360: 'Pete Rose', b360: 'Blind Pete' }, h: { 0: 'Heelside backroll', f180: 'Roll to revert', b180: 'Roll to blind', f360: 'Mobius', b360: 'KGB' } };
  return (r.flips > 1 ? cap1(manyFlips(r.flips)) + ' ' : '') + (N[r.ral][k] || N[r.ral][0] + x);
}
/* every grab he held on that jump, in the order he took them */
/* every grab in the order he did them */
const grabList = r => (r.seq && r.seq.length ? r.seq : r.grabs && r.grabs.length ? r.grabs : r.grab ? [r.grab] : []).map((g, i) => { const n = g === 'indy' && r.tweak > .15 ? 'Indy nosebone' : GRABS[g]; return i ? n.toLowerCase() : n; }).join(' to ');
function nameTrick(r) {
  if (r.kick) {
    const n = Math.abs(r.spin || 0), g = grabList(r), sp = n ? (r.spin > 0 ? 'Frontside ' : 'Backside ') + n : '';
    if (r.ral) return airName(r) + (g ? ' ' + g.toLowerCase() : '');
    if (r.olly) return (r.wall ? 'Tech rail side hit' : 'Ollie') + (n ? (r.spin > 0 ? ' front ' : ' back ') + n + (r.blind ? ' to blind' : '') : '') + (g ? ' ' + g.toLowerCase() : '');
    /* heelside back flip = tantrum, toeside back flip = toeside backroll */
    const fn = (r.side === 'fs' ? 'Toeside ' : '') + (r.front ? 'front flip' : r.side === 'fs' ? 'backroll' : 'tantrum'), fl = r.flips > 1 ? cap1(manyFlips(r.flips)) + ' ' + fn.toLowerCase() : fn[0].toUpperCase() + fn.slice(1);
    if (r.flips) return (g ? g + ' ' : '') + (g ? fl.toLowerCase() : fl) + (sp ? ', ' + sp.toLowerCase() : '');
    return sp ? sp + (g ? ' ' + g.toLowerCase() : '') : g || 'Straight air';
  }
  const S = r.side === 'fs' ? 'Front' : 'Back', on = r.on, a = Math.abs(on);
  const zone = r.u > .34 ? 'nose' : r.u < -.34 ? 'tail' : 'mid';
  let base;
  if (a === 0) base = zone === 'nose' ? 'Nosepress' : zone === 'tail' ? 'Tailpress' : '50-50';
  else if (a === 90) {
    const board = (r.side === 'fs') === (on < 0);
    base = S + ' ' + (board ? { mid: 'board', nose: 'noseslide', tail: 'blunt' } : { mid: 'lip', nose: 'noseblunt', tail: 'tailslide' })[zone];
  } else if (a % 180 === 0) base = (on > 0 ? 'Frontside ' : 'Backside ') + a + ' to ' + (a % 360 ? 'switch ' : '') + (zone === 'mid' ? '50-50' : zone + 'press');
  else base = (on > 0 ? 'Frontside ' : 'Backside ') + a + ' to ' + (((on % 360) + 360) % 360 === 270 ? 'front board' : 'back board');   // named by the position you end in
  if (r.grab) base += ' ' + grabList({ ...r, tweak: 0 }).toLowerCase();
  if (r.off == null) return base;
  const o = Math.abs(r.off); let out = '';
  if (a % 180 === 0) { if (o >= 180) out = (r.off > 0 ? ' frontside ' : ' backside ') + o + ' out' + (r.blind ? ' to blind' : ''); }
  else if (o === 90) out = r.blind ? ' to blind' : Math.abs(on + r.off) % 360 === 180 ? ' to fakie' : '';
  else if (o >= 270) out = (r.off > 0 ? ', frontside ' : ', backside ') + o + ' out';
  return base + out;
}

function ik(a, c, l1, l2, pole) {                     // two-bone joint position, plus reached end
  let d = sub(c, a), L = len(d); const max = (l1 + l2) * .997, over = Math.max(0, L - max);
  const dir = norm(d); if (L > max) { L = max; c = mad(a, dir, L); }
  L = Math.max(L, Math.abs(l1 - l2) + .02);
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = norm(mad(pole, dir, -dot(pole, dir)));
  return { mid: add(mad(a, dir, x), mul(p, h)), end: c, over };
}

/* ---------- solid shapes: push a ball of radius r out of the feature. Returns [depth, push direction] or null ---------- */
function railHit(cfg, R, p, r) {
  const x = clamp(p[0], .2, R.L - .2), top = R.top(x) - .2, y = Math.min(p[1], top), d = [p[0] - x, p[1] - y, p[2]], l = len(d); let best = null;
  if (l < .2 + r) best = [.2 + r - l, l > 1e-4 ? mul(d, 1 / l) : [0, 1, 0]];
  const hm = p[1] + 1.6 - cfg.deck, hw = hm > .86 ? 0 : hm < .42 ? .5 : lerp(.5, .18, (hm - .42) / .42);          // the wide base, mostly under water
  if (hw && p[0] > -r && p[0] < R.L + r) { const dz = hw + r - Math.abs(p[2]); if (dz > 0 && (!best || dz > best[0])) { const dx = Math.min(p[0] + r, R.L + r - p[0]); best = dx < dz ? [dx, [p[0] < R.L / 2 ? -1 : 1, 0, 0]] : [dz, [0, .25, Math.sign(p[2]) || 1]]; } }
  return best;
}
function kickHit(R, p, r) { if (arguments[0].none) return null;
  if (R.bend) p = [p[0], p[1], p[2] - R.bend(p[0]) * (R.mir || 1)]; if (p[0] < 0 || p[0] > R.L + r || Math.abs(p[2]) > R.w / 2 + r) return null; const x = Math.min(p[0], R.L), sl = R.slope(x), dy = (R.top(x) - p[1]) * Math.cos(sl) + r; if (dy <= 0) return null;
  const dz = R.w / 2 + r - Math.abs(p[2]), dx = R.L + r - p[0], m = Math.min(dy, dz, dx); return m === dy ? [dy, [-Math.sin(sl), Math.cos(sl), 0]] : m === dz ? [dz, [0, 0, Math.sign(p[2]) || 1]] : [dx, [1, 0, 0]];
}

/* ---------- the fall: jointed weights with real limits, so he folds over whatever he hits ---------- */
const RN = ['pel', 'neck', 'head', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankL', 'ankR', 'shL', 'shR', 'elL', 'elR', 'haL', 'haR', 'tipN', 'tipT', 'top'], RI = {}; RN.forEach((n, i) => RI[n] = i);
const RR = [.13, .10, .125, .11, .11, .065, .065, .075, .075, .075, .075, .045, .045, .04, .04, .015, .015, .02];      // how fat each part is
const RW = [.10, .12, .20, .14, .14, .22, .22, .30, .30, .20, .20, .5, .5, .8, .8, .45, .45, .6];                     // 1 / weight
const STICKS = [['pel', 'neck'], ['pel', 'hipL'], ['pel', 'hipR'], ['hipL', 'hipR'], ['neck', 'head'], ['neck', 'shL'], ['neck', 'shR'], ['shL', 'shR'], ['pel', 'shL'], ['pel', 'shR'], ['hipL', 'kneeL'], ['hipR', 'kneeR'], ['kneeL', 'ankL'], ['kneeR', 'ankR'], ['shL', 'elL'], ['shR', 'elR'], ['elL', 'haL'], ['elR', 'haR'],
  ['tipN', 'tipT'], ['tipN', 'top'], ['tipT', 'top'], ['ankL', 'ankR'], ['ankL', 'tipN'], ['ankL', 'tipT'], ['ankR', 'tipN'], ['ankR', 'tipT'], ['ankL', 'top'], ['ankR', 'top']].map(a => a.map(n => RI[n]));
const LINKS = [['pel', 'neck', .13], ['hipL', 'kneeL', .085], ['hipR', 'kneeR', .085], ['kneeL', 'ankL', .065], ['kneeR', 'ankR', .065], ['shL', 'elL', .045], ['shR', 'elR', .045], ['elL', 'haL', .035], ['elR', 'haR', .035], ['tipN', 'tipT', .015]].map(a => [RI[a[0]], RI[a[1]], a[2]]);
const KEEP = [['head', 'kneeL', .28], ['head', 'kneeR', .28], ['neck', 'kneeL', .33], ['neck', 'kneeR', .33], ['hipL', 'ankL', .30], ['hipR', 'ankR', .30], ['head', 'pel', .40], ['kneeL', 'kneeR', .15], ['haL', 'pel', .16], ['haR', 'pel', .16], ['shL', 'haL', .16], ['shR', 'haR', .16]].map(a => [RI[a[0]], RI[a[1]], a[2]]);
/* solid things about the lake: the docks and walkways, tables, trees, towers. q: { b: [half length, half width], y0, y1 } a box, or { r: [across, up] } a ball, at x z, a box turned so that its length runs along (ax, az). Gives how deep the point is in one of them and the way out. hips: how high his hips are, so that an arm or his head is never pushed through a deck to the side his body is not on */
function thingHit(list, p, r, hips) {
  let best = null; for (const q of list) {
    const dx = p[0] - q.x, dz = p[2] - q.z; if (q.r) { const a = q.r[0] + r, b = q.r[1] + r, X = dx / a, Y = (p[1] - q.y) / b, Z = dz / a, l = Math.sqrt(X * X + Y * Y + Z * Z); if (l < 1) { const n = l > 1e-4 ? norm([X / a, Y / b, Z / a]) : [0, 1, 0], d = (1 - l) * Math.min(a, b); if (!best || d > best[0]) best = [d, n]; } continue; }
    const u = dx * q.ax + dz * q.az, v = -dx * q.az + dz * q.ax, ou = q.b[0] + r - Math.abs(u), ov = q.b[1] + r - Math.abs(v), up = q.y1 + r - p[1], dn = p[1] - q.y0 + r; if (ou <= 0 || ov <= 0 || up <= 0 || dn <= 0) continue;
    const thin = hips != null && q.y1 - q.y0 < .5, over = thin && hips > q.y1 - .05, under = thin && hips < q.y0, low = q.floor || over ? 1e9 : dn, m = under ? Math.min(ou, ov, low) : Math.min(ou, ov, up, low), d = m === up ? [up, [0, 1, 0]] : m === low ? [dn, [0, -1, 0]] : m === ou ? [ou, [Math.sign(u) * q.ax || q.ax, 0, Math.sign(u) * q.az]] : [ov, [-Math.sign(v) * q.az, 0, Math.sign(v) * q.ax]]; if (!best || d[0] > best[0]) best = d;
  } return best;
}
class Doll {
  constructor(sim, now, before) {
    this.s = sim; const P = now[0], n = now[18], up = now[19], pb = before[0], nb = before[18], ub = before[19];
    const pack = (q, P, n, u) => [...q.slice(1, 16), mad(P, n, .62), mad(P, n, -.62), mad(P, u, .30)];
    const a = pack(now, P, n, up), b = pack(before, pb, nb, ub), base = [sim.vx, sim.vy, sim.vz], T = sim.tumble; this.x = a.map(v => [...v]); this.hitB = 0; this.touch = 0;
    this.v = a.map((v, i) => { const lv = sub(mul(sub(v, b[i]), 1 / DT), base), k = Math.min(1, 6 / (len(lv) || 1)) * .7, h = v[1] - P[1] - (sim.pivot || 0), o = add(base, mul(lv, k)); o[0] += T[0] * h * .8; o[2] += T[1] * h * .8; return i >= 15 || i === 7 || i === 8 ? mul(o, sim.snag) : o; });
    /* off a slippery rail the feet shoot out one side, the hips drop where they are and the chest goes the other way */
    if (sim.from === 'rail') { const sg = Math.sign(sim.phi) || 1, side = Math.abs(sim.phi) > 20 * D, hip = side ? clamp(-a[0][2] / .26, -2.2, 2.2) : 0; this.v.forEach((v, i) => { const h = clamp((a[i][1] - a[0][1]) / .45, -1.1, 1.3); if (side) v[2] = hip + sg * (h < 0 ? 3.4 : 2.0) * h; else { v[2] = sg * h * 1.2; } if (i === 0 || i === 3 || i === 4) v[1] = Math.min(v[1], .2); }); }
    /* he turns to face what he is about to hit */
    if (/end of the rail|side of the/.test(sim.res.fail) || sim.res.fail.startsWith('Your')) { const c = a[0], w = clamp(Math.atan2(now[20][2], now[20][0]), -1.6, 1.6) * 5; this.v.forEach((v, i) => { if (i < 15 && i !== 7 && i !== 8) { v[0] += w * (a[i][2] - c[2]); v[2] -= w * (a[i][0] - c[0]); } }); }
    if (/heel edge and your feet/.test(sim.res.fail)) this.v.forEach((v, i) => { const h = clamp((a[i][1] - a[0][1]) / .45, -1.2, 1.4); v[0] = sim.vx * (h < 0 ? 1.0 : .55) - 3.6 * h; v[1] = h < 0 ? 2.6 : h < .2 ? .9 : .2; });        // feet up the ramp, head back towards the water
    this.t = 0; this.grab = null; const w0 = sim.res.fail;
    if (!sim.wide) { if (sim.from === 'rail' && Math.abs(sim.phi) > 20 * D) this.catchAt(0, Math.sign(sim.phi)); else if (/end of the rail/.test(w0)) this.catchAt(1, 1); }
    this.len = STICKS.map(([i, j]) => len(sub(a[i], a[j])));
  }
  /* the edge that catches him at the waist. way 0: across the feature, chest falling to side sg. way 1: over the end, chest falling forwards */
  catchAt(way, sg) { if (!this.grab) this.grab = { way, sg, t: 0, vx: clamp(this.v[0][0], 0, 7), x: this.x[0][0] }; }
  hang() {
    const X = this.x, V = this.v, dt = DT, g = this.grab, s = this.s, R = s.rail, L = R.L; g.t += dt; const HOLD = 1.15; if (g.t > HOLD) return;
    g.vx *= 1 - 2.4 * dt; g.x += g.vx * dt; const end = g.way === 1, ax = end ? .10 : clamp(g.x, .15, L - .15), ez = s.kick && !end ? -g.sg * (R.w / 2 - .03) : 0;
    const A = [ax, R.top(ax) + (s.kick ? .10 : .13), ez], fd = end ? [1, 0, 0] : [0, 0, g.sg], k = smooth(0, .10, g.t) * smooth(HOLD, HOLD - .25, g.t);
    for (const i of [0, 3, 4]) { const lock = end ? [1, 1, 1] : [.15, 1, 1]; for (let c = 0; c < 3; c++) { const o = i ? X[i][c] - X[0][c] : 0; V[i][c] += k * lock[c] * (clamp((A[c] + o - X[i][c]) * 420, -130, 130) - 34 * (V[i][c] - (c === 0 && !end ? g.vx : 0))) * dt; } }
    const out = (i, dir, a) => { const d = dot(sub(X[i], A), fd) * dir; if (d < .34) V[i] = mad(V[i], fd, dir * a * dt * k); V[i][1] -= 13 * k * dt * (d > .12 ? 1 : 0); };
    for (const i of [1, 2, 9, 10]) out(i, 1, 34); for (const i of [7, 8, 15, 16, 17, 5, 6]) out(i, -1, i > 6 ? 46 : 26);
    if (g.t < .16 && !end) for (const i of [7, 8, 15, 16, 17]) V[i][1] += 16 * dt;           // the board has to clear the tube on its way off
    for (let i = 0; i < X.length; i++) V[i] = mul(V[i], 1 - 2.2 * k * dt);
    const left = norm(sub(X[9], X[10])), dl = sub(cross([0, 1, 0], fd), left); { const q = 40 * dt * k; V[9] = mad(V[9], dl, q); V[10] = mad(V[10], dl, -q); V[3] = mad(V[3], dl, q); V[4] = mad(V[4], dl, -q); }   // belly to the rail
  }
  flail() {
    const X = this.x, V = this.v, wet = clamp((.30 - X[0][1]) / .2, 0, 1); this.w = (this.w || 0) + (wet && !(this.grab && this.grab.t < 1.3) ? DT : 0); const B = this.s.big ?? .6, calm = smooth(lerp(2, 8.6, B), lerp(4, 11, B), this.w), k = smooth(.15, .7, this.w) * wet * (1 - calm); if (calm > 0) this.rest(calm); if (!k) return;
    const wild = lerp(lerp(.30, 1.35, B), .24, smooth(lerp(.8, 6, B), lerp(2.4, 9.5, B), this.w)), a = this.w * lerp(5.5, 9.5, wild), up = (i, f) => { V[i][1] += f * k * DT; }, L = norm(sub(X[9], X[10])), F = norm(cross(L, [0, 1, 0])), go = (i, d, f) => { V[i] = mad(V[i], d, f * k * DT); };
    up(2, X[2][1] < .42 ? 46 : 0); up(1, X[1][1] < .18 ? 34 : 0); for (const i of [9, 10]) up(i, X[i][1] < .12 ? 20 : 0);                       // head and shoulders come up first
    for (const [hand, elbow, sg, p] of [[13, 11, 1, 0], [14, 12, -1, 2.6]]) { const y = Math.sin(a + p), z = Math.cos(a + p); up(hand, 95 * wild * y + 26); up(elbow, 42 * wild * y + 12); go(hand, L, sg * 26 * wild); go(hand, F, 55 * wild * z); }      // arms slap at the water in turn
    const q = Math.sin(this.w * 3.6); if (!this.o1) { up(15, 15 * wild * q); up(16, -15 * wild * q); } go(5, F, 14 * wild * q); go(6, F, -14 * wild * q);           // the board drags at his feet
  }
  /* on dry land: he stays where he came down, clutching a knee and rolling from side to side */
  writhe() {
    if (!((this.land || 0) > .25)) return; const X = this.x, V = this.v, w = this.rt = (this.rt || 0) + DT, k = smooth(0, .9, w) * lerp(.45, 1, .5 + .5 * Math.sin(w * .5)) , hold = 1 - 6 * DT * smooth(0, .4, w); for (const v of V) { v[0] *= hold; v[2] *= hold; } const spot = this.spot || (this.spot = [X[0][0], X[0][2]]), V0 = V.map(v => [...v]);
    const sp = norm([X[1][0] - X[0][0], 0, X[1][2] - X[0][2]]), l = cross(sp, [0, 1, 0]), roll = Math.sin(w * 2.1), hurt = this.hs || (this.hs = X[5][1] > X[6][1] ? 0 : 1), kn = 5 + hurt, to = (i, p, f) => { for (let c = 0; c < 3; c++) V[i][c] += (clamp((p[c] - X[i][c]) * f, -34, 34) - 3 * V[i][c]) * k * DT; }, g = X[0][1], at = (a, y, c) => [X[0][0] + sp[0] * a + l[0] * c, g + y, X[0][2] + sp[2] * a + l[2] * c];
    to(kn, at(.12 + .10 * Math.sin(w * 3.3), .40 + .06 * roll, .10 * roll), 90); to(11 - hurt, at(-.38 + .16 * Math.sin(w * 2.7), .16 + .14 * Math.max(0, Math.sin(w * 2.7)), -.1), 26); for (const i of [13, 14]) to(i, add(X[kn], [0, -.05, 0]), 70);        // both hands to the sore knee, the other leg pushing at the ground
    for (const [i, sd] of [[9, 1], [10, -1], [3, 1], [4, -1]]) V[i][1] += sd * roll * 17 * k * DT; V[2][1] += (8 + 9 * Math.max(0, Math.sin(w * 1.3))) * k * DT; const m = [0, 0, 0]; let W = 0; V.forEach((v, i) => { const ms = 1 / RW[i]; W += ms; for (let c = 0; c < 3; c++) m[c] += (v[c] - V0[i][c]) * ms; }); for (const v of V) { for (let c = 0; c < 3; c++) v[c] -= m[c] / W; v[0] += clamp((spot[0] - X[0][0]) * 20, -6, 6) * DT; v[2] += clamp((spot[1] - X[0][2]) * 20, -6, 6) * DT; }        // it is all his own muscles, so it never moves him along
  }
  /* worn out: he rolls onto his back and lies there, arms out, board floating at his feet */
  rest(q) {
    const X = this.x, V = this.v, p = X[0], sp = norm([X[1][0] - p[0], 0, X[1][2] - p[2]]), l = norm(cross(sp, [0, 1, 0])), T = this.w, b = .018 * Math.sin(T * 1.5), at = (a, y, c) => [p[0] + sp[0] * a + l[0] * c, y + b + .012 * Math.sin(T * 1.5 + a * 3), p[2] + sp[2] * a + l[2] * c], w = .03 * Math.sin(T * .9);
    const to = [at(0, -.02, 0), at(.47, .08, 0), at(.66, .17, 0), at(0, -.02, .10), at(0, -.02, -.10), at(-.40, .06, .17), at(-.40, .06, -.17), at(-.80, -.05, .27), at(-.80, -.05, -.27), at(.42, .02, .19), at(.42, .02, -.19), at(.47, -.01, .47), at(.44, -.01, -.47), at(.56 + w, .02, .75), at(.50 - w, .02, -.75), at(-.93, -.03, .62), at(-.93, -.03, -.62), at(-.66, .10, 0)];
    const fw = norm(cross(norm(sub(X[9], X[10])), sp)), over = clamp(.6 - fw[1], 0, 1), rs = this.rs = fw[1] < -.3 && this.rs || Math.sign(cross(sp, fw)[1]) || 1; if (over) for (let i = 0; i < (this.o1 ? 15 : X.length); i++) V[i] = mad(V[i], cross(sp, sub(X[i], p)), rs * over * 34 * q * DT); q *= 1 - .85 * smooth(.1, .8, over);      // face down: roll over first
    let m = [0, 0, 0]; if (this.o1) to.length = 15; const f = to.map((t, i) => { const a = mul(sub(t, X[i]), 30 * q), o = add(a, mul(V[i], -5 * q)); m = add(m, mul([a[0], 0, a[2]], 1 / to.length)); return o; }); for (let i = 0; i < f.length; i++) { V[i] = mad(V[i], sub(f[i], m), DT); V[i][1] += q * DT * (X[i][1] < 0 ? 0 : 3); }
  }
  /* in among the piranhas: a moment's thrashing at the surface, then down he goes, one arm last, until there is nothing to see */
  under(t) {
    const X = this.x, V = this.v, dt = DT, c = X[0], sink = c[1] < -1.5 ? 0 : -(.25 + 1.5 * smooth(.35, 1.3, t)), wild = 1 - smooth(1.6, 2.6, t), k = Math.min(1, 7 * dt);
    const px = clamp(clamp(c[0], 4.7, 10.8) - c[0], -1, 1) * 2.2, pz = clamp(clamp(c[2], -.8, .8) - c[2], -1, 1) * 2.2;
    for (let i = 0; i < X.length; i++) { const hand = i === 13 || i === 11, w = wild * (i > 8 && i < 15 ? 3.2 : 1.4); V[i][0] += (px + w * Math.sin(t * 17 + i * 2.3) - V[i][0]) * k; V[i][2] += (pz + w * Math.cos(t * 15 + i * 1.7) - V[i][2]) * k; V[i][1] += (sink + (hand && t > .4 ? 1.1 * smooth(3, 1.4, t) : 0) + .8 * w * Math.sin(t * 13 + i) * (sink ? 1 : 0) - V[i][1]) * k; X[i][2] += clamp(clamp(X[i][2], -1.85, 1.85) - X[i][2], -dt * 4, dt * 4); X[i][0] += clamp(clamp(X[i][0], 3.5, 12) - X[i][0], -dt * 4, dt * 4); }
  }
  /* a hard enough hit pulls his feet out of the bindings, one and then the other, and the board goes its own way */
  shed() {
    const s = this.s, X = this.x, V = this.v; if (s.eaten || !s.lap || (s.big ?? 0) < .68) return; if (!this.o1) { let low = 9; for (let i = 0; i < 15; i++) low = Math.min(low, X[i][1]); if (this.t < .06 || (low > .10 && !this.hitB && !this.body && !this.touch)) return; this.o1 = this.t; this.oS = Math.sin(s.x * 91.7 + s.t * 37) > 0 ? 1 : -1; s.res.out = true; }
    if (!this.o2 && this.t > this.o1 + .10 + .12 * (1.1 - Math.min(1.1, s.big))) { this.o2 = this.t; const k = 1.6 + 2.2 * s.big, side = norm(cross(norm(sub(X[1], X[0])), [0, 1, 0])), w = this.oS; for (const i of [15, 16, 17]) { V[i][0] = V[0][0] * .8 + side[0] * w * k * .55; V[i][1] = Math.max(0, V[0][1]) + k * .85; V[i][2] = V[0][2] * .8 + side[2] * w * k * .55; } V[15][1] += k * .9 * w; V[16][1] -= k * .9 * w; }
  }
  /* loose, it floats high and flat, rocking a little */
  drift() { const X = this.x, V = this.v, low = Math.min(X[15][1], X[16][1]); if (!this.o2 || low > .12) return; const P = mul(add(X[15], X[16]), .5), b = this.t * 1.7, t = [P[0] + .02 * Math.sin(b), P[1] + .30, P[2] + .03 * Math.cos(b * .8)]; for (let c = 0; c < 3; c++) { const a = clamp((t[c] - X[17][c]) * 60 - 9 * (V[17][c] - (V[15][c] + V[16][c]) / 2), -30, 30) * DT; V[17][c] += a; V[15][c] -= a * .3; V[16][c] -= a * .3; } }
  /* is this one of the joints between a foot and the board that has let go? */
  loose(q) { if (!this.o1 || q < 21) return false; if (q === 21) return true; const left = q === 22 || q === 23 || q === 26; return this.o2 ? true : left === (this.oS > 0); }
  solid(p, r) { const s = this.s; if (s.eaten) return null; if (s.cl) { const h = s.claudiaAt(p[0], p[2]); if (h != null && h > 0 && p[1] < h + r && p[1] > h - .6) return [h + r - p[1], [0, 1, 0]]; } const h = s.kick ? kickHit(s.rail, p, r) : railHit(s.cfg, s.rail, p, r); return h || (this.near ? thingHit(this.near, p, r, this.x[0][1]) : null) || (s.feats ? s.feats(p, r) : null); }
  step() {
    const E = this.s.eaten; this.t += DT; if (!E) { if (this.grab) this.hang(); this.shed(); this.drift(); this.flail(); this.writhe(); }
    const X = this.x, V = this.v, dt = DT, old = X.map(v => [...v]), hit = {};
    if (E) this.under(E.t += dt); const S = !E && this.s.shore ? this.s.shore() : null; this.near = !E && this.s.things ? this.s.things() : null; if (!E && this.s.around) this.s.around(); const h0 = X[0][0], z0 = X[0][2]; let on = 0;
    for (let i = 0; i < X.length; i++) {
      const v = V[i], dep = -X[i][1]; if (!E) v[1] -= G * dt;
      if (!E && dep > -.04) { const f = clamp((dep + .04) / .16, 0, 1), up = this.o2 && i >= 15 ? (dep > .05 ? 30 : 85) : i === 2 ? 30 : i === 1 || i === 9 || i === 10 ? 30 : i >= 15 ? 16 : i === 0 ? 17 : 13.5; v[1] += up * f * dt; const dr = Math.exp(-(i >= 15 ? this.o2 ? 9 : 2.2 : 3.4) * f * dt), dy = Math.exp(-6 * f * dt); v[0] *= dr; v[2] *= dr; v[1] *= dy; }   // vest floats, legs hang
      X[i] = mad(X[i], v, dt);
      if (S) { const p = X[i], d = S.d + (p[0] - h0) * S.nx + (p[2] - z0) * S.nz; if (d > 0) { const y = (S.wall ? S.top : Math.min(S.top, d * S.k)) + .05; if (S.wall && old[i][1] < S.top - .45 && d < .8) { p[0] -= S.nx * Math.min(d, .06); p[2] -= S.nz * Math.min(d, .06); const n = v[0] * S.nx + v[2] * S.nz; if (n > 0) { v[0] -= n * S.nx; v[2] -= n * S.nz; } } else if (p[1] < y) { p[1] += Math.min(y - p[1], .05); if (v[1] < 0) v[1] = 0; v[0] *= 1 - 5 * dt; v[2] *= 1 - 5 * dt; on++; } } }
    } this.land = on > 4 ? (this.land || 0) + dt : this.land || 0;
    const push = (i, j, d, wi, wj) => { X[i] = mad(X[i], d, wi); X[j] = mad(X[j], d, -wj); };
    for (let it = 0; it < 12; it++) {
      STICKS.forEach(([i, j], q) => { if (this.o1 && this.loose(q)) return; const d = sub(X[j], X[i]), l = len(d) || 1e-5, w = RW[i] + RW[j], k = (l - this.len[q]) / l / w; push(i, j, d, k * RW[i], k * RW[j]); });
      for (const [i, j, m] of KEEP) { const d = sub(X[j], X[i]), l = len(d) || 1e-5; if (l < m) { const k = (l - m) / l / (RW[i] + RW[j]); push(i, j, d, k * RW[i], k * RW[j]); } }
      /* hips fold forwards a long way but barely backwards; knees and never the wrong way */
      const L = norm(sub(X[9], X[10])), sp = norm(sub(X[1], X[0])), cf = norm(cross(L, sp)), hl = norm(sub(X[3], X[4]));
      for (const k of [5, 6]) { const h = k - 2, a = k + 2, th = sub(X[k], X[h]), b = dot(th, cf); if (b < -.12) { const e = (-.12 - b) * .35; X[k] = mad(X[k], cf, e); X[1] = mad(X[1], cf, -e * .5); }
        const sh = sub(X[a], X[h]), l = len(sh) || 1, u = mul(sh, 1 / l), kn = mad(th, u, -dot(th, u)), fw = norm(cross(hl, mul(u, -1))), g = dot(kn, fw); if (g < .03) { const e = (.03 - g) * .5; X[k] = mad(X[k], fw, e); X[h] = mad(X[h], fw, -e * .3); X[a] = mad(X[a], fw, -e * .3); } }
      /* the feature is solid */
      for (let i = 0; i < X.length; i++) { const h = this.solid(X[i], RR[i]); if (h) { X[i] = mad(X[i], h[1], h[0]); hit[i] = h[1]; } }
      for (const [i, j, rr] of LINKS) for (const t of [.25, .5, .75]) { const h = this.solid(lerpV(X[i], X[j], t), rr); if (h) { const s = h[0] / ((1 - t) * (1 - t) + t * t); X[i] = mad(X[i], h[1], s * (1 - t)); X[j] = mad(X[j], h[1], s * t); hit[i] = hit[i] || h[1]; hit[j] = hit[j] || h[1]; if (i === 0 || i === 3 || i === 4) this.body = 1; } }
    }
    let c = [0, 0, 0], m = 0; for (let i = 0; i < X.length; i++) { V[i] = mul(sub(X[i], old[i]), 1 / dt); const l = len(V[i]); if (l > 13) V[i] = mul(V[i], 13 / l); if (hit[i]) { const n = hit[i], vn = dot(V[i], n), vt = mad(V[i], n, -vn); V[i] = add(mul(vt, 1 - (i >= 15 ? 1.5 : 5) * dt), mul(n, Math.min(vn, .4))); } else V[i] = mul(V[i], 1 - .25 * dt); }
    /* joints are not perfectly loose: bleed off wobble */
    for (let q = 0; q < STICKS.length; q++) { if (this.o1 && this.loose(q)) continue; const [i, j] = STICKS[q], d = mul(sub(V[j], V[i]), .035); V[i] = add(V[i], d); V[j] = sub(V[j], d); }
    if (hit[0] || hit[3] || hit[4] || this.body) {
      if (!this.grab && !this.s.wide) { const s = this.s, R = s.rail, p = X[0], x = clamp(p[0], .05, R.L - .05), high = R.top(x) - p[1], z = s.kick ? Math.abs(Math.abs(p[2]) - R.w / 2) : Math.abs(p[2]);
        if (high < .55 && high > -.45 && z < .55 && !(s.kick && Math.abs(p[2]) < R.w / 2 - .25)) this.catchAt(!s.kick && p[0] < .1 ? 1 : 0, s.kick ? -Math.sign(p[2]) : Math.sign(X[1][2] - p[2]) || 1); }
      this.touch += dt; this.wrap = this.grab ? 0 : .3;
    }
    if (this.wrap > 0) { this.wrap -= dt; for (const i of [1, 2, 9, 10, 13, 14]) V[i][1] -= 15 * dt; for (const i of [7, 8, 15, 16, 17]) V[i][1] -= 12 * dt; }   // ends drop either side: the taco
    this.body = 0;
    const t = norm(sub(X[1], X[0])), k = norm(sub(mul(add(X[5], X[6]), .5), X[0])); this.fold = Math.acos(clamp(dot(t, k), -1, 1)) / D;     // 180 = straight, small = folded in half
  }
  points(H, car) {
    const X = this.x, P = mul(add(X[15], X[16]), .5), n = norm(sub(X[15], X[16])), u0 = sub(X[17], P), up = norm(mad(u0, n, -dot(u0, n))), left = norm(sub(X[9], X[10])), sp = norm(sub(X[1], X[0])), cf = norm(cross(left, sp)), hl = norm(sub(X[3], X[4])), pf = norm(cross(hl, sp)), hu = norm(sub(X[2], X[1])), lk = norm(cross(left, hu));
    return [P, ...X.slice(0, 15).map(v => [...v]), H, car, n, up, cf, pf, lk, [0, 0, 1]];
  }
}

const POINTS = ['board', 'pelvis', 'neck', 'head', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankL', 'ankR', 'shL', 'shR', 'elL', 'elR', 'haL', 'haR', 'handle', 'carrier', 'nose', 'up', 'chest', 'pelF', 'look', 'bar'];

/* the turn that takes a rider standing on the water to one stretched out flat behind the handle: axis and angle */
const RALEY = (() => { const b = 24 * D, u = [Math.cos(b), -Math.sin(b), 0], d = [-Math.sin(b), -Math.cos(b), 0], n = cross(u, d), M = [[n[0], u[0], d[0]], [n[1], u[1], d[1]], [n[2], u[2], d[2]]], a = Math.acos(clamp((M[0][0] + M[1][1] + M[2][2] - 1) / 2, -1, 1)); return [norm([M[2][1] - M[1][2], M[0][2] - M[2][0], M[1][0] - M[0][1]]), a]; })();
class Sim {
  constructor(cfg, side, kick) {
    this.rope = ROPE; this.cfg = Object.assign({}, DEFAULTS, cfg); this.kick = !!kick; this.flat = kick === 'flat'; this.rail = this.kick ? ramp(this.cfg) : rail(this.cfg); if (this.flat) Object.assign(this.rail, { w: -9, top: () => null, none: true }); this.two = 1; this.fl = 0; this.flV = 0; this.flT = 0; this.g = 0; this.tk = 0; this.pt = 9; this.landT = 0;
    this.side = side; this.sg = side === 'fs' ? -1 : 1;           // frontside approach = rail on the toes, so start on its left
    const v = this.v0 = this.cfg.speed / 3.6;
    this.cw = 230 / 60; this.t = 0; this.phase = 'water';
    this.x = -21; this.y = 0; this.z = this.sg * (this.kick ? 1.8 : 3); this.vx = v; this.vy = 0; this.vz = 0;
    this.th = 0; this.om = 0; this.thT = 0; this.prev = {}; this.queue = 0;
    this.phi = 0; this.phiV = 0; this.chi = -10 * D; this.chiV = 0; this.chiEq = 0; this.u = 0; this.tip = 0;
    this.cz = this.sg * 2.5; this.load = 0; this.edge = 0; this.exited = false; this.T = 0; this.handK = 0;
    const dy = CABLE_H - .95, drag = this.cw * v * v, h0 = Math.sqrt(this.rope * this.rope - dy * dy);
    this.xc = this.x + .3 + h0 + .0; { const Tn = drag / (h0 / this.rope); const d = this.rope + Tn / 900; this.xc = this.x + .3 + Math.sqrt(d * d - dy * dy - .3); }
    this.res = { side, kick: this.kick, spin: 0, flips: 0, grab: null, grabT: {}, peak: 0, on: null, off: null, u: 0, locked: 0, dist: 0, maxErr: 0, path: [], fail: null };
    this.p = { h: .70, hinge: 26, tw: 25, r: .4, free: 0 }; this.hV = 0; this.squash = 0; this.noise = 0;
    this.overs = {}; this.S = {}; this.vyB = 0; this.pushT = 0; this.hit = 0; this.hitT = 9;
    if (this.flat) this.z = this.cz;
    this.pose();
  }
  /* critically damped spring: eases in, eases out, never snaps. w sets how quick it is */
  ease(k, to, w) { const q = this.S[k] || (this.S[k] = [to, 0]); q[1] += (w * w * (to - q[0]) - 2 * w * q[1]) * DT; q[0] += q[1] * DT; return q[0]; }
  easeV(k, v, w) { return [this.ease(k + 0, v[0], w), this.ease(k + 1, v[1], w), this.ease(k + 2, v[2], w)]; }
  get kk() { return this.kick || this.olly; }
  /* how far he is from the middle of it, which is not a straight line on the kinked rail */
  off() { return this.rail.bend ? this.z - this.zt() : this.z; }
  zt() { return this.rail.zt ? this.rail.zt(this.x) * (this.mir || 1) : 0; }
  get wide() { return this.kick || !!this.rail.box; }          // something with real width, not a bar
  lineX() { return this.takeoff() - this.v0 * PUSH; }              // start pushing here for the board to leave the water at takeoff()
  takeoff() { return this.kick ? this.rail.L : -Math.max(2.5, .40 * this.vx) - (this.cfg.deck - .75) * .8; }
  lineEdge() {                                                     // ride the line a rider would pick
    if (this.landT || this.flat) return 0;
    if (this.aim0) return this.x > -2 ? 0 : clamp((lerp(this.sg * 3, 0, smooth(-17, -5, this.x + .8)) - this.z - this.vz * .1) * 1.6 - this.vz * .5, -1, 1);
    const kk = this.wide, x1 = kk ? -1 : this.takeoff(), z1 = kk ? 0 : this.sg * .62, m1 = -this.sg * (kk ? .25 : 1.0) / this.v0, x0 = -17, z0 = this.sg * (kk ? 1.8 : 3);
    if (this.x > x1 - .45) return 0;                               // one steady cut, board flattened at the last moment
    const X = x1 - x0, t = clamp((this.x + .8 - x0) / X, 0, 1), t2 = t * t, t3 = t2 * t;
    const z = (2 * t3 - 3 * t2 + 1) * z0 + (-2 * t3 + 3 * t2) * z1 + (t3 - t2) * X * m1;
    const dz = ((6 * t2 - 6 * t) * z0 + (-6 * t2 + 6 * t) * z1 + (3 * t2 - 2 * t) * X * m1) / X * this.vx;
    return clamp((z - (this.z + this.vz * .1)) * 1.6 + (dz - this.vz) * .9 + dz * .33, -1, 1);
  }
  /* which edge went: the way he was thrown, against how the board was lying. Toe side is the front edge, heel side the back edge */
  edgeName(why) {
    if (/hit the (kicker|rail)|on the kicker/.test(why)) return 'Hit the ' + (this.kick ? 'kicker' : 'rail'); if (/side of the/.test(why)) return 'Hit the ' + (this.kick ? 'kicker' : 'rail');
    let nose; if (/stopped|Under-rotated/.test(why)) nose = (/Under/.test(why) ? 1 : -1) * (this.flS || 1);
    else { const r = this.rd || [1, 0], v = /over the far side|off the inside/.test(why) ? [0, Math.sign(this.phi) || 1] : /Leaned back/.test(why) ? [-1, 0] : /snapped tight|whipped|pulled you in/.test(why) ? r : [1, 0], sn = Math.sin(this.th), cs = Math.cos(this.th), toe = v[0] * sn + v[1] * cs; nose = v[0] * cs - v[1] * sn; if (Math.abs(toe) > Math.abs(nose)) return toe > 0 ? 'Front edge' : 'Back edge'; }
    return (nose > 0) !== !!this.sw ? 'Nose edge' : 'Tail edge';
  }
  bail(why) { if (this.phase === 'bail') return; this.from = this.phase; this.res.edge = this.edgeName(why); this.phase = 'bail'; this.slide = this.low = false; this.res.fail = why; this.bt = 0; this.big = clamp(.16 + Math.max(0, this.y) * .20 + Math.abs(this.vy) * .055 + Math.max(0, Math.hypot(this.vx, this.vz) - 5) * .06 + (/snapped|whipped/.test(why) ? .3 : 0) + (/flip|Threw|Under/.test(why) ? .2 : 0), .15, 1.1);        // how big the fall is, which decides how wildly he flails
    this.tumble = [this.chiV + (Math.sign(this.chi - this.chiEq) || 1) * 1.6, this.phiV + Math.sign(this.phi) * 1.6]; this.snag = /sideways|rotated|stopped/.test(why) ? .25 : 1;
    if (this.from === 'rail') { this.vz = (Math.sign(this.phi) || this.sg) * .3; this.vy = .3; this.pivot = .62; } }
  pushX() { return this.rail.L - this.vx * .32; }                  // start the push here to be at full stretch on the lip
  air() { const g = 8.9, dn = Math.max(0, this.y - (this.cl && this.phase === 'air' ? this.cl.h || 0 : 0)); return Math.max(.02, (this.vy + Math.sqrt(Math.max(0, this.vy * this.vy + 2 * g * dn))) / g); }   // time left before the water
  wantU(i) { const s = Math.abs(Math.sin(this.th)) > .5; return ((i.nose ? 1 : 0) - (i.tail ? 1 : 0)) * (s ? .48 : .42) || (s ? -this.sg * .13 / -Math.sin(this.th) : 0); }   // plain slides sit nearer one foot, not mid-bindings

  step(i) {
    const c = this.cfg, dt = DT, R = this.rail; this.vyWas = this.vy; this.t += dt; const byPath = this.corner || this.bent; if (!byPath) this.xc += this.v0 * dt; const cvx = byPath ? this.cvx : this.v0, cvz = byPath ? this.cvz : 0;
    /* rope: a stiff spring that can pull but never push */
    const hx = this.x + .3, hy = this.y + .95, d = [this.xc - hx, CABLE_H - hy, this.cz - this.z], L = len(d);
    const rate = ((cvx - this.vx) * d[0] - this.vy * d[1] + (cvz - this.vz) * d[2]) / L; this.L = L; this.rate = rate; this.rd = [d[0] / L, d[2] / L];
    this.T = this.phase === 'bail' ? 0 : clamp(L > this.rope ? (this.hot ? 1150 : 900) * (L - this.rope) + 260 * rate : 0, 0, this.corner ? (this.click ? 1900 : 2600) : this.hot ? 1500 : 1100);
    const Tx = this.T * d[0] / L, Ty = this.T * d[1] / L, Tz = this.T * d[2] / L;

    if (this.flat && !this.exited) this.free = this.phase === 'water';
    if (this.phase !== 'air') this.pf = !!(i.flip || i.front);                          // up or down held on the ramp is not a flip: press it in the air
    /* load and release */
    let popped = 0;
    if (this.phase === 'water' || this.phase === 'rail' || this.phase === 'ramp') {
      /* he is bent right down in a third of a second. Stay down longer and he winds up more, for another second or so, and goes higher */
      if (i.load) { this.chg = (this.chg || 0) + dt; this.pow = clamp((this.chg - .30) / 1.0, 0, 1); } else if (this.chg) this.chg = 0;
      if (i.load) this.relT = 9; else if (this.load > 0) this.relT = 0;
      if (i.load) this.load = Math.min(1, this.load + dt / (this.kick ? .17 : .30));
      else if (this.load > 0 && this.kick && !this.exited && !this.free && !this.beside()) { if (this.phase === 'ramp' || (R.short && this.x > this.pushX() - 1.3 && this.x < 0)) { this.ext = 1e-4; this.held = this.load; this.relX = this.x; } else if (this.x > -4 && this.x < 0) this.early = this.load; this.load = 0; }   // on a kicker, letting go starts the push up the ramp
      else if (this.load > 0) { this.pushT = 1e-4; this.pushV = 1.5 + 3.2 * Math.sqrt(this.load) + 1.6 * (this.pow || 0) + (this.free ? Math.max(Math.abs(this.edge) * .7, 3.4 * (this.pw || 0)) : 0); this.load = 0; }
      if (this.pushT) { this.pushT += dt; if (this.pushT > PUSH || (this.phase === 'rail' && this.x + this.u * Math.cos(this.th) > R.L - .04)) { popped = this.pushV; this.pushT = 0; this.pt = 0; } }
    } else this.load = this.pushT = this.chg = 0;

    if (this.ext) this.ext += dt; this.pt += dt; if (this.landT) this.landT += dt;
    /* turning: each press asks for 90 more, holding keeps it coming */
    const dir = (i.rotL ? 1 : 0) - (i.rotR ? 1 : 0), fresh = dir && dir !== this.prev.dir; this.prev.dir = dir;
    if (this.phase === 'water' || this.phase === 'ramp') { if (fresh && (this.x < 0 || this.phase === 'ramp')) this.queue = dir; if (!i.load && !popped && !this.pushT && this.phase !== 'ramp') this.queue = 0; }
    else if (this.phase !== 'bail') {
      const unit = (this.kk ? 180 : 90) * D;
      if (this.queue) { this.om = this.queue * (this.kk ? .6 : 2); this.thT += this.queue * unit; this.queue = 0; if (dir) this.prev.dir = dir; }
      else if (fresh || (dir && Math.abs(this.thT - this.th) < (this.kk ? 150 : 40) * D && (!this.kk || this.air() > .45))) { this.thT += dir * unit; const r = this.res; if (this.phase === 'rail' && r.locked < .32) { r.on = Math.round(this.thT / (90 * D)) * 90; r.maxErr = 14; } }
    }
    if (this.phase === 'rail') this.outD = 0; if (this.phase === 'air' && this.exited && !this.kk && !this.hop && this.res.on != null) { if (dir) this.outD = dir; const h = Math.round(this.thT / (90 * D)), tn = this.thT / D - (this.thLock || 0); if (this.lap && !dir && c.assist > 0 && h % 2 && Math.abs(tn) > 45 && Math.abs(tn) < 135 && this.air() > .12) this.thT += Math.sign(tn) * 90 * D;       // one press off a 50-50 goes all the way round to 180
      const q = Math.round(this.thT / Math.PI), t = this.thT / D - (this.thLock || 0); this.blind = q === -1 && t < -60 && this.outD < 0 ? 9 : 0; }       // off a rail and round with his back to the cable first: he comes out blind, handle behind him
    if (this.phase === 'air' || this.phase === 'rail') {
      const er = this.thT - this.th, tl = this.air(), cap = this.phase === 'rail' ? 6.7 : this.kk ? clamp(Math.abs(er) / Math.max(.12, tl * .86), 2.2, 9) : 9, want = clamp(er * 9, -cap, cap);
      { const A = this.kk ? 42 : 80; this.om += clamp(want - this.om, -A * dt, A * dt); } this.th += this.om * dt;
    } else if (this.phase === 'water' || this.phase === 'ramp') { this.om = 0; this.th += (this.thT - this.th) * Math.min(1, dt * 14); }

    const sn = Math.sin(this.th), cs = Math.cos(this.th), nz = -sn, across = sn * sn;
    if (this.phase === 'water') {
      const e = i.auto ? this.lineEdge() : clamp(i.edge, -1, 1);
      /* a progressive edge: he leans in gently and it builds the longer it is held. Letting go, or steering the last few metres to a feature, answers at once */
      const on_ = this.loose && !i.auto && Math.abs(e) > .15 && !(this.digS_ && Math.sign(e) !== this.digS_), quickE = !this.loose || Math.abs(e) < Math.abs(this.edge) || this.aim && this.x > -9; this.digS_ = Math.abs(e) > .15 ? Math.sign(e) : 0; this.prog = on_ ? Math.min(1, (this.prog || 0) + dt / 1.1) : Math.max(0, (this.prog || 0) - dt / .25);
      this.edge += (e - this.edge) * Math.min(1, dt * (quickE ? 7 : 1.6 + 5 * this.prog));
      const pastRail = this.x > 0; this.shy(dt, i.auto);
      this.vx += (Tx - this.cw * (1 + .35 * Math.abs(this.edge)) * this.vx * Math.abs(this.vx)) / M * dt;
      { const e = i.auto ? 0 : this.edge, sg = Math.abs(e) > .3 ? Math.sign(e) : 0; if (sg && sg !== this.digS) { this.digS = sg; this.dig *= .2; } const deep = this.loose && Math.abs(e) < .74 ? .32 : 1; this.dig = clamp((this.dig || 0) + (!sg ? -dt / .45 : this.dig > deep ? -dt / .9 : Math.min(deep - (this.dig || 0), dt / (this.hot ? 1.25 : 1.7))), 0, 1); }       // the longer he holds it, the lower he gets
      const big = this.corner && this.click ? 0 : this.dig * this.dig, ws = Math.hypot(this.vx, this.vz); if (big && this.L > this.rope - .6) this.vx += Math.max(0, this.v0 + .5 * big - this.vx) * 1.5 * dt;
      this.pw = Math.max((this.pw || 0) - dt * (this.pw || 0) / 2.4, clamp((ws / this.v0 - 1.04) / .34, 0, 1) * this.dig);       // power stored in the edge, which fades once he flattens off
      this.vz += (this.edge * (this.hold ?? 1) * (6.5 + 2.6 * this.load + 7.5 * big + (this.loose ? 12.5 * this.prog * this.prog * (1 - big) * clamp((1 - Math.abs(this.edge)) / .3, 0, 1) : 0)) - 2.4 * this.vz + Tz / M) * dt; { const h = this.cl && this.onS ? this.claudiaAt(this.x, this.z) : null; if (h != null && h > .03) { this.y += clamp(h - this.y, -7 * dt, 7 * dt); this.vz += this.bankZ * 5 * dt; } else { this.onS = false; this.y += (0 - this.y) * Math.min(1, dt * 20); } } this.vy = 0;
      /* flattening off just before a kicker after a hard cut: the board tracks onto the ramp instead of sliding on past it */
      if (this.kick && this.loose && !this.exited && !this.landT && !this.free && this.x > -5 && this.x < 0 && Math.abs(i.edge || 0) < .3 && this.pw > .15) { const t = Math.max(.1, -this.x / Math.max(4, this.vx)), m = R.w / 2 - .35, zp = this.z + this.vz * t; if (Math.abs(zp) > m && Math.abs(zp) < m + 1.8) this.vz += clamp((Math.sign(zp) * m - this.z) / t - this.vz, -34 * dt, 34 * dt); }
      /* an easy edge settles onto the line of the rail ahead, where a hard one would carve on past it */
      if (this.loose && !this.kick && this.aim && !this.exited && !this.landT && !this.free && !(i.auto && this.mag) && x_(this) && Math.abs(i.edge || 0) < .74) this.vz += clamp(-9 * this.z - 5 * this.vz - this.edge * 9, -13, 13) * (1 - Math.abs(this.z) / 3.2) * dt;
      this.phi += (this.edge * lerp(21 + 9 * this.load, 70 + 7 * (this.spry || 0), Math.max(this.dig || 0, smooth(.05, .7, this.spry || 0))) * D - this.phi) * Math.min(1, dt * (7 + 11 * (this.spry || 0)));        // 70 degrees over is 20 off the water this.phiV = 0;
      this.chi += (-13 * D - this.chi) * Math.min(1, dt * 6); this.u += (0 - this.u) * Math.min(1, dt * 8); this.tip += (0 - this.tip) * Math.min(1, dt * 8);
      if (popped && R.box === 'poolgap' && !this.free && !this.exited && !this.landT && this.poolJump && this.offClaudia(popped, i)) popped = 0;
      if (R.box === 'poolgap' && !R.bar && !this.exited && !this.free && this.x > -4 && this.x < .4) { const w = this.z * (this.mir || 1), g = w > .5 ? 1 : -1; R.lane = g > 0 ? 1.45 : -.6; if (Math.abs(w) < 2.6 && Math.abs(w - .5) < .85 && !this.load && this.x > -2.6) this.vz += (g * 2.4 * (this.mir || 1) - this.vz) * Math.min(1, 12 * dt); }        // the round rail stands over the up ramp, so he rides up one side of it or the other. Only a jump puts him on it
      if (popped && R.box === 'poolgap' && !this.free && this.x < -.4 && this.x > -11) R.bar = true;        // jumping at it takes him onto the round rail
      if (popped && !this.kick && c.assist > 0 && this.x < -.8 && this.x > -11 && !this.free) { const t = Math.max(.16, (.5 - this.x) / Math.max(4, this.vx)), y = R.top(.5) + .24, need = Math.min(6.4, (y + 4.5 * t * t) / t), T = Math.max(t, (R.L * .5 - this.x) / Math.max(4, this.vx)); popped = Math.max(need, Math.min(popped, (y + 4.5 * T * T) / T, 6.4)); }        // however long he was down, he comes down on it, not past it
      /* the long curved side of the tech rail works like a kicker: ride at it across the water and it throws him up and over */
      if (R.box && R.box.startsWith('techrail') && this.lap && !this.exited && !this.landT && this.x > 1.6 && this.x < R.L - 2.5 && this.z * this.sg > 0 && Math.abs(this.z) < 1.55 && -this.vz * this.sg > 1.1) { const into = -this.vz * this.sg; this.ollie(); this.wall = this.res.wall = true; this.hop = false; this.hopZ = 0; this.pt = 0; this.phase = 'air'; this.vy = clamp(4.3 + .16 * into + .7 * (this.held || this.load), 4.3, 5.6); this.vz = -this.sg * clamp(into * 1.55, 3.4, 6.8); this.hit = .3; this.hitT = 0; this.load = 0; return void (this.x += this.vx * dt, this.y += this.vy * dt, this.z += this.vz * dt, this.pts0 = this.pts, this.pose(i)); }
      /* a rail coming up that he is carving towards: letting go takes him across onto it, however hard the edge. Away from a rail, the same edge throws a raley */
      if (this.loose && this.free && !this.kick && !this.feature?.none && !this.exited && !this.landT && !this.corner && this.x > -9 && this.x < 0 && Math.abs(this.z) < 1.4) { this.aim = true; this.free = false; }        // right on the line of a rail: a jump here is for the rail
      this.toRail = false; if (popped && this.lap && this.loose && !this.kick && R.box !== 'poolgap' && !this.feature?.none && !this.exited && !this.landT && !this.s3 && !this.corner && this.x > -9.5 && this.x < -.6) { const t = Math.max(.2, (.7 - this.x) / Math.max(4, this.vx)), z = this.z, sgz = Math.sign(z), w = this.wide ? Math.max(0, R.w / 2 - .9) : 0, gap = Math.max(0, Math.abs(z) - w);
        if (gap > .5 && gap < .2 + 5.5 * t && (gap < 1.6 || gap < Math.min(5, .9 + 4.1 * t) && !((i.edge || 0) * sgz > .3) && (this.vz * sgz < .4 || this.edge * sgz < -.3))) { this.toRail = true; this.free = false; this.aim = true; const y = R.top(.7) + .42; popped = clamp((y + 5.1 * t * t) / t, 3, 7.2); this.vz = clamp(-sgz * gap / (t * .86), -7, 7); this.pw = 0; } }
      const outer = !this.kick && this.z * this.cz < 0 && Math.abs(this.z) < (this.wide ? R.w / 2 : 0) + 2.6 && this.x > -7 && this.x < R.L - 2.5 && !(i.edge * Math.sign(this.z) > .3);        // on the far side from the wire, near enough for the rope to bring him in over it
      if (popped && this.loose && !this.free && !this.toRail && !outer && Math.abs(this.z) > (this.wide ? R.w / 2 + .5 : 1.3) && !(this.beside() && i.edge * Math.sign(this.z) < -.3)) this.free = true;        // jumping beside a feature is just an ollie, unless he is steering at it
      if (popped && this.lap && this.loose && !this.free && !this.toRail && this.x > .5 && this.pw > .5 && Math.abs(i.edge || 0) > .74 && this.beside()) this.free = true;        // alongside it on a really hard edge: he goes clean over
      const side = popped && !this.free && this.beside(); this.hopZ = 0;
      if (side) { const v = this.hopOn(popped); if (v) { popped = v; this.res.side_ = true; } else this.free = true; }
      const hard = this.pw > .34 && Math.abs(this.edge) > .45 && (this.pushV || 0) > 3.2 || !!(this.corner && this.sharky && this.edge * this.mir > .25 && (this.pushV || 0) > 2.6 && this.sharky());
      if (popped && this.free) { const e = this.edge; this.ollie(); if (hard && this.lap && (!this.corner || this.sharky && this.sharky())) { this.ral = this.res.ral = e < 0 ? 'h' : 't'; popped = (5.7 + 1.7 * Math.min(1, this.pw)) * (this.hot ? 1.41 : 1) * (1 + .12 * (this.pow || 0)); this.res.hot = !!this.hot; this.vz *= .35; } }        // popped while still hanging on a hard edge: the rope throws him into the big air tricks
      if (popped) { this.vy = popped; this.phase = 'air'; if (!pastRail || side) { this.res.popX = this.x; this.side0 = this.z; } }
      if (this.kick) { if (!this.exited && this.x >= 0 && this.x < R.L && Math.abs(this.z) < R.w / 2 + (this.x < .4 ? .45 : 0) && (this.x < 1 || R.top(this.x) - this.y < .5)) { this.heel = this.lap && this.edge < -.5 && i.edge < -.4; this.relX = 0; this.phase = 'ramp'; this.chiV = 0; if (this.early && !i.load) { this.ext = 1e-4; this.held = this.early; } this.early = 0; } }
      else if (R.box) { if (!this.exited && this.x >= 0 && this.x < 1.2 && Math.abs(this.z) < R.w / 2 + .3 && this.phase === 'water') { this.landT = 0; this.res.missed = false; this.vy = 0; this.lock(0, R.top(this.x)); } }      // the ramp starts at the water: he can ride straight up it
      else if (this.x > -.75 && this.x < R.L && Math.abs(this.z) < .32 && !(Math.abs(this.z) > .2 && this.brush())) this.bail('You rode into the end of the rail. Load, then pop just before it.');
    } else if (this.phase === 'ramp') {
      if (this.heel) { if (!(i.edge < -.4)) this.heel = false; else if (this.x > Math.min(1.5, R.L * .5)) return this.slipUp(); }        // coming in on his heels, he has the first stretch of the ramp to flatten off
      const sl = R.slope(clamp(this.x, 0, R.L)); this.edge += -this.edge * Math.min(1, dt * 9);
      this.vx += ((Tx * Math.cos(sl) + Ty * Math.sin(sl)) / M - G * Math.sin(sl) - .05 * G) * Math.cos(sl) * dt; this.vz -= this.vz * dt * .8;
      if (R.boost) this.z += -this.z * Math.min(1, dt * 5);
      { const m = R.w / 2 - .3; if (Math.abs(this.z) > m) this.z += (Math.sign(this.z) * m - this.z) * Math.min(1, dt * 9); }
      const yt = R.top(clamp(this.x, 0, R.L)); this.y = this.y < yt - .02 ? Math.min(yt, this.y + (yt - this.y) * dt * 22 + .6 * dt) : yt; this.vy = this.vx * Math.tan(sl);
      this.phi += -this.phi * Math.min(1, dt * 8); this.chi += (-6 * D - sl * .25 - this.chi) * Math.min(1, dt * 7);
      if (this.x >= R.L) {
        const e = this.ext || 0, xl = R.h > 2 && this.lap && !this.cl, top = xl && e > 0 && this.relX > R.L * .66 && this.held > .3, q = top ? 1 : clamp(1 - Math.max(0, Math.abs(e - .32) - .16) / .5, .4, xl ? .85 : 1);   // how well the push was timed to the lip
        this.res.idle = !(this.held || this.load); this.res.timing = !e ? 'late' : xl ? top ? 'good' : 'early' : e > .54 ? 'early' : e < .12 ? 'late' : 'good'; this.res.high = top; this.res.cut = this.pw > .4 && !this.res.idle; popped = (1.5 + 3.2 * Math.sqrt(this.held || this.load) + (this.held || this.load ? 2.4 * (this.pow || 0) : 0)) * (e ? q : .5) + 6.5 * (this.pw || 0) * (e ? q : .4); this.pt = e > .2 ? .05 : 0; this.load = 0; this.ext = 0;
        this.phase = 'air'; this.exited = true; this.vy += popped * .52 * (R.boost && !this.res.idle ? R.boost : 1) * Math.cos(sl) + (R.kick || 0) + (top ? 3.1 * Math.min(1, this.held) : 0); this.vx -= popped * .2 * Math.sin(sl); this.res.launch = sl; this.res.x0 = this.x; this.t0 = this.t; this.thLock = 0;
      }
    } else if (this.phase === 'air') {
      if (this.kk) {
        if (this.olly) { const q = Math.round(this.thT / Math.PI); this.blind = q === -1 || q === 2 ? 9 : 0; }       // these two land with the handle behind the back
        const f = !!(i.flip || i.front) && (this.ral ? this.pt > .08 && !this.flT : !this.olly && this.x > R.L - .05); if (f && !this.pf) { if (this.ral === 't' && i.front) this.thT += Math.PI; if (!this.flT) { this.flS = i.front ? -1 : 1; this.res.front = !!i.front; } this.flT += 360 * D; } this.pf = f;
        const e = this.flT - this.fl, xl = this.flT > 7 && this.kick && R.h > 2 && !this.cl, cap = clamp(e / Math.max(.10, this.air() * (xl ? .86 : .78)), 0, xl ? 14.5 : 12); this.flV += clamp((e > .01 ? Math.min(e * 8, cap) : 0) - this.flV, -60 * dt, (xl ? 62 : 52) * dt); this.fl += this.flV * dt;
        const want = i.grab && this.air() > (this.gWant || this.swapG ? .24 : .3) && this.pt > .16; this.grip(want, i.grab);
        if (!i.load) this.airRel = true; this.tkW = want && i.load && this.airRel && this.g > .5 ? 1 : 0; if (this.tk > .6) this.res.tweak = (this.res.tweak || 0) + dt;
        if (this.g > .7) { const r = this.res, q = r.seq || (r.seq = []); r.grabT[this.gk] = (r.grabT[this.gk] || 0) + dt; if (r.gNow !== this.gk) { r.gNow = this.gk; r.gFor = 0; } r.gFor += dt; if (r.gFor > .05 && q[q.length - 1] !== this.gk && q.length < 6) q.push(this.gk); }
        this.raW = !this.ral ? 0 : this.flT > 0 ? .22 : smooth(0, .34, this.pt) * smooth(.16, .66, this.air());
        this.res.peak = Math.max(this.res.peak, this.y);
        const tp = R.top(this.x); if (this.wall && tp != null && this.y < tp && this.vy < 0 && Math.abs(this.z) < .95 && this.y > tp - .6) { this.wall = this.olly = false; this.res = this.resF || this.res; this.fl = this.flT = 0; this.thT = Math.round(this.th / (90 * D)) * 90 * D; this.lock(0, tp); this.res.wall = true; }        // not quite over: he comes down on the tube and rides it
        else if (!this.wall && !(this.cl && this.vy > 0) && tp != null && this.y < tp && Math.abs(this.z) < R.w / 2) { const fo = Math.abs(this.fl - Math.round(this.fl / (2 * Math.PI)) * 2 * Math.PI); if (fo > 1.35) this.bail('Came down on the kicker in the middle of a flip.'); else { this.slideOn(); this.phase = 'ramp'; this.hit = .4; this.hitT = 0; this.exited = false; this.ext = this.hopZ ? 0 : 1; this.hopZ = 0; } }
      }
      /* thrown up by the curved side: coming down near the tech rail, he is drawn in over the top of it, unless he is steering on across */
      if (this.wall && this.vy < .8 && this.x > .5 && this.x < R.L - .5 && Math.abs(this.z) < 1.5 && !(Math.abs(i.edge || 0) > .5 && i.edge * this.z > 0)) this.vz += clamp(40 * -this.z - 11 * this.vz, -26, 26) * dt;
      this.shy(dt); this.vx += (Tx - .5 * this.vx) / M * dt; this.vy += (Ty / M - G) * dt; this.vz += Tz / M * dt;
      if (this.hopZ) {                                                              // up first, then across once the board is above the edge
        const w = this.wide ? R.w / 2 + .1 : .34, lim = this.wide ? Math.max(0, R.w / 2 - .45) : 0, clear = this.y > Math.max(this.hopY, R.top(clamp(this.x + .75, 0, R.L)) || 0) + (this.wide ? .12 : .06) || (this.vy < 0 && !this.wide), to = this.hopZ * (clear ? lim : Math.max(w + .28, Math.min(Math.abs(this.z), w + .55)));
        const tl = Math.max(.07, (this.vy + Math.sqrt(Math.max(0, this.vy * this.vy + 2 * 8.9 * (this.y - this.hopY)))) / 8.9), want = clamp((to - this.z) / (tl * (clear ? .6 : .4)), -6, 6); this.vz += clamp((want - this.vz) * 16, -48, 48) * dt; if (this.vy < 0 && this.y < this.hopY - .1) this.hopZ = 0;
      } else if (!this.kick && !this.exited && this.x < R.L - .5 && !(R.box && this.x > 0 && Math.abs(this.off()) < R.w / 2)) {                     // line assist: finish over the rail
        const z = (Math.abs(sn) > .3 ? -this.wantU(i) * nz : 0) + this.zt();
        if (c.assist > 0 && (!this.loose || this.toRail || Math.abs(z - this.z) < (this.z * this.cz < 0 ? (this.wide ? R.w / 2 : 0) + 3 : R.tech ? 2.3 : 1.35))) this.vz += clamp(42 * (z - this.z) - 11 * this.vz, -15, 15) * c.assist * dt;
      }
      if (R.sel && this.hop && this.x > 12.6 && this.vy < 1.8) this.vy -= 20 * dt;        // he brings the board down onto the side rail
      if (this.hop && this.x < R.L - .2) {                                            // a jump on the rail: he stays over it, and can turn or grab before he lands back on
        this.vz += clamp(42 * (this.zt() - this.z) - 11 * this.vz, -15, 15) * Math.max(.35, c.assist) * dt; this.hopPk = Math.max(this.hopPk, this.y - this.hopY0); const h = this.y - (R.top(this.x) ?? 0), left = (this.vy + Math.sqrt(Math.max(0, this.vy * this.vy + 17.8 * h))) / 8.9;
        const want = i.grab && this.pt > .03 && left > .15; this.grip(want, i.grab); this.tkW = 0; if (this.g > .5) this.hopG[this.gk] = (this.hopG[this.gk] || 0) + dt;
      } else if (this.exited && !this.starting) { this.vz += ((i.auto ? (this.kk ? 0 : .6 * this.sg * -1) : i.edge * 1.2) - this.vz) * dt; if (this.loose && !this.hop) this.vz += clamp((this.cz + (this.rest || 0) * this.mir - this.z) * .25, -1, 1) * 1.3 * dt; }        // the rope leads up to the wire, so in the air too it draws him in underneath
      this.phi += (0 - this.phi) * Math.min(1, dt * (this.starting ? 2.2 : 5)) + (this.exited ? 0 : clamp(this.vz, -1, 1) * .02 * dt);
      this.chi += (-3 * D - this.chi) * Math.min(1, dt * 5); this.phiV = this.chiV = 0;
      this.tip += (0 - this.tip) * Math.min(1, dt * (this.tail ? (this.pt < .16 ? .8 : 5.5) : 9)); if (this.exited) this.u += (0 - this.u) * Math.min(1, dt * 7);
      const xc = this.x, top = this.kick ? null : R.top(xc);
      if (top != null && (!this.exited || (this.hop && this.pt > .12 && this.vy < 0))) {     // hopping mid-rail and landing back on it counts
        const u = Math.abs(sn) > .5 && !R.box ? -this.z / nz : clamp(this.wantU(i), -.42, .42), hit = this.y - top - rocker(clamp(u, -.6, .6));
        const over = Math.abs(sn) > .5 ? Math.abs(u) < .66 || !!R.box && Math.abs(this.off()) < R.w / 2 : Math.abs(this.off()) < (R.box ? R.w / 2 + (R.tech ? .3 : 0) : .22);
        if (over && hit < 0) {
          if (R.bar && this.x < 3 && hit < -.25) R.bar = false; if (R.box) this.lock(u, R.top(xc));                                         // plastic: however he comes down on it, the board slides
          else if (hit < -.13) this.bail(this.vy > 0 ? 'Clipped the end on the way up. Pop a touch earlier.' : 'Came up short. Load for longer before you pop.');
          else if (this.vy <= 1) this.lock(u, top);
        }
      }
      if (this.y <= 0 && this.phase === 'air' && this.vy < 0) this.splash();
    } else if (this.phase === 'rail') {
      const xc = clamp(this.x + this.u * cs, 0, R.L), sl = R.slope(xc), N = Math.max(0, M * G * Math.cos(sl) - Ty);
      this.vx += (Tx - c.mu * N * Math.sign(this.vx)) / M * dt - G * Math.sin(sl) * .6 * dt;
      const uT = this.wantU(i); this.u += clamp((uT - this.u) * 9, -1.6, 1.6) * dt;
      const pool = R.box === 'poolgap' && !R.sel && this.x > 3.3 && this.x < 12.2; const way = pool && popped && this.x > 4.5 ? Math.abs(i.edge) > .3 ? Math.sign(i.edge) * (this.mir || 1) : this.poolWay ? this.poolWay() : 0 : 0; if (way) { R.sel = way; popped = 3.6; }        // steering as he jumps from the pool takes him to the rail on that side
      this.z += ((across > .25 ? -this.u * nz : 0) + this.zt() + (pool ? i.edge * 1.5 : 0) - this.z) * Math.min(1, dt * (R.box && !R.bend ? 2.6 : 16));
      const pr = across < .25 ? smooth(.12, .4, Math.abs(this.u)) * Math.sign(this.u) : smooth(.25, .48, Math.abs(this.u)) * Math.sign(this.u) * .6;
      this.tip += (-pr * 12 * D - this.tip) * Math.min(1, dt * 10);
      /* balance: two upside-down pendulums, side to side (phi) and along the rail (chi) */
      const w = G / .95, A = clamp(c.assist, 0, 1);
      this.chiEq = -c.mu * N * .9 / (M * G * .95) - .01;           // lean back just enough to cancel friction dragging your feet
      const kf = lerp(.35, 1, across), kl = lerp(1, .5, across), hold = .45 + .95 * A, dmp = 1.2 + 4.5 * A;
      this.noise += (Math.sin(this.t * 7.3 + (this.side0 || 0) * 9) * 2.2 - this.noise) * dt * 6;
      this.phiV += (w * kl * this.phi - w * hold * this.phi + this.noise * (1.2 - A) + i.edge * (R.box ? 2 : 5) + (R.box ? 1 : 2.2) * clamp(Tz / M, -.5, .5) - dmp * this.phiV) * dt;   // the cable always wants you back under the wire
      this.chiV += (w * kf * (this.chi - this.chiEq) - w * hold * (this.chi - this.chiEq) + i.lean * 5 - dmp * this.chiV + this.noise * .5 * (1.2 - A)) * dt;
      this.phi += this.phiV * dt; this.chi += this.chiV * dt;
      this.y = R.top(xc) + rocker(this.u) * .8;
      const r = this.res; r.dist = Math.max(r.dist, xc - r.start); r.locked += dt;
      if (Math.abs(this.om) < 1.2) { r.uSum = (r.uSum || 0) + this.u; r.n = (r.n || 0) + 1; if (this.u > .34) r.nT = (r.nT || 0) + dt; if (this.u < -.34) r.tT = (r.tT || 0) + dt; }
      const q = Math.round(this.th / (90 * D)) * 90; if (q !== r.path[r.path.length - 1] && Math.abs(this.th / D - q) < 18) r.path.push(q);
      if (Math.abs(this.phi) > 30 * D) this.bail(Math.sign(this.phi) === this.sg ? 'Pulled off the inside, back towards the cable. Lean away from it.' : 'Went over the far side. Shift weight back towards the cable.');
      else if (Math.abs(this.chi - this.chiEq) > 30 * D) this.bail(this.chi > this.chiEq ? 'Pulled over the front. Stay low, arm strong, and keep your shoulders over your toes.' : 'Leaned back and the board slipped out. Stay low and flat on top of it.');
      else if (this.offLip && this.offLip(popped)) { }
      else if (popped && this.offClaudia && across < .3 && this.offClaudia(popped, i)) { }
      else if (this.downBank && across < .3 && this.downBank(i)) { }
      else if (popped || this.x + this.u * cs > R.L) {
        this.phase = 'air'; this.exited = true; const room = (R.L - .9 - this.x - Math.max(0, this.u * cs)) / Math.max(3, this.vx); const big = clamp((popped - 1.5) / 3.2, 0, 1), up = popped * (R.box === 'poolgap' ? .9 : .9 + .42 * big), over = big > .55 && up / 4.45 > room + .12; this.hop = !!popped && room > .36 && !over;        // properly bent for, he goes half as high again. If that carries him past the end, he clears it
         if (this.hop) { this.hopTh = Math.round(this.thT / (90 * D)) * 90; this.hopG = {}; this.hopY0 = this.y; this.hopPk = 0; } this.vy = popped ? Math.min(up, this.hop ? 4.1 * room : 9) : this.vx * Math.tan(sl) * .55; r.held = this.thLock = Math.round(this.th / (90 * D)) * 90;
        if (r.on == null) r.on = r.held; this.vz = 0;
        r.u = lockU(r);
        if (across > .3 && !dir && Math.abs(this.thT - this.th) < .3 && c.assist > 0 && !i.auto && !this.loose) this.thT = Math.round((this.thT - Math.sign(r.on || 1) * 90 * D) / (180 * D)) * 180 * D; // assist in the single-trick practice only. In the park nobody turns the board back but the rider: land it sideways and it catches
      }
    } else if (this.phase === 'bail') {
      this.bt += dt; if (!this.doll) this.doll = new Doll(this, this.pts, this.pts0 || this.pts); const d = this.doll;
      if (!this.eaten && this.feature && this.rail.box === 'poolgap') { const h = d.x[0]; if (h[0] > 3.35 && h[0] < 12.2 && Math.abs(h[2]) < 1.95 && h[1] < 1.80 && h[1] > .6) { this.eaten = { t: 0, x: h[0], z: h[2] }; const p = this.fish ? this.fish() : 0; if (p) { this.res.fail = `You fell in with the ${['', 'piranhas', 'sharks', 'sharks and piranhas'][p]}. Ride straight across, or ollie to one of the rails.`; this.res.edge = ['', 'Piranha lunch', 'Shark bait', 'Fish food'][p]; } } }
      d.step();
      const o = d.x, q = d.o2 ? lerpV(mul(add(o[15], o[16]), .5), o[0], smooth(0, .9, d.t - d.o2)) : mul(add(o[15], o[16]), .5); this.vx = (q[0] - this.x) / dt; this.x = q[0]; this.y = q[1]; this.z = q[2]; this.vy = this.vz = 0;
      const f = d.fold; this.res.fold = Math.min(this.res.fold || 180, f); if (!this.kick && d.touch > .03 && f < 105) this.res.taco = true;
    }
    if (this.phase === 'rail') {
      const r = this.res; this.grip(!!i.grab && r.locked > .1, i.grab); this.tkW = 0; if (this.g > .7) r.grabT[this.gk] = (r.grabT[this.gk] || 0) + dt;
      /* style: weight over one bent leg, the other sent out straight. Pressing nose or tail, or grabbing, takes it all the way */
      this.pkW = Math.abs(this.u) > .2 ? Math.sign(this.u) : this.gWant ? (i.grab === 'indy' || i.grab === 'stale' || i.grab === 'noseg' ? 1 : -1) * (this.lead0 || 1) : across > .5 ? -.55 * (this.lead0 || 1) : 0; if (Math.abs(this.pk || 0) > .8) r.poke = (r.poke || 0) + dt;
    } else this.pkW = 0;
    if (this.phase !== 'air' && this.phase !== 'rail' || (this.phase === 'air' && !this.kk && !(this.hop && this.x < this.rail.L - .2))) { this.gWant = 0; this.tkW = 0; } if (this.phase !== 'air') this.airRel = false; this.tk = clamp(this.ease('tk', this.tkW || 0, 11), 0, 1); this.g = clamp(this.ease('g', this.gWant || 0, this.swapG ? 30 : 15), 0, 1); if (this.swapG && this.g > .9 && this.gWant) this.swapG = 0;
    if (this.phase !== 'bail') this.x += this.vx * dt; if (this.phase !== 'rail' && this.phase !== 'bail') { this.y += this.vy * dt; this.z += this.vz * dt; }
    this.pts0 = this.pts; if (this.doll) this.fallen(); else { this.pose(i); if (this.phase !== 'bail') this.touching(); }
    this.done = this.phase === 'bail' ? this.bt > 3.4 : (this.kick ? (this.landT && this.x > this.landX + 11) || this.x > 60 : this.x > this.rail.L + 15);
  }
  lock(u, top) {
    const r = this.res, again = r.on != null; if (again && this.hop) { const sp = Math.round(this.thT / (90 * D)) * 90 - this.hopTh; let gb = null, bt = .05; for (const k in this.hopG) if (this.hopG[k] > bt) { bt = this.hopG[k]; gb = k; } this.hopped = { spin: sp, grab: gb, grabs: Object.keys(this.hopG).filter(k => this.hopG[k] > .05), held: Object.values(this.hopG).reduce((a, b) => a + (b > .05 ? b : 0), 0), h: this.hopPk }; r.hops = (r.hops || 0) + 1; if (sp || gb) r.hopT = true; this.hop = false; } this.exited = false; this.phase = 'rail'; this.u = u; this.hit = clamp(-this.vy / 3, 0, 1); this.hitT = 0; this.y = top;
    if (!again) { r.start = this.x; r.on = Math.round(this.thT / (90 * D)) * 90; r.maxErr = Math.abs(this.th / D - r.on); }
    const vz = clamp(this.vz, -1.1, 1.1); this.phi = clamp(this.phi + vz * .05 + (Math.abs(Math.sin(this.th)) > .5 || this.rail.box ? 0 : -this.z * .5), -.35, .35); this.phiV = vz * .25;
    this.chiV = 0; this.vz = 0; this.vy = 0; r.landU = u;
  }
  solidAt(p, r) { return this.wide ? kickHit(this.rail, p, r) : railHit(this.cfg, this.rail, p, r); }
  fallen() { const c = [this.xc, CABLE_H, this.cz]; this.hFree = this.hFree || this.lastH; this.hFree = [this.hFree[0] + this.v0 * DT * 1.2, Math.max(.05, this.hFree[1] + (.5 - this.hFree[1]) * DT * 2), this.hFree[2] + (this.cz * .5 - this.hFree[2]) * DT]; this.pts = this.doll.points(this.hFree, c); }
  /* nothing passes through a feature: any part of him that meets it ends the ride */
  /* smooth plastic: however the board lands on it, it slides and straightens up */
  slideOn() { this.thT = Math.round(this.th / Math.PI) * Math.PI; this.om = 0; this.queue = 0; this.fl = this.flT = this.flV = 0; }
  /* a brush along the side only knocks him off line. It takes a real hit, square on or carving hard into it, to put him down */
  brush() {
    if (this.loose && !this.exited) return false;        // nobody steers him round it
    const g = Math.sign(this.z) || 1, into = -this.vz * g; if (Math.abs(this.z) < .16 || into > 3.4) return false;
    if (into > -1) this.brushT = this.t; this.vz = g * Math.max(1.3, this.vz * g); if (Math.abs(this.z) < .75) this.z += g * 1.4 * DT; this.hopZ = 0; return true;
  }
  touching() {
    if ((this.wall || this.cl || this.fallOut) && this.phase === 'air' || this.onS || this.sb && this.t - this.sb.t < .1) return;
    const p = this.pts, on = this.phase === 'rail' || this.phase === 'ramp', R = this.rail, chk = (v, r) => { const h = this.wide ? kickHit(R, v, r) : railHit(this.cfg, R, v, r); return h && h[0] > .045; };
    if (p[0][0] < -1.5 || p[0][0] > R.L + 1.5) return;
    if (this.kick) {                                    // the board is under him, so it is always the board that meets the kicker, never his legs or body
      if (on || !this.exited && this.x < 1.3 && Math.abs(this.z) < R.w / 2 + .45) return;        // the foot of the ramp is at the water: in line with it, he rides up, however he got there
      const z = Math.abs(this.z), tp = R.top(clamp(this.x, 0, R.L)), gap = tp - this.y, over = this.x > 0 && this.x < R.L - .1 && z < R.w / 2 + .5;
      let q = 0; for (const s of [.68, 0, -.68]) { const v = mad(p[0], p[18], s); v[1] += .05; if (chk(v, .02)) q = Math.max(q, (R.top(clamp(v[0], 0, R.L)) || 0) - v[1]); }
      const low = [[6, 8], [7, 9]].some(([a, b]) => chk(lerpV(p[a], p[b], .5), .04)); if (!q && !low) return;
if (over && (gap < .40 && this.vy <= 1.5 || z < R.w / 2 && gap < 1.4) && Math.abs(this.fl - Math.round(this.fl / (2 * Math.PI)) * 2 * Math.PI) < .85) { this.slideOn(); this.phase = 'ramp'; this.chiV = 0; this.hit = .3; this.hitT = 0; if (this.exited) { this.exited = false; this.ext = 0; } return; }   // close enough: he rides up onto it
      if (this.loose && !this.exited && this.glance && this.glance()) return; if (this.loose && !this.exited) return this.bail('You rode into the side of the kicker. Line up with the ramp, or jump clear of it.'); const g = Math.sign(this.z) || 1; this.hopZ = 0; this.vz = g * Math.max(2.2, this.vz * g); if (z < R.w / 2 + .5) this.z += g * Math.min(.05, R.w / 2 + .5 - z); return;                            // too tall to ride onto from here: he glances off the side and carries on
    }
    if (R.box) { R.mir = this.mir || 1;                                       // plastic is forgiving: he slides on if he is nearly level with it, or glances off its side
      if (on || !this.exited && this.x < 1.2 && Math.abs(this.z) < R.w / 2 + .3) return; const z = Math.abs(this.off()), over = this.x > 0 && this.x < R.L - .1 && z < R.w / 2 + (R.tech ? .35 : .1), gap = (R.top(clamp(this.x, 0, R.L)) || 0) - this.y; let hit = false; for (const s of [.68, 0, -.68]) { const v = mad(p[0], p[18], s); v[1] += .05; hit = hit || chk(v, .02); } if (!hit && ![[6, 8], [7, 9]].some(([a, b]) => chk(lerpV(p[a], p[b], .5), .04))) return;
      if (over && gap < (R.tech ? .65 : .40) && this.vy <= 1.5) return this.lock(0, R.top(this.x)); if (this.loose && !this.exited && this.glance && this.glance()) return; if (this.loose && !this.exited) return this.bail('You rode into the side of it. Line up with the ramp, or let go of Space to jump on.'); const g = Math.sign(this.off()) || 1; this.hopZ = 0; this.vz = g * Math.max(2.2, this.vz * g); if (z < R.w / 2 + .5) this.z += g * 1.6 * DT; return;
    }
    if (on && this.g > .1) return;                       // reaching down for a grab is never what knocks him off
    if (on) {
      for (const [i, r, w] of [[1, .11, 'hips'], [3, .11, 'head'], [2, .10, 'chest'], [6, .05, 'knees'], [7, .05, 'knees'], [10, .07, 'shoulder'], [11, .07, 'shoulder']]) if (chk(p[i], this.g > .3 ? r * .4 : r)) return this.bail('Your ' + w + ' hit the rail.');
      if (chk(lerpV(p[1], p[2], .5), this.g > .3 ? .05 : .12)) return this.bail('Your body hit the rail.'); return;
    }
    let hit = false; for (const [i, r] of [[1, .11], [3, .11], [2, .10], [6, .05], [7, .05], [10, .07], [11, .07]]) hit = hit || chk(p[i], r);
    if (!(this.exited && !this.hop)) for (const [a, b] of [[6, 8], [7, 9]]) for (const q of [.45, .9]) hit = hit || chk(lerpV(p[a], p[b], q), .04);
    if (this.phase === 'water') for (const s of [.68, -.68]) { const q = mad(p[0], p[18], s); q[1] += .05; hit = hit || chk(q, .02); }
    if (hit && !this.brush()) { if (this.phase === 'water') return this.bail('You rode hard into the side of the rail.'); const g = Math.sign(this.z) || 1; this.vz = g * Math.max(1.6, this.vz * g); this.z += g * 1.6 * DT; this.hopZ = 0; return; }        // in the air the board just skids off it
  }
  /* a kicker wants the board flat or on its toes. On the heel edge there is nothing to stand on: the feet shoot out up the ramp and he sits down backwards */
  slipUp() { this.y = Math.max(this.y, this.rail.top(clamp(this.x, 0, this.rail.L)) || 0); this.bail('You rode onto the kicker on your heel edge and your feet slipped out. Flatten the board, or roll onto your toes, before the ramp.'); this.slip = true; }
  splash() {
    this.wall = false; this.ral = null; this.raW = 0;
    const e = this.th / D, q = Math.round(e / 180) * 180, err = Math.abs(e - q), r = this.res;
    this.splashV = -this.vy; if (this.exited) r.blind = !!this.blind;
    if (this.kk && this.exited) {
      const fr = this.fl / (2 * Math.PI), fe = Math.abs(fr - Math.round(fr)) * 360; r.spin = q; r.flips = Math.round(fr); let b = .12; for (const k in r.grabT) if (r.grabT[k] > b) { b = r.grabT[k]; r.grab = k; } r.grabs = Object.keys(r.grabT).filter(k => r.grabT[k] > .05); if (!r.grab && r.grabs.length) r.grab = r.grabs[0]; r.airT = this.t - this.t0; r.far = this.x - r.x0;
      if (fe > (this.ral ? 55 : 80)) { this.bail(fr % 1 < .5 ? 'Threw it and stopped. Commit and keep the knees tucked.' : 'Under-rotated. Pop first, then throw.'); return; }
      this.fl = this.flT = this.flV = 0;
    }
    if (!this.kk && r.on != null) { let b = .15; for (const k in r.grabT) if (r.grabT[k] > b) { b = r.grabT[k]; r.grab = k; } r.grabs = Object.keys(r.grabT).filter(k => r.grabT[k] > .15); }
    if (this.exited) r.off = Math.round((q - this.thLock) / 90) * 90;
    const slick = this.slick; this.slick = false; if (slick && err > 45) this.thT = q * D;        // plastic is smooth: there is nothing for an edge to catch on, so he slides and brings the board round. Only the water can catch it
    else if (err > (r.flips ? 65 : 45)) { this.phi = .1; this.bail('Landed sideways and caught an edge. Finish the turn before the water.'); return; }
    r.landErr = err; if (this.exited) r.landed = true; else if (this.x < this.rail.L) r.missed = true;
    this.phase = 'water'; this.y = 0; this.hit = clamp(-this.vy / 5.5, 0, 1); this.hitT = 0; this.landT = this.exited ? .001 : 0; this.landX = this.x; this.thT = q * D; this.om = 0;
  }

  /* a tantrum turns about the rope: the chest opens to the cable, the flip goes round that line, then the board is squared up to land */
  pose() {
    this.posed = true;
    const th = this.th; if (this.fl > 0 && !this.wasFl) { const d = Math.PI / 2 - th; this.yT = Math.atan2(Math.sin(d), Math.cos(d)); } this.wasFl = this.fl > 0;
    const left = (this.flT - this.fl) / (2 * Math.PI); this.op = this.phase === 'bail' ? (this.op || 0) * .97 : clamp(this.ease('op', this.fl > 0 ? smooth(0, .20, this.fl / (2 * Math.PI)) * smooth(.03, .30, left) : 0, 34), 0, 1); if (this.op < .002) this.op = 0;
    /* shifty: the board is turned under a grab and brought back before the water. Stalefish: toes to the cable. Indy nosebone: a little the other way */
    if (this.gWant && !this.wasG) { const d = Math.PI / 2 - th; this.yG = Math.atan2(Math.sin(d), Math.cos(d)); } this.wasG = !!this.gWant;
    const spun = Math.abs(this.thT || 0) > .8 || this.flT > 0, on = this.gWant && this.air() > .42, sf = this.phase === 'bail' ? 0 : this.ease('sf', !on ? 0 : this.gk === 'stale' ? this.yG * (spun ? .3 : .93) : this.gk === 'indy' && !spun ? -.45 * (this.tkW || 0) * Math.sign(this.yG || 1) : 0, on ? 10 : 12);
    this.th = th + this.op * (this.yT || 0) + sf * (1 - this.op); this.pose1(); this.th = th;
  }
  pose1() {
    this.pk = this.phase === 'bail' ? 0 : clamp(this.ease('pk', this.pkW || 0, 9), -1, 1); this.ga = clamp(this.ease('ga', this.phase === 'air' ? this.gWant || 0 : 0, 15), 0, 1); const pk = Math.abs(this.pk);        // ga: a grab in the air, which may also tilt the board
    const c = this.cfg, dt = DT, p = this.p, bail = this.phase === 'bail', k_ = c.size || 1, hk = .6 + .4 * k_, B = this.body || (this.body = Object.fromEntries(Object.entries(BODY).map(([q, v]) => [q, q === 'stance' ? v * (k_ < 1 ? .55 + .45 * k_ : 1) : v * k_])));        // k_: how tall he is against the 5 ft 8 rider everything was drawn for
    const sn = Math.sin(this.th), cs = Math.cos(this.th), across = sn * sn;
    /* One hand on the handle, always. lead = which one: +1 left, -1 right.
       b = where the rope is seen from the FEET, + on the left. The hips turn the board; the chest turns far less. */
    this.lead = this.lead || 1; let b = 90 - this.th / D - 360 * this.handK;
    if (this.blind && this.phase !== 'air') this.blind = this.phase === 'bail' ? 0 : Math.max(0, Math.min(this.blind, 1) - dt);
    if (this.lead * b > (this.blind ? 300 : 205)) { this.handK += this.lead; b -= 360 * this.lead; this.lead *= -1; } else if (this.lead * b < -40) this.lead *= -1;
    const rel = this.kick ? -1.6 : this.lineX() - this.vx * .60; this.two = this.s3 || this.spry > .25 ? 0 : this.starting || (this.ral && this.raW > .25 && Math.abs(this.th - this.thLock) < .6) ? 1 : (water0 => water0 && (this.landT ? this.landT > .55 : this.x < rel))(this.phase === 'water') ? 1 : 0;
    if (this.blind) this.two = 0; this.gT = this.ease('gT', this.two, 13);
    const lb = this.lead * b, pts = [[-40, -12], [0, 26], [90, 80], [180, 112], [205, this.blind ? 145 : 122]]; if (this.blind) pts.push([270, 212]);
    let q = 1; while (q < pts.length - 1 && lb > pts[q][0]) q++; const [x0, y0] = pts[q - 1], [x1, y1] = pts[q], seen = (y0 + (y1 - y0) * (lb - x0) / (x1 - x0)) * (1 - .34 * this.gT);
    const back = smooth(100, 175, lb);
    const T = this.t, wat = this.phase === 'water'; this.hitT += dt;
    let h = .66 + .012 * Math.sin(T * 2.3), hinge = 26, r = .44, w = 13;
    const tw = (b - this.lead * seen) * c.shoulders + clamp(this.om * 2.6, -17, 17) + (wat ? 2 * Math.sin(T * 1.4) - 6 * this.edge : 0) + (this.dockY ? 34 * (this.lead || 1) : 0);
    if (wat) { const q = Math.max(this.dig || 0, this.spry || 0); h -= .03 * Math.abs(this.edge); h += .12 * q; if (this.spry > 0) h -= .40 * smooth(0, .5, this.spry) * (1 - clamp(Math.abs(this.phi) / 1.0, 0, 1)); hinge = lerp(20 + 5 * Math.abs(this.edge), 8, q); r = .47 + .10 * q; w = 11; }       // laid out long against the rope in a hard carve
    if (this.phase === 'rail') { h = lerp(.56, .53, across) - Math.abs(this.tip) * .2; hinge = lerp(29, lerp(42, 37, back), across); }
    if (this.phase === 'ramp') { const e = smooth(0, .30, this.ext || 0); h = lerp(.52, .95, e); hinge = lerp(27, 6, e); r = .45; w = this.ext ? 26 : 20; }
    if (this.phase === 'air') {                                    // one flowing shape: long off the lip, tucked over the top, legs reaching for the landing
      const kk = this.kk, flip = kk && this.flT > 0, tuck = kk ? smooth(.03, flip ? .24 : .42, this.pt) : smooth(0, .20, this.pt), reach = kk ? smooth(.46, .10, this.air()) : smooth(-.6, -2.8, this.vy);
      h = lerp(lerp(.92, flip ? .35 : kk ? .45 : .40, tuck), kk ? .76 : .66, reach); hinge = lerp(lerp(6, flip ? 24 : 30, tuck), 17, reach); r = lerp(.42, flip ? .26 : .38, tuck); w = kk ? 15 : 19;
    }
    const ra = bail ? (this.S.ra = [0, 0], 0) : clamp(this.ease('ra', this.phase === 'air' ? this.raW || 0 : 0, 13), 0, 1); if (ra > .002) { h = lerp(h, .93, ra); hinge = lerp(hinge, -12, ra); r = .50; w = 20; }
    if (this.hitT < 1.4 && this.phase !== 'air') { const q = this.hit * (1 - smooth(.24, wat ? 1.35 : .72, this.hitT)); h = lerp(h, .25, Math.min(1, q * 1.25)); hinge += 15 * q; w = wat ? 13 : 16; }   // sink, then float back up
    const onG = this.g - this.g * this.ga; h = lerp(h, this.gk === 'method' ? .42 : .30, this.g); if (pk) { h = lerp(h, lerp(.50, .33, onG), pk); hinge += 4 * pk; } hinge = lerp(hinge, this.gk === 'method' ? 14 : 40, this.g);
    if (bail) { h = .62; hinge = 38; w = 9; }
    this.relT = (this.relT ?? 9) + dt; const ld = this.load ? .35 + .65 * smooth(0, .6, this.load) : 0; h = lerp(h, .25, ld); hinge += ld * 14; if (this.load) w = 27; else if (this.relT < .3 && wat) w = 24;
    if (this.pushT) { h = .95; hinge = 7; w = 30; }
    this.rk = bail ? 0 : this.ease('rk', this.dockY ? this.rock || 0 : this.tail && this.pt < .10 ? 1 : 0, this.dockY ? 26 : 9);          // rk: how far his weight is out over the nose
    if (this.low) { h = .30; hinge = 33; r = .40; w = 20; }                 // slide start: low, arms long, board flat on the boards
    if (this.dockY) { const q = smooth(0, .6, this.load); h = lerp(.88, .27, q); hinge = lerp(5, 34, q); r = lerp(.36, .27, q); w = 13; }       // stands tall and loose, then sinks with the elbows in
    if (this.dockY && this.rk > .01) { h = lerp(h, .50, this.rk); hinge = lerp(hinge, 24, this.rk); w = 20; }
    h -= c.crouch; hinge += c.hinge; r = lerp(r, .27, back);
    /* when the board stops or leaves suddenly, the body keeps its own speed: that is what sinks him into a landing */
    const vb = this.phase === 'air' || this.phase === 'ramp' ? this.vy : 0, dv = vb - this.vyB; this.vyB = vb; const sh = this.S.h || (this.S.h = [.66, 0]);
    if (Math.abs(dv) > .5) sh[1] -= clamp(dv, -5, 5) * .8; if (sh[0] < .33) sh[1] += (.33 - sh[0]) * 900 * dt; if (sh[0] > .90) sh[1] -= (sh[0] - .90) * 900 * dt;
    p.h = clamp(this.ease('h', h, w), .25, .97); p.hinge = this.ease('hinge', hinge, Math.min(w, 24)); p.tw = this.ease('tw', tw, 15); p.r = this.ease('r', r, 13);
    const chiP = bail ? this.chi : this.ease('chi', this.chi, 16), phiP = bail ? this.phi : this.ease('phi', this.phi, 16), uP = this.ease('u', this.u, 15); if (bail) { this.S.chi = [this.chi, 0]; this.S.phi = [this.phi, 0]; }
    /* board */
    const sl = this.phase === 'rail' || this.phase === 'ramp' ? this.rail.slope(clamp(this.x + (this.kick ? 0 : this.u * cs), 0, this.rail.L)) : this.onS && this.phase === 'water' ? Math.atan(((this.claudiaAt(this.x + .4, this.z) || 0) - (this.claudiaAt(this.x - .4, this.z) || 0)) / .8) : 0; this.sl = this.phase === 'ramp' ? (this.S.sl = [sl, 0], sl) : this.ease('sl', sl, this.phase === 'rail' ? 42 : 12);
    const water = this.phase === 'water', dg = water ? Math.max(this.dig || 0, this.spry || 0) : 0, yo = bail ? 0 : this.ease('yo', water ? -Math.atan2(this.vz, Math.max(2, this.vx)) : this.phase === 'rail' ? this.dgY || 0 : 0, water ? 32 : 8), yaw = this.th + yo - (water ? 1.05 * (this.spry || 0) * clamp(this.edge * 1.5, -1, 1) * Math.cos(this.th) : 0);
    const Y = [0, 1, 0], X = [1, 0, 0], Z = [0, 0, 1];
    const bp = bail ? this.phi : this.ease('bp', water ? this.phi * lerp(1.1, .82, clamp(Math.abs(this.phi) / 1.2, 0, 1)) : this.phi * .45, 22), bc = bail ? this.chi : this.ease('bc', water ? -(5 + 5 * dg) * D : 0, 14);        // on the water the nose rides high, more so in a hard carve
    const lift = this.ease('lift', this.phase === 'rail' ? across * 4 * D : 0, 16);       // leading edge kept off the plastic
    const air = this.phase === 'air' ? 1 : 0;
    this.nup = this.ease('nup', air ? (this.nol ? clamp(-this.vy * 6, 0, 8) : clamp(this.vy * 5.5, this.kk ? 0 : -8, 19)) * D * (this.exited ? .6 : 1) : 0, 13);
    /* he banks about the board's own length and trims it nose to tail, whichever way it is pointing */
    const hdg = rot(X, Y, yo), sdw = rot(Z, Y, yo), tilt = v => rot(rot(v, hdg, bp), sdw, this.sl + lift - bc);
    let n = tilt(rot(X, Y, yaw)), up = tilt(Y), t = cross(n, up);
    const pitch = this.ease('tip', this.tip, 20) + this.nup * (1 - across) + (water ? .52 * Math.sqrt(this.spry || 0) * Math.cos(this.th) : 0); n = rot(n, t, pitch); up = rot(up, t, pitch); let butt = 0;
    /* the tail butter: however far he is laid over and turned, the end behind him digs in and the other comes up out of the water */
    if (water && this.spry > 0) { butt = smooth(0, .55, this.spry); const g = Math.cos(this.th) < 0 ? -1 : 1, l = Math.hypot(n[0], n[2]) || 1, ax = [-n[2] / l, 0, n[0] / l], el = Math.asin(clamp(n[1], -1, 1)), a = (g * 24 * D - el) * butt, q = rot(n, ax, a), s = Math.abs(Math.asin(clamp(q[1], -1, 1)) - el - a) < 1e-3 ? 1 : -1; n = rot(n, ax, a * s); up = rot(up, ax, a * s); t = cross(n, up); }
    const gm = this.gk === 'method' ? this.ga : 0; if (gm) { up = rot(up, n, gm * (48 + 14 * this.tk) * D); t = cross(n, up); }
    const gs = this.gk === 'stale' ? this.ga : 0, bk = this.gk === 'method' || !this.gk ? 0 : (this.gk === 'tailg' || this.gk === 'noseg' ? .6 + .4 * this.tk : this.tk) * this.ga, bs = (this.gk === 'indy' || this.gk === 'tailg' ? 1 : -1) * (this.lead0 || 1);   // bk: how far one leg is stretched, bs: which one (+ is the nose end)
    const kickF = gs * (12 + 26 * bk) * D; if (gs) { up = rot(up, n, -kickF); t = cross(n, up); }                 // stalefish: board swings out in front, toes up
    if (bk) { const a = -bs * (gs ? 38 : 28) * D * bk; n = rot(n, t, a); up = rot(up, t, a); }
    const P = [this.x, this.y + .05 * dg + .15 * butt, this.z];
    if (this.phase === 'rail' || this.dockY) { const pt = mad(P, n, this.u); P[1] += this.y - pt[1]; }
    /* a flip turns the whole rider over the tail, about the rope, which runs through the handle at the waist */
    const fa = this.fl, op = this.op, mid = p.h * k_ + .12, c0 = [P[0], P[1] + mid, P[2]], ax = norm(sub([this.xc, CABLE_H, this.cz], c0)), sw = norm(cross(Y, ax)), el0 = Math.asin(clamp(ax[1], -1, 1));   // ax = the line of the rope
    const F1 = v => fa || op ? rot(rot(v, sw, -el0 * op), ax, fa * (this.flS || 1)) : v, F = v => ra > .002 ? rot(F1(v), RALEY[0], RALEY[1] * ra) : F1(v);        // raley: the whole body swings up behind the handle, chest to the water, board above his head
    if (gm) { P[0] -= t[0] * .0; const hb = rot(Z, Y, this.th); P[0] -= hb[0] * .34 * gm; P[2] -= hb[2] * .34 * gm; P[1] += .16 * gm; }
    if (fa || op || ra > .002) { const q = add(c0, F(sub(P, c0))); P[0] = q[0]; P[1] = q[1]; P[2] = q[2]; n = F(n); up = F(up); t = F(t); }
    const YB = F(Y);
    /* balance direction the body stacks along */
    const U0 = rot(norm([Math.sin(chiP), Math.max(.05, Math.cos(chiP) * Math.cos(phiP)), Math.sin(phiP)]), Y, yo);
    const tailW = this.ease('tw2', dg * .10 * Math.cos(this.th), 9), shift = lerp(clamp(uP * .62, -.27, .27), Math.sign(this.pk) * lerp(.37, .43, onG), pk) - tailW + .22 * clamp(this.rk || 0, 0, 1),        // weight a little further back in a carve
       flat = v => norm([v[0], v[1] * .3, v[2]]), n0 = norm([n[0], 0, n[2]]), U = gs ? rot(F(U0), n0, -kickF) : F(U0);
    const tf = gm ? norm(rot(Z, Y, this.th)) : op || ra > .002 ? norm(lerpV(flat(t), t, Math.max(op, ra))) : flat(t), chest = norm(rot(tf, YB, p.tw * D)), pf = norm(rot(tf, YB, p.tw * (this.dockY ? .58 : .42) * D));
    const foot = s => add(mad(mad(P, n, s * B.stance), up, .035 + rocker(B.stance) + .10), mul(t, 0));
    const aL = foot(1), aR = foot(-1);
    let pel = add(mad(add(mad(P, n, shift), mul(gm ? U : up, .05)), U, p.h * k_ + .05), mul(tf, k_ * (-.13 + .30 * gm) * clamp((.95 - p.h) / .3, 0, 1)));
    if (bail) pel = mad(add(P, mul(up, .05)), up, p.h * k_);
    let hl, hr; for (let j = 0; j < 4; j++) {
      const left = norm(cross(U, pf)); hl = mad(pel, left, B.hip); hr = mad(pel, left, -B.hip);
      for (const [a, q] of [[hl, aL], [hr, aR]]) { const v = sub(q, a), o = len(v) - (B.thigh + B.shin) * .985; if (o > 0) pel = mad(pel, norm(v), o * .8); }
    }
    if (bk || gs) {                                              // tweak: one leg goes long, the other knee comes up, and the board is pushed away, not the body
      const p0 = pel; pel = mad(pel, tf, -.15 * gs); hl = mad(hl, tf, -.15 * gs); hr = mad(hr, tf, -.15 * gs);
      for (let j = 0; bk && j < 8; j++) { const [a, q] = bs > 0 ? [hl, aL] : [hr, aR], [a2, q2] = bs > 0 ? [hr, aR] : [hl, aL], v = sub(q, a), w = sub(q2, a2); let m = mul(norm(v), (len(v) - (B.thigh + B.shin) * .975) * bk * .6); const s2 = (gs ? .50 : .55) * k_ - len(w); m = mad(m, norm(w), -s2 * (s2 > 0 ? .5 : .22) * bk); pel = add(pel, m); hl = add(hl, m); hr = add(hr, m); }
      const d = mul(sub(p0, pel), .75); for (const a of [P, aL, aR]) for (let j = 0; j < 3; j++) a[j] += d[j]; pel = add(pel, d); hl = add(hl, d); hr = add(hr, d);
    }
    const kl = ik(hl, aL, B.thigh, B.shin, add(tf, mul(n, .38))), kr = ik(hr, aR, B.thigh, B.shin, add(tf, mul(n, -.38)));
    let hg = p.hinge * D, sp, neck, cf, left, sL, sR; const gh = this.gk === 'method' || this.gk === 'noseg' ? this.lead0 || 1 : -(this.lead0 || 1), gp = this.gk && this.g > .01 ? (() => {
      const l0 = this.lead0 || 1; let q = (this.gk === 'indy' ? 0 : this.gk === 'stale' ? -.13 + .08 * bk : this.gk === 'tailg' ? -.62 : this.gk === 'noseg' ? .62 : .16) * l0, e = (this.gk === 'indy' ? 1 : this.gk === 'tailg' || this.gk === 'noseg' ? 0 : -1) * .205, y = .03;
      if (onG > .001) {                                             // on a rail the hand holds the edge clear of the plastic, never between it and the board
        const off = q - this.uG(q), k = smooth(0, .4, onG); let q2 = q, e2 = e, y2 = .055; if (across > .3) { const side = off >= 0 ? 1 : -1, c = this.uG(q), cand = [c + .27, c - .27].filter(v => Math.abs(v) < .66).sort((A, B) => Math.abs(A - q) - Math.abs(B - q)); if (Math.abs(off) < .27 && cand.length) q2 = cand[0]; } else { e2 = e ? Math.sign(e) * .235 : .215; if (!e) q2 = (this.gk === 'noseg' ? .54 : -.54) * l0; } q = lerp(q, q2, k); e = lerp(e, e2, k); y = lerp(y, y2, k);
      }
      return add(mad(mad(P, n, q), t, e), mul(up, y));
    })(): null;
    const flatN = op || ra > .002 ? norm(lerpV(flat(n), n, Math.max(op, ra))) : flat(n);
    for (let j = 0; j < 7; j++) {
      const bw = this.bend ? add(add(mul(n, this.bend[0]), mul(up, this.bend[1])), mul(t, this.bend[2])) : [0, 0, 0];
      sp = norm(add(bw, add(add(mul(bail ? up : gs ? norm(lerpV(U, F(U0), .6 * gs)) : U, Math.cos(hg)), mul(chest, Math.sin(hg))), mul(flatN, uP * .35 * (1 - .7 * onG) + (this.lean || 0)))));
      neck = mad(pel, sp, B.spine); cf = norm(mad(chest, sp, -dot(chest, sp))); left = norm(cross(sp, cf));
      sL = add(mad(neck, left, B.shoulder), mul(sp, -.05 * k_)); sR = add(mad(neck, left, -B.shoulder), mul(sp, -.05 * k_));
      if (!gp) { this.lean = (this.lean || 0) * (1 - 9 * dt); break; } const o = len(sub(gp, gh > 0 ? sL : sR)) - (B.upper + B.fore) * .97; if (o < .005) break;
      if (onG > .02) {                                              // on a rail the whole back curls towards the hand
        const v = norm(sub(gp, gh > 0 ? sL : sR)), low = Math.min(neck[1], neck[1] + sp[1] * .17 - .10, gh > 0 ? sL[1] : sR[1]) - (this.y + .30), k = o * 1.1 * onG * clamp(low / .12, 0, 1), B0 = this.bend || [0, 0, 0]; this.bend = [B0[0] + dot(v, n) * k, clamp(B0[1] + dot(v, up) * k, -1, .1), B0[2] + dot(v, t) * k].map(q => clamp(q, -1.5, 1.5)); if (this.gk === 'indy') hg = Math.min(hg + o * .4 * onG, 1.9); continue;
      }
      hg += o * .55 * this.g * (this.gk === 'indy' ? 1 : .35); this.lean = clamp((this.lean || 0) + gh * o * (this.gk === 'tailg' || this.gk === 'noseg' ? 1 : .5) * this.g, this.gk === 'tailg' || this.gk === 'noseg' ? -1 : -.5, this.gk === 'tailg' || this.gk === 'noseg' ? 1 : .5);
    }
    if (gp) this.lean *= .96; if (this.bend) { const k = onG > .02 && this.gWant ? .994 : .90; this.bend = this.bend.map(q => q * k); if (len(this.bend) < .003) this.bend = null; }
    /* handle: low, by whichever hip faces the cable */
    const car = [this.xc, CABLE_H, this.cz], rd = norm(sub(car, pel)), rf = norm([rd[0], 0, rd[2]]);
    let H = add(mad(pel, rf, p.r * k_), [0, .07 * k_ + c.handle + rd[1] * .08, 0]);
    H = mad(H, left, this.ease('ld', this.lead, 12) * .05); if (op) H = lerpV(H, mad(c0, ax, .30), op); if (ra > .002) H = lerpV(H, mad(neck, norm(add(mul(sp, .75), mul(rd, .45))), .50 * k_), ra);      // on the axis, so the rope stays still while he goes round it
    if (wat && this.spry > .02) H = lerpV(H, mad(mad(neck, sp, .22 * k_), rd, .50 * k_), .85 * smooth(.1, .9, this.spry));        // tail slide: the front arm long, past his head
    if (bail) { if (!this.hFree) this.hFree = this.lastH; this.hFree = [this.hFree[0] + this.v0 * dt * 1.25, Math.max(.05, this.hFree[1] + (.5 - this.hFree[1]) * dt * 2), this.hFree[2]]; H = this.hFree; }
    const bar = op ? norm(rot(cross(Y, rf), ax, fa * (this.flS || 1))) : norm(cross(Y, rf)), one = bail ? 3 : gm > .3 || (this.gk === 'method' && onG > .3) || (this.gk === 'noseg' && this.g > .3) ? (this.lead0 > 0 ? 2 : 1) : this.lead > 0 ? 1 : 2; if (this.phase !== 'air') this.lead0 = this.lead;
    this.gL = clamp(this.ease('gL', this.two || one === 1 ? 1 : 0, 15), 0, 1); this.gR = clamp(this.ease('gR', this.two || one === 2 ? 1 : 0, 15), 0, 1);
    /* the loose arm floats: lifts in the air, trails the turn, settles late after a landing */
    const fUp = this.ease('fUp', (bail ? .32 : air ? .15 : wat ? -.02 : .06) - clamp(sh[1] * .06, -.16, .16), 9), fFw = this.ease('fFw', clamp(.13 - this.om * .02 * this.lead, -.08, .30), 8);
    const free = s => add(add(mad(s > 0 ? sL : sR, left, s * .46 * k_), mul(sp, k_ * (.02 + fUp))), mul(cf, fFw * k_));
    if (!bail) for (let j = 0; j < 4; j++) for (const [sh, q, g] of [[sL, .075 * this.gT, smooth(.3, 1, this.gL)], [sR, -.075 * this.gT, smooth(.3, 1, this.gR)]]) {   // keep the bar within reach of the hands on it
      const v = sub(sh, mad(H, bar, q)), o = len(v) - (B.upper + B.fore) * .985; if (o > 0) H = mad(H, norm(v), o * g);
    }
    let tl = lerpV(free(1), mad(H, bar, .075 * this.gT), this.gL), tr = lerpV(free(-1), mad(H, bar, -.075 * this.gT), this.gR);
    if (wat && this.spry > .02) { const k = smooth(.05, .5, this.spry), dn = s => { const S = s > 0 ? sL : sR, o = Math.sign(this.phi) || 1; return [S[0] - .20 * k_, -.05, S[2] + o * .14 * k_]; }; if (one === 1) tr = lerpV(tr, dn(-1), k); else tl = lerpV(tl, dn(1), k); }        // the tail slide: laid right back on a long front arm, with the other hand trailing in the water
    if (gp) { if (gh > 0) tl = lerpV(tl, gp, smooth(0, 1, this.g)); else tr = lerpV(tr, gp, smooth(0, 1, this.g)); }
    const pole = s => add(add(mul(YB, -.8), mul(left, s * .7)), mul(cf, -.35));
    /* hands and elbows glide in the body's own frame, so nothing flips over */
    const loc = v => [dot(v, left), dot(v, sp), dot(v, cf)], wld = v => add(add(mul(left, v[0]), mul(sp, v[1])), mul(cf, v[2]));
    const arm = (k, sh, tg, g, s) => { const q = add(sh, wld(this.easeV('h' + k, loc(sub(tg, sh)), 26))), hand = lerpV(q, tg, smooth(.35, 1, Math.max(g, gp && (gh > 0) === (s > 0) ? this.g : 0)));
      const d = norm(sub(hand, sh)), want = pole(s), e = norm(mad(want, d, -dot(want, d))), st = this.S['e' + k] || (this.S['e' + k] = [loc(e), 0]);
      const o = wld(st[0]), pr = mad(o, d, -dot(o, d)), e0 = len(pr) > .02 ? norm(pr) : e, a = Math.atan2(dot(cross(e0, e), d), dot(e0, e)); st[1] = clamp(st[1] + (170 * a - 26 * st[1]) * dt, -11, 11);
      const e1 = rot(e0, d, st[1] * dt); st[0] = loc(e1); return ik(sh, hand, B.upper, B.fore, e1); };
    const el = arm('L', sL, tl, this.gL, 1), er = arm('R', sR, tr, this.gR, -1);
    this.overs = { legL: kl.over, legR: kr.over, armL: this.gL > .95 ? el.over : 0, armR: this.gR > .95 ? er.over : 0 };
    /* eyes go to the end of the rail, as far as the neck allows */
    const target = this.kick ? [this.x + 9, .3, this.z] : this.x < this.rail.L - 1.5 && !bail ? [this.rail.L, this.cfg.deck, 0] : [this.x + 12, .6, this.z];
    const gz = norm(sub(target, neck)), ang = Math.atan2(dot(gz, left), dot(gz, cf)), lim = clamp(Math.abs(ang) > 2.9 ? Math.sign(b) * 1.35 : ang, -1.35, 1.35);
    this.hd = this.ease('hd', lim, 10); const hup = this.ease('hup', this.flT > 0 && !bail ? (this.flS < 0 ? -.5 : .55) : -.12, 14);
    const upH = norm(add(mul(sp, .5), mul(YB, .5))), lk = norm(add(mul(rot(fa ? cf : flat(cf), YB, this.hd), 1), mul(YB, hup))), head = add(mad(neck, upH, .17 * hk), mul(lk, .025));
    this.lastH = H;
    this.pts = [P, pel, neck, head, hl, hr, kl.mid, kr.mid, aL, aR, sL, sR, el.mid, er.mid, el.end, er.end, H, car, n, up, cf, pf, lk, bar];
  }
  /* Switch is the same body seen from the other end: left and right swap, and the nose trails. mirrorPts turns one description into the other */
  soften(P) {
    if (!this.melt || (this.meltFrom && !this.posed)) return P; if (this.meltFrom) { const a = this.meltFrom, dx = P[0][0] - a[0][0], dz = P[0][2] - a[0][2], dy = P[0][1] - a[0][1]; this.meltBy = P.map((p, i) => i && i < 16 ? [a[i][0] + dx - p[0], a[i][1] + dy - p[1], a[i][2] + dz - p[2]] : null); this.meltFrom = null; }
    this.melt = Math.max(0, this.melt - DT / .25); const k = this.melt * this.melt * (3 - 2 * this.melt); return P.map((p, i) => this.meltBy[i] ? [p[0] + this.meltBy[i][0] * k, p[1] + this.meltBy[i][1] * k, p[2] + this.meltBy[i][2] * k] : p);
  }
  /* one hand, one grab at a time: to change to another he lets go of the first, then reaches for the next */
  grip(want, g) { if (want && this.gk && g !== this.gk && this.g > .30) { this.gWant = 0; this.swapG = 1; return; } if (want) this.gk = g; this.gWant = want ? 1 : 0; }
  uG() { return this.u; }          // where the rail runs under the board, measured along it
  /* popping off flat water: spins work as they do off a kicker */
  /* beside a feature on the water: an ollie from here goes up and across onto it, unless he is steering away */
  beside() { const R = this.rail, z = Math.abs(this.z); return this.lap && this.phase === 'water' && !this.exited && !this.landT && this.x > (this.wide ? -6 : -.8) && this.x < R.L - (this.wide ? .8 : 2) && z > (this.wide ? R.w / 2 + .02 : .3) && z < (this.wide ? R.w / 2 : 0) + 2.4; }
  /* riding past close beside a kicker: his edge holds him off it unless he steers in */
  shy(dt, auto) { if (!this.lap || this.loose || this.exited || this.hopZ || this.x < (this.wide ? -2.5 : -.8) || this.x > this.rail.L + .5 || (this.phase === 'air' && !this.kick)) return; const z = Math.abs(this.z), g = Math.sign(this.z), w = this.wide ? this.rail.w / 2 : .2; if (z > w && z < w + .75 && (auto || this.edge * g > -.5)) this.vz += clamp(g * 1.6 - this.vz, -1, 1) * 14 * dt * (1 - (z - w) / .75) ; }
  hopOn(v) {
    const R = this.rail, vx = Math.max(4, this.vx); if (R.bend && this.x > 5.5) return 0; if (this.edge * Math.sign(this.z) > .35 || !(this.cfg.assist > 0)) return 0;
    if (this.wide) v = 2.8; let x = this.x + vx * .6, y = 0; for (let k = 0; k < 6; k++) { y = R.top(clamp(x, .3, R.L - .2)) ?? 9; const need = Math.sqrt(2 * 8.9 * (y + .34)); v = Math.max(v, need); x = this.x + vx * (v + Math.sqrt(Math.max(0, v * v - 2 * 8.9 * y))) / 8.9; }
    if (v > 6.4 || x > R.L - .3) return 0; this.hopZ = Math.sign(this.z); this.hopY = y; return v;
  }
  ollie() { this.olly = true; this.exited = true; this.t0 = this.t; this.thLock = 0; if (this.lap) this.resF = this.res; this.res = { side: this.side, kick: true, olly: true, spin: 0, flips: 0, grab: null, grabT: {}, peak: 0, on: null, off: null, u: 0, locked: 0, dist: 0, maxErr: 0, path: [], fail: null, x0: this.x, timing: 'good' }; }
  mirrorPts(P) { const o = P.map(v => [v[0], v[1], -v[2]]); for (const i of [4, 6, 8, 10, 12, 14]) [o[i], o[i + 1]] = [o[i + 1], o[i]]; for (const i of [18, 23]) o[i] = mul(o[i], -1); return o; }
  frame() {
    const f = new Float32Array(POINTS.length * 3 + 24), a = this.s0 || 0, sw = this.sw ? -1 : 1, b = (this.zf || 0) * sw; const V = this.soften(this.pts); (this.sw ? this.mirrorPts(V) : V).forEach((p, j) => { f.set(p, j * 3); if (j < 18) { f[j * 3] += a; f[j * 3 + 2] += b; } });   // along the whole route, not just this feature
    f.set([this.t, ['water', 'air', 'rail', 'bail', 'ramp', 'dock'].indexOf(this.phase), this.phi * sw, this.chi, this.chiEq, this.th, this.load, this.u * sw, this.T, this.vx, this.edge * sw, this.exited ? 1 : 0, a, b, this.slack || 0, this.flash || 0, ...(this.geo ? this.geo() : [0, 0, 0, 0, 0, 0, 0, 0])], POINTS.length * 3);
    return f;
  }
  knee(s) { const p = this.pts, o = s ? 1 : 0, a = norm(sub(p[4 + o], p[6 + o])), b = norm(sub(p[8 + o], p[6 + o])); return 180 - Math.acos(clamp(dot(a, b), -1, 1)) / D; }
}
const lerpV = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* A rider that does a listed trick through the same controls a player has. */
class Pilot {
  constructor(sim, tr) { this.s = sim; this.k = tr; }
  input() {
    const s = this.s, k = this.k, i = { auto: true, edge: 0, lean: 0, load: false, rotL: false, rotR: false, nose: k.u > 0, tail: k.u < 0 };
    if (k.k) {
      const L = s.rail.L; i.nose = i.tail = false; i.load = !s.exited && (k.flat ? s.x > -15 && s.x < -11 : s.x > -3 && s.x < s.pushX());
      if (s.phase === 'ramp' && k.spin && s.x > L - .8) this.turn(i, k.spin);
      if (s.phase === 'air') { if (k.spin) this.turn(i, k.spin); if (k.flip) i[k.front ? 'front' : 'flip'] = s.pt > .07; if (k.grab) { i.grab = s.pt > .15 && s.air() > .42 ? k.grab : null; i.load = k.grab === 'stale' && s.g > .7; } }
      return i;
    }
    const to = s.lineX(), xc = s.x + s.u * Math.cos(s.th), L = s.rail.L, big = Math.abs(k.off) >= 180;
    if (k.slam) { if (k.slam === 1) s.aim0 = 1; if (k.slam === 2) { if (s.phase === 'water') i.load = s.x > to - s.vx * .5 && s.x < to; if (s.phase === 'air' && !s.exited) this.turn(i, k.on); if (s.phase === 'rail' && s.res.locked > .25) { i.edge = 0; s.phiV += .24; } } return i; }
    if (s.phase === 'water' && !s.exited) { i.load = s.x > to - s.vx * .5 && s.x < to; if (Math.abs(k.on) >= 270 && s.x > to - .5) this.turn(i, k.on); }
    if (s.phase === 'air' && !s.exited) this.turn(i, k.on);
    if (s.phase === 'rail') { const pop = L - (big ? 1.0 : .75) - s.vx * .09; i.load = xc > pop - s.vx * (big ? .38 : .16) && xc < pop; if (!i.load) { this.turn(i, k.on); } if (xc > L - 1.6) i.nose = i.tail = false; if (k.u && xc <= L - 1.6) { i.nose = k.u > 0; i.tail = k.u < 0; } }
    if (s.exited && s.phase === 'air') { i.nose = i.tail = false; this.turn(i, k.on + k.off); }
    return i;
  }
  turn(i, want) { const e = want - this.s.thT / D; if (e > 5) i.rotL = true; else if (e < -5) i.rotR = true; }
}
root.Wake = { Doll, mad, thingHit, LINKS, RR, GRABS, BOXES, lockU, KICKS, ramp, Sim, Pilot, TRICKS, DEFAULTS, POINTS, nameTrick, rail, DT, D, HALF, ROCKER, CABLE_H, BODY };
})(typeof window === 'undefined' ? globalThis : window);
