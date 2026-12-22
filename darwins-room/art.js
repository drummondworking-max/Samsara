/* Darwin's Room: sprite forge. Everything living is built from capsules with height, so each pixel has a
   real normal and real occlusion; the scene shader (or lit()) does the lighting afterwards. */
(() => {
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = c => '#' + c.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const C = h => typeof h === 'string' ? hex(h) : h;
const hash = (x, y = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); }
const fbm = (x, y) => vnoise(x, y) * .55 + vnoise(x * 2.1, y * 2.1) * .3 + vnoise(x * 4.3, y * 4.3) * .15;
const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, seed | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }

/* ---------- forge ---------- */
const POOL = { n: 0 };
class Forge {
  constructor() { this.p = []; this.q = []; }
  /* capsule from (x1,y1,r1) to (x2,y2,r2), depth z, colour c; o: {g: blend group, m: material, flat, glow, tip} */
  cap(x1, y1, r1, x2, y2, r2, z, c, o = {}) { this.p.push({ x1, y1, r1, x2, y2, r2, z1: z, z2: z, c: C(c), g: 0, m: '', ...o }); return this; }
  /* the same capsule placed in space: a and b are [x forward, y down, z sideways, radius] */
  rod(a, b, c, o = {}) { this.p.push({ x1: a[0], y1: a[1], z1: a[2], r1: a[3], x2: b[0], y2: b[1], z2: b[2], r2: b[3], c: C(c), g: 0, m: '', ...o }); return this; }
  ball(a, c, o) { return this.rod(a, a, c, o); }
  path(pts, c, o) { for (let i = 1; i < pts.length; i++) this.rod(pts[i - 1], pts[i], c, o); return this; }
  /* pixel marks, drawn after the shapes so faces stay crisp: a 1px line, or a small picture facing along n */
  line(a, b, c, o) { this.q.push({ x1: a[0], y1: a[1], z1: a[2], x2: b[0], y2: b[1], z2: b[2], c: C(c), ...o }); return this; }
  mark(a, n, map, o) { this.q.push({ x1: a[0], y1: a[1], z1: a[2], x2: a[0] + n[0], y2: a[1] + n[1], z2: a[2] + n[2], map, ...o }); return this; }
  /* a named point that rides along with the model, for the workbench handles */
  pin(name, a) { this.q.push({ x1: a[0], y1: a[1], z1: a[2] || 0, x2: a[0], y2: a[1], z2: a[2] || 0, name }); return this; }
  /* swing everything added since (i, j) about an upright axis at x */
  spin(i, j, q, X) { const c = cos(q), s = sin(q); for (const p of [...this.p.slice(i), ...this.q.slice(j)]) for (const k of [1, 2]) { const x = p['x' + k] - X, z = p['z' + k]; p['x' + k] = X + x * c - z * s; p['z' + k] = x * s + z * c; } return this; }
  /* turn the whole model: yaw 0 faces right, 90° faces the viewer; the camera looks down by tilt; rise is how far depth lifts things on screen */
  turn(yaw, tilt, rise = 1) { const c = cos(yaw), s = sin(yaw), ct = cos(tilt), st = sin(tilt), sr = st * rise; this.R = [c, s, ct, st, sr, ct * ct + st * sr];
    for (const p of [...this.p, ...this.q]) for (const k of [1, 2]) { const x = p['x' + k], y = p['y' + k], z = p['z' + k], Z = x * s + z * c; p['x' + k] = x * c - z * s; p['y' + k] = y * ct + Z * sr; p['z' + k] = Z * ct - y * st; } return this; }
  dot(x, y, r, z, c, o) { return this.cap(x, y, r, x, y, r, z, c, o); }
  curve(pts, z, c, o) { for (let i = 1; i < pts.length; i++) this.cap(...pts[i - 1], ...pts[i], z, c, o); return this; }
  /* scale the shapes and fill the height field: H height, id which shape, T how far along it. Buffers are shared between calls */
  raster(scale, pad) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of this.p) { p.x1 *= scale; p.y1 *= scale; p.x2 *= scale; p.y2 *= scale; p.r1 *= scale; p.r2 *= scale; p.z1 *= scale; p.z2 *= scale;
      x0 = Math.min(x0, p.x1 - p.r1, p.x2 - p.r2); x1 = Math.max(x1, p.x1 + p.r1, p.x2 + p.r2); y0 = Math.min(y0, p.y1 - p.r1, p.y2 - p.r2); y1 = Math.max(y1, p.y1 + p.r1, p.y2 + p.r2); }
    for (const p of this.q) if (!p.name) { for (const k of ['x1', 'y1', 'z1', 'x2', 'y2', 'z2']) p[k] *= scale; x0 = Math.min(x0, p.x1, p.x2); x1 = Math.max(x1, p.x1, p.x2); y0 = Math.min(y0, p.y1, p.y2); y1 = Math.max(y1, p.y1, p.y2); }
    const ox = Math.ceil(-x0) + pad, oy = Math.ceil(-y0) + pad, w = Math.ceil(x1) + ox + pad, h = Math.ceil(y1) + oy + pad, n = w * h;
    if (POOL.n < n) Object.assign(POOL, { n: n * 1.5 | 0, H: new Float32Array(n * 1.5 | 0), id: new Int16Array(n * 1.5 | 0), T: new Float32Array(n * 1.5 | 0) });
    const { H, id, T } = POOL, k = 2.2 * scale; H.fill(-1e4, 0, n); id.fill(-1, 0, n);
    for (let pi = 0; pi < this.p.length; pi++) { const p = this.p[pi], { x1, y1, z1, r1 } = p;
      const dx = p.x2 - x1, dy = p.y2 - y1, dz = p.z2 - z1, dr = p.r2 - r1, dd = dx * dx + dy * dy || 1e-6, rm = Math.max(r1, p.r2, .55), flat = p.flat || 1, g = p.g;
      const ax = Math.max(0, Math.floor(Math.min(x1, p.x2) - rm + ox)), bx = Math.min(w - 1, Math.ceil(Math.max(x1, p.x2) + rm + ox));
      const ay = Math.max(0, Math.floor(Math.min(y1, p.y2) - rm + oy)), by = Math.min(h - 1, Math.ceil(Math.max(y1, p.y2) + rm + oy));
      for (let y = ay; y <= by; y++) { const py = y - oy + .5 - y1; for (let x = ax, i = y * w + ax; x <= bx; x++, i++) {
        const px = x - ox + .5 - x1; let t = (px * dx + py * dy) / dd; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const qx = px - dx * t, qy = py - dy * t, r = Math.max(.55, r1 + dr * t), d2 = r * r - qx * qx - qy * qy;
        if (d2 <= 0) continue;
        const z = z1 + dz * t + Math.sqrt(d2) * flat, o = H[i];
        if (g && id[i] >= 0 && this.p[id[i]].g === g) { let m = .5 + .5 * (z - o) / k; m = m < 0 ? 0 : m > 1 ? 1 : m; if (z > o) { id[i] = pi; T[i] = t; } H[i] = o + (z - o) * m + k * m * (1 - m) * .5; }
        else if (z > o) { H[i] = z; id[i] = pi; T[i] = t; }
      } }
    }
    return { w, h, ox, oy, n, H, id, T };
  }
  bake({ skin, scale = 1, outline = .3, pad = 3, depth = .1, ground = null, ao = 1, edge = null } = {}) {
    const { w, h, ox, oy, n, H, id, T } = this.raster(scale, pad), col = new Float32Array(n * 3);
    /* surface: colour and relief */
    for (let i = 0; i < n; i++) if (id[i] >= 0) { const p = this.p[id[i]], x = (i % w - ox) / scale, y = (Math.floor(i / w) - oy) / scale; let c = p.c;
      if (p.m === 'skin' && skin) { let mx = x, my = y, mz = 0; if (this.R) { const [cy, sy, ct, st, sr, dt] = this.R, D = H[i] / scale, Z = (y * st + D * ct) / dt; my = (y * ct - D * sr) / dt; mx = x * cy + Z * sy; mz = -x * sy + Z * cy; } c = skin(mx, my, mz, p); }
      else if (p.m === 'leaf') { const v = hash(Math.floor(i % w / 2 + (Math.floor(i / w) >> 1) % 2 * .5), Math.floor(i / w) >> 1); c = mixc(c, v > .5 ? [255, 255, 190] : [10, 30, 60], Math.abs(v - .5) * .26); H[i] += (v - .5) * 1.1; }
      else if (p.m === 'bark') { const v = vnoise(x * 1.1 + 7, y * .22); c = mixc(c, [20, 12, 28], v * .45); H[i] += (v - .5) * 2; }
      else if (p.m === 'rock') { const v = fbm(x * .3, y * .3); c = mixc(c, [30, 26, 52], v * .4); H[i] += v * 4; }
      else if (p.tip) c = mixc(c, C(p.tip), T[i] * T[i]);
      col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; }
    const A = new ImageData(w, h), N = new ImageData(w, h), G = new ImageData(w, h); let glow = false;
    const at = (x, y, f) => x < 0 || y < 0 || x >= w || y >= h || id[y * w + x] < 0 ? f : H[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = i * 4;
      if (id[i] < 0) { // outline: darkest neighbour colour
        let q = -1; if (outline) { if (x && id[i - 1] >= 0) q = i - 1; else if (x < w - 1 && id[i + 1] >= 0) q = i + 1; else if (y && id[i - w] >= 0) q = i - w; else if (y < h - 1 && id[i + w] >= 0) q = i + w; }
        if (q >= 0) { const c = mixc([col[q * 3], col[q * 3 + 1], col[q * 3 + 2]], [14, 8, 34], 1 - outline); A.data.set(edge ? [...edge, 255] : [c[0] * .8, c[1] * .75, c[2] * .9, 255], j); N.data.set(edge ? [84, 54, depth * 255, 255] : [128, 128, depth * 255, 255], j); G.data[j + 3] = 255; }
        continue; }
      const e = 2.2, hh = H[i], l = at(x - 1, y, hh - e), r = at(x + 1, y, hh - e), u = at(x, y - 1, hh - e), d = at(x, y + 1, hh - e);
      let nx = clamp((l - r) * .5, -2, 2), ny = clamp((u - d) * .5, -2, 2); const m = 1 / hyp(nx, ny, 1.15); nx *= m; ny *= m; if (this.p[id[i]].eye) { nx = -.3; ny = -.4; }
      let occ = 0; const R = Math.max(2, Math.round(2 * scale)); // neighbours standing taller than me block the sky
      for (const [a, b] of [[R, 0], [-R, 0], [0, -R], [1, -1], [-1, -1], [0, R]]) occ += clamp((at(x + a, y + b, -1e4) - hh) / (3 * scale) - .15, 0, 1);
      let f = 1 - clamp(occ * .15 * ao, 0, .55); if (this.p[id[i]].eye) f = 1; else if (depth < .17) f = f > .84 ? 1 : f > .66 ? .8 : .62; const p = this.p[id[i]];
      if (ground !== null && depth >= .17) f *= 1 - .25 * clamp(1 - (ground * scale - (y - oy)) / (9 * scale), 0, 1);
      if (p.glow) { glow = true; G.data.set([col[i * 3] * p.glow, col[i * 3 + 1] * p.glow, col[i * 3 + 2] * p.glow, 255], j); f = 1; } else G.data[j + 3] = 255;
      A.data.set([mix(18, col[i * 3], f), mix(10, col[i * 3 + 1], f), mix(44, col[i * 3 + 2], f), 255], j);
      N.data.set([128 + nx * 127, 128 + ny * 127, depth * 255, 255], j);
    }
    return new Sprite(w, h, ox, oy, A, N, glow ? G : null);
  }
}
/* Redraw a forged sprite under NES rules: big pixels, one flat shade block, a black outline and a
   hard colour limit. K×K fine pixels vote on each big one, so shapes stay solid instead of speckled. */
const K = 3, UP = 2;
const pack = c => c[0] << 16 | c[1] << 8 | c[2], pack8 = c => pack([c[0] & 248, c[1] & 248, c[2] & 248]), VK = new Int32Array(K * K), VN = new Float32Array(K * K);
function cel(f, { skin, scale = 1, depth = .08, colors = 5, edge = null, pal: fixed }) {
  const fs = scale * K / UP, R = Math.max(2, Math.round(2 * fs)), hi = f.raster(fs, Math.max(K * 2, R + 1)), { w, h, ox, oy, H: Z, id, T } = hi, ps = f.p;
  const W = Math.ceil(w / K) + 2, H = Math.ceil(h / K) + 2, offx = K - ox % K, offy = K - oy % K, key = new Int32Array(W * H).fill(-1), glow = new Uint8Array(W * H), eye = new Uint8Array(W * H);
  /* only the body itself is patterned; every other shape has one colour and one shade, worked out once */
  for (const p of ps) { const live = p.m === 'skin' && skin, c = live && p.k !== 'body' ? skin(0, 0, 0, p) : p.c; p.a = live && p.k === 'body' ? -1 : pack8(c); p.b = pack8(shade(c)); const tip = p.tip && !live && p.m !== 'bark' && p.m !== 'rock' ? C(p.tip) : null; p.t = tip ? p.m === 'leaf' ? .7 : .62 : 2; if (tip) { p.ta = pack8(tip); p.tb = pack8(shade(tip)); } p.lum = p.eye || p.glow ? 1 : 0; }
  const [cy, sy, ct, st, sr, dt] = f.R || [1, 0, 1, 0, 0, 1], e = 2.2, lift = 3 * fs;
  const tone = i => { const p = ps[id[i]], hh = Z[i]; let dark = false;
    if (!p.lum) { if (p.far) dark = true; else { const v = q => Z[q] < -9e3 ? hh - e : Z[q]; let nx = (v(i - 1) - v(i + 1)) * .5, ny = (v(i - w) - v(i + w)) * .5; nx = nx < -2 ? -2 : nx > 2 ? 2 : nx; ny = ny < -2 ? -2 : ny > 2 ? 2 : ny; const nn = (nx * -.35 + ny * -.8) / Math.sqrt(nx * nx + ny * ny + 1.3225);
        if (nn < -.42) dark = true; else if (nn < .1) { let o = 0; for (const q of [R, -R, -R * w, 1 - w, -1 - w, R * w]) { const u = (Z[i + q] - hh) / lift - .15; o += u < 0 ? 0 : u > 1 ? 1 : u; } dark = o > 1.1; } } }
    if (p.a >= 0) return T[i] > p.t ? dark ? p.tb : p.ta : dark ? p.b : p.a;
    const x = (i % w - ox) / fs, y = ((i / w | 0) - oy) / fs, D = hh / fs, q = (y * st + D * ct) / dt, c = skin(x * cy + q * sy, (y * ct - D * sr) / dt, q * cy - x * sy, p); return pack8(dark ? shade(c) : c); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0, g = 0, ey = 0, vn = 0, seen = 0;
    const u0 = x * K - offx, v0 = y * K - offy; if (u0 < 0 || v0 < 0 || u0 + K > w || v0 + K > h) continue;
    for (let b = 0; b < K; b++) for (let c = 0; c < K; c++) if (id[(v0 + b) * w + u0 + c] >= 0) seen++;
    if (seen * 2 < K * K - 1) continue;
    for (let b = 0; b < K; b++) for (let c = 0; c < K; c++) { const i = (v0 + b) * w + u0 + c; if (id[i] < 0) continue; n++; const p = ps[id[i]], k = tone(i); if (p.glow) g++; if (p.lum) ey++; let a = 0; while (a < vn && VK[a] !== k) a++; if (a === vn) { VK[vn] = k; VN[vn++] = 0; } VN[a] += p.lum ? 1.7 : 1; }
    let bk = 0, bn = 0; for (let a = 0; a < vn; a++) if (VN[a] > bn) { bn = VN[a]; bk = VK[a]; } const i = y * W + x; key[i] = bk; glow[i] = g * 2 > n ? 1 : 0; eye[i] = ey * 2 >= n ? 1 : 0; }
  /* a part standing well in front of another casts a one-pixel dark edge on it, which keeps heads and limbs apart */
  { const D = new Float32Array(W * H).fill(-1e4), lim = 4.6 * fs, c = K >> 1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x * K + c - offx, v = y * K + c - offy; if (key[y * W + x] >= 0 && u >= 0 && v >= 0 && u < w && v < h) D[y * W + x] = Z[v * w + u]; }
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, d = D[i]; if (d > -1e3 && Math.max(D[i - 1], D[i + 1], D[i - W]) - d > lim) { const k = key[i]; key[i] = pack8(shade([k >> 16, k >> 8 & 255, k & 255])); } } }
  /* keep only the busiest colours; everything else snaps to the nearest one */
  const near = (p, q) => ((p >> 16) - (q >> 16)) ** 2 * .9 + ((p >> 8 & 255) - (q >> 8 & 255)) ** 2 * 1.4 + ((p & 255) - (q & 255)) ** 2 * .7;
  const count = new Map(); key.forEach((k, i) => { if (k >= 0) count.set(k, (count.get(k) || 0) + (eye[i] ? 9 : 1)); });
  /* pick colours that are both common and unlike the ones already picked, so a species keeps its signature hues at every angle */
  const pal = fixed ? [...fixed] : [], cs = fixed ? [] : [...count]; while (pal.length < colors) { let bk = -1, bs = 0; for (const [k, n] of cs) { const d = pal.length ? Math.min(...pal.map(q => near(k, q))) : 1; if (pal.length && d < 1300) continue; const sc = Math.sqrt(n) * (pal.length ? Math.sqrt(d) : 1); if (n > 2 && sc > bs) { bs = sc; bk = k; } } if (bk < 0) break; pal.push(bk); }
  if (!pal.length) pal.push(cs[0]?.[0] ?? 0);
  const snap = new Map(); for (let i = 0; i < key.length; i++) if (key[i] >= 0) { let b = snap.get(key[i]); if (b === undefined) { let m = 1e9; for (const q of pal) { const d = near(key[i], q); if (d < m) { m = d; b = q; } } snap.set(key[i], b); } key[i] = b; }
  /* no orphans: a lone pixel joins its neighbours */
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (key[i] < 0 || eye[i]) continue; const q = [key[i - 1], key[i + 1], key[i - W], key[i + W]]; if (q.includes(key[i])) continue; const live = q.filter(k => k >= 0); if (live.length < 2) { if (!live.length) key[i] = -1; continue; } key[i] = live.find((k, j) => live.indexOf(k) !== j) ?? live[0]; }
  /* marks: only where the surface under them faces us and nothing stands in front */
  const big = (v, o2, off) => Math.floor((v + o2 + off) / K), on = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1 && key[y * W + x] >= 0;
  const seen = (x, y, z, tol) => { const u = Math.floor(x + hi.ox), v = Math.floor(y + hi.oy); return u < 0 || v < 0 || u >= w || v >= h || Z[v * w + u] - z < tol * fs; };
  for (const q of f.q) if (q.name) continue; else if (q.map) { const L = hyp(q.x2 - q.x1, q.y2 - q.y1, q.z2 - q.z1) || 1; if ((q.z2 - q.z1) / L < (q.min ?? .12) || !seen(q.x1, q.y1, q.z1, q.tol ?? 2.5)) continue;
    const m = q.map, mh = m.length, mw = m[0].length, X = q.pair ? big(0, hi.ox, offx) + (q.pair > 0 ? -q.gap - mw + 1 : q.gap) : big(q.x1, hi.ox, offx) - (mw >> 1), Y = big(q.y1, hi.oy, offy) - (mh >> 1); let best = -1e9, bx = 0, by = 0;
    /* nudge the picture until it sits on the head with a rim of coat around it */
    for (let dy = q.pair ? 0 : -1; dy <= (q.pair ? 0 : 2); dy++) for (let dx = q.dx?.[0] ?? -3; dx <= (q.dx?.[1] ?? 3); dx++) { let n = -(dx * dx + dy * dy) * .45; for (let b = -1; b <= mh; b++) for (let a = -1; a <= mw; a++) if (on(X + dx + a, Y + dy + b)) n += a < 0 || b < 0 || a === mw || b === mh ? 1 : 1.5; if (n > best) { best = n; bx = dx; by = dy; } }
    if (q.free) bx = by = 0;
    for (let b = 0; b < mh; b++) for (let a = 0; a < mw; a++) { const ch = m[b][q.flip ? mw - 1 - a : a]; if (ch === '.') continue; const x = X + bx + a, y = Y + by + b; if (!q.free && !on(x, y) || x < 1 || y < 1 || x > W - 2 || y > H - 2) continue; const i = y * W + x; key[i] = pack(ch === 'W' ? [255, 250, 240] : ch === 'K' ? [18, 12, 34] : q.ink[ch]); if (ch !== 'K') glow[i] = q.glow ? 1 : 0; } }
  else { const n = Math.max(1, Math.ceil(Math.max(Math.abs(q.x2 - q.x1), Math.abs(q.y2 - q.y1)) / K)); for (let k = 0; k <= n; k++) { const t = k / n, x = mix(q.x1, q.x2, t), y = mix(q.y1, q.y2, t); if (!seen(x, y, mix(q.z1, q.z2, t), q.tol ?? 1.2)) continue; const a = big(x, hi.ox, offx), b = big(y, hi.oy, offy); if (a < 1 || b < 1 || a > W - 2 || b > H - 2 || q.on && !on(a, b)) continue; key[b * W + a] = pack(q.tip && t > .6 ? C(q.tip) : q.c); glow[b * W + a] = q.glow ? 1 : 0; } }
  /* pixels are written as whole words (little-endian ABGR), outline last */
  const ink = edge || [18, 12, 34], ia = new ImageData(W, H), inn = new ImageData(W, H), any = glow.includes(1), ig = any ? new ImageData(W, H) : null, wd = c => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0, a32 = new Uint32Array(ia.data.buffer), n32 = new Uint32Array(inn.data.buffer), g32 = any && new Uint32Array(ig.data.buffer), INKW = wd(ink), NW = wd([128, 84, depth * 255 | 0]);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const k = key[i]; if (k < 0 && !((x && key[i - 1] >= 0) || (x < W - 1 && key[i + 1] >= 0) || (y && key[i - W] >= 0) || (y < H - 1 && key[i + W] >= 0))) continue;
    a32[i] = k >= 0 ? wd([k >> 16, k >> 8 & 255, k & 255]) : INKW; n32[i] = NW; if (any) g32[i] = glow[i] && k >= 0 ? wd([(k >> 16) * .8, (k >> 8 & 255) * .8, (k & 255) * .8]) : 0xff000000; }
  const s = new Sprite(W, H, (ox + offx) / K, (oy + offy) / K, ia, inn, ig); s.up = UP; s.pal = pal; return s;
}
/* pale colours fall to a warm mid tone, deep ones to a cool dark one, so bellies never go muddy */
const shade = c => { const l = clamp((c[0] * .3 + c[1] * .59 + c[2] * .11 - 90) / 130, 0, 1); return [c[0] * mix(.56, .8, l), c[1] * mix(.5, .7, l), Math.min(255, c[2] * mix(.62, .68, l) + mix(18, 8, l))]; };

class Sprite {
  constructor(w, h, ox, oy, A, N, G) { Object.assign(this, { w, h, ox, oy, A, N, G }); this.side = [null, null]; }
  /* canvases for one facing: a albedo, n normal, g glow, s silhouette */
  face(flip) {
    const k = flip ? 1 : 0; if (this.side[k]) return this.side[k];
    const put = (src, nf) => { const c = canvas(this.w, this.h), g = c.getContext('2d'); let d = src;
      if (flip) { d = new ImageData(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const a = (y * this.w + x) * 4, b = (y * this.w + this.w - 1 - x) * 4; d.data[a] = nf ? 256 - src.data[b] : src.data[b]; d.data[a + 1] = src.data[b + 1]; d.data[a + 2] = src.data[b + 2]; d.data[a + 3] = src.data[b + 3]; } }
      g.putImageData(d, 0, 0); return c; };
    const s = canvas(this.w, this.h), sg = s.getContext('2d'); const a = put(this.A); sg.drawImage(a, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#0c0626'; sg.fillRect(0, 0, this.w, this.h);
    const u = this.up || 1, big = c => { if (u === 1 || !c) return c; const o = canvas(this.w * u, this.h * u), g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, this.w * u, this.h * u); return o; };
    return this.side[k] = { a: big(a), n: big(put(this.N, true)), g: big(this.G && put(this.G)), s: big(s), ox: (flip ? this.w - this.ox : this.ox) * u, oy: this.oy * u, w: this.w * u, h: this.h * u, u };
  }
  /* standalone lit picture for menus: banded light, cool shadow, warm rim */
  lit({ sun = [-.5, -.65, .58], warm = [255, 240, 214], cool = [92, 88, 150] } = {}) {
    if (this._lit) return this._lit;
    if (this.up) { const c = canvas(this.w, this.h); c.getContext('2d').putImageData(this.A, 0, 0); return this._lit = c; }
    const o = new ImageData(this.w, this.h);
    for (let i = 0; i < this.w * this.h; i++) { const j = i * 4; if (!this.A.data[j + 3]) continue;
      const nx = (this.N.data[j] - 128) / 127, ny = (this.N.data[j + 1] - 128) / 127, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      let l = Math.max(0, nx * sun[0] + ny * sun[1] + nz * sun[2]); l = l > .8 ? 1 : l > .42 ? .66 : .16;
      const g = this.G ? this.G.data[j] + this.G.data[j + 1] + this.G.data[j + 2] : 0;
      for (let c = 0; c < 3; c++) o.data[j + c] = g ? this.A.data[j + c] : this.A.data[j + c] * (cool[c] / 255 * .95 + warm[c] / 255 * l * .92);
      o.data[j + 3] = 255; }
    const c = canvas(this.w, this.h); c.getContext('2d').putImageData(o, 0, 0); return this._lit = c;
  }
}

/* ---------- creature genome ----------
   body: { n: five spine nodes [x, y, r] rump→head, leg }, parts, at: per-slot {u, v, s}, c: [base, belly, accent], pat */
const PLANS = {
  puff:  { n: [[-7, 1, 6.5], [-2, 0, 8], [3, 0, 7], [6.5, -3, 5.5], [9.5, -5.5, 5.6]], leg: 4 },
  lope:  { n: [[-10, 0, 4.6], [-4, 0, 4.4], [3, -1, 5.4], [8, -6.5, 3.2], [12.5, -11, 4.2]], leg: 10 },
  slink: { n: [[-13, 1, 3.8], [-5, .5, 4.6], [4, 0, 4.4], [10, -2.2, 3.4], [15.5, -4, 4]], leg: 3.6 },
  hunch: { n: [[-10, 2.5, 5], [-4, -.5, 7], [3, -3, 9], [9, -3, 6.2], [14, -1.5, 5.6]], leg: 6 },
  strut: { n: [[-7, 0, 4.4], [-2, .4, 6.2], [3, -2.5, 5.4], [6, -8.5, 2.9], [9, -13, 4.2]], leg: 10 },
  apple: { n: [[-3.5, .5, 9], [-1.5, -.5, 10.4], [1.5, -.5, 10.4], [3.5, -.3, 9.4], [4.2, 0, 8.4]], leg: 5, us: [.2, 1.6, 3.2] },
  octo:  { n: [[-9, -10, 5], [-6, -8, 7.2], [-1.5, -4, 7], [2, -2, 5.6], [5.5, -3.4, 5.4]], leg: 13, us: [1.3, 2.1, 3.1] },
  disc:  { n: [[-6, 1, 5], [-3, 0, 6.6], [0, -.5, 7], [3, 0, 6.6], [6, 1, 5]], leg: 12, us: [.4, 2, 3.6] },
  titan: { n: [[-13, 1, 7.5], [-4, -1.5, 10], [6, -3.5, 11], [14, -6, 7], [20, -7, 6.6]], leg: 8 },
};
const AT = { eyes: { u: 4, v: -.42, s: 1 }, ears: { u: 3.85, v: -1, s: 1 }, mouth: { u: 4, v: .35, s: 1 }, legs: { u: .35, u2: 2.15, v: .5, s: 1 }, arms: { u: 2.5, v: .45, s: 1 }, tail: { u: 0, v: -.3, s: 1 }, skin: { u: 1.5, v: -1, s: 1 } };
const PATS = ['none', 'stripe', 'spot', 'mask', 'back'];

function spine(B, u) { const i = Math.min(3, Math.floor(clamp(u, 0, 4))), t = clamp(u, 0, 4) - i, a = B.n[i], b = B.n[i + 1]; return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
/* point on the body surface: u along the spine, v −1 top … 1 bottom, side −1…1; returns [x, y, z, r, outward normal] */
function surf(B, u, v, side = 1, k = .9) { const [x, y, r] = spine(B, u), q = v * Math.PI / 2, f = u > 3.5 ? .62 : 0; let n = [cos(q) * f, sin(q), cos(q) * side * .82]; const m = 1 / (hyp(...n) || 1); n = n.map(a => a * m); return [x + n[0] * r * k, y + n[1] * r * k, n[2] * r * k, r, n]; }

function skinFn(G, back) {
  const [base, belly, acc] = G.c.map(C), sk = G.parts.skin, lv = G.show?.skin || 0, B = G.body, P0 = G.parts.body, tox = G.toxin || 0;
  const vivid = tox > 5 && sk !== 'star' ? toxic(tox) : null, light = mixc(base, [255, 250, 220], .2);
  /* asked for a colour at a point on the model, so patterns turn with the animal */
  const [ox, oy] = G.off || [0, 0];
  return (x, y, z, p) => {
    const gx = x, gy = y;
    let c = base, v0 = 1; const near = p.k === 'body';
    if (!near && p.k !== 'limb') c = p.c;
    if (near) {
      let best = 1e9, by = 0, br = 1; for (let i = 0; i < 4; i++) { const a = B.n[i], b = B.n[i + 1], t = clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || .01), 0, 1), xx = mix(a[0], b[0], t), yy = mix(a[1], b[1], t), d = hyp(x - xx, y - yy) - mix(a[2], b[2], t) * .5; if (d < best) { best = d; by = yy; br = mix(a[2], b[2], t); } }
      const v = v0 = (y - by) / br, side = Math.abs(z);
      if (v > .26) c = belly; else if (back && (!G.pat || /back|mask/.test(G.pat)) && side < 1.7 && /fur|hide/.test(sk) && !/apple|disc|octo/.test(P0)) c = mixc(base, [16, 8, 40], .42);
      x -= ox; y -= oy; if (G.pat === 'stripe' && v < .3 && sin(x * .8 + side * .25) > .4) c = acc;
      if (G.pat === 'spot' && v < .34) { const q = x + z * .35, cx = Math.floor(q / 5), cy = Math.floor(y / 4.6), ox = hash(cx, cy) * 1.6 + 1.6, oy = hash(cy, cx) * 1.4 + 1.5; if (hyp(q - cx * 5 - ox, y - cy * 4.6 - oy) < 1.6) c = acc; }
      if (G.pat === 'back' && v < -.1 && gx < mix(B.n[2][0], B.n[3][0], .7) && gx > B.n[0][0] - 2) c = acc;
      if (G.pat === 'mask' && gx > B.n[P0 === 'octo' ? 2 : 3][0] + 1 && (v < .1 || P0 === 'titan' || P0 === 'octo')) c = P0 === 'octo' ? belly : acc;
      if (vivid && sin(x * .55 - y * .55) > .5) c = vivid;
    }
    /* bold marks on flat colour: a few big shapes per animal, never texture */
    const q = x + z * .3, cell = (w2, h2) => { const row = Math.floor(y / h2), X = q / w2 + (row & 1) * .5, cx = Math.floor(X); return [X - cx - .5, y / h2 - row - .5, cx, row]; };
    if (sk === 'fur' && near && !G.pat && !G.mix && c === base && v0 < -.12 + sin((x + z) * 1.9) * .22) c = [base[0] * .86, base[1] * .74, base[2] * .76];
    if (sk === 'scale' && G.parts.feat !== 'kettle') { const [u, w] = cell(5.4, 4.6); if (near && v0 < .3 && Math.abs(u) + Math.abs(w) < .36) c = acc; }
    else if (sk === 'plate' && near) { if (v0 < .3) c = mixc(base, [40, 24, 50], .35); }
    else if (sk === 'apple' && near) { if (y > 5 + sin(Math.atan2(z, x) * 5) * 1) c = mixc(base, belly, .5); else c = base; }
    else if (sk === 'cactus') { c = near && Math.abs(Math.atan2(z, -y + 6)) % .9 < .28 ? mixc(base, belly, .6) : base; }
    else if (sk === 'cone') { if (near && v0 < .3 && gx < B.n[3][0]) c = mixc(base, [50, 24, 30], .5); }
    else if (sk === 'jelly') { if (near && v0 < -.25) c = belly; }
    else if (sk === 'star') { if (near || p.k === 'limb') c = near && v0 > .26 ? mixc(base, belly, .4) : mixc(base, [34, 24, 110], .6); }
    else if (sk === 'slick') { const [u, w] = cell(7, 5.4); const d = near ? hyp(u * 1.1, w) : 1; if (near && v0 > .26) c = toxic(8 + lv * 2); else if (d < .24 + lv * .02) c = toxic(8 + lv * 2); else if (d < .46 || p.k === 'limb') c = [38, 26, 50]; }
    return c;
  };
}
const toxic = t => mixc([255, 214, 40], [255, 60, 120], clamp((t - 6) / 10, 0, 1));

/* ---------- plants. t: traits, so thorns, poison and height are visible ---------- */
function plant(kind, c, t = {}, seed = 1, scale = 1, depth = .1) {
  const f = new Forge(), r = rng(seed * 7919 + 13), [a, b, x] = c.map(C), th = clamp((t.armor || 0) - 2, 0, 6), tox = t.toxin || 0, H = 1 + (t.size || 0) * .05;
  const A = tox > 4 ? mixc(a, [150, 50, 170], clamp((tox - 4) * .1, 0, .5)) : a, dk = mixc(A, [20, 40, 90], .3), bone = [250, 240, 214];
  const thorn = (px, py, q, l = 3) => f.cap(px, py, .8, px + cos(q) * l, py + sin(q) * l, .45, 9, bone);
  const thorns = (n, R, cy) => { for (let i = 0; i < n; i++) { const q = Math.PI + r() * Math.PI; thorn(cos(q) * R * .8, cy + sin(q) * R * .6, q, 2.5 + th * .5); } };
  const PL = {
    fern() { for (let i = 0; i < 9; i++) { const q = -Math.PI * (.08 + .84 * i / 8), l = (12 + r() * 5) * H, z = (i * 5 % 9) * .8, col = i % 2 ? A : dk, P = []; for (let j = 0; j <= 6; j++) { const u = j / 6; P.push([cos(q) * l * u * (1 + .25 * u), sin(q) * l * u * 1.35 + u * u * l * .5, 1.1 - u * .5]); } f.curve(P, z, mixc(col, b, .5)); for (let j = 1; j <= 6; j++) { const [px, py] = P[j], w = 3.4 * (1 - j / 8); f.cap(px, py, .8, px - w * .6, py + w, .55, z - .3, col).cap(px, py, .8, px + w, py + w * .5, .55, z + .3, mixc(col, b, .3)); } } if (tox > 3) for (let i = 0; i < 4; i++) f.dot(r() * 14 - 7, -7 - r() * 8, 1.1, 9, [220, 120, 255], { glow: .5 }); thorns(th * 2, 8, -5); },
    bush() { for (let i = 0; i < 9; i++) { const q = r() * TAU, d = r() * 7; f.dot(cos(q) * d * 1.3, -7 * H + sin(q) * d * .8, 4 + r() * 2.4, sin(q) * 2, i % 3 ? A : dk, { m: 'leaf' }); } f.dot(-2, -10 * H, 4.4, 3, mixc(A, b, .5), { m: 'leaf' }); for (let i = 0; i < 6; i++) f.dot(r() * 16 - 8, -3 - r() * 10 * H, 1.35, 9, x, { glow: .35 }); thorns(th * 3, 10, -7); },
    shroom() { for (const [px, h, R] of [[0, 13 * H, 6.5], [-7, 7, 4], [6.5, 5.5, 3.4]]) { f.cap(px, 0, 1.9, px + 1, -h, 1.5, 0, b).cap(px - R * .7, -h, 2.6, px + R * .7 + 1, -h, 2.6, 2, a).dot(px + .5, -h - 1.4, R * .72, 2.4, tox > 6 ? [230, 60, 190] : a); f.cap(px - R * .6, -h + 2.2, .7, px + R * .6 + 1, -h + 2.2, .7, 5, x, { glow: .75 }); for (let i = 0; i < 3; i++) f.dot(px + (r() - .5) * R * 1.3, -h - 1.5 - r() * 2.6, .85, 11, [255, 246, 226]); } },
    cactus() { const k = { m: '', g: 1 }; f.cap(0, 0, 3.4, 0, -20 * H, 3.2, 0, A, k).curve([[0, -8, 2], [-7, -9, 2.2], [-7.5, -15 * H, 2]], -1, A, k).curve([[0, -11, 2], [6.5, -12, 2], [7, -18 * H, 1.8]], 1, A, k); for (let y = 2; y < 21 * H; y += 2.4) for (const q of [-1.7, 1.7]) f.dot(q + (r() - .5) * .4, -y, .55, 5, y % 4.8 < 2.4 ? b : bone, { flat: .1 }); for (let i = 0; i < 6 + th * 3; i++) { const y = -2 - r() * 18 * H, q = r() > .5 ? 1 : -1; f.cap(q * 3, y, .5, q * (4.6 + th * .4), y - .8, .45, 0, bone); } f.dot(0, -21.5 * H, 1.9, 3, x).dot(7, -19 * H, 1.4, 3, x).dot(-7.5, -16 * H, 1.2, 3, x); },
    agave() { for (let i = 0; i < 11; i++) { const q = -Math.PI * (.04 + .92 * i / 10), l = (9 + (5 - Math.abs(i - 5)) * 1.1) * H; f.cap(0, -1, 2.3, cos(q) * l, sin(q) * l * .9 - 1, .55, (i % 2) * 2 - Math.abs(i - 5) * .2, i % 2 ? A : mixc(A, b, .4), { tip: i % 2 ? b : x }); } if (r() > .45) { f.cap(0, -6, .9, 1, -24 * H, .7, -3, mixc(A, x, .4)); for (let i = 0; i < 6; i++) f.dot(1 + (i % 2 ? 2 : -2), -14 - i * 2 * H, 1.3, 0, x); } thorns(th, 9, -6); },
    shrub() { for (let i = 0; i < 13; i++) { const q = -Math.PI * (.1 + .8 * r()), l = 8 + r() * 6; f.curve([[0, 0, .9], [cos(q) * l * .5, sin(q) * l * .55, .7], [cos(q) * l, sin(q) * l * H, .55]], i % 3, dk); f.dot(cos(q) * l, sin(q) * l * H, 1.8 + r(), i % 3 + 1, i % 2 ? A : b, { m: 'leaf' }); } for (let i = 0; i < 4; i++) f.dot(r() * 14 - 7, -5 - r() * 7, .9, 8, x); thorns(th * 2, 9, -6); },
    palmlet() { f.curve([[0, 0, 2.2], [1.5, -8 * H, 1.7], [0, -17 * H, 1.4]], 0, [142, 98, 66], { m: 'bark' }); for (let i = 0; i < 9; i++) { const q = -Math.PI * (-.08 + 1.16 * i / 8), l = 11 + r() * 3, ex = cos(q) * l, ey = -17 * H + sin(q) * l * .5; f.curve([[0, -17 * H, 1.1], [ex * .6, ey - 2.5, 1.7], [ex, ey + 3.4, .7]], i % 3, i % 2 ? A : dk, { tip: b }); } f.dot(-1.6, -16 * H, 1.6, 5, x).dot(1.6, -15.6 * H, 1.6, 5, x); thorns(th, 4, -8); },
    kelp() { for (let i = 0; i < 7; i++) { const px = (i - 3) * 2.4, l = 8 + r() * 9, w = r() * 3 - 1.5; f.curve([[px, 0, 1.2], [px + w, -l * .4, 1.7], [px - w, -l * .75, 1.5], [px + w * 1.4, -l * H, .6]], i % 3, i % 2 ? A : mixc(A, b, .45), { tip: b }); f.dot(px + w, -l * .45, 1.1, 5, x); } thorns(th, 7, -6); },
    flower() { for (let i = 0; i < 12; i++) { const px = r() * 18 - 9, l = 3 + r() * 7; f.cap(px, 0, .8, px * 1.1, -l, .6, 0, i % 2 ? A : dk); if (i % 2) { f.dot(px * 1.1, -l, 1.5, 4, x).dot(px * 1.1, -l - .2, .6, 8, [255, 240, 170]); } else f.cap(px, -1, 1.2, px + 2, -3, .6, 1, b); } thorns(th * 2, 8, -3); },
    lichen() { f.dot(0, -3, 6.5, 0, [104, 104, 128], { m: 'rock' }).dot(6, -2, 4, -1, [92, 92, 118], { m: 'rock' }).dot(-6.5, -1.6, 3.4, 1, [120, 118, 140], { m: 'rock' }); for (let i = 0; i < 14; i++) f.dot(r() * 15 - 8, -1 - r() * 7, 1 + r(), 6.5, i % 3 ? mixc(A, x, .55) : x, { flat: .3, m: 'leaf' }); thorns(th, 6, -4); },
    pinelet() { f.cap(0, 0, 1.4, 0, -6, 1.1, -1, [104, 70, 60], { m: 'bark' }); for (let i = 0; i < 4; i++) { const y = -4 - i * 4.4 * H, R = 8 - i * 1.9; f.curve([[-R, y + 1.4, 1], [0, y - 1.6, 2.6], [R, y + 1.4, 1]], i, i % 2 ? A : dk, { m: 'leaf' }).cap(-R * .5, y - .6, .7, R * .3, y - 1.8, .7, i + 3, [236, 246, 255]); } f.dot(3, -7, 1, 9, x).dot(-4, -11, 1, 9, x); thorns(th, 6, -9); },
    /* scenery */
    tree() { const h = 60; f.curve([[0, 0, 7], [1, -20, 4.6], [-1, -h, 3.4]], -4, a, { m: 'bark', g: 4 }).cap(0, -34, 3, -14, -52, 1.6, -3, a, { m: 'bark', g: 4 }).cap(0, -40, 3, 15, -56, 1.6, -3, a, { m: 'bark', g: 4 }).cap(-1, 0, 4, -10, 2, 1.5, -4, a, { m: 'bark' }).cap(1, 0, 4, 11, 2, 1.5, -4, a, { m: 'bark' }); for (let i = 0; i < 34; i++) { const q = r() * TAU, d = Math.sqrt(r()); f.dot(cos(q) * d * 26, -h - 10 + sin(q) * d * 19, 7 + r() * 5, (1 - d) * 8 - sin(q) * 3, r() < .4 + sin(q) * .3 ? mixc(b, [14, 20, 60], .35) : b, { m: 'leaf' }); } if (x) for (let i = 0; i < 6; i++) f.dot((r() - .5) * 40, -h - 8 + (r() - .4) * 28, 5, 9, x, { m: 'leaf' }); },
    pine() { const h = 84; f.cap(0, 0, 4, 0, -h * .8, 1.4, -3, a, { m: 'bark' }); for (let i = 0; i < 8; i++) { const y = -13 - i * 9.6, R = 22 - i * 2.5; f.curve([[-R, y + 6, 1.6], [-R * .4, y, 4.4], [0, y - 3, 5.4], [R * .4, y, 4.4], [R, y + 6, 1.6]], i * .8, i % 2 ? b : mixc(b, [14, 20, 60], .28), { m: 'leaf' }); if (x) f.cap(-R * .7, y + 1, 1.3, -R * .05, y - 4.4, 1.7, i * .8 + 6, x).cap(R * .15, y - 2.6, 1.3, R * .6, y + 1, 1.1, i * .8 + 5, x); } },
    palm() { const lean = (r() - .5) * 22, pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([lean * u * u, -68 * u, 3.6 - u * 1.6]); } f.curve(pts, 0, a, { m: 'bark' }); for (let i = 1; i < 8; i++) f.cap(pts[i][0] - 2.4, pts[i][1], .5, pts[i][0] + 2.4, pts[i][1] + .8, .5, 3, mixc(a, [30, 14, 40], .4), { flat: .4 }); for (let i = 0; i < 13; i++) { const q = -Math.PI * (-.16 + 1.32 * i / 12), l = 27 + r() * 7, ex = lean + cos(q) * l, ey = -68 + sin(q) * l * .42; const P = [[lean, -68, 1.6], [lean + cos(q) * l * .5, ey - 8, 2.6], [ex, ey + 9, .8]]; f.curve(P, i % 4, i % 2 ? b : mixc(b, [10, 30, 60], .35), { m: 'leaf' }); } f.dot(lean - 2, -65, 2.6, 6, x).dot(lean + 3, -64.5, 2.6, 6, x); },
    saguaro() { const g = { g: 5 }; f.cap(0, 0, 6, 0, -54, 5, 0, b, g).curve([[0, -20, 3.6], [-14, -23, 4], [-15, -42, 3.6]], -1, b, g).curve([[0, -28, 3.6], [13, -30, 3.8], [14, -48, 3.4]], 1, b, g); for (let y = 2; y < 56; y += 3) for (const q of [-3.2, 0, 3.2]) f.dot(q, -y, .6, 7, mixc(b, [250, 240, 190], .5), { flat: .1 }); f.dot(0, -57, 2.6, 4, x).dot(14, -50, 2, 4, x); },
    rock() { for (let i = 0; i < 5; i++) f.dot((r() - .5) * 18, -r() * 6 - 2, 5 + r() * 5, r() * 4, i % 2 ? a : mixc(a, b, .5), { m: 'rock' }); for (let i = 0; i < 4; i++) f.dot((r() - .5) * 16, -10 - r() * 3, 2 + r() * 1.5, 9, x, { flat: .4, m: 'leaf' }); },
    tuft() { for (let i = 0; i < 6; i++) { const px = i * 1.4 - 3.5; f.cap(px, 0, .7, px * 1.6, -3 - r() * 4, .5, i % 2, i % 2 ? a : b); } if (x && r() > .5) f.dot(r() * 4 - 2, -5, 1.05, 5, x); },
  };
  (PL[kind] || PL.bush)(); if (depth < .13) return cel(f, { scale, depth, colors: 4 }); return f.bake({ scale, ground: 0, outline: depth > .3 ? 0 : .3, depth, ao: 1.1 });
}

const bodyScale = size => 1.12 + clamp(size, 0, 14) * .062;

globalThis.ART = { Forge, Sprite, cel, skinFn, toxic, C, plant, PLANS, AT, PATS, spine, surf, bodyScale, canvas, hex, toHex, mixc, mix, clamp, hash, vnoise, fbm, rng };
})();
