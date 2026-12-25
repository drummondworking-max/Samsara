/* Darwin's Room: the old naturalist himself, who explains things. Drawn with the same brush as the plants.
   ART.darwin(mood, frame) → Sprite, a bust of about 40 by 40 pixels for a speech bubble. moods: ART.darwin.moods
   ART.darwinFigure(pose, frame) → Sprite standing on y = 0, looking right; .face(true) looks left. poses: ART.darwinFigure.poses
   ART.lineage(bodies, width, { height, biome, lost, frame, max }) → canvas: a family walking in a row, small to large, first ancestor to last descendant.
     bodies: genomes as ART.now gives them, or album steps { G, w }. canvas.at holds where each stands, in percent, canvas.of which of the list it is
   .n(key) is the number of frames, .t(key) the seconds one loop takes. Sprites are kept, so asking again costs nothing */
{
const { round, abs, sqrt, ceil } = Math, INK = [24, 16, 40], P = h => ART.hex(h), ramp = (...l) => l.map(P);
const HAT = ramp('#1a1230', '#2c2350', '#443a78', '#6a60a8'), BAND = P('#e2475a'), HAIR = ramp('#4a4478', '#a9a8d8', '#eef0ff', '#ffffff'), SKIN = ramp('#6e3440', '#d0805c', '#f4b083', '#ffd0a2'), COAT = ramp('#24141e', '#5a3430', '#86503c', '#b4744c'), VEST = ramp('#123038', '#1f5a5a', '#338a78', '#5cb890'), BOOK = ramp('#3a1024', '#9c2844', '#d8485a', '#ff8a78'), PAGE = P('#fff2d0'), FINCH = ramp('#5a3410', '#d88a20', '#ffc83c', '#ffe88a'), BEAK = P('#ff7a3c'), WHITE = [255, 255, 255];
/* a flat piece from its rows: [y, x0, x1], lit from the upper left, shaded on the right and below */
const rows = (p, L, R, lit = 2, dark = 3) => { const y0 = L[0][0], y1 = L.at(-1)[0], S = []; for (const [y, a, b] of L) for (let x = a; x <= b; x++) S.push([x, y, R[y - y0 < 1 && x < b - 2 || x - a < lit && y < y1 - 1 ? 3 : b - x < dark || y >= y1 ? 1 : 2]]); return p.part(S, INK); };
const dot = (p, x, y, w, h, c) => p.rect(round(x), round(y), w, h, c);
/* the finch that lives on his hat. up: it hops when he is startled */
const finch = (p, x, y, up, open) => { y -= up; p.blob(x, y - 2, 3.4, 2.6, FINCH).blob(x + 3, y - 5, 2.3, 2.1, FINCH); dot(p, x - 5, y - 3, 2, 2, FINCH[1]); dot(p, x + 5, y - 5, 2, 1, BEAK); if (open) dot(p, x + 5, y - 4, 1, 1, BEAK); dot(p, x + 3, y - 6, 1, 1, INK); if (up) p.leaf(x, y - 3, x - 5, y - 8, 1.6, FINCH); else dot(p, x - 2, y - 2, 3, 1, FINCH[1]); };

const MOOD = { /* brow: how high, how slanted (inner end up is worried); eye; mouth: 0 shut, 1 half, 2 wide, 3 a smile */
  idle: { f: [{}, { blink: 1 }], t: 4 },
  speaking: { f: [{ mouth: 1 }, { mouth: 2, dy: -1 }], t: .36 },
  pleased: { f: [{ mouth: 3, happy: 1, brow: -1 }, { mouth: 3, happy: 1, brow: -2, dy: -1 }], t: .8 },
  worried: { f: [{ slant: 1, brow: 2, look: -1, mouth: 4 }, { slant: 1, brow: 2, look: 1, mouth: 4 }], t: 1.6 },
  surprised: { f: [{ brow: -3, big: 1, mouth: 2, hop: 4, hat: -2 }, { brow: -2, big: 1, mouth: 2, hop: 2, hat: -1 }], t: .7 },
  thinking: { f: [{ up: 1, hand: 'chin', tilt: 1 }, { up: 1, hand: 'chin', tilt: 1, brow: -1 }], t: 1.8 },
  pointing: { f: [{ hand: 'point', mouth: 1, look: 1 }, { hand: 'point', mouth: 3, look: 1, reach: 2 }], t: .8 },
};
function bust(m) {
  const { mouth = 0, brow = 0, slant = 0, tilt = 0, look = 0, dy = 0, hat = 0, hop = 0 } = m, p = new ART.Paint(() => .5, 76, 72), Y = dy;
  /* coat and waistcoat */
  rows(p, [[-9, -12, 11], [-8, -15, 14], [-7, -17, 16], [-6, -18, 17], [-5, -19, 18], [-4, -19, 18], [-3, -19, 18], [-2, -19, 18], [-1, -19, 18], [0, -19, 18]], COAT, 2, 5);
  /* hair behind, face, beard */
  p.blob(-12, -21 + Y, 4, 7, HAIR).blob(12, -21 + Y, 4, 7, [HAIR[0], HAIR[1], HAIR[1], HAIR[2]]);
  rows(p, [-30, -29, -28, -27, -26, -25, -24, -23, -22, -21, -20, -19, -18, -17].map(y => [y + Y, -11, 11]), SKIN, 2, 4);
  const L = []; for (let j = 0; j <= 20; j++) { const w = j < 5 ? 11 + j * .7 : j < 10 ? 14.4 : sqrt(Math.max(0, 1 - ((j - 9) / 12.4) ** 2)) * 14.6; for (let x = -round(w); x <= round(w); x++) { if (j < 4 && abs(x) < 8 - j * .4) continue; const lock = (x + 40 + (j >> 2) * 2) % 7 === 0 && j > 9; L.push([x, -21 + j + Y, HAIR[lock || x > w * .55 || j > 17 ? 1 : 2]]); } } p.part(L, HAIR[0]);
  /* mouth, then a moustache over it */
  if (mouth) { const h = [0, 3, 6, 4, 3][mouth], w = [0, 3, 4, 5, 2][mouth]; for (let j = 0; j < h; j++) for (let x = -w + (j === h - 1 ? 1 : 0); x <= w - (j === h - 1 ? 1 : 0); x++) p.set(x, -13 + j + Y, j > 2 ? BAND : INK); }
  p.blob(-5, -15.4 + Y - (mouth === 3 ? 1 : 0), 5.4, 2.4, HAIR).blob(5, -15.4 + Y - (mouth === 3 ? 1 : 0), 5.4, 2.4, HAIR);
  p.blob(0, -18.4 + Y, 3.2, 2.5, SKIN);
  /* eyes under two great hedges */
  for (const s of [-1, 1]) { const x = s * 6 + look, y = -23 + Y; if (m.blink) dot(p, x - 2, y + 1, 4, 1, INK); else if (m.happy) { dot(p, x - 2, y, 1, 2, INK); dot(p, x - 1, y - 1, 2, 1, INK); dot(p, x + 1, y, 1, 2, INK); } else if (m.big) { p.blob(s * 6.2, y, 3.2, 3.2, [INK, HAIR[2], WHITE, WHITE]); dot(p, s * 6.2 - 1, y - 1, 3, 3, INK); dot(p, s * 6.2 - 1, y - 1, 1, 1, WHITE); } else { dot(p, x - 1, y - 2, 3, 4, INK); dot(p, m.up ? x + 1 : x - 1, y - 2, 1, 2, WHITE); }
    const B = []; for (let i = -4; i <= 4; i++) { const o = slant ? i * s * .55 : i * s * -.15, h = abs(i) > 3 ? 2 : 3; for (let j = 0; j < h; j++) B.push([s * 6.6 + i, -29 + brow + (tilt && s > 0 ? -1 : 0) + Y + j + round(o), HAIR[j === h - 1 && i > 0 ? 1 : 3]]); } p.part(B, HAIR[0]); }
  /* the hat: a soft dome, a wide brim, a red band, a tenant */
  const h = -31 + Y + hat; rows(p, [[-11, -6, 5], [-10, -8, 7], [-9, -9, 8], [-8, -10, 9], [-7, -10, 9], [-6, -10, 9], [-5, -10, 9], [-4, -10, 9], [-3, -10, 9]].map(([y, a, b]) => [y + h, a, b]), HAT, 3, 4); for (let x = -10; x <= 9; x++) for (let j = 0; j < 2; j++) p.set(x, h - 4 + j, x > 5 ? P('#a02a48') : BAND); rows(p, [[h - 2, -15, 14], [h - 1, -17, 16], [h, -16, 15]], HAT, 2, 4);
  finch(p, 11, h - 3, hop, mouth === 2);
  /* the notebook, and a hand when there is something to do */
  if (m.hand !== 'chin') { rows(p, [-9, -8, -7, -6, -5, -4, -3, -2, -1, 0].map(y => [y, -20, -11]), BOOK, 1, 2); for (let y = -8; y <= 0; y++) p.set(-11, y, PAGE); dot(p, -18, -6, 4, 2, PAGE); p.blob(-12.4, -2, 2.6, 2.2, SKIN); }
  if (m.hand === 'chin') { rows(p, [[-6, 6, 13], [-5, 6, 15], [-4, 6, 16], [-3, 7, 17], [-2, 8, 17], [-1, 9, 17], [0, 10, 17]], COAT, 1, 3); p.blob(6, -8.6, 3.8, 3.2, SKIN); rows(p, [[-11, -1, 5], [-10, -1, 5]], SKIN, 1, 1); rows(p, [[-8, 0, 5], [-7, 0, 5]], SKIN, 1, 1); }
  if (m.hand === 'point') { const r = m.reach || 0; rows(p, [[-11, 10 + r, 17 + r], [-10, 9 + r, 17 + r], [-9, 9, 17 + r], [-8, 9, 17 + r], [-7, 9, 16 + r], [-6, 10, 15 + r]], COAT, 1, 2); p.blob(20 + r, -9, 3.4, 3, SKIN); rows(p, [[-11, 21 + r, 27 + r], [-10, 21 + r, 27 + r]], SKIN, 1, 1); }
  return p.done(.9, .9, INK);
}

/* the whole man, about as tall as a young bear. leg: how far the feet are apart; arm: where the near hand is, from the shoulder */
const STAND = {
  idle: { f: [{}, { dy: 1 }, {}, { dy: 1, blink: 1 }], t: 3.2 },
  speak: { f: [{ mouth: 1, arm: [9, 3] }, { mouth: 2, arm: [11, 1] }], t: .44 },
  point: { f: [{ arm: [12, 1], tip: 1 }, { arm: [13, 1], tip: 1, mouth: 1 }], t: .9 },
  write: { f: [{ book: 1, arm: [7, 1], down: 1 }, { book: 1, arm: [8, 1], down: 1 }, { book: 1, arm: [9, 2], down: 1 }, { book: 1, arm: [8, 1], down: 1, blink: 1 }], t: 1 },
  wave: { f: [{ arm2: [-8, -8], mouth: 1 }, { arm2: [-10, -5], mouth: 1 }], t: .5 },
  cheer: { f: [{ arm2: [-8, -7], arm: [12, -1], mouth: 2, dy: 1 }, { arm2: [-8, -9], arm: [13, -3], mouth: 2, lift: 3 }], t: .5 },
  startle: { f: [{ hop: 4, lift: 2, big: 1, mouth: 2, arm: [12, 0], arm2: [-9, -4] }, { hop: 2, big: 1, mouth: 1, arm: [10, 2], arm2: [-8, -1] }], t: .6 },
  walk: { f: [{ leg: 3 }, { leg: 0, lift: 1 }, { leg: -3 }, { leg: 0, lift: 1 }], t: .7 },
};
function figure(m) {
  const { arm = [3, 4], leg = 0, dy = 0, lift = 0, hop = 0, mouth = 0 } = m, p = new ART.Paint(() => .5, 76, 72), Y = dy - lift;
  if (m.arm2) { const [a, b] = m.arm2; p.leaf(-5, -14 + Y, -5 + a * .8, -14 + b * .8 + Y, 2.2, COAT).blob(-5 + a, -14 + b + Y, 1.9, 1.9, SKIN); }
  for (const [x, u] of [[-3 - leg, leg > 0], [3 + leg, leg < 0]]) rows(p, [[-5, x - 2, x + 1], [-4, x - 2, x + 1], [-3, x - 2, x + 1], [-2, x - 2, x + 1], [-1, x - 2, x + 3], [0, x - 2, x + 3]].map(([y, a, b]) => [y - (u ? 1 : 0) - lift, a, b]), HAT, 1, 1);
  /* coat to the knees, a green waistcoat, the beard over both */
  rows(p, Array.from({ length: 15 }, (_, j) => { const w = j < 2 ? 5 + j : 6.4 + j * .16; return [-18 + j + Y, -round(w), round(w)]; }), COAT, 2, 4);
  rows(p, [-13, -12, -11, -10, -9, -8, -7].map(y => [y + Y, 1, 5]), VEST, 1, 1); dot(p, 4, -10 + Y, 1, 1, FINCH[2]); dot(p, 4, -8 + Y, 1, 1, FINCH[2]);
  p.blob(-5, -23 + Y, 3, 4, HAIR); rows(p, [-28, -27, -26, -25, -24, -23, -22].map(y => [y + Y, -4, 7]), SKIN, 1, 2);
  const L = []; for (let j = 0; j < 13; j++) { const w = [6.4, 7, 7, 7, 7, 6.6, 6, 5.6, 5, 4, 3, 2, 1][j]; for (let x = -round(w); x <= w; x++) if (j > 1 || x < -1) L.push([x + 2, -22 + j + Y, HAIR[x > w * .5 || j > 9 ? 1 : 2]]); } p.part(L, HAIR[0]);
  if (mouth) { dot(p, 2, -18 + Y, 4, mouth + 1, INK); if (mouth > 1) dot(p, 3, -16 + Y, 2, 1, BAND); } p.blob(4, -20 + Y, 4, 1.4, HAIR).blob(7.6, -22 + Y, 2, 1.7, SKIN);
  for (const x of [2, 7]) if (m.blink || m.down) dot(p, x - 1, -24 + Y, 2, 1, INK); else if (m.big) { dot(p, x - 1, -26 + Y, 3, 3, WHITE); dot(p, x, -25 + Y, 1, 2, INK); } else dot(p, x, -25 + Y, 1, 2, INK);
  for (const x of [0, 5]) dot(p, x, -27 + Y - (m.big ? 1 : 0), 4, 2, HAIR[3]);
  const h = -28 + Y; rows(p, [[-7, -2, 4], [-6, -4, 6], [-5, -4, 6], [-4, -4, 6], [-3, -4, 6]].map(([y, a, b]) => [y + h, a, b]), HAT, 2, 2); dot(p, -4, h - 3, 11, 1, BAND); rows(p, [[h - 1, -8, 10], [h, -8, 10]], HAT, 2, 3);
  { const y = h - 2 - hop, L = []; [hop ? 'l...' : '....', hop ? 'll.mmm' : '...mmm', hop ? '.lmmkmb' : '...mkmb', 'dmmmmm', '.dmmm'].forEach((q, j) => [...q].forEach((c, i) => c !== '.' && L.push([i - 9, y - 4 + j, { l: FINCH[3], m: FINCH[2], d: FINCH[1], k: INK, b: BEAK }[c]]))); p.part(L, INK); }
  /* near arm, and the notebook under it or open in front of him */
  if (m.book) { rows(p, [-12, -11, -10, -9, -8].map((y, j) => [y + Y, 5 + (j >> 1), 13 + (j >> 1)]), [INK, PAGE, PAGE, WHITE], 1, 1); rows(p, [[-7 + Y, 7, 15]], BOOK, 1, 1); } else if (!m.arm2) rows(p, [-10, -9, -8, -7, -6, -5].map(y => [y + Y, -9, -5]), BOOK, 1, 1);
  const X = -3, A = -14 + Y, [a, b] = arm; p.leaf(X, A, X + a * .92, A + b * .92, 2.4, COAT, b > 0 && !m.book ? -1 : 0); p.blob(X + a + 1, A + b, 1.9, 1.8, SKIN); if (m.tip) rows(p, [[A + b - 1, X + a + 2, X + a + 6]], SKIN, 1, 1); if (m.book) { dot(p, X + a + 2, A + b - 4, 1, 4, FINCH[2]); }
  return p.done(.08, .9, INK); /* lit like an animal, not like a bush */
}
/* the same man from afar, for a run: the animals are the big ones there. Drawn anew at the same pixel, not shrunk */
function afar(m) {
  const { arm = [3, 4], leg = 0, dy = 0, lift = 0, hop = 0, mouth = 0 } = m, p = new ART.Paint(() => .5, 48, 44), G = (dy ? 1 : 0) - (lift ? 1 : 0), Y = G + 3, k = .55, l = leg * .5;
  if (m.arm2) { const [a, b] = m.arm2; p.leaf(-3, -8 + Y, -3 + a * k, -8 + b * k + Y, 1.4, COAT); dot(p, -4 + a * k, -9 + b * k + Y, 2, 2, SKIN[2]); }
  for (const x of [-2 - l, 2 + l]) rows(p, [[-1, x - 1, x], [0, x - 1, x + 1]].map(([y, a, b]) => [y, round(a), round(b)]), HAT, 1, 1);
  rows(p, [[-10, -3, 3], [-9, -4, 4], [-8, -4, 4], [-7, -4, 4], [-6, -4, 4], [-5, -5, 5]].map(([y, a, b]) => [y + Y, a, b]), COAT, 1, 2); dot(p, 1, -7 + Y, 2, 2, VEST[2]);
  rows(p, [-16, -15, -14, -13].map(y => [y + Y, -3, 4]), SKIN, 1, 1);
  const L = []; [[-4, 5], [-4, 5], [-3, 5], [-2, 5], [-1, 4], [0, 3]].forEach(([a, b], j) => { for (let x = a; x <= b; x++) L.push([x, -13 + j + Y, HAIR[x > 3 || j > 4 ? 1 : 2]]); }); p.part(L, HAIR[0]); for (let y = -16; y < -12; y++) dot(p, -4, y + Y, 2, 1, HAIR[1]);
  if (mouth) dot(p, 1, -11 + Y, 2, 1 + (mouth > 1), INK); dot(p, 5, -14 + Y, 2, 1, SKIN[2]);
  for (const x of [1, 4]) { if (!m.blink && !m.down) dot(p, x, -15 + Y - (m.big ? 1 : 0), 1, m.big ? 2 : 1, INK); dot(p, x - 1, -16 + Y - (m.big ? 1 : 0), 2, 1, HAIR[3]); }
  rows(p, [[-20, -2, 2], [-19, -3, 3], [-18, -3, 3]].map(([y, a, b]) => [y + Y, a, b]), HAT, 1, 1); dot(p, -3, -18 + Y, 7, 1, BAND); rows(p, [[-17 + Y, -5, 6]], HAT, 1, 2);
  { const y = -21 + Y - (hop ? 2 : 0); p.part([[-2, y, FINCH[1]], [-1, y, FINCH[2]], [0, y, FINCH[2]], [1, y, FINCH[2]], [0, y - 1, FINCH[3]], [1, y - 1, FINCH[2]], [2, y - 1, BEAK]], INK); }
  if (m.book) { rows(p, [[-8 + Y, 3, 8], [-7 + Y, 3, 8]], [INK, PAGE, PAGE, WHITE], 1, 1); dot(p, 3, -6 + Y, 6, 1, BOOK[2]); }
  const [a, b] = arm; p.leaf(-2, -8 + Y, -2 + a * k, -8 + b * k + Y, 1.4, COAT); dot(p, -2 + a * k, -9 + b * k + Y, 2, 2, SKIN[2]); if (m.book) dot(p, 1 + a * k, -11 + b * k + Y, 1, 2, FINCH[2]);
  return p.done(.08, .9, INK);
}
const kept = new Map(), keep = (k, f) => { if (!kept.has(k)) kept.set(k, f()); return kept.get(k); };
/* shot: the same picture on a canvas that never changes size, for the page: feet or shoulders always on the same spot */
const offer = (T, make, id, W, H, ox) => { const go = (k, i = 0) => { if (!T[k]) k = 'idle'; const n = T[k].f.length; i = ((i | 0) % n + n) % n; return keep(id + k + i, () => make(T[k].f[i])); }; go.n = k => (T[k] || T.idle).f.length; go.t = k => (T[k] || T.idle).t; go.shot = (k, i) => { const s = go(k, i), l = s.lit(), c = ART.canvas(W, H); c.getContext('2d').drawImage(l, round(ox - s.ox + .5), H - l.height); return c; }; return go; };
ART.darwin = offer(MOOD, bust, 'b', 52, 52, 21); ART.darwin.moods = Object.keys(MOOD);
ART.darwinFigure = offer(STAND, figure, 'f', 40, 48, 18); ART.darwinFigure.poses = Object.keys(STAND); ART.darwinAfar = offer(STAND, afar, 'v', 28, 32, 12);

/* the march. More than max bodies: the first, the last, and the weightiest between, in their order */
const chosen = (l, max) => { if (l.length <= max) return l.map((_, i) => i); const mid = l.map((q, i) => i).slice(1, -1), w = i => l[i].w ?? 0, flat = mid.every(i => w(i) === w(1)); const best = flat ? Array.from({ length: max - 2 }, (_, k) => mid[round((k + .5) / (max - 2) * mid.length - .5)]) : mid.sort((a, b) => w(b) - w(a) || b - a).slice(0, max - 2).sort((a, b) => a - b); return [0, ...best, l.length - 1]; };
const LANDS = { forest: ['#5fa050', '#3f7a44', '#2c5a3c'], city: ['#8c84a4', '#6c6484', '#4c4668'], desert: ['#e89a60', '#c87848', '#96503e'], beach: ['#f6dca0', '#e0b880', '#b08860'], mountain: ['#eef4ff', '#c0d0f0', '#8898c8'] };
ART.lineage = (bodies, width = 195, { height = 72, biome, lost = 0, frame = 0, max = 7 } = {}) => {
  const cv = ART.canvas(width, height), g = cv.getContext('2d'), foot = height - 9, room = foot - 5; let of = chosen(bodies, max);
  /* everyone is measured first, then drawn at the size of its place in the row: one step taller each time, whatever its build */
  const bake = (G, i, z) => ART.creature(G, { a: 'walk', p: (i * .37 + frame / 8) % 1 }, z, { dir: 0 }).lit(), first = of.map((q, i) => bake(bodies[q].G || bodies[q], i, 1)), wide = l => l.width / l.height;
  if (of.length > 5 && first.reduce((q, l) => q + wide(l), 0) / of.length > 1.7) { const keep = chosen(of.map(i => bodies[i]), 5); of = keep.map(i => of[i]); keep.forEach((i, j) => first[j] = first[i]); first.length = 5; } /* long low bodies need the room: five of them, and large enough to see */
  const one = first, L = of.map(i => bodies[i].G || bodies[i]), n = L.length, top = Math.min(room, width * (n < 3 ? .32 : .27)), goal = i => top * (n < 2 ? 1 : .4 + .6 * (i / (n - 1)) ** 1.1);
  const z = L.map((_, i) => goal(i) / Math.max(one[i].height, one[i].width * .72)); let P; for (let t = 0, k = 1; t < 3; t++) { const Q = P || one.map((l, i) => ({ width: l.width * z[i], height: l.height * z[i] })), w = Q.reduce((q, l) => q + l.width, 0), h = Math.max(...Q.map(l => l.height)); if (P && w <= width * 1.02 && h <= room) break; k *= Math.min(1, width * .97 / w, room / h); P = L.map((G, i) => bake(G, i, Math.max(.36, Math.min(2.2, z[i] * k)))); }
  const sum = P.reduce((q, l) => q + l.width, 0), gap = (width - sum) / (n + 1), at = []; let x = gap; for (const l of P) { at.push(x + l.width / 2); x += l.width + gap; }
  if (biome) { const G = LANDS[biome] || LANDS.forest, sky = lost ? ['#1a1838', '#2a2450', '#443060', '#644064'] : ['#34245c', '#6a3470', '#b84c68', '#f08a50'], R = Math.min(24, room * .42 | 0), sx = Math.min(round(at[n - 1]), width - R - 3);
    for (let y = 0; y < foot; y++) for (let x = 0; x < width; x++) { g.fillStyle = sky[Math.max(0, Math.min(3, Math.floor(y / foot * 3.4 + ((x & 1) * 2 + (y & 1) * 3 + (x >> 1 & 1)) / 9 - .3)))]; g.fillRect(x, y, 1, 1); }
    g.fillStyle = lost ? '#8a88b8' : '#ffd890'; for (let y = -R; y <= R; y++) { const w = round(sqrt(R * R - y * y)), Y = foot - R - 3 + y; if (Y < foot && (y < 4 || y % 4)) g.fillRect(sx - w, Y, w * 2, 1); }
    g.fillStyle = G[1]; g.fillRect(0, foot - 2, width, height); g.fillStyle = G[0]; g.fillRect(0, foot - 2, width, 1); g.fillStyle = G[2]; for (let i = 0; i < width; i++) if ((i * 7 + (i >> 3) * 5) % 11 < 4) g.fillRect(i, foot + 3 + i * 13 % 5, 3, 1); }
  P.forEach((l, i) => { const X = round(at[i] - l.width / 2), Y = foot + 2 - l.height; g.fillStyle = '#0005'; g.fillRect(X + round(l.width * .14), foot, round(l.width * .72), 2);
    if (lost && i === n - 1) { const o = ART.canvas(l.width, l.height), q = o.getContext('2d'); q.drawImage(l, 0, 0); for (let y = 0; y < l.height; y++) for (let x = 0; x < l.width; x++) if ((x * 7 + y * 13 + x * y % 5) % 9 < 8 * (1 - x / l.width) ** 1.3) q.clearRect(x, y, 1, 1); g.drawImage(o, X, Y); } else g.drawImage(l, X, Y); });
  cv.at = at.map(x => x / width * 100); cv.of = of; return cv; };
}
