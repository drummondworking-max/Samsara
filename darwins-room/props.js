/* Darwin's Room: the chances a turn can bring, drawn with the same forge as the animals.
   ART.prop(id, frame, biome, state) → Sprite standing on y = 0. state: 'full' | 'taken' (somebody else is at it) | 'gone' (what they left).
   ART.prop.n(id) is its frame count, ART.prop.t(id) the seconds one loop takes, ART.prop.far(id) says it belongs on the horizon, ART.prop.ids lists them all */
{
const { sin, cos, PI, floor, max, min, abs, hypot } = Math, TAU = PI * 2, C = ART.C, mixc = ART.mixc, canvas = ART.canvas, INK = [18, 12, 34], WHITE = [255, 250, 240], DARK = [58, 40, 104], EYE = [255, 224, 74];
const LAND = {
  forest:   { fruit: '#ee3f3a', leaf: '#5fbf45', soil: '#8a5a3c', rock: '#8f93a0', water: '#4bb4e6', petal: '#ff8fc0', far: '#5a6a9a', dust: '#d9bd8c' },
  desert:   { fruit: '#f0459a', leaf: '#6cc070', soil: '#c98a4e', rock: '#c98a62', water: '#3fc4d8', petal: '#ff9f5a', far: '#9a5a7e', dust: '#f2cf8e' },
  beach:    { fruit: '#a8683c', leaf: '#58c46a', soil: '#e0b878', rock: '#8a86a8', water: '#3fc8e0', petal: '#ff9ab0', far: '#4f74a8', dust: '#f6e0ae' },
  mountain: { fruit: '#5a6cf0', leaf: '#4fae7c', soil: '#7d7690', rock: '#9aa2bc', water: '#6adcf8', petal: '#b49aff', far: '#6a74a6', dust: '#e6ecfa' },
  city:     { fruit: '#ff9a2e', leaf: '#5fc06a', soil: '#8a6a78', rock: '#8a8496', water: '#4aa6e8', petal: '#ff8fd0', far: '#5e4a8c', dust: '#c8b4c0' },
};
const RED = C('#e2475a'), BONE = C('#fff0d2'), WOOD = C('#c4844a'), WOOD2 = C('#8f5a34');
const N = [0, 0, 1];
const pic = (f, x, y, map, ink = {}, o) => (o?.free === 0 ? f : [-1, 1].reduce((g, e) => g.mark([x + e * (map[0].length * .8 + 2), y + e * (map.length * .8 + 2), 0], N, ['.'], { min: -1, tol: 999, free: 1 }), f)).mark([x, y, 60], N, map, { min: -1, tol: 999, free: 1, ink, ...o });
/* a flat oval lying on the ground */
const oval = (f, x, y, rx, ry, z, c, o = {}) => { for (let v = -ry; v <= ry; v += 1.1) { const w = rx * Math.sqrt(max(0, 1 - (v / ry) ** 2)); f.rod([x - w, y + v, z, 1], [x + w, y + v, z, 1], c, { flat: .05, ...o }); } return f; };
/* somebody else: a shadow with bright eyes, the same one that waits at the edge of the screen */
const thief = (f, x, y, q, dir = -1, s = 1) => { const b = abs(sin(q * PI)) * 2, X = x + dir * b * .6, Y = y + b; f.rod([x - dir * 9 * s, -5.4 * s, -9, 6 * s], [X, Y, -7, 6.4 * s], DARK).rod([X - 3.6 * s, Y - 4 * s, -8, 2.6 * s], [X - 5.4 * s, Y - 11 * s, -8, 1.3 * s], DARK).rod([X + 3.6 * s, Y - 4 * s, -8, 2.6 * s], [X + 5.4 * s, Y - 11 * s, -8, 1.3 * s], DARK); pic(f, X + dir * 1.2, Y - .6, q > .7 && q < .8 ? ['KK.KK'] : ['EE.EE', 'EK.KE'], { E: EYE }, { glow: 1 }); };
const fly = (f, x, y, k) => pic(f, x, y, k % 2 ? ['W.W', '.K.'] : ['.K.', 'W.W']);
const twinkle = (f, x, y, k, c = [255, 244, 170]) => pic(f, x, y, [['.', '.'], ['T'], ['.T.', 'TWT', '.T.'], ['T']][k % 4], { T: c }, { glow: 1 });
const droplet = (f, x, y, c) => pic(f, x, y, ['W', 'D'], { D: c });
const fruit = (f, x, y, z, r, L, b, stem = 1) => { f.ball([x, y, z, r], L.fruit); if (b === 'beach') pic(f, x, y - 1, ['K.K', '.K.'], {}, { tol: 3, free: 0, min: -1 }); else { pic(f, x - r * .4, y - r * .45, ['W'], {}, { free: 0 }); if (stem) f.rod([x, y - r, z, .7], [x + 2.4, y - r - 2.4, z, 1.3], L.leaf); } };

const DO = {
  carcass: { n: 4, t: .8, f(f, q, k, L, b, st) { const hide = C('#a8703f'), T = st === 'taken', G = st === 'gone';
    if (T) thief(f, 13, -13, q);
    if (!G) f.rod([-9, -6, 0, 6], [9, -6.6, 0, 7], hide, { g: 1 }).rod([-9, -6, 0, 5], [-17, -4.4, 1, 4.4], hide, { g: 1 }).rod([-17, -4.4, 2, 3.8], [-22, -3, 2, 2.6], C('#e8c79a')).rod([8, -4, 5, 2.2], [15, -1.6, 7, 1.7], hide).rod([-6, -3.4, 5, 2.1], [-3, -1.5, 9, 1.6], hide).rod([13, -8, -2, 1.7], [20, -13, -2, 1.2], hide);
    if (G) f.rod([-6, -11.6, 0, 1.5], [9, -11.6, 0, 1.5], BONE); else f.rod([-2, -7, 3.4, 5.2], [5, -7, 3.4, 5.2], RED); for (let i = 0; i < 3; i++) for (const [dx, dy] of [[0, 0], [-.6, -4], [0, -8]]) pic(f, -3.6 + i * 5 + dx, -3.4 + dy + (G ? 1 : 0), ['B', 'B', 'B'], { B: BONE }); if (G) f.rod([-6, -1.6, 4, 1.7], [11, -1.6, 4, 1.7], BONE).ball([-12, -4, 3, 4.4], BONE).rod([-14, -3, 4, 2.6], [-18, -2, 4, 2], BONE);
    pic(f, G ? -13 : -18, G ? -4.6 : -6, G ? ['KK', 'KK'] : ['K.K', '.K.', 'K.K']); if (!G) pic(f, -21.5, -2.4, ['K']);
    for (let i = 0; i < (T ? 2 : 3); i++) { const u = q * TAU + i * 2.2; fly(f, -4 + i * 6 + cos(u) * 5, -20 - i % 2 * 5 + sin(u * 2) * 2.4, k + i); } } },
  windfall: { n: 4, t: 1, f(f, q, k, L, b, st) { const G = st === 'gone', T = st === 'taken'; if (T) thief(f, 13, -12, q);
    for (const [x, y, z, r] of G ? [[-6, -2, 3, 2.4]] : T ? [[-11, -4, 2, 4.4], [-3, -4, 4, 4.4]] : [[-13, -4, 2, 4.4], [12, -4, 1, 4.4], [-4.4, -4.4, 6, 4.8], [4.6, -4.2, 5, 4.4], [0, -11, 1, 4.6]]) fruit(f, x, y, z, r, L, b);
    f.rod([-17, -1.4, 0, .8], [-22, -3, 0, 1.8], L.leaf).rod([15, -1.2, 5, .8], [20, -1.6, 5, 1.9], L.leaf);
    if (st === 'full') { const y = [-36, -25, -20, -24][k], x = [7, 7, 8, 13][k]; fruit(f, x, y, 0, 4, L, b); if (!k) f.line([x, y - 12, 0], [x, y - 7, 0], WHITE); if (k === 2) twinkle(f, 0, -19, 2, WHITE); } else if (G) { pic(f, 5, -2, ['LL.', '.K.', 'LLL'], { L: C(L.fruit) }); pic(f, 12, -1.5, ['W']); } } },
  nest: { n: 4, t: 1.2, f(f, q, k, L, b, st) { const G = st === 'gone', T = st === 'taken', tw = b === 'city' ? C('#7a86c8') : C('#e0a95a'); if (T) thief(f, 11, -21, q); const w = st === 'full' ? [0, -1.4, 0, 1.4][k] : 0;
    for (let i = 0; i < 9; i++) { const u = i / 8 * PI, X = cos(u) * 13; f.rod([X, -4.6, sin(u) * 9 - 2, 2.9], [X * .92, -3, sin(u) * 9, 2.9], i % 2 ? WOOD : WOOD2); } oval(f, 0, -8, 11, 3, -4, C('#5a3826'));
    f.rod([-15, -7, 4, .9], [-20, -10, 4, .7], tw).rod([14, -7, 4, .9], [19, -9, 4, .7], tw).rod([-8, -4, 9, .8], [3, -6.6, 11, .8], tw).rod([2, -3, 9, .8], [11, -6, 8, .8], tw);
    const eggs = G ? [] : T ? [[-5.4, 0]] : [[-8, 0], [8, 0], [0, w]]; eggs.forEach(([x, d], i) => { const Z = i === 2 ? 8 : -5, y = i === 2 ? -9.4 : -9.6; f.rod([x, y, Z, 4.7], [x + d, y - 4.8, Z, 3], b === 'mountain' ? C('#cfe2ff') : b === 'beach' ? C('#bff0e4') : C('#fff0cc')); pic(f, x + (i - .5) * (i < 2 ? 3 : 0), y - 4, ['S', '.', 'S'].map((c, j) => j ? '.' + c : c + '.'), { S: mixc(C(L.fruit), WHITE, .25) }, { free: 0 }); });
    if (G) { pic(f, -4, -10, ['W.W.W', 'WWWWW', '.WWW.']); pic(f, 7, -9.4, ['W.W', '.WW']); } else if (T) pic(f, 11 + -abs(sin(q * PI)) * 1.2, -13 + abs(sin(q * PI)) * 2, ['.WW.', 'WWWW', 'WWWW', '.WW.']); else twinkle(f, 13, -20, k); } },
  crate: { n: 4, t: 1.2, f(f, q, k, L, b, st) { const G = st === 'gone', T = st === 'taken'; if (T) thief(f, 11, -24, q);
    if (!G) for (const [x, y, c, z] of T ? [[-7, -14, '#ff9a2e', 0], [-1, -13, '#e8433f', 1]] : [[-8, -15, '#ff9a2e', 0], [0, -17, '#e8433f', -1], [8, -15, '#ffd23f', 0], [-3.6, -13, '#8fd14f', 3], [4.4, -13, '#ff9a2e', 3]]) f.ball([x, y, z, 4.2], c);
    if (st === 'full') { f.rod([9, -17, -3, 1.6], [15, -25 - (k === 1), -3, 2.6], '#5fc06a').rod([7, -17, -3, 1.5], [9, -27 - (k === 2), -3, 2.4], '#8fdc6a'); twinkle(f, -12, -23, k); }
    for (let i = 0; i < 3; i++) f.rod([-12, -2.6 - i * 4.4, 6, 2.1], [12, -2.6 - i * 4.4, 6, 2.1], i % 2 ? WOOD2 : WOOD, { flat: .3 }); for (const y of [-4.6, -9]) f.line([-9, y, 60], [9, y, 60], INK, { tol: 999 }); for (const x of [-12, 12]) f.rod([x, -1.8, 9, 2], [x, -12, 9, 2], WOOD, { flat: .3 }); for (const x of [-9.4, 9.4]) f.line([x, -1.6, 60], [x, -12, 60], INK, { tol: 999 });
    if (G) { f.rod([15, -1.5, 8, 1.4], [21, -1.5, 8, .8], '#8fd14f'); pic(f, -18, -3, ['.L.', 'LWL', '.L.'], { L: C('#ff9a2e') }); } } },
  bins: { n: 4, t: .9, f(f, q, k, L, b, st) { const G = st === 'gone', T = st === 'taken', tin = C('#5aa6b8'), dk = C('#357488'), up = st === 'full' ? [0, 3, 5, 2][k] : 0;
    if (G) { f.rod([-9, -7, 0, 7], [8, -7, 0, 7.6], tin).ball([9, -7, 5, 5.6], C('#241c40')); f.rod([14, -2, 6, 1.7], [20, -2, 6, 1.7], '#ffd23f').rod([-14, -1, 4, 5], [-19, -1.6, 4, 1], dk); pic(f, 20, -7, ['W.W', '.W.', 'W.W']); return; }
    if (T) thief(f, 0, -23, q, -1, .95); else f.ball([-4, -18, 0, 4], '#ffd23f').ball([4, -18, 0, 4], '#e8433f').rod([1, -17, 1, 2.2], [1, -22, 1, 2.6], '#8fd14f');
    f.rod([0, -5.6, 2, 7.6], [0, -13, 2, 8.4], tin, { flat: .5 }).rod([-8, -15.4, 6, 1.4], [8, -15.4, 6, 1.4], dk); for (const x of [-4, 0, 4]) f.line([x, -12, 9], [x, -4, 9], dk, { tol: 99 });
    if (T) f.rod([13, -2, 2, 1.4], [20, -9, 2, 6], dk, { flat: .3 }); else f.rod([-8.4, -21 - up * .5, 5, 1.9], [8.4, -21 - up * 1.4, 5, 1.9], tin).ball([0, -23.4 - up, 5, 1.7], dk);
    if (st === 'full') { pic(f, 15, -5, ['WW...W', 'KWWWW.', 'WW...W']); fly(f, 12 + cos(q * TAU) * 3, -26 + sin(q * TAU) * 3, k); } } },
  tidepool: { n: 4, t: 1.6, f(f, q, k, L, b, st) { pool(f, L, L.water, L.rock, k, st, q); const G = st === 'gone';
    if (!G) { pic(f, -8, -4, ['..S..', 'SSSSS', '.SSS.', '.S.S.'], { S: C('#ff8a3c') }); if (st === 'full') { const x = [6, 8, 6, 4][k]; pic(f, x, -6, k % 2 ? ['R...R', '.RRR.', 'RKRKR', '.R.R.'] : ['.R.R.', '.RRR.', 'RKRKR', 'R...R'], { R: C('#ff5a5a') }); } } else pic(f, 4, -3, ['S.S', '.S.'], { S: C('#ff8a3c') }); } },
  meltpool: { n: 4, t: 1.4, f(f, q, k, L, b, st) { pool(f, L, '#6adcf8', '#eef6ff', k, st, q); const G = st === 'gone', c = '#c4ecff';
    if (!G) { f.rod([-14, -5, -6, 5], [-10, -17, -6, 3.6], '#eef6ff', { g: 3 }).rod([-10, -17, -6, 3.6], [-1, -19, -5, 3], '#eef6ff', { g: 3 }).rod([-2, -17, -4, 1.7], [-2, -13, -4, .7], c); if (st === 'full') { if (k < 2) droplet(f, -2, -9 + k * 4, C('#8fe4ff')); else if (k === 2) pic(f, -2, -4, ['W.W']); } }
    f.rod([15, -3, 7, .9], [16, -7, 7, .9], '#4fae7c'); pic(f, 16, -9, ['.P.', 'PYP', '.P.'], { P: C('#b49aff'), Y: EYE }); } },
  den: { n: 4, t: 1.2, f(f, q, k, L, b, st) { const G = st === 'gone', T = st === 'taken', w = C(L.water), so = C(L.soil); f.rod([-14, -5, -4, 7], [-4, -12, -6, 9], so, { g: 2 }).rod([-4, -12, -6, 9], [8, -11, -6, 8.6], so, { g: 2 }).rod([8, -9, -5, 8], [16, -4, -4, 6], so, { g: 2 });
    for (const [x, y] of [[-11, -17], [2, -21], [11, -17]]) f.rod([x, y, -3, 1.6], [x + 2, y - 4, -3, .9], L.leaf).rod([x, y, -3, 1.6], [x - 2.4, y - 3, -3, .9], L.leaf);
    f.rod([0, -5, 7, 5], [0, -9, 7, 6], '#1c1234', { flat: .05 }); if (T) pic(f, 0, -9, ['EE.EE', 'EK.KE'], { E: EYE }, { glow: 1 });
    if (!G) { oval(f, 1, -.6, 17, 3.2, 9, w); f.rod([-3.4, -4, 9, 1.8], [-4, -1, 10, 2], w, { flat: .1 }).rod([3.4, -4, 9, 1.8], [4, -1, 10, 2], w, { flat: .1 }).rod([0, -4, 9, 2], [0, 0, 10, 2], w, { flat: .1 }); const u = k % 2; pic(f, -9 + u * 1.6, -.6, ['WWW']); pic(f, 8 - u * 1.6, .8, ['WWW']); const y = [-2, -3, -2, -1][k]; f.ball([12, y - 1, 12, 2.4], '#d98a3c').rod([10.4, y - 2.8, 12, 1.2], [13.6, y - 2.8, 12, 1.2], WOOD2); } else { oval(f, 1, .4, 9, 1.6, 9, mixc(w, so, .4)); } } },
  scent: { n: 4, t: 1.4, f(f, q, k, L, b, st) { const G = st === 'gone', T = st === 'taken', c = G ? C('#a49ab4') : T ? C('#b07ae8') : C('#9af06a'), far = T ? C('#ff7a6a') : c;
    for (let i = 0; i < 3; i++) { const x = -15 + i * 14, h = G ? 9 : 17 + i * 3, pts = []; for (let j = 0; j <= 5; j++) { const u = j / 5; pts.push([x + u * 5 + sin(u * 6 - q * TAU + i * 1.4) * (1 + u * 3.4), -3 - u * h, 0, (1.9 - abs(u - .4) * 1.5)]); } f.path(pts, i === 2 && T ? far : c, { glow: G ? 0 : .7 }); }
    const D = [70, 46, 60]; for (let i = 0; i < 4; i++) pic(f, -20 + i * 13, i % 2 ? 2 : -2, T && i > 1 ? ['D.D.D', '.....', '.DDD.', '.DDD.'] : ['D.D', '...', 'DDD', '.D.'], { D }); } },
  courtship: { n: 4, t: 1.8, f(f, q, k, L, b, st) { const P = C(L.petal), P2 = mixc(P, [255, 255, 255], .55), G = st === 'gone', T = st === 'taken';
    if (G) for (let i = 0; i < 6; i++) pic(f, -15 + i * 6, -3 - i * 7 % 5 * 1.6, i % 2 ? ['PQ'] : ['QP', 'P.'], { P, Q: P2 }); else pic(f, 0, -7, ['..PPP....PPP..', '.PQPPP..PPQPP.', 'PPPPQPPPPPPPPP', 'PQPPPPPQPPPQPP', '.PPPQPPPPPPPP.', '..PPPPQPPQPP..', '...PPPPPPPP...', '.....PQPP.....', '......PP......'], { P, Q: P2 });
    if (T) { thief(f, -8, -14, q, 1, .72); thief(f, 8, -14, (q + .5) % 1, -1, .72); pic(f, 0, -31 - k, ['H.H', 'HHH', '.H.'], { H: C('#ff5f86') }, { glow: 1 }); }
    else if (!G) { for (let i = 0; i < 4; i++) { const u = (q + i / 4) % 1; pic(f, -15 + i * 10 + sin(u * TAU) * 3, -32 + u * 24, u > .5 ? ['PQ'] : ['P', 'Q'], { P, Q: P2 }); } pic(f, 0, -20 - (k % 2) * 1.6, k % 2 ? ['HH.HH', 'HHHHH', '.HHH.', '..H..'] : ['H.H', 'HHH', '.H.'], { H: C('#ff5f86') }, { glow: 1 }); } } },
  stampede: { n: 4, t: .5, f(f, q, k, L, b, st) { const D = C(L.dust), D2 = mixc(D, [120, 80, 90], .28), G = st === 'gone', T = st === 'taken', s = G ? .5 : T ? .75 : 1;
    if (!G) for (const [x, y, j] of [[17, -15, 0], [5, -21, 2]]) { const Y = y + [0, -2, -3, -1][(k + j) % 4]; f.rod([x - 8, Y + 2, -3, 6], [x + 1, Y, -2, 5.4], C('#6a4a5e')).rod([x + 1, Y - 4, 1, 1.4], [x + 6, Y - 9, 1, .8], BONE).rod([x - 3, Y - 4, 0, 1.4], [x - 5, Y - 10, 0, .8], BONE); pic(f, x + 2, Y, ['W.W', 'K.K']); }
    [[-19, -7, 6.6], [-9, -13, 8], [-10, -5, 6], [2, -7, 7], [12, -5.4, 5.6], [20, -3.6, 4], [-22, -15, 4.4]].forEach(([x, y, r], i) => { const p = sin(q * TAU + i * 1.7); f.ball([x - 2 * p, y * s - (G ? 0 : p), i === 1 || i === 6 ? -1 : 6, (r + p * .9) * s], i % 3 === 1 ? D2 : D); });
    if (!G) for (let i = 0; i < 3; i++) { const u = (q + i / 3) % 1; pic(f, 6 + i * 8, -1 - sin(u * PI) * 7, ['D'], { D: D2 }); } } },
  find: { n: 4, t: 1.2, f(f, q, k, L, b, st) { const G = st === 'gone'; if (st === 'taken') thief(f, 10, -14, q); for (const [x, y, d] of [[-8, -11, -6], [-3, -15, -2], [3, -15, 2], [8, -11, 6]]) f.rod([x * .4, -1, 0, 2.2], [x + (k % 2 ? .6 : 0), G ? y * .5 : y, 0, 1.1], d % 4 ? L.leaf : mixc(C(L.leaf), WHITE, .3)); f.rod([-6, -1.4, 3, 1.8], [6, -1.4, 3, 1.8], L.soil); if (!G) { f.ball([0, -5, 5, 4], EYE); pic(f, -1, -6.4, ['W']); if (st === 'full') { twinkle(f, 8, -22, k); twinkle(f, -9, -18, k + 2); } } } },
};
function pool(f, L, water, rim, k, st, q) { const G = st === 'gone', w = C(water), dw = mixc(w, [30, 50, 130], .4); if (st === 'taken') thief(f, 12, -14, q);
  for (let i = 0; i < 11; i++) { const u = i / 11 * TAU, y = sin(u) * 5.4 - 3; f.ball([cos(u) * 19, y, sin(u) * 6, 3.1 + (i * 7 % 3) * .7], rim); }
  oval(f, 0, -3, G ? 9 : 16, G ? 2.4 : 5, 8, G ? dw : w); if (!G) { oval(f, 1, -1.4, 10, 2, 9, dw); const s = k % 2 ? 1.6 : 0; pic(f, -4 + s * 2, -6.4, ['WWW']); pic(f, 9 - s, .4, ['WW']); } }

/* four kinds of herd far off, in two flat tones with a light back: read by outline alone */
/* the herds are drawn by hand (runners, humpbacks, trunks, long necks): at this size a horn or a hump has to be the whole picture. Body, then the legs of a stride */
const RUN = [[[
  '..#......#..........', '...#......#.........', '....##.....#........', '.....##....##.......', '......##...##.......', '.......##.###.......', '........######......', '.........#######....', '.........########...', '.........######.....', '..############......', '.############.......', '#############.......', '#############.......', '.############.......', '.##.......###.......',
], [
  ['.##.......##........', '##.........##.......', '#...........##......', '.............#......'], ['.##.......##........', '.##.......##........', '..#........#........', '..#........#........'], ['..##.....##.........', '...##...##..........', '....#...#...........', '....#..#............'], ['.##.......##........', '.##.......##........', '.#.........#........', '#..........#........']]], [[
  '.........###........', '.......######.......', '......########......', '.....##########.....', '...############...#.', '.##############..##.', '#.################..', '#.#################.', '#.#################.', '..##########..#####.', '..#########....###..', '..###...###....##...',
], [
  ['..##....##..........', '..#......#..........'], ['..##.....##.........', '...##....##.........'], ['...##....##.........', '...#....##..........'], ['..##....##..........', '.##.....##..........']]], [['...............####.......', '.....###......#######.....', '...########..#########....', '..#############.#######...', '.#####################.#..', '########################..', '###############..#######..', '#.#####################...', '#.################.#####..', '..################..####..', '..###############....##...', '..###############....##...'], [['..####....#####......##...', '..####.....####......##.##', '..###.......###.......###.'], ['..####....#####.......##..', '...####...####........####', '...###....###.........##..'], ['...####...#####......##...', '...####....####......##...', '...###.....###.......####.'], ['..####....#####.....##....', '..####....####......##....', '.###......###........###..']]], [['...........####.', '..........##.###', '..........######', '..........###...', '..........##....', '.........##.....', '.........##.....', '........###.....', '#..########.....', '##########......', '.#########......', '.########.......', '..######........'],
  [['...#..#.........', '..#....#........', '..#.....#.......', '.#......##......'], ['...##...........', '...##...........', '...#.#..........', '...##.#.........'], ['...#.#..........', '..#...#.........', '...#..#.........', '...##.##........'], ['...##...........', '...#.#..........', '..#..#..........', '..##.##.........']]]];
function hand([body, legs], k, c) { const R = body.concat(legs[k]), w = R[0].length + 2, h = R.length + 2, d = new ImageData(w, h), a = new Uint32Array(d.data.buffer), p = v => (255 << 24 | v[2] << 16 | v[1] << 8 | v[0]) >>> 0, on = (x, y) => R[y - 1]?.[x - 1] === '#'; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = on(x, y) ? p(c) : on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) ? p(INK) : 0; return { w, h, A: d }; }
function herd(i, k, L, st) { const c = C(L.far), run = st === 'taken';
  const n = st === 'gone' ? 1 : i === 2 ? 4 : 3, one = q => hand(RUN[[0, 2, 3, 1][i]], (q * 4 | 0) % 4, c), S = Array.from({ length: n }, (_, j) => one((k / 4 + j * .29) % 1)), step = max(...S.map(s => s.w)) * [.86, .95, .86, .97][i] | 0, W = step * n + 24, H = max(...S.map(s => s.h)) + 6, base = H - 3, A = new Uint32Array(W * H), a = new Uint32Array(W * H), w = v => (255 << 24 | v[2] << 16 | v[1] << 8 | v[0]) >>> 0, tone = w(c), lite = w(mixc(c, [255, 240, 230], .45)), eye = w(run ? WHITE : mixc(c, INK, .55)), ink = w(INK);
  for (let j = n - 1; j >= 0; j--) { const s = S[j], src = new Uint32Array(s.A.data.buffer), X = j * step + 3, Y = base - s.h - (j % 2 ? 2 : 0), solid = (x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h && src[y * s.w + x] && src[y * s.w + x] !== ink;
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const v = src[y * s.w + x]; if (!v || Y + y < 0 || X + x >= W) continue; A[(Y + y) * W + X + x] = v === ink && !(solid(x - 1, y) && solid(x + 1, y)) ? ink : solid(x, y) && !solid(x, y - 1) && !src[(y - 2) * s.w + x] ? lite : tone; } }
  a.set(A); if (run) { const q = [0, 1, 2, 1][k]; for (const [x, y] of [[2, 4], [6, 6], [9, 3 + q]]) for (let v = 0; v < 2; v++) for (let u = 0; u < 3; u++) { const t = (base - y - q - v) * W + x + u; if (!a[t]) a[t] = w(C(L.dust)); } }
  const d = new ImageData(W, H), g = new ImageData(W, H); new Uint32Array(d.data.buffer).set(a); const m = new Uint32Array(g.data.buffer); for (let j = 0; j < a.length; j++) if (a[j]) m[j] = w([128, 84, 25]); const s = new ART.Sprite(W, H, W / 2, base, d, g, null); s.up = 2; return s; }

/* the shadow has a violet edge, so it shows at night */
function edge(s) { const a = new Uint32Array(s.A.data.buffer), b = a.slice(), w = s.w, me = v => (v & 0xf8f8f8) === 0x682838, I = 0xff220c12, out = (i, d) => b[i + d] === I && !b[i + 2 * d]; for (let i = 2 * w; i < a.length - 2 * w; i++) if (me(b[i]) && (out(i, -w) || out(i, 1) || out(i, -1))) a[i] = 0xffd86a8c; }
/* a smell has no black outline: so it never looks like a worm */
function bare(s) { const a = new Uint32Array(s.A.data.buffer), n = new Uint32Array(s.N.data.buffer), b = a.slice(), w = s.w, I = 0xff220c12; for (let i = w; i < a.length - w; i++) if (b[i] === I) a[i] = n[i] = 0; }

/* the rules may call a thing by another name */
const ALIAS = [[/carc|carri|kill|meat|corpse|fallen beast/, 'carcass'], [/wind|fruit|fall|ripe|glut|mast/, 'windfall'], [/nest|egg|clutch/, 'nest'], [/crate|market|stall/, 'crate'], [/bin|trash|rubbish|scrap/, 'bins'], [/tide|rockpool/, 'tidepool'], [/melt|thaw|spring|oasis|water/, 'meltpool'], [/den|burrow|flood/, 'den'], [/herd|migra/, 'herd'], [/scent|trail|track/, 'scent'], [/court|petal|mate|display/, 'courtship'], [/stamp|dust/, 'stampede']];
const known = new Map(), key = id => { id = String(id).toLowerCase(); if (DO[id] || /^herd[0-3]$/.test(id)) return id; let k = known.get(id); if (!k) known.set(id, k = ALIAS.find(a => a[0].test(id))?.[1] || 'find'); return k; }, KEPT = new Map(), HOME = { forest: 0, desert: 3, beach: 2, mountain: 1, city: 0 };
function prop(id, frame = 0, biome = 'forest', state = 'full') {
  let d = key(id); if (!LAND[biome]) biome = 'forest'; if (d === 'herd') d += HOME[biome]; if (!/^(taken|gone)$/.test(state)) state = 'full'; const o = DO[d], n = o ? o.n : 4, k = ((floor(frame) || 0) % n + n) % n, at = `${d}.${k}.${biome}.${state}`; let s = KEPT.get(at); if (s) return s;
  if (!o) s = herd(+d[4], k, LAND[biome], state); else { const f = new ART.Forge(); o.f(f, k / n, k, LAND[biome], biome, state); s = ART.cel(f, { scale: 1.24, depth: .1, colors: 12 }); }
  if (o && state === 'taken') edge(s); if (d === 'scent') bare(s); s.ground = 0; KEPT.set(at, s); return s;
}
ART.prop = Object.assign(prop, { ids: [...Object.keys(DO), 'herd0', 'herd1', 'herd2', 'herd3'], n: id => DO[key(id)]?.n || 4, t: id => DO[key(id)]?.t || .9, far: id => /^herd/.test(key(id)), key });
}
