/* Darwin's Room: the flag and the morning behind it. It is a speck on the ridge three turns before the end, larger at each turn, and close by on the last.
     FLAG.night(scene)            what is left of the herd stands together under it; round about, eyes. Returns the seconds until the results
     FLAG.back(scene, A, N, list, lights, cam)   the flag and the light, behind the animals
     FLAG.front(scene, G)         the eyes, in front of the dark */
(() => {
const { round, sin, cos, min, max, PI, floor } = Math, cl = (v, a = 0, b = 1) => min(b, max(a, v)), hash = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const DAWN = 1.2, END = 4.2; /* seconds */
/* a pole and a cloth, z pixels to each: k 0 hangs, 1 flies */
const cloth = (z, k, f) => { const W = 21, H = 32, a = ART.canvas(W * z, H * z), n = ART.canvas(W * z, H * z), s = ART.canvas(W * z, H * z), g = a.getContext('2d'), m = n.getContext('2d'), h = s.getContext('2d'), P = [];
  const px = (x, y, c) => P.push([x, y, c]); for (let y = 1; y < H; y++) { px(1, y, '#8a5a34'); px(2, y, y % 7 ? '#5c3826' : '#d8a860'); } px(1, 0, '#ffe890'); px(2, 0, '#ffc93c'); px(1, 1, '#ffc93c'); px(2, 1, '#c8861e');
  if (k) for (let i = 0; i < 16; i++) { const d = round(sin(i * .62 - f * PI / 3) * 1.5 * min(1, i / 5)), lit = cos(i * .62 - f * PI / 3) > .2, far = i > 13 ? i - 13 : 0; for (let j = 0; j < 11; j++) { if (far && Math.abs(j - 5) < far) continue; const star = Math.abs(i - 6) + Math.abs(j - 5) < 3 || i === 6 && Math.abs(j - 5) < 4 || j === 5 && Math.abs(i - 6) < 4; px(3 + i, 2 + j + d, star ? lit ? '#fff4b0' : '#ffd25e' : j === 10 || j === 0 ? '#a82848' : lit ? '#ff6a5c' : '#e0404e'); } }
  else for (let j = 0; j < 14; j++) for (let i = 0; i < 4 + (j > 2) + (j > 7 && j < 12); i++) px(3 + i, 2 + j, i === 1 || i === 4 ? '#a82848' : j === 13 ? '#a82848' : '#e0404e');
  const on = new Set(P.map(q => q[0] + '.' + q[1])), box = (g, x, y, c) => { g.fillStyle = c; g.fillRect(x * z, y * z, z, z); };
  for (const [x, y] of P) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on.has(`${x + i}.${y + j}`)) box(g, x + i, y + j, '#1a1030'); for (const [x, y, c] of P) box(g, x, y, c); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g.getImageData(x * z, y * z, 1, 1).data[3]) { box(m, x, y, 'rgb(128,84,26)'); box(h, x, y, '#0c0626'); }
  return { w: W * z, h: H * z, u: 2, ox: 2 * z, oy: H * z, foot: 0, a, n, s }; };
/* wedges of light, sown thinner the further they reach */
const fan = (W, H) => { const c = ART.canvas(W, H), g = c.getContext('2d'), X = W / 2, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const dx = x - X, dy = H - y, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) / PI * 11; if (floor(a) & 1 || a > 11) continue; const v = .52 - r / max(W * .72, H * 1.3) * .5; if (v > (B[(x >> 1 & 3) + (y >> 1 & 3) * 4] + .5) / 16) { g.fillStyle = r < H * .45 ? '#fff2b8' : '#ffd884'; g.fillRect(x, y, 2, 2); } } return c; };
/* where they stand round the flag: across, down, and how old */
const SEAT = { 1: [[.5, .5]], 2: [[.34, .5], [.66, .56]], 3: [[.42, .42], [.22, .6], [.78, .6]], 4: [[.5, .3], [.17, .52], [.83, .52], [.5, .95, 1]], 5: [[.5, .28], [.17, .5], [.83, .5], [.35, .92, 1], [.66, .96, 1]] };
function night(s) {
  const S = s.S, act = (k, T) => ({ k, t: 0, T }), n = cl(SIM.heads(S), 1, s.W < s.H * 1.3 && s.herd().some(a => (a.hw || 0) > s.W * .125) ? 4 : 5) /* the largest need the room: on a narrow stage three and a young one */, seats = SEAT[n], h = s.herd().slice(0, n), pad = a => cl(((a.hw || 26) + (s.calm ? 4 : 15)) / s.W, .1, .3) /* the view sways by nine */, off = s.herd().slice(n).forEach(a => { a.leave = 1; a.one = a.show = null; s.go(a, a.x < .5 ? -.3 : 1.3, a.d, .6, 'idle', () => { a.gone = 1; }); }), still = a => Object.assign(a, { one: null, show: null, busy: 0, nap: 0, target: 0, marked: 0, stalk: 0, carry: 0, tree: 0, liftTo: 0, hid: 0, wait: 60 });
  s.perilTo = 0; s.finTo = 0; s.wx = null; s.darkTo = .7; s.todTo = S.turn - .8; s.marks = []; const D = s.dawn9 = { t: 0 };
  /* the others leave the light to them */
  for (const a of s.agents) if (!h.includes(a) && !a.gone && !a.dead) { still(a); a.perch = 0; a.gone = 1; Object.assign(a, { st: 'go', cb: null, then: null, tx: a.x < .5 ? -.35 : 1.35, td: a.d, spd: .5 }); }
  for (const p of s.plants) if (p.d > .3) p.die = 1;
  const walk = (a, x, d, v, f) => { s.go(a, x, d, v, 'idle', f); a.tx = x; a.td = d; }, glad = (a, x) => { a.dir = x > .55 ? 3 : 1; a.wait = 60; a.hop = 1; s.mark(a, 'heart', 1.6); };
  h.forEach((a, i) => { still(a); walk(a, .5 + (i - (h.length - 1) / 2) * .26, .46 + (i & 1) * .1, .5, () => { a.dir = i ? 3 : 1; a.wait = 60; }); });
  s.after(DAWN, () => { s.darkTo = 0; s.dark = .3; s.finTo = 1; s.todTo = S.turn + .42; D.up = 1; D.home = 1; if (s.tod < S.turn - .35) s.tod = S.turn - .35; s.blaze(.2);
    /* whoever is there takes the nearest place; the rest come in from both sides, the young last */
    const free = seats.map((q, i) => ({ q, i })), take = (a, o, v) => { let [x, d] = o.q; x = cl(x, pad(a), 1 - pad(a)); walk(a, x, d, v, () => glad(a, x)); }; for (const a of h) { const l = free.filter(o => !o.q[2] === !(a.grow < .95)), o = (l.length ? l : free).sort((p, q) => Math.abs(p.q[0] - a.x) - Math.abs(q.q[0] - a.x))[0]; free.splice(free.indexOf(o), 1); take(a, o, .6); }
    free.sort((p, q) => p.i - q.i).forEach((o, i) => s.after(i * .13, () => { const l = o.q[0] < .5 || o.q[0] === .5 && i & 1, a = s.spawn(S.sp[0], l ? -.16 : 1.16, o.q[1], { grow: o.q[2] ? .4 : 1, wait: 60 }); a.hw ||= h[0]?.hw; take(a, o, .8); })); });
  s.after(END - .75, () => { for (const a of s.herd()) { a.hop = 0; a.one = act('triumph', 9); } s.party(); });
  return END;
}
const HAND = [[.12, .3], [.87, .4], [.17, .86], [.82, .9], [.27, .08], [.74, .1]];
function front(s, G) { const D = s.dawn9; if (!D || D.up || s.hero) return; HAND.forEach(([x, d], i) => { const t = D.t - .28 - i * .11; if (t < 0 || D.t > DAWN - .16 + (i & 1) * .08) return; const X = round(x * s.W / 2) * 2, Y = s.yOf(d) - 14 - (i % 3) * 5, shut = t < .07 || hash(i, floor(D.t * 5)) < .1; const c = i % 3 ? '#ffb03c' : '#ff6a4a', p = x < .5 ? 4 : 0; for (const k of [-10, 4]) { G.fillStyle = c; if (shut) { G.fillRect(X + k, Y + 2, 6, 2); continue; } G.fillRect(X + k, Y, 6, 6); G.fillStyle = '#1a0a18'; G.fillRect(X + k + p / 2, Y, 2, 6); } }); }
function back(s, A, N, list, lights, cam) {
  const S = s.S, D = s.dawn9; if (!S || S.tut && !D || S.deep || S.grand || s.hero || S.show0 || S.none) return; const left = D ? 0 : S.max - S.turn; if (left > 3 || S.over === 'extinct' || !(S.max > 0)) return;
  const near = left < 2, z = left > 2 ? 1 : 2, up = D?.up, X = round(s.W / 2 - (near ? 0 : cam)), y = s.yOf(near ? .2 : -.04);
  if (up && !D.calm) { const u = s.calm ? 1 : cl((D.t - DAWN) / .7), e = 1 - (1 - u) ** 3, hz = s.hz, c = D.fan?.width === s.W ? D.fan : D.fan = fan(s.W, hz + 6), r = e * Math.hypot(s.W / 2, hz) + 2; for (const g of [A, N]) { g.save(); g.beginPath(); for (let q = 0; q <= hz + 6; q += 4) { const w = Math.sqrt(max(0, r * r - q * q)); if (w) g.rect(round(s.W / 2 - w), hz + 6 - q - 4, round(w * 2), 4); } g.clip(); if (g === A) g.drawImage(c, 0, 0); else { const k = D.flat ||= ART.canvas(c.width, c.height), h = k.getContext('2d'); h.drawImage(c, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = 'rgb(128,90,60)'; h.fillRect(0, 0, k.width, k.height); g.drawImage(k, 0, 0); } g.restore(); } lights.push([s.W / 2, s.yOf(.1) - 18, 150, '#ffd070', .9 * e]); }
  if (!up) lights.push([X + 8, y - (near ? 46 : 24 * z), near ? 74 : 26 + 14 * (3 - left), '#ffcf78', near ? 1.1 : .5 + .2 * (3 - left)]); /* a light on it, brighter the nearer it is */
  const f = s.calm ? 1 : floor(s.t * (up ? 9 : 5)) % 6; list.push({ y, x: X, s: s.spr(`flag${z}.${up || !near ? 1 : 0}.${f}`, () => cloth(z, up || !near ? 1 : 0, f)), noShadow: !near, keep: 1 });
}
/* on the results the sun is still where it stood */
const sun = (s, W, hz) => { const D = s.dawn9; return D?.up && !s.hero ? [W / 2, hz * (1.02 - .5 * (s.calm ? 1 : cl((D.t - DAWN) / 1.4)) ** .8)] : 0; };
globalThis.FLAG = { night, back, front, sun, tick: (s, dt) => { if (s.dawn9) s.dawn9.t += dt; } };
})();
