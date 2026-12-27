/* Darwin's Room: weather one can see without its name. The ground takes it on (cracks, rime, flowers that open), light moves over the whole picture, plants bend, and your own answer with a pose they have.
   Flat and behind everybody. All of it follows scene.wxS and scene.wxK, so it lasts exactly as long as the event. scene.js asks: WX.back, WX.lean (how far the wind bends what grows), WX.tick, WX.air */
(() => {
const { canvas, clamp, hash, vnoise, fbm } = ART, { round, floor, abs, max, min, sin, hypot } = Math;
const PETAL = { forest: ['#ff8cc4', '#fff4c0', '#b48cff'], desert: ['#f02880', '#fff4e0', '#c02090'], mountain: ['#ff5ca8', '#8058f0', '#ffd040'] };
const RIME = { forest: ['#d8ecfa', '#a8cce4', '#ffffff'], mountain: ['#9cd4f4', '#74b4e4', '#f4fcff'] };

/* baked ground: plates with a pale face and a dark gap, smaller towards the horizon */
const cracks = (u, d) => { const z = 5.2 / (d + .32), X = (u - .5) * z * 1.5 + 40, Y = z * 2.1; let a = 9, b = 9; const cx = floor(X), cy = floor(Y); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = cx + i, q = cy + j, r = hypot(p + .15 + hash(p, q) * .7 - X, q + .15 + hash(q, p + 9) * .7 - Y); if (r < a) { b = a; a = r; } else if (r < b) b = r; } return b - a; };
const drought = S => TRACES.flat(S, 'dry', (u, d, x, y) => { if (d < .02) return 0; const e = cracks(u, d), w = .13 + d * .03; return e < w ? ['#6a3828', .95] : e < w + .1 ? ['#fff2cc', .8] : [(x + y) % 2 && vnoise(x * .2, y * .3) > .5 ? '#ecc890' : '#f6deb0', .58]; });
/* rime creeps in from the back and the sides, and leaves the middle for last */
const frost = (S, k) => TRACES.flat(S, 'rime' + k, (u, d, x, y) => { if (d < 0) return 0; const C = RIME[S.biome] || RIME.forest, q = fbm(x * .09, y * .16) + abs(u - .5) * .5 + (1 - d) * .22 - .84 + k * .15, m = vnoise(x * .5, y * .8); if (q < 0 || q < .06 && (x + y) % 2) return 0; return q < .1 ? [C[1], .8] : (x + y * 2) % 23 < 2 && m > .45 ? [C[2], 1] : [C[0], .42 + min(.36, q)]; });
/* a meadow opens: bud, half, wide open. The front rows last, and fewer where your own stand */
const bloom = (S, k) => TRACES.flat(S, 'open' + k, (u, d, x, y) => { if (d < .03) return 0; const C = PETAL[S.biome] || PETAL.forest, s = d < .16 ? 4 : d < .34 ? 6 : 8, Y = floor(y / s), X = floor((x + (Y % 2) * s * .5) / s), h = hash(X * 3 + 1, Y * 7 + 2), mid = abs(u - .5) < .27 && d > .22 && d < .86; if (h > (mid ? .34 : .74)) return 0; const n = min(k - (d > .4 ? 1 : 0), d < .16 ? 1 : d < .34 ? 2 : 3); if (n < 1) return 0; const j = s > 6 ? 2 : 1, ox = floor(x + (Y % 2) * s * .5) - X * s - (s >> 1) - round((hash(X, Y + 5) - .5) * 2 * j), oy = y - Y * s - (s >> 1) - round((hash(Y, X + 3) - .5) * 2 * j), r = abs(ox) + abs(oy); if (!r && n > 1) return ['#ffd84a', 1]; if (n === 1 ? r === 0 : n === 2 ? r === 1 : r < 3 && !(ox && oy && r > 2)) return [C[floor(h * 97) % 3], 1]; return oy === n && !ox ? ['#3c7a44', .8] : 0; });
/* shadows of torn clouds, one wide tile that runs across */
const kept = new Map(), gloom = S => { const k = S.W + '.' + S.H + '.' + round(S.hz); let c = kept.get(k); if (!c) { kept.clear(); const w = S.W * 2, h = S.H - round(S.hz); c = canvas(w, h); const g = c.getContext('2d'); g.fillStyle = '#141838'; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const e = min(x, w - x) / 40, q = vnoise((x + y * .9) * .017, y * .02 + 4) * .75 + vnoise(x * .05, y * .07) * .25 - max(0, 1 - e) * .4; if (q > .49 || q > .44 && (x + y) / 2 % 2 < 1) g.fillRect(x, y, 2, 2); } kept.set(k, c); } return c; };

const on = S => S.wxK > .04 && !S.revue ? S.wxS : '';
function back(S, A, N, cam) {
  const w = on(S); if (!w) return; const K = S.wxK, X = round(-cam), T = S.calm ? 0 : S.t; let f = null;
  if (w === 'drought') f = drought(S); else if (w === 'frost') f = frost(S, min(4, floor(K * 5))); else if (w === 'bloom') f = bloom(S, 1 + min(3, floor(K * 4)));
  if (f) { A.globalAlpha = w === 'drought' ? round(K * 5) / 5 : 1; A.drawImage(f.c, X, f.y); A.globalAlpha = 1; }
  if (w === 'frost') { A.fillStyle = '#ffffff'; for (let i = 0; i < 16; i++) { const q = T * .8 + hash(i, 3) * 9, u = q % 1, n = floor(q), x = hash(i, n) * S.W, y = S.yOf(hash(n, i + 5)); if (u < .32) { const r = u > .1 && u < .22 ? 4 : 2; A.fillRect(round(x) - r + 1, round(y), r * 2, 2); A.fillRect(round(x), round(y) - r + 1, 2, r * 2); } } }
  /* bands of light climb out of the hot ground */
  if (w === 'heat' || w === 'drought') { A.fillStyle = '#fff4c0'; const top = S.biome === 'beach' ? S.line + 14 : S.hz, h = S.H - top; for (let i = 0; i < 6; i++) { const q = (i / 6 + T * .055) % 1, y = top + h * (1 - q) ** 1.5, t = 2 + round((1 - q) * 5) * 2; A.globalAlpha = K * (w === 'heat' ? .34 : .16) * sin(q * Math.PI); for (let j = 0; j < t; j += 2) for (let x = 0; x < S.W; x += 6) if (vnoise(x * .03 + i * 9, T * .5 + j * .1) > .36) A.fillRect(x, round(y / 2) * 2 + j + round(sin(x * .07 + T * 3 + i)) * 2, 6, 2); } A.globalAlpha = 1; }
  if (w === 'gale' || w === 'blizzard') { const c = gloom(S), x = -((T * 105) % c.width), y = round(S.hz), cut = S.biome === 'beach' ? round(S.line + 14 - S.hz) : 0; A.globalAlpha = K * (w === 'gale' ? .55 : .25); for (let q = x; q < S.W; q += c.width) A.drawImage(c, 0, cut, c.width, c.height - cut, round(q), y + cut, c.width, c.height - cut); A.globalAlpha = 1; }
}
/* the storms blow from the right: everything that grows leans left, in gusts that travel */
const lean = (S, x) => { const w = on(S), k = w === 'gale' ? 1 : w === 'blizzard' ? .8 : w === 'sand' ? .65 : 0; return k && S.wxK * k * (-5 - 3.4 * sin(S.t * 2.1 + x * .022) - 1.4 * sin(S.t * 6.3 + x * .06)); };
/* what flies past, on top of what the scene sends by itself. add: one more thing in the air */
function air(S, dt, add) {
  if (S.calm) return; const w = on(S), W = S.W, H = S.H; if (w === 'gale') { for (let i = floor((S.biome === 'mountain' ? 90 : 55) * dt * (S.slow ? .5 : 1) + Math.random()); i > 0; i--) add({ x: W + 4, y: Math.random() * H * .92, vx: -330 - Math.random() * 120, vy: 10, len: -12 - floor(Math.random() * 16), c: S.biome === 'mountain' ? '#ffffff' : '#e8f4ff', thin: .85, big: Math.random() < .35, life: 1.4 }); }
}
/* your own answer: they brace against the wind, pant in the heat, shiver in the cold, and lie down in between */
const DOES = { gale: ['brace', 2.4], blizzard: ['brace', 2], sand: ['brace', 2], heat: ['pant', 2.6], drought: ['pant', 2.2], frost: ['shiver', 1.8] };
function tick(S, dt) {
  const w = on(S), q = DOES[w]; if (!q || S.calm || S.busy || S.hero || S.wxK < .6 || (S.wx9 = (S.wx9 ?? .4) - dt) > 0) return; S.wx9 = 3.2 + Math.random() * 2.2;
  S.herd().filter(a => !a.show && !a.one && !a.busy && !a.fly && !a.target && a.st !== 'go').forEach((a, i) => S.after(i * .3, () => { if (S.busy || on(S) !== w) return; S.show(a, q[0], q[1], q[0] === 'brace' ? 0 : undefined); }));
}
globalThis.WX = { back, lean, air, tick };
})();
