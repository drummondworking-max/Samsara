/* Darwin's Room: what a run leaves on the land. Two at most: one on the ground (the path the herd has trodden, or for a while the mark of a fire) and one that stands at the back (their home, which grows with them, or for a while the bones of a bad day).
   All of it is read from the run itself, so it is the same after a reload; only a fire writes down its turn (S.burnt). scene.js asks: TRACES.back (flat, behind everybody), TRACES.list */
(() => {
const { canvas, clamp, hash, vnoise } = ART, { round, floor, abs, max, min, sin, hypot, ceil } = Math, INK = '#140c24', BURN = 13, MOURN = 6;
const kept = new Map(), keep = (k, f) => { let q = kept.get(k); if (!q) { if (kept.size > 24) kept.clear(); kept.set(k, q = f()); } return q; };
const thing = (w, h, f) => { const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : f(x, y, (x + .5) / w * 2 - 1, (y + .5) / h); return ACTS.sheet(w + 2, h + 2, (X, Y) => { const x = X - 1, y = Y - 1; return at(x, y) || (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? INK : 0); }); };

/* what there is to see on this turn: path 0 to 5, burn and bones by their age in turns, home 0 to 3 */
function read(q) {
  if (!q || q.tut || q.show0 || !q.turn) return null; const h = q.sp[0].hist || [], T = q.turn; let fell = -99;
  for (let i = max(1, h.length - MOURN); i < h.length; i++) if (h[i - 1] - h[i] >= 8 && h[i] < h[i - 1] * .55) fell = i;
  const since = h.length - 1 - fell, late = h.slice(-5), mean = late.reduce((a, b) => a + b, 0) / max(1, late.length), burn = q.burnt !== undefined && T - q.burnt >= 0 && T - q.burnt <= BURN ? T - q.burnt : -1;
  return { path: clamp(floor((T - 2) / 5 * clamp(mean / 12, .5, 1.2)), 0, 5), burn, bones: since < MOURN && since >= 0 ? since : -1, home: T < 6 || mean < 7 ? 0 : 1 + (T >= 13 && mean >= 14) + (T >= 22 && mean >= 22) };
}
/* where the home stands, and where the path comes out of it and runs to the player: x at depth d */
/* Each kind of thing has its own place, so that they never stand in one heap. The home to the right, what a turn brings in the middle, the store (PILE in scene.js) to the left; the visitors behind, the player's own in front */
const PLACE = { forest: { home: [.83, .36], find: [.48, .44] }, city: { home: [.83, .36], find: [.48, .46] }, desert: { home: [.83, .36], find: [.48, .44] }, beach: { home: [.83, .4], find: [.48, .46] }, mountain: { home: [.83, .38], find: [.45, .56] } }, HOME = Object.fromEntries(Object.entries(PLACE).map(([b, p]) => [b, p.home]));
const taken = (b, x, d) => [[...PLACE[b].home, .24, .3], [...PLACE[b].find, .2, .24], [.14, .52, .12, .16], [.42, .02, .3, .1]].some(([X, D, w, h]) => abs(X - x) < w && abs(D - d) < h);
const DIRT = { forest: ['#8e6238', '#a87a48', '#5a3c2c'], city: ['#6e4c38', '#865e42', '#3c2834'], desert: ['#b06c3c', '#c4844c', '#7c4634'], beach: ['#b07c50', '#c49464', '#7c543c'], mountain: ['#7c8cb8', '#94a4cc', '#4e5a88'] };
const way = (b, d) => { const [x, d0] = HOME[b], u = clamp((d - d0) / (1.1 - d0), 0, 1); return x + (.5 - x) * u + sin(u * 5) * .13 * (x > .5 ? -1 : 1) * (.4 + u); };
const flat = (S, k, f) => keep([k, S.biome, S.W, S.H, round(S.hz)].join(), () => { const w = ceil(S.W / 2), y0 = round(S.yOf(0) / 2), h = ceil(S.H / 2) - y0, c = canvas(w * 2, h * 2), g = c.getContext('2d'), D = S.yOf(1) - S.yOf(0); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = f((x + .5) / w, y * 2 / D, x, y, w); if (q) { g.globalAlpha = q[1]; g.fillStyle = q[0]; g.fillRect(x * 2, y * 2, 2, 2); } } return { c, y: y0 * 2 }; });
/* trodden ground: bare in the middle, frayed at the edges, with the prints of the last ones through */
const path = (S, n) => flat(S, 'path' + n, (u, d, x, y, w) => { const b = S.biome, C = DIRT[b], d0 = HOME[b][1]; if (d < d0) return 0; const half = (.018 + d * .05) * (.45 + n * .15), e = abs(u - way(b, d)) / half + (vnoise(x * .16, y * .3) - .5) * .5; if (e > 1.05) return 0; if (e > .88 && (x + y) % 2) return 0;
  const m = (u - way(b, d)) / half, step = .05 + d * .06, i = floor(d / step), v = d / step - i, side = (i % 2 ? 1 : -1) * half * .4, p = hypot((u - way(b, d) - side) * w / 3, (v - .5) * 2.4) < .5 + d * .5; return n > 1 && p ? [C[2], .9] : m < -.62 ? [C[2], .5 + n * .05] : [e < .55 && vnoise(x * .3, y * .7) > .5 ? C[1] : C[0], .5 + n * .08]; });
/* burnt ground: black at first, then grey, then green comes through */
const burnt = (S, k) => flat(S, 'burn' + k, (u, d, x, y) => { const e = hypot((u - .56) / .34, (d - .42) / .3) + (vnoise(x * .12, y * .2) - .5) * .8 + (vnoise(x * .4, y * .6) - .5) * .3, r = 1 - k * .1; if (e > r || e > r - .16 && (x + y) % 2) return 0; const q = hash(x, y); if (k > 1 && q > .97 - k * .025) return [S.biome === 'mountain' ? '#e8f0ff' : S.biome === 'desert' ? '#d8b050' : '#8cc84c', 1]; return q > .95 ? ['#8c8490', .8] : [e < r - .4 ? '#1c1420' : '#3a2830', .74 - k * .11]; });

/* ribs and a skull, half sunk in */
const RIBS = ['..........##.........', '.####....#..#..##....', '######..#..#..#..#...', '#.##.##.#..#..#..#.#.', '#.##.##.#..#..#..#.##', '######..#..#..#..#..#', '.#.#.#..#..#..#..#...'];
const bones = () => keep('bones', () => thing(21, 7, (x, y) => RIBS[y][x] !== '#' ? 0 : y > 4 ? '#a8947c' : (x + y) % 5 === 0 ? '#d8c8a8' : '#fff4e0'));

/* the home, in the stuff of the land: domes with doors, one more for every step. [light, middle, dark, roof] */
const STUFF = { forest: ['#c88850', '#9a6038', '#6a3c2c', '#8cc84c', '#4a9450'], desert: ['#f0b880', '#cc7c50', '#9a5444', '#f6cc86', '#dc9c58'], beach: ['#f8e4b4', '#dcb880', '#a87c58', '#fff4dc', '#e85a50'], mountain: ['#94a0c4', '#6c7498', '#4a4c70', '#ffffff', '#d4e0f6'] };
const SIZE = [0, [22, 12], [36, 16], [44, 19]];
const home = (b, s) => keep('home' + b + s, () => { const [w, h] = SIZE[s], D = [[[0, .92, 1]], [[-.34, .6, 1], [.52, .44, .68]], [[0, .46, 1], [-.64, .34, .66], [.64, .34, .74]]][s - 1];
  if (b === 'city') return thing(w, h, (x, y, u, v) => { for (const [i, [c, r, t]] of D.entries()) { const a = (u - c) / (r * .92), V = (v - 1 + t) / t; if (abs(a) > 1 || V < 0) continue; const e = 1 - abs(a); if (e * r * w / 2 < 1) return INK; if (hypot(a * 1.9, (V - 1) * 1.5) < .8) return '#2c1a2c'; return V < .16 ? '#f4dca4' : abs(a) < .12 ? '#f8e8c0' : a > .6 ? '#a06c44' : i % 2 ? '#c89058' : '#dca870'; } return 0; });
  const C = STUFF[b]; return thing(w, h, (x, y, u, v) => { for (const [c, r, t] of D) { const a = (u - c) / r; if (abs(a) > 1) continue; const top = 1 - t * Math.sqrt(1 - a * a), V = (v - top) / t; if (V < 0) continue; if (hypot(a * 2.6, (v - 1) / t * 1.7) < 1) return hypot(a * 2.6, (v - 1) / t * 1.7) < .74 ? '#241626' : C[2]; if (V < .13 + (x * 7 % 5) * .035) return a > .35 ? C[4] : C[3]; if (abs(a) > .93) return INK; return a > .5 || v > .9 ? C[2] : (x * 3 + y * 5) % 17 < 3 ? C[2] : a < -.25 ? C[0] : C[1]; } return 0; }); });

/* The home grows while you watch: two of them run over, work on it, and the new piece drops in. Only on a quiet turn; until one comes it stays as it was. A press ends it */
const LAND9 = .98, quiet = (S, q) => !q.over && !q.queue.length && !S.hero && !S.star2 && !S.come && !(S.perilTo > 0) && !(S.jobs.length > 3) && !(q.hunt && q.hunt.at <= q.turn) && !(q.hard && q.hard.at === q.turn) && SIM.great(q) !== 0 && !document.querySelector('.ban');
function built(S, q, R) {
  const h = S.home9; if (!h || h.seed !== q.seed) { S.raise = null; S.home9 = { seed: q.seed, n: R.home }; return R.home; } if (R.bones >= 0 || R.home < h.n || S.calm) { S.raise = null; return h.n = R.home; }
  const r = S.raise; if (r) { const u = S.t - r.t; if (u > .5 && S.t > (r.dust || 0) && u < LAND9) { r.dust = S.t + .11; dust(S, 3, 40); } if (u >= LAND9 && !r.down) { r.down = 1; h.n = r.n; dust(S, 16, 120); S.onSound('step'); if (!S.soft) S.shake = 2; S.jump(r.l.filter(a => S.herd().includes(a)), 2); } if (u > LAND9 + .35) done(S); return h.n; }
  if (R.home > h.n && quiet(S, q)) { const [x, d] = HOME[S.biome], l = S.herd().filter(a => !a.perch && !(a.lift > 3) && /idle|eat|rest|go/.test(a.st) && !a.busy && !a.target && !(a.grow < .5)).slice(0, 2); if (!l.length) return h.n; l.sort((a, b) => a.x - b.x); S.raise = { t: S.t, n: h.n + 1, l }; l.forEach((a, i) => { const side = l.length < 2 ? a.x < x ? -1 : 1 : i ? 1 : -1, X = clamp(x + side * (SIZE[h.n + 1][0] + (a.hw || 24) * .8) / S.W, .1, .9), D = d + .07; S.go(a, X, D, max(.5, hypot(X - a.x, (D - a.d) * .8) / .46), 'eat', () => { a.dir = side < 0 ? 0 : 4; a.wait = .8; a.dig = 1; }); }); }
  return h.n;
}
const dust = (S, n, v) => { const [x, d] = HOME[S.biome], C = STUFF[S.biome] || ['#f4dca4', '#a8a0b0', '#8a8090'], y = S.yOf(d) + 4, w = SIZE[S.raise?.n || 1][0]; for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1; S.bit(x * S.W + u * w, y - 2, u * v, -20 - Math.random() * v * .5, C[i % 3], y + 4, .55, 0, i % 3 ? 2 : 4); } };
const done = S => { const r = S.raise; S.raise = null; if (S.home9) S.home9.n = max(S.home9.n, r.n); if (S.trace) S.trace.home = S.home9.n; if (!S.busy) for (const a of r.l) if (S.herd().includes(a) && a.d < .4) { const q = S.room(a, a.x < .5 ? .3 : .7, .62, .5); a.dig = 0; S.go(a, q[0], q[1], .42, 'idle'); } };
/* what drops in: a log, a box, a stone, a striped board, a block of snow */
const piece = b => keep('piece' + b, () => b === 'forest' ? thing(17, 7, (x, y, u, v) => { const e = hypot((x - 13.5) / 3, (y - 3) / 3.4); return e < 1 ? e < .5 ? '#9a6038' : '#e8b478' : x > 13 ? 0 : v < .3 ? '#c88850' : v > .7 ? '#6a3c2c' : '#9a6038'; }) : b === 'city' ? thing(13, 10, (x, y, u, v) => v < .2 ? '#f4dca4' : abs(u) < .16 ? '#f8e8c0' : u > .6 ? '#a06c44' : '#dca870') : b === 'beach' ? thing(17, 5, (x, y, u, v) => v > .8 ? '#a83c48' : floor(x / 4) % 2 ? '#fff4dc' : '#e85a50') : thing(13, 9, (x, y, u, v) => { if (abs(u) + abs(v * 2 - 1) > 1.55) return 0; const C = b === 'desert' ? ['#f6cc86', '#cc7c50', '#9a5444'] : ['#ffffff', '#d4e0f6', '#98a8d4']; return v < .34 && u < .4 ? C[0] : u > .5 || v > .8 ? C[2] : C[1]; }));

function back(S, A, cam) {
  const q = S.S; if (!q || S.revue || S.aeon) { S.trace = null; return; } if (q.weather?.id === 'fire' && !q.tut) q.burnt = q.turn; /* while a turn plays the land is still the one before it: nobody has fallen yet */
  if (!S.busy || !S.trace || S.trace.seed !== q.seed) { const R = read(q); if (R) R.home = built(S, q, R); S.trace = R && { ...R, seed: q.seed, fire: q.weather?.id === 'fire' }; } else if (S.raise) done(S); const R = S.trace; if (!R) return; const f = R.burn >= 0 && !R.fire ? burnt(S, floor(R.burn / 3)) : R.path ? path(S, R.path) : null; if (f) A.drawImage(f.c, round(-cam), f.y);
}
function list(S, L, cx) {
  const R = S.trace; if (!R || S.grave) return; /* a lost run has its own bones */ const [x, d] = HOME[S.biome], y = S.yOf(d) + 4;
  if (R.bones >= 0) L.push({ y, z: y - 30, x: cx(x), s: bones(), noShadow: 1 });
  else if (R.home) L.push({ y, z: y - 30, x: cx(x), s: home(S.biome, R.home), noShadow: 1 });
  const r = S.raise, u = r ? S.t - r.t : 0; if (r && !r.down && u > .62) { const k = (u - .62) / (LAND9 - .62); L.push({ y: y + 1, z: y - 29, x: cx(x) + round((1 - k) * 10), s: piece(S.biome), up: round((1 - k * k) * 74) + (R.home ? SIZE[R.home][1] : 0), noShadow: 1 }); }
}
globalThis.TRACES = { PLACE, SIZE, taken, read, back, list, flat };
})();
