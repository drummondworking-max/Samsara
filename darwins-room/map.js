/* Darwin's Room: the map. One island seen from a gull's height, five places on it, and your animal walking between them.
   Land, landmarks and roads are painted once per size; waves, smoke, beasts, clouds, flags and the walker are drawn live. */
(() => {
const { Paint, canvas, hex, mixc, clamp, hash, fbm, rng } = ART, { sin, cos, abs, round, floor, hypot, min, max, PI } = Math, TAU = PI * 2, INK = '#1a1230';
const $ = q => document.querySelector(q), ORDER = DATA.ORDER;
/* where each place stands (its feet), and the bend of the road that leads to it */
const AT = { forest: [.215, .60], city: [.49, .82], desert: [.785, .67], beach: [.77, .38], mountain: [.39, .40] }, BEND = { city: [.27, .84], desert: [.52, .665], beach: [.70, .52], mountain: [.60, .34] };
const H4 = l => l.map(hex), LAND = { meadow: H4(['#3f8a50', '#5aa852', '#7cc05c', '#a8d870']), forest: H4(['#255c40', '#337a46', '#4a964c', '#74b858']), city: H4(['#565272', '#6c6886', '#858198', '#a29eb0']), desert: H4(['#c07c4c', '#dc9c58', '#eebc74', '#fadc9c']), beach: H4(['#d0a676', '#e8c48c', '#f4daa2', '#fff0c8']), mountain: H4(['#8a9cc6', '#b2c2e0', '#dce6f6', '#ffffff']) };
const CLIFF = { meadow: '#7a5a48', forest: '#5c4840', city: '#4a4460', desert: '#9a5444', beach: '#c09468', mountain: '#66709a' }, SEA = H4(['#1f5a92', '#2a78ac', '#3c9cc0', '#74d0d0']);
const FLAG = ['#7ad06a', '#ffd25e', '#ff5a5a'];
let on = false, cv, g, W = 0, H = 0, px = 2, base, toys = [], t = 0, me = null, cb = null, O = null, G = null, cur, frames = new Map(), clouds = {}, roads = {}, lights = [], glints = [], done = null;

const grey = (c, k) => mixc(c, [210, 214, 236], k);
const toy = (p, line = 1) => { const s = p.done(.1, line, [40, 30, 60]), c = canvas(s.w, s.h); c.getContext('2d').putImageData(s.A, 0, 0); return { c, ox: s.ox, oy: s.oy }; };
const ramp = (a, b) => { const x = hex(a), y = hex(b); return [mixc(x, [24, 12, 60], .5), mixc(x, [30, 16, 80], .2), mixc(x, y, .4), y]; };

/* ---------- things that stand on the land ---------- */
const MAKE = {
  tree(r, k) { const p = new Paint(r, 40, 40), R = [ramp('#2f7a48', '#8cd068'), ramp('#3a8a44', '#a8dc64'), ramp('#2a6a58', '#6cc088')][r() * 3 | 0], s = 3.6 + r() * 1.5; return toy(p.rect(-1, -4, 2, 5, i => i ? [92, 56, 58] : [138, 92, 74]).blob(0, -5 - s, s + 1, s, R)); },
  hollow(r) { const p = new Paint(r, 80, 70), b = [[60, 38, 56], [98, 64, 66], [142, 98, 78], [192, 146, 104]], R = ramp('#358048', '#a4dc68'), D = ramp('#26644a', '#5cac58'); p.blob(-12, -27, 10, 8, D).blob(13, -28, 10, 8, D);
    p.rect(-6, -24, 13, 24, (i, j) => b[i < 3 ? 3 : i > 9 ? 1 : (i * 5 + j * 3) % 7 < 2 ? 1 : 2]).rect(-9, -3, 19, 4, (i, j) => b[i < 5 ? 3 : i > 13 ? 1 : 2]).rect(-11, -1, 23, 2, i => b[i < 6 ? 2 : 1]); p.blob(1, -12, 3, 4, [b[0], [34, 18, 44], [34, 18, 44], [34, 18, 44]]);
    p.blob(-7, -34, 10, 8, R).blob(8, -36, 11, 8, R).blob(0, -41, 9, 6, R); for (const [x, y] of [[-10, -30], [4, -31], [12, -37], [-3, -40]]) p.rect(x, y, 2, 2, [255, 208, 96]); return toy(p); },
  shroom(r) { const p = new Paint(r, 24, 24); return toy(p.rect(-1, -4, 3, 5, i => i > 1 ? [200, 170, 160] : [250, 232, 214]).blob(0, -5, 5, 3, ramp('#d04a5a', '#ff9a8a')).set(-2, -6, [255, 246, 230]).set(2, -5, [255, 246, 230])); },
  tower(r, w, h, c, lit) { const p = new Paint(r, 40, 70), R = ramp(c, '#d8d0e0'), n = []; p.rect(-w, -h, w * 2, h + 1, (i, j) => i < 1 ? R[3] : i >= w * 2 - 2 ? R[1] : R[2]).rect(-w, -h - 3, w * 2, 3, (i, j) => j > 1 ? R[0] : mixc(R[3], [255, 255, 255], .25)); for (let y = -h + 3; y < -3; y += 4) for (let x = -w + 2; x < w - 2; x += 3) { const a = r() < lit; p.rect(x, y, 2, 2, a ? [255, 224, 130] : [62, 72, 116]); if (a) n.push([x, y]); } const T = toy(p); T.win = n; return T; },
  tank(r) { const p = new Paint(r, 30, 30); return toy(p.rect(-4, -5, 1, 6, [70, 50, 70]).rect(3, -5, 1, 6, [70, 50, 70]).rect(-4, -12, 8, 7, i => i < 2 ? [226, 150, 100] : i > 5 ? [128, 66, 70] : [184, 104, 80]).blob(-.5, -13, 4.5, 2, ramp('#7a3a50', '#d87a70'))); },
  arch(r) { const p = new Paint(r, 80, 60), hole = (x, y) => hypot((x - 1) / 8, (y + 6) / 13) < 1; p.rect(-21, -30, 43, 31, (i, j) => { const x = i - 21, y = j - 30, e = 15 + j * .2 + sin(j * .9) * 1.6; if (abs(x) > e || hole(x, y)) return null; const b = (j + (x >> 3)) % 7; return x < -e + 2 || j < 2 ? [255, 206, 142] : hole(x - 2, y) || x > e - 3 ? [136, 62, 72] : b < 2 ? [184, 88, 74] : b < 4 ? [222, 130, 88] : [238, 160, 102]; }); return toy(p); },
  cactus(r) { const p = new Paint(r, 24, 30), R = ramp('#2f8a5c', '#8ed88a'), c = i => R[i < 1 ? 3 : i > 1 ? 1 : 2]; return toy(p.rect(-1, -11, 3, 12, c).rect(-4, -8, 2, 4, i => R[i ? 2 : 3]).rect(-3, -5, 3, 2, R[1]).rect(3, -9, 2, 4, i => R[i ? 1 : 2]).rect(2, -6, 2, 2, R[1]).rect(0, -13, 2, 2, [255, 120, 140])); },
  light(r) { const p = new Paint(r, 40, 60); p.blob(0, 0, 10, 4, ramp('#6a6484', '#c4bccc')); p.rect(-4, -26, 9, 27, (i, j) => { const e = j / 26 * 1.4 + 2.6; if (abs(i - 4) > e) return null; const red = (j / 6 | 0) % 2; return i < 3 ? red ? [255, 130, 120] : [255, 255, 246] : i > 5 ? red ? [156, 40, 70] : [186, 180, 206] : red ? [226, 72, 82] : [240, 234, 230]; }); return toy(p.rect(-4, -28, 9, 2, [74, 62, 96]).rect(-2, -32, 5, 4, (i, j) => i === 2 ? [255, 255, 220] : [255, 222, 120]).rect(-3, -34, 7, 2, [206, 60, 76]).rect(-1, -35, 3, 1, [255, 130, 120])); },
  palm(r) { const p = new Paint(r, 40, 40), R = ramp('#3a9a58', '#b0e874'), l = r() > .5 ? 1 : -1; for (let j = 0; j < 12; j++) p.rect(round(l * (j / 11) ** 2 * 3), -j, 2, 1, i => i ? [130, 82, 66] : j % 3 ? [204, 148, 96] : [160, 104, 76]); for (const [a, b] of [[-8, -9], [8, -9], [-7, -15], [7, -15], [-3, -7], [4, -7]]) p.leaf(l * 3, -13, l * 3 + a, b - 1, 1.3, R, 3); return toy(p.rect(l * 3, -12, 2, 2, [150, 90, 60])); },
  brolly(r) { const p = new Paint(r, 24, 20); return toy(p.rect(0, -7, 1, 8, [250, 240, 230]).blob(0, -7, 6, 3, ramp('#e85a70', '#ffd0b0')).rect(-2, -9, 2, 4, [255, 246, 230]).rect(3, -8, 2, 3, [255, 246, 230])); },
  peak(r, w, h, s) { const p = new Paint(r, 110, 80); p.rect(-w, -h, w * 2 + 1, h + 1, (i, j) => { const x = i - w, u = j / h, e = w * u ** .92 + sin(j * .7 + s) * 1.6 + hash(j >> 1, s) * 1.5; if (abs(x) > e) return null; const ridge = sin(j * .34 + s) * w * .16, snow = u < .5 + (hash(i >> 1, s + 3) - .5) * .24 - (x > ridge ? .12 : 0), L = x < ridge; return snow ? L ? [255, 255, 255] : [184, 200, 236] : L ? (i * 3 + j * 2) % 11 < 3 ? [128, 140, 186] : [150, 160, 202] : (i + j * 3) % 9 < 2 ? [74, 78, 128] : [92, 98, 150]; }); return toy(p); },
  pine(r) { const p = new Paint(r, 24, 30), R = ramp('#2a6a6c', '#6cb89c'); p.rect(0, -2, 2, 3, [92, 60, 70]); for (let k = 0; k < 3; k++) for (let j = 0; j < 5; j++) p.rect(-j + k - (k > 1), -13 + k * 4 + j, j * 2 - k * 2 + 2 + (k > 1) * 2, 1, i => j < 2 ? [246, 250, 255] : R[i < 2 ? 3 : 2]); return toy(p); },
  rock(r) { const p = new Paint(r, 20, 16); return toy(p.blob(0, -2, 3 + r() * 1.6, 2.4, ramp('#8a86a0', '#dcd8e4'))); },
};
const puff = (p, x, y, r) => p.blob(x, y, r, r * .72, [[120, 116, 176], [176, 176, 220], [226, 228, 246], [255, 255, 255]]);

/* ---------- painting the island ---------- */
const X = u => u * W, Y = v => v * H, site = b => [X(AT[b][0]), Y(AT[b][1])];
function road(b) { const [a, c] = [site(DATA.BIOMES[b].after), site(b)], m = [X(BEND[b][0]), Y(BEND[b][1])], l = [], n = 40, q = 9; for (let k = 0; k <= n; k++) { const u = k / n, v = 1 - u; l.push([v * v * a[0] + 2 * u * v * m[0] + u * u * c[0], v * v * (a[1] + q) + 2 * u * v * m[1] + u * u * (c[1] + q)]); } return l; }
const height = (x, y) => { let v = -9; for (const b of ORDER) { const [a, c] = site(b); v = max(v, 1 - hypot((x - a) / (W * .185), (y - c + 2) / (H * .135))); } v = max(v, 1.1 - hypot((x - W * .5) / (W * .36), (y - H * .58) / (H * .25))); return v + (fbm(x * .045 + 3, y * .06 + 8) - .5) * .7 + (hash(x >> 1, y >> 1) - .5) * .03; };
function kind(x, y) { let best = 'meadow', m = .175 + (fbm(x * .08, y * .1 + 40) - .5) * .13; for (const b of ORDER) { const [a, c] = site(b), d = hypot((x - a) / W, (y - c + 3) / H * .86) * (b === 'mountain' ? .92 : 1); if (d < m) { m = d; best = b; } } return best; }
function paint() {
  base = canvas(W, H); const q = base.getContext('2d'), I = q.createImageData(W, H), hz = round(H * .13), sky = H4(['#5aa8e0', '#8accec', '#c4e8ee', '#ffeccc']), F = new Float32Array(W * H), lake = (x, y) => hypot((x - W * .56) / (W * .085), (y - H * .575) / (H * .04)) + (fbm(x * .1, y * .14) - .5) * .7, put = (x, y, c) => I.data.set([c[0], c[1], c[2], 255], (y * W + x) * 4), step = (v, x, y, n) => clamp(floor(v * n + ((x + y & 1) - .5) * .5), 0, n - 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) F[y * W + x] = height(x, y);
  const f = (x, y) => F[clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)]; glints = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y < hz) { put(x, y, sky[step(y / hz, x, y, 4)]); continue; }
    const v = f(x, y); if (v > 0) { const l = lake(x, y); if (l < 1) { put(x, y, l > .82 ? mixc(SEA[3], [255, 255, 255], .5) : SEA[l > .45 ? 3 : 2]); continue; }
      const k = kind(x, y), R = LAND[k], n = fbm(x * .11 + 9, y * .16), s = (f(x + 2, y + 2) - v) * -2; let c = R[step(n * .9 + .08 + s, x, y, 4)]; if (k === 'desert' && (y + round(sin(x * .16) * 2)) % 7 === 0) c = R[1]; if (k === 'city' && (x + y * 2) % 14 < 1) c = R[0]; if (v < .05 && k !== 'mountain') c = mixc(c, [255, 240, 200], .55); put(x, y, c); continue; }
    let up = 0; for (let j = 1; j < 7 && !up; j++) if (f(x, y - j) > 0) up = j; if (up) { const c = hex(CLIFF[kind(x, y - up)]); put(x, y, up === 6 ? [255, 255, 255] : up === 1 ? mixc(c, [255, 230, 190], .3) : mixc(c, [24, 12, 60], up > 3 ? .45 : .2 + (hash(x >> 1, y) > .6) * .2)); continue; }
    const d = max(v, f(x, y - 6)), far = clamp((y - hz) / (H * .12), 0, 1), s = clamp(1 + d * 1.5, 0, 1); let c = SEA[step(s, x, y, 4)]; if (far < 1) c = mixc(hex('#a8dce4'), c, .35 + far * .65); put(x, y, c); if (hash(x, y) > .994) glints.push([x, y, hash(y, x) * 9]);
  }
  q.putImageData(I, 0, 0);
  /* roads: trodden where the way is open, a row of dots where it is not */
  for (const b of ORDER.slice(1)) { const l = roads[b] = road(b), ok = O.places[b].open; for (let i = 0; i < l.length; i++) { const [x, y] = l[i].map(round); if (ok) { q.fillStyle = '#6a4a4a'; q.fillRect(x - 2, y - 1, 4, 3); } else if (i % 4 === 0) { q.fillStyle = '#2a2048'; q.fillRect(x - 1, y - 1, 3, 3); q.fillStyle = '#fff0c8'; q.fillRect(x, y, 1, 1); } } if (ok) for (let i = 0; i < l.length * 3; i++) { const u = i / 3, a = l[u | 0], c = l[min(l.length - 1, (u | 0) + 1)], x = round(a[0] + (c[0] - a[0]) * (u % 1)), y = round(a[1] + (c[1] - a[1]) * (u % 1)); q.fillStyle = hash(x, y) > .7 ? '#fff0c0' : '#ecc88c'; q.fillRect(x - 1, y - 1, 2, 2); } }
  /* landmarks and their company */
  const r = rng(12), S = W / 190; toys = []; lights = []; const add = (T, x, y) => { toys.push({ ...T, x: round(x), y: round(y) }); for (const w of T.win || []) lights.push([round(x) + w[0], round(y) + w[1]]); }, ring = (b, m, n, a, c, lo = .55) => { const [x, y] = site(b); for (let i = 0, tries = 0; i < n && tries < 160; tries++) { const q = r() * TAU, d = lo + r() * (1 - lo), u = x + cos(q) * a * W * d, v = y + sin(q) * c * H * d; if (f(round(u), round(v)) < .1 || lake(u, v) < 1.4 || v > y + 5 && abs(u - x) < 26 || Object.values(roads).some(l => l.some(p => hypot(p[0] - u, (p[1] - v) * 1.4) < 6)) || toys.some(o => hypot(o.x - u, (o.y - v) * 1.6) < 6)) continue; add(MAKE[m](r), u, v); i++; } };
  let [x, y] = site('forest'); add(MAKE.hollow(r), x, y); ring('forest', 'tree', 13, .19, .16); ring('forest', 'shroom', 2, .13, .1);
  [x, y] = site('city'); for (const [a, b, w, h, c] of [[-19, -5, 5, 15, '#a86a6a'], [-9, -9, 5, 26, '#6a6a9c'], [1, -11, 5, 34, '#8a78a8'], [12, -8, 5, 22, '#b87c6c'], [21, -4, 4, 13, '#7a7aa4'], [-13, 0, 5, 11, '#c08a70'], [6, 0, 6, 13, '#94688c']]) add(MAKE.tower(r, w, h, c, .55), x + a * S, y + b); add(MAKE.tank(r), x + 12 * S, y - 33);
  toys.at(-1).z = y - 7; [x, y] = site('desert'); add(MAKE.arch(r), x, y); ring('desert', 'cactus', 6, .17, .14); ring('desert', 'rock', 3, .16, .13);
  [x, y] = site('beach'); add(MAKE.light(r), x + 8 * S, y - 3); ring('beach', 'palm', 6, .17, .12, .4); ring('beach', 'brolly', 2, .13, .09);
  [x, y] = site('mountain'); add(MAKE.peak(r, 17, 30, 5), x - 17 * S, y - 7); add(MAKE.peak(r, 16, 27, 9), x + 18 * S, y - 6); add(MAKE.peak(r, 23, 45, 2), x, y - 1); ring('mountain', 'pine', 7, .19, .13);
  for (let i = 0, k = 0; i < 9 && k < 200; k++) { const u = r() * W, v = r() * H; if (f(round(u), round(v)) < .12 || kind(u, v) !== 'meadow' || lake(u, v) < 1.5 || toys.some(o => hypot(o.x - u, o.y - v) < 9) || Object.values(roads).some(l => l.some(p => hypot(p[0] - u, p[1] - v) < 7))) continue; add(MAKE[r() > .35 ? 'tree' : 'rock'](r), u, v); i++; }
  toys.sort((a, b) => (a.z || a.y) - (b.z || b.y)); for (const o of toys) { q.fillStyle = '#1a123044'; q.fillRect(round(o.x - o.ox * .6), o.y - 1, round(o.c.width * .75), 2); q.drawImage(o.c, round(o.x - o.ox), round(o.y - o.oy)); }
  clouds = {}; for (const b of ORDER) if (O.places[b].cloud) { const p = [], s = rng(b.length * 7); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, m = i % 2 ? 1 : .5, P = new Paint(s, 50, 44); puff(P, 0, -10, 9 + s() * 4); p.push({ ...toy(P, .8), x: cos(a) * 21 * m * S, y: sin(a) * 8 * m - 7, q: s() * 9, a }); } p.sort((m, n) => m.y - n.y); clouds[b] = { p, k: 1 }; }
}

/* ---------- live ---------- */
const dot = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(round(x), round(y), w, h); };
function walker() {
  const w = me, go = w.go, f = go ? floor(w.p * 8) % 8 : floor(t * 3) % 6, key = (go ? 'w' : 'i') + f + '.' + w.dir; let s = frames.get(key); if (!s) { const [d, fl] = ART.heading(w.dir), q = ART.creature(G, { a: go ? 'walk' : 'idle', p: go ? f / 8 : f / 6 }, 1, { dir: d }); frames.set(key, s = { c: q.lit(), q, fl }); }
  const x = round(w.x), y = round(w.y), W2 = s.c.width, H2 = s.c.height, ox = round(s.fl ? W2 - s.q.ox : s.q.ox), oy = round(s.q.oy + (s.q.ground || 0)); dot('#1a123066', x - 11, y - 1, 22, 3); dot('#1a123066', x - 8, y - 2, 16, 5);
  if (!go) { const k = floor(t * 2) % 2; for (const m of [-1, 1]) { dot('#ffd25e', x + m * (14 + k) - 1, y - 1, 2, 1); dot('#ffd25e', x + m * (11 + k) - 1, y + 3, 3, 1); } }
  g.save(); if (s.fl) { g.translate(x - ox + W2, y - oy); g.scale(-1, 1); g.drawImage(s.c, 0, 0); } else g.drawImage(s.c, x - ox, y - oy); g.restore();
}
function draw() {
  if (!base) return; g.globalCompositeOperation = 'source-over'; g.drawImage(base, 0, 0); const calm = O.calm, T = calm ? 0 : t, day = calm ? 0 : clamp((sin(t / 70 * TAU - 1.1) - .35) * 2.2, 0, 1), hz = round(H * .13), S = W / 190;
  for (const [i, c] of [[0, '#ffffff'], [1, '#eef4fa'], [2, '#ffffff']]) { const x = (i * 83 + T * (1.4 + i * .5)) % (W + 60) - 30, y = 4 + i * 5; dot(c, x, y, 26, 3); dot(c, x + 5, y - 2, 12, 2); dot(c, x - 5, y + 2, 20, 2); }
  for (const [x, y, q] of glints) { const u = (T * .5 + q) % 3; if (u < 1) dot(u < .3 || u > .7 ? '#8adce0' : '#e8ffff', x - 1, y, u < .3 || u > .7 ? 2 : 4); }
  { const u = (T * .02 + .1) % 1.2 - .1, x = u * W, y = H * .955 + sin(T) * .6; dot(INK, x - 7, y - 1, 14, 4); dot('#d8785a', x - 6, y - 1, 12, 2); dot(INK, x - 1, y - 11, 6, 10); dot('#fff4dc', x, y - 10, 4, 8); dot('#ff8a7a', x, y - 5, 4, 1); dot('#ffffff', x - 9, y + 3, 18); }
  { const u = T % 13; if (u < 5) { const x = W * .1, y = H * .27 + (u < .6 ? 2 : 0), n = min(6, u * 3 | 0); dot('#2a3a78', x - 6, y - 2, 13, 3); dot('#5a78c0', x - 5, y - 3, 9, 1); dot('#5a78c0', x + 6, y - 4, 3, 2); if (u > 1 && u < 3.4) { dot('#ffffff', x - 3, y - 4 - n, 1, n); dot('#ffffff', x - 5, y - 4 - n, 2); dot('#ffffff', x - 2, y - 4 - n, 2); } dot('#c8f4f0', x - 8, y + 1, 18); } }
  const [cx, cy] = site('city'), [dx, dy] = site('desert'), [bx, by] = site('beach'), [mx, my] = site('mountain'), open = b => !clouds[b];
  if (open('city')) for (let i = 0; i < 5; i++) { const u = (T * .16 + i / 5) % 1, x = cx - 9 * S + u * 9 + sin(u * 6 + i) * 1.5, y = cy - 38 - u * 22, r = 1 + u * 4 | 0; g.globalAlpha = (1 - u) * .75; dot('#efe6f4', x - r, y - r, r * 2, r * 2); dot('#efe6f4', x - r - 1, y - r + 1, r * 2 + 2, max(1, r * 2 - 2)); g.globalAlpha = 1; }
  if (open('desert')) for (let i = 0; i < 4; i++) { const h = (T * .03) % 2, s = h < 1 ? 1 : -1, x = dx + (h < 1 ? h - .5 : 1.5 - h) * W * .17 + (i - 1.5) * 8 * s, y = dy + 10 + sin(i * 2) * 1.6, k = floor(T * 5 + i) % 2; dot(INK, x - 1, y - 5, 7, 5); dot('#a85a4a', x, y - 4, 5, 3); dot(INK, s > 0 ? x + 5 : x - 3, y - 7, 3, 4); dot('#c87a5a', s > 0 ? x + 5 : x - 2, y - 6, 2, 2); dot(INK, x + k, y, 1, 2); dot(INK, x + 4 - k, y, 1, 2); }
  if (open('mountain')) for (let i = 0; i < 16; i++) { const u = (T * (.1 + (i % 3) * .03) + hash(i, 4)) % 1, x = mx + (hash(i, 9) - .5) * W * .34 + sin(T + i) * 3, y = my - 44 + u * 54; dot('#ffffff', x, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2); }
  if (open('beach')) for (let i = 0; i < 3; i++) { const q = T * .5 + i * 2.1, x = bx + 8 * S + cos(q) * (14 + i * 4), y = by - 30 + sin(q) * 5 - i * 3, k = floor(T * 5 + i) % 2; dot('#ffffff', x - 2, y - k, 2); dot('#ffffff', x + 1, y - k, 2); dot('#c8d0e8', x, y, 1); }
  for (const b of ORDER) { const F = O.places[b].flags, [x, y] = site(b); const all = F.every(m => m === 7); F.forEach((m, i) => { if (!m || all && i !== 1) return; /* a land with nothing left to win flies one gold banner */ const X0 = x + [-31, -25, 27][i] * S, Y0 = y + [7, 11, 8][i], w = i > 1 ? 1 : 1; dot(INK, X0 - 1, Y0 - 17, 3, 18); dot('#f4e4c8', X0, Y0 - 16, 1, 16); for (let j = 0; j < 10; j++) { const v = round(sin(T * 4 - j * .7 + i) * (j / 9) * 1.4); dot(INK, X0 + w + j, Y0 - 17 + v, 1, 8); dot(j > 6 ? mix2(FLAG[i]) : FLAG[i], X0 + w + j, Y0 - 16 + v, 1, 6); } if (all) { dot(INK, X0 - 2, Y0 - 21, 5, 5); dot('#fff0a0', X0 - 1, Y0 - 20, 3, 3); } if (m === 7) { dot('#fff8e8', X0 + 4, Y0 - 14, 3, 1); dot('#fff8e8', X0 + 5, Y0 - 15, 1, 3); } }); }
  for (const b of ORDER) (O.places[b].bills || []).forEach((k, i) => { const [x, y] = site(b), up = k === 1 && !O.calm ? round(abs(sin(T * 1.6 + x)) * 2) : 0; g.drawImage(bills[k - 1] ||= poster(k === 2), round(x + (b === 'beach' ? -26 : 12) * S + i * 12), round(y - 9 - up)); });
  if (day) { g.globalCompositeOperation = 'multiply'; const c = mixc([255, 255, 255], [96, 92, 186], day * .85); g.fillStyle = `rgb(${c.map(round)})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = day; if (open('city')) for (const [x, y] of lights) dot('#ffe08a', x, y, 2, 2); if (open('beach')) { const q = T * .8, X0 = bx + 8 * S, Y0 = by - 33; g.globalAlpha = day * .3; g.fillStyle = '#fff2b0'; const a = cos(q); g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X0 + a * 80, Y0 - 9 + sin(q) * 12); g.lineTo(X0 + a * 80, Y0 + 9 + sin(q) * 12); g.fill(); g.globalAlpha = day; dot('#ffffff', X0 - 2, Y0, 5, 3); } if (open('forest')) for (let i = 0; i < 7; i++) { const [x, y] = site('forest'); if ((T + i * 1.3) % 3 < 1.6) dot('#d8ff8a', x + sin(T * .4 + i * 2) * 24, y - 6 + cos(T * .5 + i) * 13); } g.globalAlpha = 1; }
  walker();
  for (const b in clouds) { const c = clouds[b], [x, y] = site(b); if (c.k < 1) g.globalAlpha = c.k; for (const p of c.p) { const o = (1 - c.k) * 34; g.drawImage(p.c, round(x + p.x + cos(p.a) * o + sin(T * .35 + p.q) * 1.6 - p.ox), round(y + p.y + sin(p.a) * o * .5 - p.oy + 10)); } g.globalAlpha = 1; }
}
/* a wanted poster on a nail, eleven by thirteen; stamped and faded once it is paid */
const BILL = ['....###....', '...#nnn#...', '.####n####.', '#ppppnpppp#', '#prrrrrrrp#', '#ppppppppp#', '#ppiiiiipp#', '#pppiiippp#', '#ppiiiiipp#', '#ppppppppp#', '#prrprrprp#', '#ppppppppp#', '.#########.'];
function poster(paid) { const c = ART.canvas(11, 13), q = c.getContext('2d'), C = { '#': '#1a1230', n: '#ff5a4a', p: paid ? '#a8a098' : '#f8e8c0', r: paid ? '#8a8480' : '#c04a3a', i: paid ? '#7c7678' : '#6a4a3a' }; BILL.forEach((l, y) => [...l].forEach((k, x) => { if (C[k]) { q.fillStyle = C[k]; q.fillRect(x, y, 1, 1); } })); if (paid) for (let i = 0; i < 9; i++) { const [x, y] = i < 3 ? [2 + i, 7 + i] : [2 + i, 11 - i]; q.fillStyle = '#1a1230'; q.fillRect(x, y - 1, 1, 4); } if (paid) for (let i = 0; i < 8; i++) { const [x, y] = i < 3 ? [2 + i, 7 + i] : [2 + i, 11 - i]; q.fillStyle = '#8af070'; q.fillRect(x, y, 1, 2); } return c; }
const mix2 = c => ART.toHex(mixc(hex(c), [30, 14, 80], .3));

/* ---------- the way there ---------- */
const line = b => { const l = [b]; while (DATA.BIOMES[l[0]].after) l.unshift(DATA.BIOMES[l[0]].after); return l; };
/* back along the roads to where the two ways part, then on */
function way(a, b) { const p = line(a), q = line(b), l = []; let k = 0; while (p[k] && p[k] === q[k]) k++; for (let i = p.length - 1; i >= k; i--) l.push(...roads[p[i]].slice().reverse()); for (let i = k; i < q.length; i++) l.push(...roads[q[i]]); return l; }
const foot = b => { const [x, y] = site(b); return [x, y + 9]; };
function walk(b, then) {
  if (!on) return; done = then; const from = cur; cur = b; if (O.calm || from === b) { [me.x, me.y] = foot(b); me.go = null; me.dir = 1; draw(); done = null; then && then(); return; }
  let l = me.go ? [[me.x, me.y], ...way(me.near, b)] : way(from, b), n = 0; const L = l.map((p, i) => n += i ? hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0); me.go = { l, L, d: 0, n, v: max(90, n / 1.5) };
}
function tick(dt) {
  if (!on) return; t += dt; for (const b in clouds) if (!O.places[b].cloudy) { const c = clouds[b]; c.wait = (c.wait ?? .7) - dt; if (c.wait < 0 && (c.k -= dt * .8) <= 0) delete clouds[b]; }
  const w = me, q = w.go; if (q) { q.d += q.v * dt; w.p += dt * 2.6; let i = q.L.findIndex(v => v >= q.d); if (i < 0) { [w.x, w.y] = q.l.at(-1); w.go = null; w.dir = 1; w.near = cur; const f = done; done = null; f && f(); } else { i = max(1, i); const a = q.l[i - 1], c = q.l[i], u = clamp((q.d - q.L[i - 1]) / (q.L[i] - q.L[i - 1] || 1), 0, 1), dx = c[0] - a[0], dy = c[1] - a[1]; w.x = a[0] + dx * u; w.y = a[1] + dy * u; if (abs(dx) + abs(dy) > .3) { const dir = abs(dy) < abs(dx) * .5 ? dx > 0 ? 0 : 4 : dy > 0 ? dx > 0 ? 1 : 3 : dx > 0 ? 7 : 5; if (dir !== w.dir && (w.turn = (w.turn || 0) + dt) > .09) { w.dir = dir; w.turn = 0; } } let m = 1e9; for (const b of ORDER) { const e = hypot(foot(b)[0] - w.x, foot(b)[1] - w.y); if (e < m && O.places[b].open) { m = e; w.near = b; } } } }
  draw();
}
function size() {
  if (!on) return; const r = $('#stage').getBoundingClientRect(), dpr = min(4, devicePixelRatio || 1), k = max(1, floor(min(r.width * dpr / 176, r.height * dpr / 146))); px = k / dpr; const w = Math.ceil(r.width / px), h = Math.ceil(r.height / px); if (!w || !h) return; if (w !== W || h !== H || !base) { W = cv.width = w; H = cv.height = h; g.imageSmoothingEnabled = false; paint(); me.go = null; [me.x, me.y] = foot(cur); const f = done; done = null; f && f(); }
  cv.style.width = W * px + 'px'; cv.style.height = H * px + 'px'; for (const e of document.querySelectorAll('.pl')) { const [x, y] = site(e.dataset.b); e.style.left = x * px + 'px'; e.style.top = (y + 16) * px + 'px'; } draw();
}
/* o: { G genome, places: { biome: { name, open, cloud (still or until a moment ago), cloudy (still), flags: [medal bits] } }, at, calm, pick(b) } */
function open(o) {
  O = o; G = o.G; cur = o.at; on = true; base = null; frames.clear(); t = 0; cv = $('#map'); g = cv.getContext('2d'); cv.hidden = false; me = { x: 0, y: 0, dir: 1, p: 0, near: cur }; done = null; const L = $('#places'); L.hidden = false;
  L.innerHTML = ORDER.map(b => `<button class="pl ${o.places[b].cloudy ? 'shut' : ''}" data-b="${b}"><span>${o.places[b].name}</span></button>`).join(''); L.querySelectorAll('button').forEach(e => e.onclick = () => o.pick(e.dataset.b));
  L.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i = ORDER.indexOf(e.target.dataset?.b); if (!d || i < 0) return; e.preventDefault(); L.children[(i + d + 5) % 5].focus(); }; size();
}
const mark = b => document.querySelectorAll('.pl').forEach(e => { e.classList.toggle('on', e.dataset.b === b); e.setAttribute('aria-pressed', e.dataset.b === b); });
function close() { if (!on) return; on = false; base = null; $('#map').hidden = true; $('#places').hidden = true; $('#places').innerHTML = ''; frames.clear(); }
const bills = [];
globalThis.MAP = { poster, open, close, tick, walk, size, mark, get on() { return on; }, get at() { return cur; }, get walking() { return !!me?.go; } };
})();
