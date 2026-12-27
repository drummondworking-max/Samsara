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
function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); c.getContext('2d', { willReadFrequently: true }); return c; }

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
  /* tip everything added between two marks [shapes, pictures] nose-up or nose-down about (X, Y) */
  tip([i, j], [k, l], q, X, Y) { if (!q) return this; const c = cos(q), s = sin(q); for (const p of [...this.p.slice(i, k), ...this.q.slice(j, l)]) for (const e of [1, 2]) { const x = p['x' + e] - X, y = p['y' + e] - Y; p['x' + e] = X + x * c - y * s; p['y' + e] = Y + x * s + y * c; } return this; }
  /* roll the whole model round sideways into a ring of radius r, starting at X */
  curl(r, X) { for (const p of [...this.p, ...this.q]) for (const e of [1, 2]) { const t = (p['x' + e] - X) / r, z = r - p['z' + e]; p['x' + e] = X + z * sin(t); p['z' + e] = r - z * cos(t); } return this; }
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
function cel(f, { skin, scale = 1, depth = .08, colors = 5, edge = null, pal: fixed, must = [], plus = [], aura = null, who = 0, calm = 0 }) {
  const fs = scale * K / UP, R = Math.max(2, Math.round(2 * fs)), hi = f.raster(fs, Math.max(K * 2, R + 1)), { w, h, ox, oy, H: Z, id, T } = hi, ps = f.p;
  const W = Math.ceil(w / K) + 2, H = Math.ceil(h / K) + 2, offx = K - ox % K, offy = K - oy % K, key = new Int32Array(W * H).fill(-1), glow = new Uint8Array(W * H), eye = new Uint8Array(W * H), W0 = who ? new Uint8Array(W * H) : null;
  /* only the body itself is patterned; every other shape has one colour and one shade, worked out once */
  for (const p of ps) { const live = p.m === 'skin' && skin, c = live && !/body|ring/.test(p.k) ? skin(0, 0, 0, p) : p.c; p.a = live && /body|ring/.test(p.k) ? -1 : pack8(c); p.b = pack8(shade(c)); const tip = p.tip && !live && p.m !== 'bark' && p.m !== 'rock' ? C(p.tip) : null; p.t = tip ? p.m === 'leaf' ? .7 : .62 : 2; if (tip) { p.ta = pack8(tip); p.tb = pack8(shade(tip)); } p.lum = p.eye || p.glow ? 1 : 0; }
  const [cy, sy, ct, st, sr, dt] = f.R || [1, 0, 1, 0, 0, 1], e = 2.2, lift = 3 * fs, ring = [R, -R, -R * w, 1 - w, -1 - w, R * w], seenC = new Map(); /* a skin colour is packed and shaded once */
  const tone = i => { const p = ps[id[i]], hh = Z[i]; let dark = false;
    if (!p.lum) { if (p.far) dark = true; else { const v = q => Z[q] < -9e3 ? hh - e : Z[q]; let nx = (v(i - 1) - v(i + 1)) * .5, ny = (v(i - w) - v(i + w)) * .5; nx = nx < -2 ? -2 : nx > 2 ? 2 : nx; ny = ny < -2 ? -2 : ny > 2 ? 2 : ny; const nn = (nx * -.35 + ny * -.8) / Math.sqrt(nx * nx + ny * ny + 1.3225);
        if (nn < -.42) dark = true; else if (nn < .1) { let o = 0; for (let k = 0; k < 6; k++) { const u = (Z[i + ring[k]] - hh) / lift - .15; o += u < 0 ? 0 : u > 1 ? 1 : u; } dark = o > 1.1; } } }
    if (p.a >= 0) return T[i] > p.t ? dark ? p.tb : p.ta : dark ? p.b : p.a;
    const x = (i % w - ox) / fs, y = ((i / w | 0) - oy) / fs, D = hh / fs, q = (y * st + D * ct) / dt, mx = x * cy + q * sy, my = (y * ct - D * sr) / dt, mz = q * cy - x * sy, c = f.undo ? skin(...f.undo(mx, my, mz), p) : skin(mx, my, mz, p); let e2 = seenC.get(c); if (!e2) seenC.set(c, e2 = [pack8(c), pack8(shade(c))]); return e2[dark ? 1 : 0]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0, g = 0, ey = 0, vn = 0, seen = 0;
    const u0 = x * K - offx, v0 = y * K - offy; if (u0 < 0 || v0 < 0 || u0 + K > w || v0 + K > h) continue;
    for (let b = 0; b < K; b++) for (let c = 0; c < K; c++) if (id[(v0 + b) * w + u0 + c] >= 0) seen++;
    if (seen * 2 < K * K - 1) continue;
    for (let b = 0; b < K; b++) for (let c = 0; c < K; c++) { const i = (v0 + b) * w + u0 + c; if (id[i] < 0) continue; n++; const p = ps[id[i]]; if (p.glow) g++; if (p.lum) ey++; if ((b + c & 1) && seen === K * K && !p.lum) continue; /* five of nine votes settle a full pixel */ const k = tone(i); let a = 0; while (a < vn && VK[a] !== k) a++; if (a === vn) { VK[vn] = k; VN[vn++] = 0; } VN[a] += p.lum ? 1.7 : 1; }
    let bk = 0, bn = 0; for (let a = 0; a < vn; a++) if (VN[a] > bn) { bn = VN[a]; bk = VK[a]; } const i = y * W + x; key[i] = bk; if (W0) { let q = -1, qn = 0; for (let b = 0; b < K; b++) for (let c = 0; c < K; c++) { const j = (v0 + b) * w + u0 + c; if (id[j] < 0) continue; const s = ps[id[j]].s || 0; let n = 0; for (let k = 0; k < K * K; k++) { const l = (v0 + (k / K | 0)) * w + u0 + k % K; if (id[l] >= 0 && (ps[id[l]].s || 0) === s) n++; } if (n > qn) { qn = n; q = s; } } W0[i] = q; } glow[i] = g * 2 > n ? 1 : 0; eye[i] = ey * 2 >= n ? 1 : 0; }
  /* a part standing well in front of another casts a one-pixel dark edge on it, which keeps heads and limbs apart */
  { const D = new Float32Array(W * H).fill(-1e4), lim = 4.6 * fs, c = K >> 1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x * K + c - offx, v = y * K + c - offy; if (key[y * W + x] >= 0 && u >= 0 && v >= 0 && u < w && v < h) D[y * W + x] = Z[v * w + u]; }
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, d = D[i]; if (d > -1e3 && Math.max(D[i - 1], D[i + 1], D[i - W]) - d > lim) { const k = key[i]; key[i] = pack8(shade([k >> 16, k >> 8 & 255, k & 255])); } } }
  /* a swimmer is cut off at the waterline */
  const wl = f.water === undefined ? 1e9 : Math.floor((f.water * fs + oy + offy) / K); if (wl < H) for (let i = (wl + 1) * W; i < W * H; i++) key[i] = -1;
  /* keep only the busiest colours; everything else snaps to the nearest one */
  const near = (p, q) => ((p >> 16) - (q >> 16)) ** 2 * .9 + ((p >> 8 & 255) - (q >> 8 & 255)) ** 2 * 1.4 + ((p & 255) - (q & 255)) ** 2 * .7;
  const count = new Map(); key.forEach((k, i) => { if (k >= 0) count.set(k, (count.get(k) || 0) + (eye[i] ? 9 : 1)); });
  /* pick colours that are both common and unlike the ones already picked, so a species keeps its signature hues at every angle */
  const pal = fixed ? [...fixed] : must.map(c => pack8(C(c))).filter((k, i, a) => count.has(k) && a.indexOf(k) === i), cs = fixed ? [] : [...count]; while (pal.length < colors) { let bk = -1, bs = 0; for (const [k, n] of cs) { const d = pal.length ? Math.min(...pal.map(q => near(k, q))) : 1; if (pal.length && d < 1300) continue; const sc = Math.sqrt(n) * (pal.length ? Math.sqrt(d) : 1); if (n > 2 && sc > bs) { bs = sc; bk = k; } } if (bk < 0) break; pal.push(bk); }
  if (!pal.length) pal.push(cs[0]?.[0] ?? 0);
  const snap = new Map(); for (const c of plus) for (const k of [pack8(c), pack8(shade(c))]) snap.set(k, k); /* things held or shed keep their own colours */ for (let i = 0; i < key.length; i++) if (key[i] >= 0) { let b = snap.get(key[i]); if (b === undefined) { let m = 1e9; for (const q of pal) { const d = near(key[i], q); if (d < m) { m = d; b = q; } } snap.set(key[i], b); } key[i] = b; }
  /* no orphans: a lone pixel joins its neighbours */
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (key[i] < 0 || eye[i]) continue; const q = [key[i - 1], key[i + 1], key[i - W], key[i + W]]; if (q.includes(key[i])) continue; const live = q.filter(k => k >= 0); if (live.length < 2) { if (!live.length) key[i] = -1; continue; } key[i] = live.find((k, j) => live.indexOf(k) !== j) ?? live[0]; }
  /* a much evolved animal is tidied further: a patch smaller than calm pixels goes to whatever surrounds it most */
  if (calm) { const id = new Int32Array(W * H), st = []; let n = 0; for (let s = 0; s < key.length; s++) { if (key[s] < 0 || id[s]) continue; const c = key[s], L = [s]; id[s] = ++n; let lit = (c >> 16) + (c >> 8 & 255) + (c & 255) < 130 ? 1 : 0; /* pupils stay */ for (let j = 0; j < L.length; j++) { const i = L[j]; lit |= eye[i]; for (const o of [i - 1, i + 1, i - W, i + W]) if (key[o] === c && !id[o]) { id[o] = n; L.push(o); } } if (!lit && L.length < calm) st.push(L); }
    for (const L of st) { const v = new Map(), c = key[L[0]]; for (const i of L) for (const o of [i - 1, i + 1, i - W, i + W]) if (key[o] >= 0 && key[o] !== c) v.set(key[o], (v.get(key[o]) || 0) + 1); let b = -1, m = 0; for (const [k, q] of v) if (q > m) { m = q; b = k; } if (b >= 0) for (const i of L) key[i] = b; } }
  /* marks: only where the surface under them faces us and nothing stands in front */
  const big = (v, o2, off) => Math.floor((v + o2 + off) / K), on = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1 && key[y * W + x] >= 0;
  const seen = (x, y, z, tol) => { const u = Math.floor(x + hi.ox), v = Math.floor(y + hi.oy); return u < 0 || v < 0 || u >= w || v >= h || Z[v * w + u] - z < tol * fs; };
  /* a face is never lost: when a shell or a wing covers every eye, the one nearest to us is drawn over it */
  const turned = q => (q.z2 - q.z1) / (hyp(q.x2 - q.x1, q.y2 - q.y1, q.z2 - q.z1) || 1), shows = q => turned(q) >= (q.min ?? .12) && seen(q.x1, q.y1, q.z1, q.tol ?? 2.5), eyes = f.faced ? f.q.filter(q => q.face) : [], save = eyes.length && !eyes.some(shows) ? eyes.sort((a, b) => turned(b) - turned(a))[0] : null;
  for (const q of f.q) if (q.name) continue; else if (q.map) { if (q !== save && !shows(q)) continue;
    const m = q.map, mh = m.length, mw = m[0].length, X = q.pair ? big(q.cx || 0, hi.ox, offx) + (q.pair > 0 ? -q.gap - mw + 1 : q.gap) : big(q.x1, hi.ox, offx) - (mw >> 1), Y = big(q.y1, hi.oy, offy) - (mh >> 1); let best = -1e9, bx = 0, by = 0;
    /* nudge the picture until it sits on the head with a rim of coat around it */
    for (let dy = q.pair ? 0 : -1; dy <= (q.pair ? 0 : 2); dy++) for (let dx = q.dx?.[0] ?? -3; dx <= (q.dx?.[1] ?? 3); dx++) { let n = -(dx * dx + dy * dy) * (q.put ? 4 : .45); for (let b = -1; b <= mh; b++) for (let a = -1; a <= mw; a++) if (on(X + dx + a, Y + dy + b)) n += a < 0 || b < 0 || a === mw || b === mh ? 1 : 1.5; if (n > best) { best = n; bx = dx; by = dy; } }
    if (q.free) bx = by = 0;
    for (let b = 0; b < mh; b++) for (let a = 0; a < mw; a++) { const ch = m[b][q.flip ? mw - 1 - a : a]; if (ch === '.') continue; const x = X + bx + a, y = Y + by + b; if (!q.free && !on(x, y) || x < 1 || y < 1 || x > W - 2 || y > H - 2) continue; const i = y * W + x; if (W0) W0[i] = q.s || 0; if (q.face) eye[i] = 2; key[i] = pack(ch === 'W' ? [255, 250, 240] : ch === 'K' ? [18, 12, 34] : q.ink[ch]); if (ch !== 'K') glow[i] = q.glow ? 1 : 0; } }
  else { const n = Math.max(1, Math.ceil(Math.max(Math.abs(q.x2 - q.x1), Math.abs(q.y2 - q.y1)) / K)); for (let k = 0; k <= n; k++) { const t = k / n, x = mix(q.x1, q.x2, t), y = mix(q.y1, q.y2, t); if (!seen(x, y, mix(q.z1, q.z2, t), q.tol ?? 1.2)) continue; const a = big(x, hi.ox, offx), b = big(y, hi.oy, offy); if (a < 1 || b < 1 || a > W - 2 || b > H - 2 || q.on && !on(a, b)) continue; if (W0) W0[b * W + a] = q.s || 0; key[b * W + a] = pack(q.tip && t > .6 ? C(q.tip) : q.c); glow[b * W + a] = q.glow ? 1 : 0; } }
  if (wl < H) for (let x = 1; x < W - 1; x++) { const i = wl * W + x; if (key[i] >= 0) { key[i] = pack(f.foam ? f.foam[(x + f.wave & 3) ? 1 : 0] : (x + f.wave & 3) ? [226, 246, 255] : [150, 214, 240]); } for (let y = wl + 1; y < H; y++) key[y * W + x] = -1; }
  /* pixels are written as whole words (little-endian ABGR), outline last */
  const ink = edge || [18, 12, 34], ia = new ImageData(W, H), inn = new ImageData(W, H), any = !!aura || glow.includes(1), ig = any ? new ImageData(W, H) : null, wd = c => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0, a32 = new Uint32Array(ia.data.buffer), n32 = new Uint32Array(inn.data.buffer), g32 = any && new Uint32Array(ig.data.buffer), INKW = wd(ink), NW = wd([128, 84, depth * 255 | 0]);
  /* light has no outline, and only every second pixel of its rim is there */
  const mist = f.mist && f.mist.map(pack8), haze = k => k === mist[0] || k === mist[1];
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const k = key[i]; if (mist && (k === mist[0] ? x + y & 1 : k === mist[1] ? !(x & 1) && !(y & 1) : k < 0 && [i - 1, i + 1, i - W, i + W].every(j => !(key[j] >= 0) || haze(key[j])))) continue; if (k < 0 && !((x && key[i - 1] >= 0) || (x < W - 1 && key[i + 1] >= 0) || (y && key[i - W] >= 0) || (y < H - 1 && key[i + W] >= 0)) || k < 0 && y > wl) continue;
    a32[i] = k >= 0 ? wd([k >> 16, k >> 8 & 255, k & 255]) : INKW; n32[i] = NW; if (any) g32[i] = glow[i] && k >= 0 ? wd([(k >> 16) * .8, (k >> 8 & 255) * .8, (k & 255) * .8]) : 0xff000000; }
  /* a second, coloured outline: one colour per Form, above and below when there are two */
  if (aura) { const done = a32.slice(), ring = aura.map(C); for (let y = 1, i; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { i = y * W + x; if (done[i] || !(done[i - 1] || done[i + 1] || done[i - W] || done[i + W])) continue; const c = ring[Math.min(ring.length - 1, y * ring.length / H | 0)]; a32[i] = wd(c); n32[i] = NW; g32[i] = wd(c.map(v => v * .7)); } }
  const s = new Sprite(W, H, (ox + offx) / K, (oy + offy) / K, ia, inn, ig); s.up = UP; s.pal = pal; s.who = W0; s.eye = eye; return s;
}
/* pale colours fall to a warm mid tone, deep ones to a cool dark one, so bellies never go muddy */
const shade = c => { const l = clamp((c[0] * .3 + c[1] * .59 + c[2] * .11 - 90) / 130, 0, 1); return [c[0] * mix(.56, .8, l), c[1] * mix(.5, .7, l), Math.min(255, c[2] * mix(.62, .68, l) + mix(18, 8, l))]; };

class Sprite {
  constructor(w, h, ox, oy, A, N, G) { Object.assign(this, { w, h, ox, oy, A, N, G }); this.side = [null, null]; }
  /* canvases for one facing: a albedo, n normal, g glow, s silhouette */
  face(flip) {
    const rim = this.geo ? ART.rim | 0 : 0, k = (flip ? 1 : 0) + rim * 2; if (this.side[k]) return this.side[k];
    /* straight into the finished size: every canvas thrown away is work for later, all at once */
    const { w, h } = this, u = this.up || 1, W = w * u, out = (q, how) => { const big = W > 400 || h * u > 400, D = big ? new ImageData(W, h * u) : Sprite.pad ||= new ImageData(400, 400), Z = big ? W : 400, d = new Uint32Array(D.data.buffer); if (!big) d.fill(0, 0, h * u * Z); for (let y = 0; y < h; y++) { const r = y * u * Z; for (let x = 0; x < w; x++) { let v = q[y * w + (flip ? w - 1 - x : x)]; if (!v) continue; v = how(v); const j = r + x * u; for (let i = 0; i < u; i++) d[j + i] = v; } for (let i = 1; i < u; i++) d.copyWithin(r + i * Z, r, r + W); } const c = canvas(W, h * u); c.getContext('2d').putImageData(D, 0, 0, 0, 0, W, h * u); return c; }, same = v => v, at = D => new Uint32Array(D.data.buffer);
    const A = at(rim ? this.rimlight(rim) : this.A);
    return this.side[k] = { a: out(A, same), n: out(at(this.N), flip ? v => v & 0xffffff00 | Math.min(255, 256 - (v & 255)) : same), g: this.G && out(at(this.G), same), s: out(A, v => v & 0xff000000 | 0x26060c), ox: (flip ? w - this.ox : this.ox) * u, oy: this.oy * u, w: W, h: h * u, u, step: this.step, bound: this.bound };
  }
  /* ART.rim: 0 none, 1 low sun, 2 moon, 3 low sun or moon over pale ground such as snow. An outline effect only: the top edge, just inside the black outline, catches one pixel of light. A dark coat lifts by at most a tenth, all channels alike, so it stays its own colour */
  rimlight(rim) {
    const { w, h } = this, D = new ImageData(new Uint8ClampedArray(this.A.data), w, h), d = D.data, b = new Uint32Array(d.buffer).slice(), ink = v => (v & 0xffffff) === 0x220c12, [r0, g0, b0] = rim > 1 ? [186, 212, 255] : [255, 206, 150];
    for (let i = 0; i < b.length; i++) if (b[i] && !ink(b[i])) { const j = i * 4, L = d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11, q = Math.min(1 + .1 * clamp((150 - L) / 60, 0, 1), 255 / Math.max(d[j], d[j + 1], d[j + 2], 1)); for (let k = 0; k < 3; k++) d[j + k] *= rim > 2 ? 2 - q : q; }
    for (let i = w * 2; i < b.length; i++) if (b[i] && !ink(b[i]) && ink(b[i - w]) && !b[i - 2 * w]) { const j = i * 4; d[j] += (r0 - d[j]) * .7; d[j + 1] += (g0 - d[j + 1]) * .7; d[j + 2] += (b0 - d[j + 2]) * .7; }
    return D;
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
  cobra: { n: [[-13, 5.5, 3], [-7, 4.5, 4.8], [0, 2.5, 5.2], [3.5, -7, 5], [7, -16, 4.6]], leg: 0 },
  croc:  { n: [[-18, .5, 5.5], [-7, -.5, 8], [5, -1, 8.4], [14, -2, 6], [20, -2.5, 5.4]], leg: 5.5 },
  ape:   { n: [[-8, 4, 5.2], [-4, 0, 6.4], [2, -7, 8.2], [5.4, -12.4, 5.4], [8.6, -14.4, 5.8]], leg: 4.6 },
  dove:  { n: [[-9, 2, 3.8], [-4, 1.4, 6.2], [2.4, -1.6, 7.6], [4.6, -9, 4], [7, -13, 4]], leg: 5 },
  stack: { n: [[-1, 4, 8.4], [-.6, -4, 7.8], [0, -12, 7], [.6, -19, 4.6], [2.4, -25, 5.2]], leg: 2.6 },
  titan: { n: [[-13, 1, 7.5], [-4, -1.5, 10], [6, -3.5, 11], [14, -6, 7], [20, -7, 6.6]], leg: 8 },
};
const AT = { eyes: { u: 4, v: -.42, s: 1 }, ears: { u: 3.85, v: -1, s: 1 }, mouth: { u: 4, v: .35, s: 1 }, legs: { u: .35, u2: 2.15, v: .5, s: 1 }, arms: { u: 2.5, v: .45, s: 1 }, tail: { u: 0, v: -.3, s: 1 }, skin: { u: 1.5, v: -1, s: 1 } };
const PATS = ['none', 'stripe', 'spot', 'mask', 'back', 'patch', 'belt', 'socks', 'bandit'];

function spine(B, u) { const i = Math.min(3, Math.floor(clamp(u, 0, 4))), t = clamp(u, 0, 4) - i, a = B.n[i], b = B.n[i + 1]; return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
/* point on the body surface: u along the spine, v −1 top … 1 bottom, side −1…1; returns [x, y, z, r, outward normal] */
/* w turns the point further round the front of the head */
function surf(B, u, v, side = 1, k = .9, w = 0) { const [x, y, r] = spine(B, u), q = v * Math.PI / 2, f = clamp(u - 3, 0, .5) * 1.24 + w; let n = [cos(q) * f, sin(q), cos(q) * side * .82]; const m = 1 / (hyp(...n) || 1); n = n.map(a => a * m); return [x + n[0] * r * k, y + n[1] * r * k, n[2] * r * k, r, n]; }

function skinFn(G, back) {
  const [base, belly, acc] = G.c.map(C), sk = G.parts.skin, lv = G.show?.skin || 0, B = G.body, P0 = G.parts.body, tox = G.toxin || 0;
  const vivid = tox > 5 && sk !== 'star' ? toxic(tox) : null, light = mixc(base, [255, 250, 220], .2);
  /* asked for a colour at a point on the model, so patterns turn with the animal */
  const [ox, oy] = G.off || [0, 0], wide = Math.max(...B.n.map(n => n[2])), seg = B.n.slice(1).map((b, i) => { const a = B.n[i], dx = b[0] - a[0], dy = b[1] - a[1]; return [a[0], a[1], a[2], dx, dy, b[2] - a[2], dx * dx + dy * dy || .01]; });
  return (x, y, z, p) => {
    if (p.shell) { /* plates: s along the back, v from the ridge down to the rim */ const h = p.shell, [A, , , D] = h.P, s = (x - A[0]) * h.d[0] + (y - A[1]) * h.d[1]; let a = h.P[0], b = h.P[1], t = 0; for (let i = 0; i < 3; i++) { a = h.P[i]; b = h.P[i + 1]; const m = (b[0] - a[0]) * h.d[0] + (b[1] - a[1]) * h.d[1], q = (x - a[0]) * h.d[0] + (y - a[1]) * h.d[1]; t = clamp(q / (m || 1), 0, 1); if (q <= m) break; }
      const R = mix(a[3], b[3], t), v = ((x - mix(a[0], b[0], t)) * h.d[1] - (y - mix(a[1], b[1], t)) * h.d[0]) / R; if (v < -.42) return v < -.75 ? h.belly : h.base; const q = s + h.s0 + v * v * 2.2, i = Math.floor(q / h.w); return v < -.42 + 1.9 / R || q - i * h.w < 1.8 && i > 0 ? h.e : h.c[i & 1]; }
    const gx = x, gy = y; if (p.k === 'ring') return Math.floor((x * 1.1 + y + 400) / 4.6) % 2 ? mixc(acc, base, .12) : mixc(base, belly, .5);
    let c = base, v0 = 1; const near = p.k === 'body';
    if (!near && p.k !== 'limb') c = p.c;
    if (near) {
      let best = 1e9, by = 0, br = 1; for (let i = 0; i < 4; i++) { const g = seg[i]; let t = ((x - g[0]) * g[3] + (y - g[1]) * g[4]) / g[6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - g[0] - g[3] * t, yy = g[1] + g[4] * t, ey = y - yy, r = g[2] + g[5] * t, d = Math.sqrt(ex * ex + ey * ey) - r * .5; if (d < best) { best = d; by = yy; br = r; } }
      const v = v0 = (y - by) / br, side = Math.abs(z);
      if (B.dir === 6 && P0 === 'puff' && gx > B.n[3][0] - B.n[3][2] * .55 && gx < B.n[3][0] + B.n[3][2] * .1 && v < .26) return mixc(base, [30, 14, 48], .5); /* from behind, a dark nape where the head ends and the back begins */
      if (v > (B.dir === 6 && P0 === 'strut' ? .8 : G.raw ? G.fam?.step || G.rank?.big ? .16 : .4 : .26)) c = belly; /* a bird's white shirt does not show from behind: two pale flanks look like eyes */ else if (back && (!G.pat || /back|mask/.test(G.pat)) && side < 1.7 && /fur|hide/.test(sk) && !/apple|disc|octo/.test(P0)) c = mixc(base, [16, 8, 40], .42);
      x -= ox; y -= oy; if (G.pat === 'stripe' && v < .3 && sin(x * .8 + side * .25) > .4) c = acc;
      if (G.pat === 'spot' && v < .34) { const q = x + z * .35, cx = Math.floor(q / 5), cy = Math.floor(y / 4.6), ox = hash(cx, cy) * 1.6 + 1.6, oy = hash(cy, cx) * 1.4 + 1.5; if (hyp(q - cx * 5 - ox, y - cy * 4.6 - oy) < 1.6) c = acc; }
      if (G.pat === 'back' && v < -.1 && gx < mix(B.n[2][0], B.n[3][0], .7) && gx > B.n[0][0] - 2) c = acc;
      if (G.pat === 'mask' && gx > B.n[P0 === 'octo' ? 2 : 3][0] + 1 && (v < .1 || P0 === 'titan' || P0 === 'octo')) c = P0 === 'octo' ? belly : acc;
      if (G.pat === 'bandit' && gx > B.n[3][0] + 1) { const [X, Y, R] = B.n[4], h = (gy - Y) / R; if (h > -.62 && h < .3) c = acc; else if (h <= -.62 && h > -.92 && gx > X - R * .2 || h >= .3) c = belly; }
      if (P0 === 'ape' && gx > B.n[4][0] + B.n[4][2] * .12 && Math.abs(gy - B.n[4][1]) < B.n[4][2] * .78) c = belly;
      if (P0 === 'ape' && G.fam?.step && gx < B.n[4][0] + 9 && gy > B.n[3][1] && gx - mix(B.n[1][0], B.n[3][0], clamp((B.n[1][1] - gy) / (B.n[1][1] - B.n[3][1] || 1), 0, 1)) > B.n[2][2] * .42) c = belly; /* a grown ape has a pale chest, or it is a dark column */
      if (G.raw && (G.fam?.step || G.rank?.big) && !back && !/apple|disc|octo|ape/.test(P0) && !/mask|bandit/.test(G.pat)) { const [X, Y, R] = B.n[4]; if (gx > X - R * .1 && gy > Y + R * .02 && gy < Y + R * 1.1) c = belly; } /* a grown one has a pale muzzle: the face is found first, even at night */
      if (G.parts.feat === 'cab' && v > -.46 && v <= .1 && gx < B.n[3][0] + 2) c = (Math.floor(gx / 4.4 + 60) + (v > -.18)) % 2 ? [28, 24, 40] : [255, 250, 240];
      if (G.pat === 'belt') { const m = mix(B.n[1][0], B.n[2][0], .55), h = (B.n[3][0] - B.n[0][0]) * .15; if (Math.abs(gx - m) < h) c = acc; }
      if (G.pat === 'patch') for (const [u, w, r] of [[0, -.5, .95], [2.1, .1, .85], [4, -.75, .8]]) { const [a, b, q] = spine(B, u); if (hyp(gx - a, gy - b - w * q, u > 3 ? z * .6 : 0) < q * r) c = acc; }
      if (G.cuts && v > -.62 && v < .2) { const m = mix(B.n[1][0], B.n[2][0], .4), d = gx - m + v * br * .45, w = Math.max(3.6, br * .62); if (Math.abs(d) < w * 1.5 && Math.abs(d / w - Math.round(d / w)) < .24) c = G.cuts; }
      if (vivid && sin(x * .55 - y * .55) > .5) c = vivid;
    }
    if (p.k === 'limb' && G.pat === 'socks' && !G.fam?.step) c = acc;
    /* bold marks on flat colour: a few big shapes per animal, never texture */
    const q = x + z * .3, cell = (w2, h2) => { const row = Math.floor(y / h2), X = q / w2 + (row & 1) * .5, cx = Math.floor(X); return [X - cx - .5, y / h2 - row - .5, cx, row]; };
    if (sk === 'hide' && near && lv >= 1 && v0 < -.62 + Math.min(lv, 4) * .09 && c === base) c = mixc(base, [16, 8, 40], .3); else if (sk === 'hide' && near && !G.pat && c === base && v0 < -.5 && v0 > -.86) c = light;
    if (sk === 'cob' && near && v0 < .5) { const [u, w] = cell(6.4, 4.8); c = Math.abs(u) < .37 && Math.abs(w) < .35 ? base : acc; }
    if (sk === 'fur' && near && !G.pat && !G.mix && c === base && v0 < -.12 + sin((x + z) * 1.9) * .22) c = base[2] > base[0] ? [base[0] * .8, base[1] * .82, base[2] * .92] : [base[0] * .95, base[1] * .82, base[2] * .8];
    if (sk === 'scale' && G.parts.feat !== 'kettle') { const [u, w] = cell(5.4, 4.6); if (near && v0 < .3 && Math.abs(u) + Math.abs(w) < .36 + Math.min(lv, 4) * .05) c = acc; }
    else if (sk === 'plate' && near) { if (v0 < .3) c = mixc(base, [40, 24, 50], .35); }
    else if (sk === 'apple' && near) { if (y > 5 + sin(Math.atan2(z, x) * 5) * 1) c = mixc(base, belly, .5); else c = base; }
    else if (sk === 'cactus') { c = near && Math.abs(Math.atan2(z, -y + 6)) % .9 < .28 ? mixc(base, belly, .6) : base; }
    else if (sk === 'cone') { if (near && v0 < .3 && gx < B.n[3][0]) c = mixc(base, [50, 24, 30], .5); }
    else if (sk === 'jelly') { if (near && v0 < -.25) c = belly; }
    else if (sk === 'star') { if (near || p.k === 'limb') c = near && v0 > .26 ? mixc(base, belly, .4) : mixc(base, [34, 24, 110], .6); }
    else if (sk === 'slick' && lv >= 1 && near && !/apple|disc|octo/.test(P0)) { /* grown poison skin wears bands, wider each time */ const tall = P0 === 'ape', u = tall ? (gy - B.n[3][1]) / (B.n[0][1] + B.n[0][2] - B.n[3][1]) * 3 + 3 : (gx - B.n[0][0] + B.n[0][2] + Math.abs(v0) * 1.6) / (B.n[3][0] - B.n[0][0] + B.n[0][2]) * 3; c = !tall && v0 > .4 || (tall || gx < B.n[3][0] + B.n[3][2] * .5) && ((u % 1) + 1) % 1 < .3 + Math.min(lv, 5) * .06 ? toxic(8 + lv * 2) : [38, 26, 50]; }
    else if (sk === 'slick') { const [u, w] = P0 === 'titan' ? cell(12, 9.5) : cell(Math.max(7, wide * 1.15), Math.max(5.4, wide * .95)); const d = near ? hyp(u * 1.1, w) : 1; if (near && v0 > .26) c = toxic(8 + lv * 2); else if (d < .24 + lv * .02) c = toxic(8 + lv * 2); else if (d < .46 || p.k === 'limb') c = [38, 26, 50]; }
    if (G.perks && near) { const H = G.perks, T = G.tint || ((k, q) => q), V = k => H[k] && clamp(H[k].v || H[k].n || +H[k], 1, 3), u = (gx - B.n[0][0]) / (B.n[3][0] - B.n[0][0] || 1);
      if (H.chew && v0 > .14 - V('chew') * (G.fam?.step ? .04 : .2) && u < .85) c = belly;
      if (H.herd && u < .1 + V('herd') * (G.fam?.step ? .03 : .12)) c = T('herd', [255, 250, 236]);
      if (H.wander && !G.form?.length && !G.fam?.step && v0 < .3 && u > .16 && u < .86) { const q = (x + Math.abs(y + 1) * .9) % 10; if ((q + 10) % 10 < 2.6 + V('wander') * (G.form?.length ? .6 : 1.2)) c = T('wander', [255, 244, 214]); }
      if (H.ambush && v0 < .34) { const q = x + z * .35, cx = Math.floor(q / 6.6), cy = Math.floor(y / 5.6); if (Math.hypot((q - cx * 6.6 - 3.3) * .8, y - cy * 5.6 - 2.8) < 1.7 + V('ambush') * .6 && (cx + cy) % 2) c = T('ambush', [70, 84, 44]); }
      if (H.bloodt) { if (u > .6 - V('bloodt') * .16 && v0 > -.25) c = T('bloodt', [178, 30, 46]); else if (v0 < .1 && u > .2 && Math.abs((x + y * .5) % 4.4) < 1.1 && u < .55) c = mixc(belly, [255, 255, 255], .4); }
      if (H.scav && !/apple|disc|octo/.test(P0) && gx > B.n[4][0] - B.n[4][2] * .8) c = T('scav', [236, 96, 92]);
      if (H.night && v0 < -1.05 + V('night') * .32) c = mixc(base, [20, 18, 62], .62);
      if (H.warn && G.fam?.step) { const q = ((x + Math.abs(z) * .2) % 10 + 10) % 10; if (gx < B.n[3][0] + 1 && v0 < .5 && q < 4.8) c = T('warn', q < 2.6 ? [255, 206, 48] : [38, 28, 46]); } /* bands on the coat, not instead of it */
      else if (H.warn && gx < B.n[3][0] + 1) { const q = ((x + Math.abs(z) * .2) % 7.6 + 7.6) % 7.6; c = q < 4.6 - V('warn') * .9 ? G.form?.length && G.rank?.voice !== 'warn' ? base : T('warn', [255, 206, 48]) : T('warn', [38, 28, 46]); } }
    if (p.k === 'limb' && G.perks?.wander && (!G.fam?.step || gy > B.n[1][1] + B.n[1][2] * .75 + B.leg * .5)) c = G.tint('wander', [255, 244, 214]);
    if (p.k === 'limb' && G.perks?.warn && (G.perks.warn.v || G.perks.warn.n || +G.perks.warn) >= 2 && !G.fam?.step) c = G.tint('warn', [38, 28, 46]);
    return c;
  };
}
const toxic = t => mixc([255, 214, 40], [255, 60, 120], clamp((t - 6) / 10, 0, 1));

/* ---------- plants. t: traits, so thorns, poison and height are visible ----------
   Food and undergrowth are painted straight onto the same big-pixel grid as the animals, in a four-tone ramp with an
   outline of their own dark hue, so they are clear to read but always sit behind the ink-lined creatures. */
const ramp = (c, hi) => [mixc(c, [18, 14, 62], .58), mixc(c, [24, 34, 92], .3), c, mixc(c, hi, .55), hi];
class Paint {
  constructor(r, w = 76, h = 72) { this.w = w; this.h = h; this.X = w >> 1; this.Y = h - 8; this.c = Array(this.w * this.h).fill(null); this.gl = new Uint8Array(this.w * this.h); this.r = r; }
  set(x, y, c, g) { x = Math.round(x) + this.X; y = Math.round(y) + this.Y; if (x < 1 || y < 1 || x > this.w - 2 || y > this.h - 2 || !c) return this; const i = y * this.w + x; this.c[i] = c; this.gl[i] = g ? 1 : 0; return this; }
  /* a rounded mass of leaves: scalloped edge, light from the upper left, small leaf marks */
  clump(cx, cy, rx, ry, R, k = 1) { const q = this.r() * 9; for (let y = -Math.ceil(ry) - 1; y <= ry + 1; y++) for (let x = -Math.ceil(rx) - 1; x <= rx + 1; x++) { const a = Math.atan2(y, x), d = hyp(x / rx, y / ry), e = 1 + .13 * sin(a * 6 + q); if (d > e) continue; const X = Math.round(cx + x), Y = Math.round(cy + y), leaf = ((X + (Y >> 1) * 3) % 5 + 5) % 5, l = -(x / rx * .42 + y / ry * .82) + (leaf === 0 ? .34 : leaf === 1 ? -.3 : 0) * k; this.set(X, Y, R[l > .74 ? 4 : l > .3 ? 3 : l > -.22 ? 2 : l > -.66 ? 1 : 0]); } return this; }
  /* a tapering stroke through a bent line; lit on its upper edge */
  blade(x, y, x2, y2, bend, w, R, tip) { const n = Math.ceil(hyp(x2 - x, y2 - y) * 1.5) + 2, mx = (x + x2) / 2, my = (y + y2) / 2 - bend; for (let i = 0; i <= n; i++) { const u = i / n, X = (1 - u) ** 2 * x + 2 * u * (1 - u) * mx + u * u * x2, Y = (1 - u) ** 2 * y + 2 * u * (1 - u) * my + u * u * y2, W = Math.max(0, w * (1 - u * u)); for (let j = 0; j <= W; j++) this.set(X, Y + j, tip && u > .8 ? tip : R[j === 0 ? u > .35 ? 3 : 2 : j >= W - .5 && W > 1 ? 1 : 2]); } return this; }
  ball(x, y, r, c, g) { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (hyp(i, j) <= r + .2) this.set(x + i, y + j, i + j < -r * .5 ? mixc(c, [255, 255, 235], .5) : i + j > r * .7 ? mixc(c, [50, 14, 80], .4) : c, g); return this; }
  rect(x, y, w, h, f) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, typeof f === 'function' ? f(i, j) : f); return this; }
  /* one flat piece, [x, y, tone] each: it cuts a dark rim into whatever it covers, so big shapes stay apart */
  part(L, rim) { const S = new Map(); for (const [x, y, c, g] of L) { const X = Math.round(x) + this.X, Y = Math.round(y) + this.Y; if (c && X > 1 && Y > 1 && X < this.w - 2 && Y < this.h - 2) S.set(Y * this.w + X, [c, g]); } for (const i of S.keys()) for (const j of [i - 1, i + 1, i - this.w, i + this.w]) if (!S.has(j) && this.c[j]) { this.c[j] = rim; this.gl[j] = 0; } for (const [i, [c, g]] of S) { this.c[i] = c; this.gl[i] = g ? 1 : 0; } return this; }
  /* a smooth mass: a lit cap, one flat tone, one hard shade */
  blob(cx, cy, rx, ry, R, g) { const L = []; for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) { const u = x / (rx + .3), v = y / (ry + .3); if (u * u + v * v > 1) continue; const l = -u * .5 - v * .8; L.push([cx + x, cy + y, R[l > .52 ? 3 : l < -.4 ? 1 : 2], g]); } return this.part(L, R[0]); }
  /* a fat leaf from a to b, bent upward; its upper half is lit */
  leaf(x, y, x2, y2, w, R, bend = 0, tip = 0) { const L = new Map(), n = Math.ceil(hyp(x2 - x, y2 - y) * 2) + 2, mx = (x + x2) / 2, my = (y + y2) / 2 - bend; for (let i = 0; i <= n; i++) { const u = i / n, q = 1 - u, X = q * q * x + 2 * u * q * mx + u * u * x2, Y = q * q * y + 2 * u * q * my + u * u * y2, dx = 2 * q * (mx - x) + 2 * u * (x2 - mx), dy = 2 * q * (my - y) + 2 * u * (y2 - my), d = hyp(dx, dy) || 1, W = w * Math.pow(sin(Math.PI * (.12 + u * .86)), .8), s = dx < 0 ? -1 : 1; for (let j = -W; j <= W; j += .5) { const a = Math.round(X - dy / d * j * s), b = Math.round(Y + dx / d * j * s); L.set(a + ',' + b, [a, b, tip && u > .84 ? tip : R[j < 0 ? 3 : j > W * .45 ? 1 : 2]]); } } return this.part([...L.values()], R[0]); }
  /* bites out of the crown; the bitten edge is pale */
  bite(R) { let x0 = 99, x1 = 0, y0 = 99; const { w, c } = this; c.forEach((q, i) => { if (q) { const x = i % w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, i / w | 0); } }); const W = x1 - x0, H = this.Y - y0, r = Math.max(3, Math.min(W * .2, H * .32)); const hit = (x, y) => [[x0 + W * .3, y0 + r * .1], [x0 + W * .56, y0 + r * .55], [x0 + W * .82, y0 + r * .1], [x1 + 1, y0 + r * 1.5], [x0 - 1, y0 + r * 1.6]].some(([a, b]) => hyp(x - a, y - b) < r); const cut = c.map((q, i) => q && hit(i % w, i / w | 0)); cut.forEach((k, i) => { if (k) { c[i] = null; this.gl[i] = 0; } }); cut.forEach((k, i) => { if (!k && c[i] && (cut[i - 1] || cut[i + 1] || cut[i - w])) c[i] = R[4]; }); for (const a of [-.62, .55, .8]) this.set(a * W * .5, 0, R[3]).set(a * W * .5 + 1, 0, R[2]); return this; }
  /* eaten to the stump: short chewed stalks, dull, with a few crumbs left */
  bare(R) { const { w, c } = this; let y0 = 99; c.forEach((q, i) => { if (q) y0 = Math.min(y0, i / w | 0); }); const h = clamp((this.Y - y0) * .34, 4, 8); c.forEach((q, i) => { if (!q) return; const x = i % w, up = this.Y - (i / w | 0); if (up > h - [0, 0, 0, 3, 3, 1, 1, 1, 4, 4][x % 10]) { c[i] = null; this.gl[i] = 0; } }); c.forEach((q, i) => { if (q) c[i] = c[i - w] ? mixc(q, [112, 84, 78], .4) : mixc(R[4], [255, 236, 190], .5); }); return this.set(-9, 0, R[3]).set(-8, 0, R[2]).set(10, 0, R[3]); }
  /* line: outline strength, 0 for undergrowth that should melt into the ground */
  done(depth, line, tint) { const { w, h, c } = this; let x0 = w, x1 = 0, y0 = h, y1 = 0; c.forEach((q, i) => { if (q) { x0 = Math.min(x0, i % w); x1 = Math.max(x1, i % w); y0 = Math.min(y0, i / w | 0); y1 = Math.max(y1, i / w | 0); } }); if (x1 < x0) x0 = x1 = y0 = y1 = 1; x0--; y0--; const W = x1 - x0 + 2, H = y1 - y0 + 2, A = new ImageData(W, H), N = new ImageData(W, H), G = new ImageData(W, H), ink = mixc(tint, [16, 10, 44], line), gone = 0; let any = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y + y0) * w + x + x0, j = (y * W + x) * 4; let q = c[i]; if (!q && line && (c[i - 1] || c[i + 1] || c[i + w] || (c[i - w] && y < H - 1))) q = ink; if (!q) continue; A.data.set([...q, 255], j); N.data.set([128, 84, depth * 255, 255], j); if (this.gl[i] && c[i]) { any = 1; G.data.set([...q.map(v => v * .7), 255], j); } else G.data[j + 3] = 255; }
    const s = new Sprite(W, H, this.X - x0 + .5, this.Y - y0 + 1 + gone, A, N, any ? G : null); s.up = UP; return s; }
}
const ITEM = {
  forest: [{ s: [96, 62, 44], c: [150, 104, 62], C: [206, 164, 104], d: [96, 62, 46], b: [226, 142, 52], B: [255, 212, 120], a: [164, 84, 40] }, ['...ks...', '..kks...', '.kCCcck.', 'kCcCcccd', 'kddddddk', '.kBbbak.', '.kBbbak.', '.kbbaak.', '..kbak..', '...kk...']],
  desert: [{ s: [246, 206, 120], b: [150, 48, 52], B: [255, 170, 120], a: [98, 28, 50], m: [190, 74, 56] }, ['..kkkk..', '.ksssak.', '.kkskkk.', 'kmBmbbak', 'kBmmbbak', 'kBmbbbak', 'kmmbbaak', '.kmbbak.', '.kbbaak.', '..kkkk..']],
  beach: [{ b: [150, 96, 62], B: [206, 150, 98], a: [102, 60, 50], w: [255, 252, 240], W: [214, 226, 232] }, ['..kkkkk..', '.kBBbbak.', 'kBBbbbbak', 'kBbkbkbak', 'kbbbbbbak', 'kbbbkbaak', '.kbbbaak.', '..kkkkk..'], ['..kkkkk..', '.kwwwwwk.', 'kwwWWWwwk', 'kBwwwwwak', 'kBbbbbaak', '.kbbbaak.', '..kkkkk..']],
  city: [{ c: [214, 140, 70], C: [246, 190, 104], y: [255, 224, 128], r: [220, 66, 58], p: [226, 178, 116], P: [252, 220, 160], d: [168, 116, 70] }, ['.kkkkkkkk.', 'kCCcCCccCk', 'kyyyyyyyyk', '.kyrryyyk.', '.kyrryryk.', '..kyyyyk..', '..kyryyk..', '...kyyk...', '...kykk...', '....k.....'], ['..kkk...', '.kPPpk..', '.kPpdk..', '..kppk..', '.kPppdk.', 'kPPpdpk.', 'kPpppdk.', '.kpddk..', '..kkk...']],
  mountain: [{ t: [232, 178, 112], b: [150, 88, 56], a: [92, 50, 46] }, ['...kk...', '..ktbk..', '.kbaatk.', 'ktbtbaak', 'kaatbtbk', 'ktbaatbk', 'kbtbtbak', 'ktaatbak', '.kbtbak.', '..kaak..', '...kk...']],
};
/* a pixel map onto the paint: A a L the accent and its shades, G g H the leaf, w white, y yellow, r red, k ink. flat: no rim */
const petal = x => { const P = [mixc(x, [40, 12, 80], .66), mixc(x, [70, 14, 80], .34), x, mixc(x, [255, 255, 255], .5)]; P.A = P[2]; P.a = P[1]; P.L = P[3]; return P; };
const stamp = (p, M, X, Y, P, R, flat) => { const C = { w: [255, 250, 236], y: [255, 214, 104], r: [226, 52, 80], k: [34, 16, 44], G: R[2], g: R[1], H: R[3], A: P.A, a: P.a, L: P.L, F: P.F, f: P.f, ...(P.r ? { r: P.r } : {}) }, L = []; M.forEach((l, j) => [...l].forEach((c, i) => c !== '.' && L.push([X + i, Math.round(Y) + j, C[c]]))); if (flat) for (const q of L) p.set(...q); else p.part(L, [34, 16, 44]); return p; };
const CHIMERA = 'snap jug hare para tiger'.split(' ');
const PIX = {
  /* the chimeras: heads are pixel maps, stems and leaves are drawn. st: half, bare, regrow; f: 0 rest, 1 blink, 2 the trick, 3 the strike at whoever is grazing on it */
  /* a dragon on a stalk: petals for a crest, leaves for wings */
  snap(p, k, H, R, x, r, b, n, st, f) { const D = [R[0], R[0], R[1], R[2]], P = petal(x), T = Math.round((st === 'regrow' ? -7 : st === 'bare' ? -8 : f === 3 ? -10 : -15) * k * H), go = f === 3 && st !== 'regrow' && st !== 'bare' ? Math.round(7 * k) : 0, full = !st || st === 'evolved', w = st === 'regrow' ? .55 : 1;
    if (st !== 'bare') { p.leaf(-1, -5 * k, -12.4 * k * w, -14 * k * w, 2.6 * k * w, D, 3 * k); if (full) p.leaf(1, -5 * k, 11 * k, -8 * k, 2.2 * k, D, 5 * k); }
    p.leaf(0, 0, -11 * k * w, -2 * k, 1.8 * k, R, 4 * k).leaf(0, 0, 11 * k * w, -1.6 * k, 1.8 * k, R, 4 * k); const L = []; for (let y = 0; y >= T; y--) { const u = y / T, X = -3.4 * k * sin(u * 3.1) - 1 + go * u * u; for (let i = -1; i <= 1 + (u < .3); i++) L.push([X + i, y, R[i < 0 ? 3 : i ? 1 : 2]]); } p.part(L, R[0]); if (st !== 'bare' && !go) for (const u of [.34, .62]) p.set(-3.4 * k * sin(u * 3.1) - 3, u * T, x).set(-3.4 * k * sin(u * 3.1) - 4, u * T - 1, x);
    if (st === 'regrow') return stamp(p, ['.g..g..', '.gAAg..', 'gAwkAA.', 'gAkkAAA', '.gAAAk.', '..gggg.'], -4, T - 4, P, R); if (st === 'bare') return stamp(p, ['..aa......', '.aAAAaa...', 'aAwkAAAAA.', 'aAkkAAAAkA', '.aAAkkkkk.', '..aAAAAA..'], -5, T - 4, P, R);
    if (full) for (const [i, j, q] of [[-7, 4, 2.4], [-8, -.6, 2.6], [-6.4, -5, 2.6]]) p.blob(i + go, T + j - 1, q, q, [P[1], P[1], P[2], P[3]]); else p.blob(-6 + go, T - 1, 2, 2, [P[1], P[1], P[2], P[3]]);
    stamp(p, f > 1 ? ['..gg......AA...', '...gg...AALLA..', '.gg.AAALLLAAkA.', '..gAALLAAAAAAAA', '.aAAwwkAAwkwkkw', '.aAAwkkAyy.....', '.aAAAAAyrr.....', '.aaAAAyyrr.....', '..aAAAyyrrrw.w.', '..aaAAAyyyyyyy.', '...aaaAAAAAAAa.', '.....aaaaaaa...'] : ['..gg...........', '...gg..........', '.gg.AALLL..AA..', '..gAALLAAALLLA.', f === 1 ? '.aAAAAAAAAAAkA.' : '.aAAwwkAAAAAkA.', f === 1 ? '.aAAkkkAAAAAAAA' : '.aAAwkkAAAAAAAA', '.aAAAAAAAAAAAAA', '.aAAkkkwkkwkkw.', '..aAAyyyyyyyy..', '...aaAAAAAAa...'], -5 + go, T - 7, P, R); },
  /* a pitcher plant that is a pitcher: what is left in it is what is left to eat */
  jug(p, k, H, R, x, r, b, n, st, f) { const D = [R[0], R[0], R[1], R[2]], P = petal(x), small = st === 'regrow', w = small ? 3 : 6, h = small ? 6 : Math.round(15 * H), y0 = -3, lv = { half: .42, bare: 0, regrow: .5 }[st] ?? .86, glass = [204, 236, 232], q = small ? .6 : 1, slosh = f > 1 ? 1 : 0;
    p.leaf(0, 0, -9 * k * q, -8 * k * q, 1.8 * k * q, D, 2 * k).leaf(0, 0, 10 * k * q, -7 * k * q, 1.8 * k * q, D, 2 * k); if (!small) { const L = []; for (let a = -1.4; a <= 1.5; a += .12) for (let e = 0; e < 2; e++) L.push([w - 1 + cos(a) * (4.4 + e), y0 - h * .56 + sin(a) * (4 + e), R[e && a < 0 ? 3 : 1 + e]]); p.part(L, R[0]); }
    const L = [], W = j => w - (j < 2 ? 2 - j : 0) - (j > h * .7 && !small ? 1 : 0); for (let j = 0; j <= h; j++) for (let i = -W(j); i <= W(j); i++) { const wet = j <= h * lv + (slosh ? (i > 0 ? 1 : -1) : 0) && lv, top = wet && j + 1 > h * lv + (slosh ? (i > 0 ? 1 : -1) : 0), e = i <= -W(j) + 1; L.push([i, y0 - j, i === -W(j) + 2 && j > 2 && j < h - 2 ? [255, 255, 255] : wet ? top ? P[3] : i > W(j) - 2 ? P[1] : P[2] : e ? [240, 255, 250] : i > W(j) - 2 ? mixc(glass, [60, 90, 130], .35) : mixc(glass, R[3], .25)]); } p.part(L, R[0]);
    const T = y0 - h; if (small) return p.leaf(0, T, 5, T - 3, 1.4, R); const lip = []; for (let i = -w - 1; i <= w; i++) lip.push([i, T, R[i < 0 ? 3 : 2]], [i, T + 1, P[i % 2 ? 1 : 2]]); lip.push([-w - 2, T - 1, R[3]], [-w - 1, T - 1, R[3]]); p.part(lip, R[0]); if (st !== 'bare') { const u = f === 2 ? 2 : 7; if (f === 3) { p.leaf(w - 1, T - 1, w + 7, T - 8, 2.6, R, 1); for (const [i, j, q] of [[-10, -1, 1.9], [-6, -7, 2.3], [1, -10, 1.8], [-1, -3, 2.6]]) p.blob(i, T + j, q, q, [P[1], P[1], P[2], P[3]]); } else p.leaf(w - 1, T - 1, st === 'half' ? 1 : -4, T - u, 2.6, R, 3); }
    const Y = y0 - Math.round(h * .5), E = f === 1 || st === 'bare', ink = [34, 16, 44]; for (const i of [-3, 2]) { p.rect(i, Y + (E ? 1 : 0), 2, E ? 1 : 2, ink); if (!E) p.set(i, Y, [255, 255, 255]); } if (st === 'bare') p.rect(-1, Y + 4, 2, 1, ink); else if (f > 1) p.rect(-1, Y + 3, 2, 2, [150, 30, 60]); else p.rect(-1, Y + 3, 2, 1, ink); if (lv > .5) for (const [i, j] of [[3, 3], [-2, 1.6], [1, 11]]) p.set(i, y0 - j - slosh, P[3]); if (st === 'half' || st === 'bare') p.rect(9, 0, 3, 1, x).set(-w - 2, T + 3, x);
    p.leaf(0, 1, -11 * k, -2 * k, 1.9 * k, R, 4 * k).leaf(0, 1, 11 * k, -2 * k, 1.9 * k, R, 4 * k); },
  /* two pads for ears, a hare underneath */
  hare(p, k, H, R, x, r, b, n, st, f) { const P = petal(x), ink = [255, 246, 210]; if (f === 3 && st !== 'regrow') for (let i = 0; i < 11; i++) { const a = Math.PI * (.04 - i * .108), c = cos(a), z = sin(a); p.leaf(c * 5 * k, -7 * k + z * 6 * k, c * 13 * k, -8 * k + z * 14.5 * k, 1.1, [[150, 120, 90], [226, 206, 160], ink, [255, 255, 255]]); } const ear = (X, Y, h, lean, w = 2.7 * k) => { const L = []; for (let j = 0; j <= h; j++) { const u = j / h, W = w * Math.pow(sin(Math.PI * (.16 + u * .8)), .6), c = X + lean * u; for (let i = -Math.round(W); i <= Math.round(W); i++) L.push([c + i, Y - j, Math.abs(i) < W * .45 && u > .2 && u < .8 ? mixc(x, R[2], .35) : R[i < -W * .5 ? 3 : i > W * .5 ? 1 : 2]]); } p.part(L, R[0]); }, up = st === 'regrow' ? 0 : Math.round(6 * k), h = 10 * k * H, y0 = Math.round(-12 * k) - up, B = Math.round(6.6 * k);
    if (st === 'regrow') { ear(-3 * k, y0 - 2, 5 * k, -1, 1.8 * k); ear(3 * k, y0 - 2, 5 * k, 1, 1.8 * k); } else if (st === 'bare') { p.blob(-3 * k, y0 - 2, 2 * k, 1.8, [R[0], R[2], R[4], R[4]]).blob(3 * k, y0 - 2, 2 * k, 1.8, [R[0], R[2], R[4], R[4]]); } else { ear(3 * k, y0 - 2, st === 'half' ? 4 : h, f > 1 ? 6 * k : 2 * k); ear(-3 * k, y0 - 2, h * 1.1, f === 3 ? -6 * k : -2 * k); if (st !== 'half') p.blob((f === 3 ? -9 : -5) * k, y0 - 3 - h * 1.1, 2, 1.7, P); else p.blob(3.4 * k, y0 - 6, 2, 1, [R[0], R[4], R[4], R[4]]); if (n) p.blob(5 * k + (f > 1 ? 4 * k : 0), y0 - 2 - h, 2, 1.7, P); }
    if (up) p.blob(0, -5 * k, 6 * k, 6 * k, R).blob(-6 * k, -7 * k, 2.4 * k, 3 * k, R).blob(6 * k, -7 * k, 2.4 * k, 3 * k, [R[0], R[0], R[1], R[2]]); p.blob(-5 * k, -2 * k, 3.4 * k, 2.4 * k, R).blob(5 * k, -2 * k, 3.4 * k, 2.4 * k, [R[0], R[0], R[1], R[2]]).blob(0, -8 * k - up, B, 5.6 * k, R); for (const [i, j] of [[-B + 1, -11 * k - up], [B - 1, -10 * k - up], [-5 * k, -2 * k], [5 * k, -2 * k], [0, -13 * k - up], ...(up ? [[-2, -6 * k], [2, -4 * k], [-6 * k, -8 * k], [6 * k, -7 * k]] : [])]) p.set(i, j, ink);
    const Y = Math.round(-10.6 * k) - up, E = f === 1 || st === 'bare'; stamp(p, [E ? '...........' : '.kkk...kkk.', E ? '.kkk...kkk.' : '.kwk...kwk.', E ? 'k...k.k...k' : '.kkk...kkk.', f > 1 ? '....AAA....' : '.AA.....AA.', '...wwAww...', '...wkkkw...', '....wkw....', '....www....'], -5, Y, P, R, 1); },
  /* a crane that never leaves: beak, crest and all on one stem */
  para(p, k, H, R, x, r, b, n, st, f) { const D = [R[0], R[0], R[1], R[2]], P = petal(x), blue = [[34, 30, 110], [50, 66, 190], [74, 120, 246], [150, 200, 255]], T = Math.round((st === 'regrow' ? -9 : f === 3 ? -9.5 : -17) * k * H), go = f === 3 && st !== 'regrow' ? Math.round(6 * k) : 0, full = !st || st === 'evolved', w = st === 'regrow' ? .5 : 1;
    if (st !== 'bare') { p.leaf(0, 0, -10 * k * w, -15 * k * w, 3 * k * w, D, 3 * k); if (st !== 'half') p.leaf(0, 0, 9 * k * w, -12 * k * w, 2.8 * k * w, D, 3 * k); } p.leaf(0, 0, -12 * k * w, -4 * k, 2.2 * k, R, 5 * k).leaf(0, 0, 12 * k * w, -3.6 * k, 2.2 * k, R, 5 * k); const L = []; for (let y = 0; y >= T; y--) { const X = -2.4 * k * sin(y / T * 3.1) + go * (y / T) ** 2; for (let i = -1; i <= 1; i++) L.push([X + i, y, R[i < 0 ? 3 : i ? 1 : 2]]); } p.part(L, R[0]);
    const Y = T, c = full ? [[-7, -8, 2], [-2.4, -11, 2.2], [3, -10.4, 2]] : st === 'half' ? [[-7, -8, 2]] : st === 'regrow' ? [[-3, -5, 1.4], [0, -6, 1.4]] : []; for (const [i, j, q] of c) p.leaf(go - 1, Y - 1, go + i + (f === 2 ? -1.6 : go ? -3 : 0), Y + j, q, P); if (full) p.leaf(go, Y - 1, go + (go ? 3 : 7.6), Y - 8 - (f === 2), 1.5, blue);
    const e = f === 1 ? 'k' : 'w', bk = go ? ['..GGGG.......', '.GHHGGGG.....', 'GHkkGGGrr....', 'GHkwGGrrrr...', 'gGGGGrrkrrr..', '.gGGGGrrkrrr.', '..gggg.rrkrr.', '........rrkrr', '.........rrkr', '...........rr'] : f === 2 ? ['..GGGG...........', '.GHHGGGG....rrrr.', 'GHkkGGGrrrrrrr...', 'GHk' + e + 'GGrryy.......', 'gGGGGrryyy.......', '.gGGGGrrrrrrr....', '..gggg....rrrr...'] : ['..GGGG...........', '.GHHGGGG.........', 'GHkkGGGrrrr......', 'GHk' + e + 'GGrrrrrrrrr..', 'gGGGGkkkkkkkkkkrr', '.gGGGGrrrrrr.....', '..gggg...........']; stamp(p, st === 'regrow' ? ['.GGG....', 'GHkGr...', 'GGGGrrr.', '.gg.....'] : bk, st === 'regrow' ? -3 : go - 4, Y - 3, { ...P, r: [238, 84, 110] }, R); },
  /* the lily that growls */
  tiger(p, k, H, R, x, r, b, n, st, f) { const P = petal(x), D = [R[0], R[0], R[1], R[2]], T = Math.round((st === 'regrow' ? -8 : st === 'bare' ? -13 : f === 3 ? -11 : -17) * k * H), go = f === 3 && st !== 'regrow' ? Math.round(6 * k) : 0, w = st === 'bare' ? .7 : 1, ink = [58, 24, 44], q = [P[1], P[1], P[2], P[3]]; p.leaf(0, 0, -8.4 * k * w, -9 * k * w, 1.8 * k, D, 1).leaf(0, 0, 8.4 * k * w, -9 * k * w, 1.8 * k, D, 1).leaf(0, 0, -11.6 * k * w, -2.6 * k, 1.9 * k, R, 4 * k).leaf(0, 0, 11.6 * k * w, -2.6 * k, 1.9 * k, R, 4 * k); const L = []; for (let y = 0; y >= T; y--) for (let i = -1; i <= 1; i++) L.push([i + go * (y / T) ** 2, y, R[i < 0 ? 3 : i ? 1 : 2]]); p.part(L, R[0]);
    const Y = T - 4, all = [[-90, 11], [-152, 12.4], [-28, 12.4], [152, 11.4], [28, 11.4]], got = st === 'half' ? [all[1], all[3]] : st === 'bare' ? [] : all, s = st === 'regrow' ? .5 : f > 1 ? 1.08 : 1; for (const [a, l] of got) { const c = cos(a / 180 * Math.PI), z = sin(a / 180 * Math.PI); p.leaf(go + c * 2, Y + z * 2, go + c * l * s, Y + z * l * s, 3.1 * (s < .6 ? .7 : 1), q, 0); if (s > .6) for (const u of [.62, .8]) for (let j = -1; j <= 1; j++) p.set(go + c * l * u - z * j, Y + z * l * u + c * j, ink); }
    const E = f === 1 || st === 'bare'; stamp(p, ['.AA...AA.', 'AkAAkAAkA', 'AAAkAkAAA', E ? 'AAAAAAAAA' : 'AkkAAAkkA', E ? 'kkkAAAkkk' : 'kywAAAwyk', 'AAwkkkwAA', 'kwwwkwwwk', f > 1 ? '.wkrrrkw.' : '.wkwwwkw.', f > 1 ? '..krrrk..' : '..wwwww..', f > 1 ? '..kwkwk..' : '.........'], go - 4, Y - 4, P, R); },
  /* the city's own: a bin somebody forgot to empty, with a garden in it; mushrooms that took over a lamp's job; thistles that lifted the kerb */
  bin(p, k, H, R, x, r, b, n, st, f) { if (f > 1 && !/half|bare|regrow/.test(st)) for (const [i, j, q] of f === 2 ? [[1, -20, 2.6]] : [[-4, -22, 2.8], [6, -22, 2.6], [1, -24.6, 3.8]]) p.blob(i * k, j * k * H, q * k, q * k * .86, [[92, 120, 40], [150, 184, 60], [196, 226, 96], [236, 250, 160]]); const g = [[22, 50, 62], [44, 104, 74], [88, 160, 82], [156, 210, 104]]; if (st === 'regrow') k /= .56; const w = Math.round(7.4 * k), h = Math.round(12 * k * H); if (st === 'regrow') p.leaf(-1, -h, -4 * k, -h - 5 * k, 1.6 * k, g).leaf(1, -h, 5 * k, -h - 4 * k, 1.6 * k, g); else if (st !== 'bare') { p.leaf(-2 * k, -h, -11 * k, -h - 4 * k, 2 * k, [g[0], g[0], g[1], g[2]], 5 * k).leaf(2 * k, -h, 11.6 * k, -h - 3 * k, 2 * k, [g[0], g[0], g[1], g[2]], 5 * k); p.blob(-4.2 * k, -h - 1.8 * k, 4.4 * k, 4 * k, g).blob(4.6 * k, -h - 2.4 * k, 4.6 * k, 4.4 * k, g).blob(0, -h - 5 * k, 5 * k, 4.4 * k, g); const f = ramp(x, [255, 244, 190]); for (const [i, j] of [[-5, 3.4], [3, 7], [6.6, 1.6], [-1.6, 1.6], [-1, 8.6]].slice(0, 3 + n)) p.blob(i * k, -h - j * k, 1.8 * k, 1.8 * k, f); } else p.blob(-2 * k, -h - .6 * k, 3 * k, 1.6 * k, g).leaf(3 * k, -h, 6 * k, -h - 3 * k, 1, g);
    const L = []; for (let j = 0; j <= h; j++) { const W = Math.round(w - (j / h) * 1.6 * k); for (let i = -W; i <= W; i++) L.push([i, j - h, j < 2 ? R[i < -W * .3 ? 4 : 3] : i <= -W + 1 ? R[3] : i >= W - 1 ? R[0] : (i + 40) % 4 === 0 ? R[1] : R[2]]); } p.part(L, R[0]); p.rect(-2, -Math.round(h * .55), 5, 4, (i, j) => (i + j) % 2 ? [240, 232, 214] : mixc(x, [255, 255, 255], .2)); if (!st || st === 'evolved') { p.rect(-w - 1, -h - 1, 3, 4, [250, 226, 110]).set(-w - 1, -h + 3, [150, 110, 40]).set(-w + 1, -h - 2, [250, 226, 110]); } p.rect(w - 1, -2, 4, 2, (i, j) => j ? [170, 160, 176] : [236, 230, 238]); },
  lampcap(p, k, H, R, x, r, b, n) { const st = [[34, 28, 58], [58, 54, 88], [92, 92, 130], [148, 150, 184]], one = (X, h, w, lean) => { h = Math.round(h); const L = []; for (let j = 0; j <= h; j++) { const o = lean * (j / h) ** 2; for (let i = -1; i <= 1; i++) L.push([X + o + i, -j, st[i < 0 ? 3 : i ? 1 : 2]]); } for (let i = -2; i <= 2; i++) L.push([X + i, 0, st[i < 0 ? 3 : 1]], [X + i, -1, st[2]]); p.part(L, st[0]); const cx = Math.round(X + lean), C = [], T = Math.round(w * .8); for (let j = 0; j <= T; j++) { const W = Math.round(w * Math.sqrt(1 - ((T - j) / (T + .6)) ** 2)); for (let i = -W; i <= W; i++) { const dot = Math.hypot(i + w * .38, (j - T * .5)) < w * .2 || Math.hypot(i - w * .4, j - T * .64) < w * .15; C.push([cx + i, -h - T + j, dot ? [255, 250, 224] : R[i < -W * .45 && j < T * .7 ? 3 : i > W * .55 ? 1 : 2], dot]); } } for (let i = -Math.round(w) + 1; i < w; i++) C.push([cx + i, -h + 1, i % 2 ? x : mixc(x, [255, 255, 255], .5), 1], [cx + i, -h + 2, Math.abs(i) < w - 2 ? mixc(x, [255, 150, 60], .3) : 0, 1]); p.part(C, R[0]); }; one(-7 * k, 8 * k, 4.2 * k, -1); if (n) one(9 * k, 5 * k, 3.4 * k, 1); one(2 * k, 16 * k * H, 7 * k, 1.4 * k); },
  kerb(p, k, H, R, x, r, b, n) { const D = [R[0], R[0], R[1], R[2]], s = [[62, 54, 82], [104, 96, 124], [150, 142, 166], [206, 198, 212]], P = [mixc(x, [40, 14, 90], .55), mixc(x, [40, 14, 90], .25), x, mixc(x, [255, 255, 255], .5)]; p.leaf(0, -2, -8 * k, -11 * k * H, 1.6 * k, D, 2 * k).leaf(0, -2, 8 * k, -10 * k * H, 1.6 * k, D, 2 * k).leaf(0, -2, -12 * k, -6 * k, 1.9 * k, R, 4 * k).leaf(0, -2, 12 * k, -5.4 * k, 1.9 * k, R, 4 * k); for (const [a, h, q] of [[-5.4, 13, 2.3], [5.6, 14.6, 2.4], [0, 19, 2.8], [9.4, 9, 1.8]].slice(0, 3 + !!n)) { const X = a * k, Y = -h * k * H, L = []; for (let j = Y; j <= 0; j++) L.push([X * (.3 + .7 * j / Y), j, R[1]]); p.part(L, R[0]); p.blob(X, Y + 1.4 * k, q * k * .8, q * k * .7, R); for (let i = -2; i <= 2; i++) p.leaf(X, Y, X + i * 1.5 * k, Y - (3.6 - Math.abs(i) * .6) * k, .9, [P[1], P[1], P[2], P[3]]); }
    const slab = (x0, w, h, t) => { const L = []; for (let i = 0; i <= w; i++) { const o = Math.round(t * i / w); for (let j = 0; j < h; j++) L.push([x0 + i, -j - o, s[j === h - 1 ? 3 : i < 1 ? 2 : j === 0 ? 0 : 1 + (hash(i >> 1, j) > .55)]]); } p.part(L, s[0]); }; slab(Math.round(-13 * k), Math.round(11 * k), Math.round(4 * k), Math.round(3 * k)); slab(Math.round(3 * k), Math.round(10 * k), Math.round(4.4 * k), Math.round(-2.4 * k)); p.leaf(0, 1, -3 * k, -5 * k, 1.4 * k, R).leaf(0, 1, 4 * k, -4.4 * k, 1.3 * k, R); },
  litter(p, k, H, R, x, r) { const q = r() * 3 | 0; if (q === 0) { p.rect(-3, -5, 5, 6, (i, j) => j === 0 ? [255, 255, 255] : j === 3 ? [232, 90, 90] : i > 3 ? [190, 180, 200] : [240, 234, 226]).rect(2, -1, 3, 1, [240, 234, 226]).set(0, -7, [90, 190, 200]).set(0, -6, [90, 190, 200]); } else if (q === 1) { p.rect(-4, -2, 7, 3, (i, j) => i === 0 || i === 6 ? [214, 220, 232] : j ? [172, 44, 66] : [240, 96, 104]); } else p.clump(0, -2, 3.4, 2.2, [[120, 112, 130], [170, 160, 172], [214, 206, 206], [240, 234, 226], [255, 255, 250]], .6); },
  /* what a street fair drops: a slice, popcorn, half a pretzel */
  crumb(p, k, H, R, x, r, b, t) { [['.kkkkk.', 'kccccck', '.kyryk.', '.kyyyk.', '..kyk..', '...k...'], ['.kkk...', 'kwywkk.', '.kwwwyk', 'kywkwwk', '.kk.kk.'], ['.kkkk..', 'kbBBbk.', 'kbk.kbk', '.kbkbBk', '..kkkk.']][t.size % 3].forEach((l, y, M) => [...l].forEach((c, i) => p.set(i - 3, y - M.length + 1, { k: [36, 18, 44], c: [226, 150, 78], y: [255, 218, 110], r: [222, 66, 60], w: [255, 248, 226], b: [170, 96, 52], B: [226, 156, 92] }[c]))); },
  hydrant(p, k, H, R, x, r) { const c = [[92, 24, 44], [152, 40, 52], [218, 66, 60], [255, 140, 104]], f = (i, w) => c[i < w * .3 ? 3 : i > w * .7 ? 0 : 2]; p.rect(-5, -2, 11, 3, i => f(i, 11)).rect(-3, -11, 7, 9, i => f(i, 7)).rect(-4, -12, 9, 2, i => f(i, 9)).rect(-2, -14, 5, 2, i => f(i, 5)).rect(0, -16, 1, 2, c[3]).rect(-6, -9, 3, 3, c[2]).rect(4, -9, 3, 3, c[1]).rect(-1, -9, 3, 3, (i, j) => i === 1 && j === 1 ? c[0] : [240, 220, 170]); },
  fern(p, k, H, R, x, r) { const D = [R[0], R[0], R[1], R[2]], e = r() * 1.6; p.leaf(0, 0, -8.4 * k, -12 * k * H, 1.7 * k, D, 4 * k).leaf(0, 0, 8.4 * k, -12 * k * H, 1.7 * k, D, 4 * k).leaf(0, 0, -12.6 * k, -(2.4 + e) * k, 2 * k, R, 17 * k).leaf(0, 0, 12.6 * k, -(4 - e) * k, 2 * k, R, 17 * k).leaf(0, 0, -5 * k, -15 * k * H, 1.9 * k, R, 1).leaf(0, 0, 5.4 * k, -14.4 * k * H, 1.9 * k, R, 1).leaf(0, 1, -6.6 * k, -1, 1.5 * k, R, 8 * k).leaf(0, 1, 6.6 * k, -1, 1.5 * k, R, 8 * k).leaf(0, 0, (e - .8) * k, -17 * k * H, 2 * k, R); },
  bush(p, k, H, R, x, r, b, n) { const D = [R[0], R[0], R[1], R[2]]; p.blob(6.8 * k, -4.6 * k, 5.6 * k, 5.2 * k, D).blob(-6.4 * k, -4.6 * k, 6 * k, 5.4 * k, R).blob(.6, -8.6 * k * H, 7.6 * k, 7 * k * H, R); for (const [a, b] of [[-2.6, -11], [3.6, -7.4], [-8, -4.6], [8.4, -4.4], [-1.6, -4.4], [3, -13]].slice(0, 4 + n)) p.blob(a * k, b * k * H, 1.7 * k, 1.7 * k, x, 1); },
  shroom(p, k, H, R, x, r, b, n) { const st = [mixc(b, [50, 24, 90], .7), mixc(b, [90, 50, 110], .45), b, b], one = (X, h, w) => { const y = -h, s = Math.max(1, Math.round(w * .3)), L = []; for (let j = y; j <= 0; j++) for (let i = -s; i <= s; i++) L.push([X + i, j, st[i === s ? 1 : j < y + 2 ? 1 : 2]]); p.part(L, st[0]); const C = [], g = (i, j, q) => ((i / w + q[0]) ** 2 + (j / w + q[1]) ** 2) * w * w < q[2] * q[2]; for (let j = -Math.round(w * .92); j <= 1; j++) for (let i = -Math.floor(w); i <= w; i++) { const u = i / (w + .2), v = Math.min(0, j) / (w * .92 + .2); if (u * u + v * v > 1) continue; const dot = [[.34, .42, w * .24], [-.32, .5, w * .2], [-.7, .12, w * .13], [.78, .06, w * .12]].some(q => g(i, j, q)); C.push([X + i, y + j, j === 1 ? Math.abs(i) < w - 1 ? x : 0 : dot && j < 0 ? [255, 246, 226] : R[u * .5 - v * .3 > .5 ? 1 : -u * .5 - v * .8 > .62 ? 3 : 2], j === 1]); } p.part(C, R[0]); }; one(-7.6 * k, 4 * k, 4.4 * k); if (n) one(8 * k, 3 * k, 3.6 * k); one(1.4 * k, 9.6 * k * H, 8.4 * k); },
  cactus(p, k, H, R, x, r) { const m = 3.6 * k, T = -20 * k * H, col = (cx, y0, y1, w) => { const L = []; w = Math.round(w); y1 = Math.round(y1); for (let y = y1; y <= y0; y++) { const e = y - y1 < 1 ? Math.min(2, w - 1) : y - y1 < 2 ? 1 : 0; for (let i = -w + e; i <= w - e; i++) L.push([cx + i, y, R[i <= -w + 1 ? 3 : i >= w - (w > 2) ? 1 : 2]]); } p.part(L, R[0]); }, arm = (s, y, h) => { const L = []; for (let i = 0; i <= 5 * k + 1; i++) for (let j = -1; j <= 1; j++) L.push([s * (m + i - 1), y + j, R[j < 0 ? 3 : j ? 1 : 2]]); p.part(L, R[0]); col(s * (m + 4.4 * k), y + 1, y - h, 1.9 * k); p.blob(s * (m + 4.4 * k), y - h - 1, 1.5 * k, 1.3 * k, x, 1); }; arm(-1, Math.round(-7 * k * H), 6 * k); arm(1, Math.round(-10 * k * H), 5 * k); col(0, 0, T, m); for (let y = T + 5 * k; y < -2; y += 4 * k) p.set(0, y, R[4]).set(1, y, R[4]); p.blob(0, T - 1, 2.4 * k, 1.8 * k, x, 1); },
  agave(p, k, H, R, x, r) { const D = [R[0], R[0], R[1], R[2]]; if (r() > .4) { const L = []; for (let j = 0; j < 22 * k * H; j++) L.push([0, -j, R[2]], [1, -j, R[1]]); p.part(L, R[0]); for (const [a, b] of [[-1.8, 16], [2.8, 18.4], [0, 21.4]]) p.blob(a * k, -b * k * H, 1.8 * k, 1.5 * k, ramp(x, [255, 246, 190])); } p.leaf(0, -1, -4 * k, -14 * k * H, 2 * k, D, 0, x).leaf(0, -1, 4 * k, -14 * k * H, 2 * k, D, 0, x).leaf(0, -1, -13 * k, -5.6 * k, 2 * k, R, 0, x).leaf(0, -1, 13 * k, -5.6 * k, 2 * k, R, 0, x).leaf(-1, 0, -9.4 * k, -11 * k * H, 2 * k, R, 0, x).leaf(1, 0, 9.4 * k, -11 * k * H, 2 * k, R, 0, x).leaf(0, 1, 0, -14 * k * H, 2.2 * k, R, 0, x); },
  /* bottle brushes: three fat ones, bristles all round, stuck in the ground by their wire handles */
  shrub(p, k, H, R, x, r, b, n) { const X = ramp(x, [255, 250, 210]), W = [[52, 44, 70], [128, 124, 150], [206, 206, 220]]; for (const [a, y0, h, w, D, t] of [[-7.4, 5, 10, 3.6, 0, -2.2], [7.6, 4, 9, 3.4, 1, 2.4], [0, 7, 15, 4.6, 0, 0]]) { const q = v => a * k + t * k * v, L = [], n1 = Math.round((y0 + 2) * k), n2 = Math.round(h * k * H); for (let j = 0; j <= n1; j++) L.push([q(j / n1 * .4), -j, W[2]], [q(j / n1 * .4) + 1, -j, W[1]]); p.part(L, W[0]); const B = []; for (let j = 0; j <= n2; j++) { const u = j / n2, m = w * k * (u < .12 ? .7 : u > .86 ? 1 - (u - .86) * 3.4 : 1), o = j % 3 === 0 ? 1 : 0, M = Math.round(m) + o; for (let i = -M; i <= M; i++) { const v = i / m; B.push([q(.4 + u * .6) + i, -(y0 * k + j), R[clamp((v < -.5 ? 3 : v < .3 ? 2 : 1) - D - (o && i > -M * .6 ? 1 : 0), 0, 4)]]); } } p.part(B, R[0]); }
    for (const [a, h] of [[0, 24], [-9.8, 16], [10, 14]].slice(0, 1 + n)) p.blob(a * k, -h * k * H, 1.9 * k, 1.7 * k, X); },
  palmlet(p, k, H, R, x, r) { const lean = r() > .5 ? 2 : -2, T = Math.round(-15 * k * H), tr = [122, 80, 62], L = []; for (let y = 1; y >= T; y--) { const X = lean * (y / T) ** 2, w = y > -2 ? 2 : 1; for (let i = -w; i <= w; i++) L.push([X + i, y, i === -w ? mixc(tr, [255, 220, 150], .4) : i === w || (((y % 4) + 4) % 4 === 0) ? mixc(tr, [30, 10, 50], .4) : tr]); } p.part(L, mixc(tr, [20, 8, 44], .7)); const D = [R[0], R[0], R[1], R[2]]; p.leaf(lean, T, lean - 8 * k, T - 5.4 * k, 1.9 * k, D, 3 * k).leaf(lean, T, lean + 8 * k, T - 5.4 * k, 1.9 * k, D, 3 * k).leaf(lean, T, lean - 11.4 * k, T + 5.4 * k, 2.2 * k, R, 9 * k).leaf(lean, T, lean + 11.4 * k, T + 5.4 * k, 2.2 * k, R, 9 * k).leaf(lean - 3 * k, T - 1, lean + 4.4 * k, T - 7 * k, 2.2 * k, R, 3 * k); p.blob(lean - 1.8 * k, T + 2.4 * k, 1.8 * k, 1.8 * k, ramp(x, [255, 226, 170])).blob(lean + 2.2 * k, T + 2.8 * k, 1.8 * k, 1.8 * k, ramp(x, [255, 226, 170])); },
/* three broad ribbons, all leaning over the same way as if it were still under water, a golden float on each stalk */
  kelp(p, k, H, R, x, r) { const F = ramp(x, [255, 255, 226]), D = [R[0], R[0], R[1], R[2], R[3]]; for (const [o, h, l, C] of [[4.6, 16, 7, D], [-4.6, 13, -5.4, D], [0, 23, 1, R]]) { const L = [], N = Math.round(h * k * H); for (let j = 0; j <= N; j++) { const u = j / N, W = Math.max(.5, k * 3.3 * (u < .22 ? .3 + u * 1.5 : u < .4 ? .63 + (u - .22) * 2 : u > .72 ? 1 - (u - .72) * 3 : 1)), X = (o + l * u) * k + sin(u * 6.6 + (o < 0 ? .5 : 0)) * 2.7 * k * Math.min(1, u * 2); for (let i = -Math.round(W); i <= Math.round(W); i++) L.push([X + i, -j, C[i === 0 && u < .9 ? 1 : i < 0 ? 3 : 2]]); } p.part(L, R[0]); } for (const [a, b, q] of [[-6.4, -3, 2.2], [6.8, -3.6, 2.4], [1.4, -6.6, 2.2]]) p.blob(a * k, b * k, q * k, q * k, F); },
  flower(p, k, H, R, x, r, b, n) { const D = [R[0], R[0], R[1], R[2]], P = [mixc(x, [30, 12, 80], .62), mixc(x, [40, 14, 90], .3), x, mixc(x, [255, 255, 255], .5)]; for (const [a, h] of [[-7.6, 8], [7.6, 9], [0, 13]]) { const Y = -h * k * H, L = []; for (let j = Y; j <= 0; j++) L.push([a * k * .7 + a * k * .3 * j / Y, j, R[1]]); p.part(L, R[0]); } p.leaf(0, 0, -6 * k, -7 * k, 1.7 * k, D).leaf(0, 0, 5 * k, -7.6 * k, 1.7 * k, D).leaf(0, 0, -11 * k, -3.4 * k, 1.8 * k, R, 3 * k).leaf(0, 0, 11 * k, -3.4 * k, 1.8 * k, R, 3 * k).leaf(0, 1, 1, -6 * k, 1.9 * k, R); for (const [a, h] of [[-7.6, 8.6], [7.6, 9.6], [0, 13.6], [4, 5]].slice(0, 3 + !!n)) { const X = a * k, Y = -h * k * H; for (const [i, j] of [[0, 2], [-2.2, .6], [2.2, .6], [-1.4, -1.8], [1.4, -1.8]]) p.blob(X + i * k, Y + j * k, 1.7 * k, 1.7 * k, [P[1], P[1], P[2], P[3]]); p.blob(X, Y, 1.1, 1.1, [P[0], [255, 206, 80], [255, 226, 110], [255, 246, 180]]); } },
  lichen(p, k, H, R, x, r, b, n) { const s = ramp([112, 116, 146], [206, 212, 232]), L = ramp(x, [255, 238, 150]); p.blob(7 * k, -2.8 * k, 5 * k, 3.6 * k, [s[0], s[0], s[1], s[2]]).blob(-6 * k, -3 * k, 5.6 * k, 3.8 * k, s).blob(.8, -5 * k, 7 * k, 5.8 * k * H, s); for (const [a, b, q] of [[-2, -9.4, 4.4], [-7.6, -5, 3], [6.6, -5.6, 3.4], [2.4, -3.8, 2.6]].slice(0, 3 + !!n)) p.blob(a * k, b * k, q * k, q * .55 * k, L); },
  pinelet(p, k, H, R, x, r) { p.part([0, 1, 2, 3, 4].flatMap(j => [[-1, j - 3, [140, 92, 80]], [0, j - 3, [110, 70, 70]], [1, j - 3, [84, 50, 60]]]), [40, 22, 44]); const snow = [244, 249, 255], sh = [186, 206, 238]; for (let t = 0; t < 3; t++) { const by = Math.round((-3 - t * 6.4) * k * H), w = (10 - t * 2.4) * k, h = Math.round((8.6 - t * .4) * k * H), L = []; for (let j = 0; j <= h; j++) { const W = w * (1 - j / h * .9); for (let i = -Math.floor(W); i <= W; i++) { if (!j && ((i + 40) % 4 | 0) > 2) continue; const u = i / Math.max(1, W), S = j > h * .3 + (((i + 40) % 4 | 0) > 1 ? 1 : 0); L.push([i, by - j, S ? u > .35 ? sh : snow : R[u < -.4 ? 3 : u < .3 ? 2 : 1]]); } } p.part(L, R[0]); } p.blob(4.4 * k, -5 * k, 1.5 * k, 1.5 * k, ramp(x, [255, 236, 200])).blob(-3.4 * k, -10.6 * k * H, 1.4 * k, 1.4 * k, ramp(x, [255, 236, 200])); },
  /* buried food: a heap of nuts, one more for every few meals (t.size of them) */
  /* one drawing per biome, stacked: acorns, striped seeds, coconuts (one of them open), pine cones */
  pile(p, k, H, R, x, r, b, t) { const n = t.size, I = (ITEM[t.item] || ITEM.forest), [w, h] = [I[1][0].length, I[1].length]; for (let i = 0; i < n; i++) { const row = i < 3 ? 0 : i < 5 ? 1 : 2, q = i - [0, 3, 5][row], M = I[2] && (t.item === 'city' ? i % 2 : i === 1) ? I[2] : I[1], X = [[0, -1, 1], [-.5, .5], [0]][row][q] * (w - 1) - (w >> 1), Y = -row * (h - 4); M.forEach((l, y) => [...l].forEach((c, j) => c !== '.' && p.set(X + j, Y - M.length + y, c === 'k' ? [30, 16, 40] : I[0][c]))); } },
  /* undergrowth */
  tuft(p, k, H, R, x, r) { const n = 7 + (r() * 4 | 0); for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) / n * 2; p.blade(q * 3.4 * k, 0, q * 7 * k, -(3 + r() * 5.4 - Math.abs(q) * 2) * k, 1.2, 0, i % 3 ? R : [R[1], R[1], R[1], R[2]], i % 3 === 1 ? R[4] : null); } if (x && r() > .45) for (let i = 0; i < 3; i++) { const X = (i - 1) * 3.4 * k + r(), Y = -(4.5 + r() * 4) * k; p.rect(X, Y, 1, -Y, R[1]); p.set(X, Y, [255, 250, 220]).set(X - 1, Y, x).set(X + 1, Y, x).set(X, Y - 1, x); } },
  rock(p, k, H, R, x, r) { const f = r() > .5 ? 1 : -1; p.clump(f * 5 * k, -2 * k, 3.6 * k, 2.8 * k, R, .25).clump(-f * k, -3.4 * k, 5.6 * k, 4.2 * k, R, .25); if (x) { const g = ramp(x, mixc(x, [255, 255, 230], .5)); p.clump(-f * 2 * k, -6.4 * k, 3.4 * k, 1.3 * k, g, 1); } },
  log(p, k, H, R, x, r) { p.rect(-9 * k, -4 * k, 18 * k, 4 * k + 1, (i, j) => R[j < 1 ? 4 : j < 2 ? 3 : j > 3 * k ? 0 : (i * 7 + j * 3) % 11 < 3 ? 1 : 2]); p.ball(9 * k, -2 * k, 2 * k, mixc(R[4], [255, 220, 160], .4)); p.set(9 * k, -2 * k, R[1]); if (x) p.clump(-3 * k, -4.4 * k, 4 * k, 1.3 * k, ramp(x, mixc(x, [255, 255, 220], .5))); },
  bone(p, k, H, R, x, r) { for (let i = 0; i < 4; i++) p.blade((i * 3.4 - 6) * k, 0, (i * 3.4 - 3) * k, -(5 + sin(i) * 2) * k, 2, 0, R); p.rect(-7 * k, -1, 15 * k, 1, R[3]); p.clump(9 * k, -2.4 * k, 3.2 * k, 2.4 * k, R, 0).set(10 * k, -3 * k, R[0]).set(10 * k + 1, -3 * k, R[0]); },
  shell(p, k, H, R, x, r) { if (r() > .5) { for (let i = 0; i < 5; i++) { const q = -Math.PI / 2 + i * TAU / 5; p.blade(0, -2, cos(q) * 4.4 * k, -2 + sin(q) * 2.9 * k, 0, 1, R); } p.set(0, -2, R[4]); } else for (let j = 0; j < 4; j++) for (let i = -4 + j; i <= 4 - j; i++) p.set(i, -j, (i & 1) ? R[2] : R[4]); },
  crystal(p, k, H, R, x, r) { for (const [a, h, w] of [[-3.4, 6, 1.6], [3.6, 5, 1.4], [0, 10, 2.2]]) for (let y = 0; y <= h * k; y++) { const W = w * k * Math.min(1, (h * k - y) / 3 / k + .2); for (let i = -Math.round(W); i <= W; i++) p.set(a * k + i, -y, R[i < 0 ? 4 : i === 0 ? 3 : 1]); } },
};
/* what each plant was born with, so its look can tell what it has grown since */
let born; const bornWith = (kind, c) => { if (!born) { born = {}; for (const B of Object.values(globalThis.DATA?.BIOMES || {})) for (const m of [...B.start, ...(B.alt || [])]) if (m.look.plant || m.look.bug) born[(m.look.plant || m.look.kin) + m.look.c[0]] = m.t; } return born[kind + c[0]]; };
/* state: 'full' (default), 'grazed' (bites out of it, no fruit) or 'evolved' (a preview of full defences).
   Thorns, poison and extra fruit otherwise follow from the traits gained since birth */
function plant(kind, c, t = {}, seed = 1, scale = 1, depth = .1, { state = 'full', base, f: fr = 0 } = {}) {
  const f = new Forge(), r = rng(seed * 7919 + 13); let [a, b, x] = c.map(C);
  if (PIX[kind]) {
    if (state === 'grazed') state = 'half'; const own = CHIMERA.includes(kind), young = state === 'regrow';
    if (young && !own) { scale *= .56; a = mixc(a, [150, 220, 90], .3); b = mixc(b, [226, 255, 160], .35); t = { size: 0 }; base = t; }
    const was = base || bornWith(kind, c) || t, all = state === 'evolved' ? 4 : 0, up = k => clamp(Math.max((t[k] || 0) - (was[k] || 0) + all, was.you?.[k] ? 1 : 0), 0, 6), th = up('armor'), tox = up('toxin'), low = 'tuft rock log bone shell crystal pile litter hydrant crumb'.includes(kind), T = tox && clamp(.2 + tox * .11, 0, .74), rich = (c, q) => { const m = (c[0] + c[1] + c[2]) / 3; return c.map(v => clamp(m + (v - m) * q, 0, 255)); }, A = tox ? rich(mixc(a, [118, 40, 190], T), 1.1 + Math.min(tox, 4) * .1) : a;
    const p = new Paint(r), k = scale * 1.14, H = 1 + (t.size || 0) * .05, R = ramp(A, tox ? mixc(b, [226, 130, 236], T) : b), X = c[2] && (tox > 1 ? mixc(x, [186, 255, 60], .8) : x);
    PIX[kind](p, k, H, R, low ? X : /bush|cactus/.test(kind) ? ramp(X, [255, 246, 214]) : X, r, low ? b : tox ? mixc(b, [200, 160, 230], T * .6) : b, kind === 'pile' || kind === 'crumb' ? t : up('fert') > 1 ? 2 : 0, state === 'full' ? '' : state, fr);
    if (!low) {
      if (state === 'half' && !own) p.bite(R); if (state === 'bare' && !own && kind !== 'bin') p.bare(R);
      const e = []; let mx = 0, my = 0; p.c.forEach((q, i) => { const Y = i / p.w | 0; if (q && Y < p.Y - 1 && (!p.c[i - 1] || !p.c[i + 1] || !p.c[i - p.w])) { e.push([i % p.w, Y]); mx += i % p.w; my += Y; } }); mx /= e.length || 1; my = my / (e.length || 1) + 3; e.sort((u, v) => Math.atan2(u[1] - my, u[0] - mx) - Math.atan2(v[1] - my, v[0] - mx));
      /* a few great thorns around the rim, broad at the root, longer with every step */
      const you = was.you || {}, red = [236, 50, 62], n = th ? you.armor ? Math.min(5, 2 + you.armor) : Math.min(7, 3 + (th * .7 | 0)) : 0, len = you.armor ? Math.min(5, 3 + you.armor) : 2 + Math.min(4, th * .7 | 0), bone = you.armor ? red : [255, 240, 206], /* red: grown because of the player */ shade = mixc(bone, [120, 60, 90], .5), spots = Array.from({ length: n }, (_, i) => e[(i + .5) / n * e.length | 0]); for (const q of spots) if (q) { const dx = q[0] - mx, dy = q[1] - my, d = hyp(dx, dy) || 1, X = q[0] - p.X, Y = q[1] - p.Y, h = Math.abs(dx) > Math.abs(dy), W = th > 1 || you.armor ? 1 : 0; for (let j = 0; j <= len; j++) { const x = X + dx / d * j, y = Y + dy / d * j; if (j < len * .6) for (let k = 1; k <= W + (j < 1 && th > 3); k++) p.set(x + (h ? 0 : k), y + (h ? k : 0), shade); p.set(x, y, bone); } }
      if (you.toxin) { const top = Math.min(...e.map(q => q[1])), lim = top + (p.Y - top) * .62, deep = Math.min(2, you.toxin), at = (x, y) => p.c[y * p.w + x], L = e.filter(([x, y]) => y < lim && !at(x, y - 1) && (!at(x - 1, y) || !at(x + 1, y))); for (const [x, y] of L) for (let j = 0; j < deep; j++) for (const i of j ? [0, x < mx ? 1 : -1] : [0]) if (at(x + i, y + j)) p.set(x + i - p.X, y + j - p.Y, j ? mixc(red, [60, 10, 60], .3) : red); } /* the tips of its leaves */
      const crown = e.length ? Math.min(...e.map(q => q[1])) - p.Y : 0, CX = Math.round(mx - p.X), rim = d => { const X = Math.round(CX + d), l = e.filter(q => q[0] - p.X === X).map(q => q[1]); return l.length ? Math.min(...l) - p.Y : crown + 3; };
      /* and it bubbles over the top, as on the animals; with you to thank, one of them is red */
      if (tox && !all) for (const [x, y, q, c] of [[0, 2, 2.4, 0], [-5, 5, 1.8, you.toxin], [5, 7, 1.8, 0], [1, 9, 1.4, 0]].slice(0, (you.toxin || +(tox > 2)) > 1 ? 4 : you.toxin ? 3 : 1 + (tox > 1))) { const X = CX + x, Y = Math.min(rim(x), rim(x + 1)) - y; p.ball(X, Math.max(Y, crown - 11), q, c ? red : [206, 250, 66]); }
      /* a good year: fat fruit standing clear of the leaves */
      if (up('fert') && !all && kind !== 'bin') { const n = Math.min(3, up('fert') + 1), F = x && x[0] + x[1] + x[2] > 200 ? x : [255, 196, 84]; for (const d of [-7, 7, 0].slice(0, n)) p.ball(CX + d, rim(d) - 1, 2.6, F); }
      /* poison sweats out in fat glowing drops */
      if (tox) { const ins = []; p.c.forEach((q, i) => { if (q && p.c[i + 1] && p.c[i + p.w] && p.c[i + p.w + 1] && p.c[i - p.w] && p.c[i + 2 * p.w]) ins.push(i); }); for (let i = 0; i < Math.min(5, tox + 1); i++) { const j = ins[(i * .618 + .2) % 1 * ins.length | 0]; if (j) p.rect(j % p.w - p.X, (j / p.w | 0) - p.Y, 2, 2, (u, v) => u + v ? [170, 240, 60] : [236, 255, 160]).gl[j] = 1; } }
    }
    return p.done(depth, low ? kind === 'tuft' ? 0 : .45 : .9, A);
  }
  const PL = {
    /* scenery */
    tree() { const h = 60; f.curve([[0, 0, 7], [1, -20, 4.6], [-1, -h, 3.4]], -4, a, { m: 'bark', g: 4 }).cap(0, -34, 3, -14, -52, 1.6, -3, a, { m: 'bark', g: 4 }).cap(0, -40, 3, 15, -56, 1.6, -3, a, { m: 'bark', g: 4 }).cap(-1, 0, 4, -10, 2, 1.5, -4, a, { m: 'bark' }).cap(1, 0, 4, 11, 2, 1.5, -4, a, { m: 'bark' }); for (let i = 0; i < 34; i++) { const q = r() * TAU, d = Math.sqrt(r()); f.dot(cos(q) * d * 26, -h - 10 + sin(q) * d * 19, 7 + r() * 5, (1 - d) * 8 - sin(q) * 3, r() < .4 + sin(q) * .3 ? mixc(b, [14, 20, 60], .35) : b, { m: 'leaf' }); } if (x) for (let i = 0; i < 6; i++) f.dot((r() - .5) * 40, -h - 8 + (r() - .4) * 28, 5, 9, x, { m: 'leaf' }); },
    pine() { const h = 84; f.cap(0, 0, 4, 0, -h * .8, 1.4, -3, a, { m: 'bark' }); for (let i = 0; i < 8; i++) { const y = -13 - i * 9.6, R = 22 - i * 2.5; f.curve([[-R, y + 6, 1.6], [-R * .4, y, 4.4], [0, y - 3, 5.4], [R * .4, y, 4.4], [R, y + 6, 1.6]], i * .8, i % 2 ? b : mixc(b, [14, 20, 60], .28), { m: 'leaf' }); if (x) f.cap(-R * .7, y + 1, 1.3, -R * .05, y - 4.4, 1.7, i * .8 + 6, x).cap(R * .15, y - 2.6, 1.3, R * .6, y + 1, 1.1, i * .8 + 5, x); } },
    palm() { const lean = (r() - .5) * 22, pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([lean * u * u, -68 * u, 3.6 - u * 1.6]); } f.curve(pts, 0, a, { m: 'bark' }); for (let i = 1; i < 8; i++) f.cap(pts[i][0] - 2.4, pts[i][1], .5, pts[i][0] + 2.4, pts[i][1] + .8, .5, 3, mixc(a, [30, 14, 40], .4), { flat: .4 }); for (let i = 0; i < 13; i++) { const q = -Math.PI * (-.16 + 1.32 * i / 12), l = 27 + r() * 7, ex = lean + cos(q) * l, ey = -68 + sin(q) * l * .42; const P = [[lean, -68, 1.6], [lean + cos(q) * l * .5, ey - 8, 2.6], [ex, ey + 9, .8]]; f.curve(P, i % 4, i % 2 ? b : mixc(b, [10, 30, 60], .35), { m: 'leaf' }); } f.dot(lean - 2, -65, 2.6, 6, x).dot(lean + 3, -64.5, 2.6, 6, x); },
    saguaro() { const g = { g: 5 }; f.cap(0, 0, 6, 0, -54, 5, 0, b, g).curve([[0, -20, 3.6], [-14, -23, 4], [-15, -42, 3.6]], -1, b, g).curve([[0, -28, 3.6], [13, -30, 3.8], [14, -48, 3.4]], 1, b, g); for (let y = 2; y < 56; y += 3) for (const q of [-3.2, 0, 3.2]) f.dot(q, -y, .6, 7, mixc(b, [250, 240, 190], .5), { flat: .1 }); f.dot(0, -57, 2.6, 4, x).dot(14, -50, 2, 4, x); },
  };
  PL[kind](); return f.bake({ scale, ground: 0, outline: depth > .3 ? 0 : .3, depth, ao: 1.1 });
}

const bodyScale = size => 1.12 + clamp(size, 0, 14) * .062;

/* how a stand of plants is doing: full, half eaten, bare, or on its way back */
const stage = s => { const u = s.pop / Math.max(1, s.base), h = s.hist || [], was = h[h.length - 2] ?? s.pop; return u < .85 && s.pop > was * 1.04 ? 'regrow' : u < .5 ? 'bare' : u < .95 || s.pop < was * .87 ? 'half' : 'full'; }; /* most stands sit at 1 to 2 times their base; a bad turn shows at any size */
/* which drawing a plant shows at time t (seconds); near: somebody is close enough to be snapped at. Ordinary plants have one */
const plantFrame = (kind, t, seed = 0, near) => { if (kind === 'bin' ? !near : !CHIMERA.includes(kind)) return 0; const q = (t + hash(seed, 3) * 9) % 9; const w = (t + seed * .37) % 2.6; return near ? w < .5 ? 2 : w < .95 ? 3 : 0 : q < .16 || (q > 4 && q < 4.16) ? 1 : (q > 6 && q < 6.45) || (q > 6.7 && q < 7.1) ? 2 : 0; };

globalThis.ART = { stage, plantFrame, Paint, bornWith, Forge, Sprite, cel, shade, skinFn, toxic, C, plant, PLANS, AT, PATS, spine, surf, bodyScale, canvas, hex, toHex, mixc, mix, clamp, hash, vnoise, fbm, rng };
})();
