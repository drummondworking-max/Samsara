/* Darwin's Room: the far side of the island, behind the last door. A moon that never sets, and a little of all five lands under it.
   scene.js asks for five things: LAST.scenes (still layers), LAST.moon (behind them), LAST.live (what moves), LAST.seeds (the air), LAST.home (the ending) */
(() => {
const { hex, mixc, canvas, clamp, mix, hash, fbm, vnoise, rng } = ART, { sin, abs, round, floor, sqrt, min, max } = Math, TAU = Math.PI * 2, INK = '#1a1230';
/* the hour only warms and cools the sky: top, middle, horizon, light, shade */
const SKY = [['#2a2462', '#86589a', '#f2a8a0', '#b4a4ac', '#968aa4'], ['#363484', '#7464b4', '#dab0cc', '#b4b4c8', '#9490c0'], ['#2a1c58', '#8a3f82', '#f08c80', '#b09a9c', '#94809c'], ['#141442', '#3c2e74', '#9c6496', '#9498bc', '#7676b0']];
/* the plants of the forest, seen by this moon: cooler, and never pink */
const dye = c => c && c.map(q => { if (!q) return q; const [r, g, b] = hex(q), l = r * .3 + g * .59 + b * .11, hot = r > g * 1.35 && r > b; return ART.toHex(mixc(hot ? [r * .5 + 40, l * .62 + 28, r * .52 + 70] : [r, g, b], [l * .62, l * .92, l * 1.16 + 18], hot ? .12 : .4).map(v => clamp(v, 0, 255))); });
const plant = (k, c, s, v, d) => ART.plant(k, c, {}, v, s, d);
/* flat shapes: colour above, one even normal below */
const pen = (A, N, z) => { N.fillStyle = `rgb(128,96,${z * 255 | 0})`; return (x, y, w, h, c) => { x = round(x); y = round(y); w = max(1, round(w)); h = max(1, round(h)); A.fillStyle = c; A.fillRect(x, y, w, h); N.fillRect(x, y, w, h); }; };
const shore = (S, x) => S.sea[1] + sin(x * .05 + 1) * 3 + (vnoise(x * .12, 5) - .5) * 4;

/* ---------- still ---------- */
const mask = l => { const c = canvas(l.a.width, l.a.height), g = c.getContext('2d'); g.drawImage(l.a, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); l.m = c; return l; };
function city(b, V, mx, hz) { /* grown over long ago: two lamps still on */
  const tower = (x, w, y, c, d, s) => { x = mx + x * V; w *= V; y *= V; b(x - 1, y - 1, w + 2, hz - y + 3, INK); b(x, y, w, hz - y + 2, c); b(x + w * .62, y, w * .38 + 1, hz - y + 2, d); for (let i = 0; i * 8 * V < hz - y - 9 * V; i++) for (let j = 0; j < (w > 17 * V ? 3 : 2); j++) b(x + (3 + j * 5) * V, y + (8 + i * 8) * V, 3 * V, 4 * V, (i * 3 + j * 5 + s) % 13 === 0 ? '#aef0ff' : '#2a2658'); };
  for (let i = 0; i < 6 && mx - (104 + i * 34) * V > -30 * V; i++) tower(-128 - i * 36, 22, 40 + hash(i, 4) * 26, '#4c4a82', '#3a386a', 3 + i);
  tower(-70, 15, 56, '#4c4a82', '#3a386a', 4); tower(-98, 21, 26, '#5a5892', '#43417a', 5); tower(-79, 12, 44, '#524f8a', '#3e3c72', 7);
  for (let i = 0; i < 4; i++) { const h = [5, 2, 6, 3][i] * V; b(mx + (-98 + i * 5.4) * V, 26 * V - h, 3.4 * V, h + 1, '#5a5892'); } b(mx - 88 * V, 9 * V, 1, 14 * V, INK); b(mx - 90 * V, 13 * V, 5 * V, 1, INK);
  for (const [x, y, l] of [[-97, 27, 40], [-87, 27, 24], [-80, 44, 30], [-59, 57, 20]]) for (let i = 0; i < l * V; i++) b(mx + x * V + sin(i * .4 / V) * 1.2, y * V + i, i % 6 < 2 ? 3 : 1, 1, i % 6 < 2 ? '#4fae90' : '#2f7a70'); }
function peak(b, V, mx, hz, w) { const top = x => { const q = (x - mx) / V; return (min(30 + abs(q - 62) * 1.15, 52 + abs(q - 128) * .9, 40 + abs(q - 190) * 1.1, 56 + abs(q - 256) * .8) + (vnoise(x * .35 / V, 3) - .5) * 7) * V; }, last = q => q < 100 ? 62 : q < 158 ? 128 : q < 224 ? 190 : 256;
  for (let x = floor(mx + 6 * V); x < w; x++) { const y = round(top(x)), q = (x - mx) / V, far = abs(q - last(q)); if (y >= hz) continue; const e = max(3, 13 - far * .18 + (floor(q) % 9 < 4 ? 7 : 0) + vnoise(q * .6, 4) * 6) * V, lit = q < last(q); b(x, y, 1, hz - y + 1, lit ? '#6468a8' : '#46457f'); b(x, y, 1, min(e, hz - y), lit ? '#eef0fa' : '#a8b0dc'); b(x, y - 1, 1, 1, INK); } }
function arch(b, V, mx, hz) { for (let x = floor(mx - 64 * V); x < mx - 14 * V; x++) { const q = (x - mx) / V + 98, t = round((64 + max(0, abs(q - 58) - 16) * 3.2 + (vnoise(q * .4, 9) - .5) * 4) * V), u = (q - 59) / 12, hole = abs(u) < 1 ? hz - sqrt(1 - u * u) * 24 * V : 1e9; for (let y = t; y < min(hz + 1, hole); y++) { const band = floor((y / V + vnoise(q * .1, 3) * 4) / 6) % 2, d = q > 66; b(x, y, 1, 1, y === t || y + 1 >= hole ? INK : band ? d ? '#8a3c60' : '#bc5878' : d ? '#9c4866' : '#d8787e'); } } }
function door(b, V, dx, Y) { const z = V, o = (x, y, w, h, c) => b(dx + x * z, Y + y * z, w * z, h * z, c);
  o(-19, 1, 38, 6, INK); o(-18, 0, 36, 5, '#5a5480'); o(-18, 0, 36, 2, '#8f8ab8'); o(-11, -35, 21, 36, INK); o(-9, -37, 17, 4, INK); o(-10, -34, 4, 34, '#6a6498'); o(5, -34, 4, 34, '#47427a'); o(-8, -36, 15, 4, '#8a85b8'); o(-6, -32, 11, 32, '#dff4ff'); o(9, -32, 7, 32, INK); o(10, -31, 5, 30, '#6a4a78'); o(10, -31, 1, 30, '#8a6a98'); o(13, -16, 1, 2, '#cfd4f0'); }
function* ground(S, A, N, w) { /* few tones, large and calm, so that whoever stands on it is what you see */
  const { H, hz } = S, iA = A.createImageData(w, H), iN = N.createImageData(w, H), g = H - hz, T = { sand: ['#c8989a', '#b4868e'], grass: ['#5a938f', '#4b8286'], snow: ['#cdd4f0', '#b9c1e6'], stone: ['#8480ac', '#75719e'], path: ['#a4809a', '#967290'] }, C = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v.map(hex)])), seam = hex('#5c5788'), lip = hex('#e6ecff'), tuft = hex('#69a596');
  for (let y = hz & ~1; y < H; y += 2) { if (y % 24 < 2) yield; const d = (y - hz) / g, sc = .5 + d * .8, v = 57 / (d + .16); for (let x = 0; x < w; x += 2) { const s = shore(S, x), e = y - s; if (e < 0) continue; const X = (x - w / 2), u = X / sc + 300, big = fbm(u * .022, v * .05), q = (fbm(u * .03 + 40, v * .06) - .5) * 60 * S.v, l = X / S.v;
      const path = abs(X - sin(d * 5.2 + .4) * 16 * S.v * d - (S.W * -.01)) < (6 + d * 23) * S.v + q * .16, k = e < (9 + d * 6) * S.v * .8 + q * .1 && !path ? 'sand' : path ? 'path' : l + q * .5 > 78 && d < .56 + q * .004 ? 'snow' : l + q * .5 < -74 && d < .74 ? 'stone' : 'grass';
      let c = C[k][big > .5 ? 0 : 1], ny = 96; if (k === 'stone') { const r = floor(v * .42); if (v * .42 % 1 < .1 || (u * .055 + (r & 1) * .5) % 1 < .045) c = seam; } if (k === 'grass' && vnoise(u * .28, v * .7) > .86) c = tuft; if (e < 2) c = lip;
      for (let j = 0; j < 4; j++) { const i = ((y + (j >> 1)) * w + x + (j & 1)) * 4; if (x + (j & 1) < w && y + (j >> 1) < H) { iA.data.set([c[0], c[1], c[2], 255], i); iN.data.set([128, ny, clamp(.42 - d * .7, .18, .42) * 255, 255], i); } } } }
  A.putImageData(iA, 0, 0); N.putImageData(iN, 0, 0); }
function* scenes(S) {
  const { W, H, hz } = S, V = hz / 100, g = H - hz, L = S.layers = [], v = S.v; S.sea = [hz, hz + round(g * .125)]; S.waterLine = false; S.city = null;
  L.push([.05, mask(yield* S.layer((A, N, w) => { const b = pen(A, N, .5), m = w / 2 + 2; peak(b, V, m, hz, w); city(b, V, m, hz); }))]); yield;
  L.push([.14, mask(yield* S.layer((A, N, w) => arch(pen(A, N, .42), V, w / 2 + 2, hz)))]); yield;
  L.push([.3, mask(yield* S.layer((A, N, w) => { const b = pen(A, N, .4), y1 = S.sea[1] + 6; for (let y = hz - 1; y < y1; y++) { const u = (y - hz) / (y1 - hz); b(0, y, w, 1, u < .14 ? '#b87098' : u < .4 ? '#64509a' : '#46408a'); if (y % 3 === 0) for (let i = 0; i < w / 46; i++) b(hash(i, y) * w, y, 5 + hash(y, i) * 9, 1, u < .4 ? '#7a64ac' : '#5a52a0'); } door(b, V, w / 2, hz + 8 * V); }))]); yield;
  L.push([1, yield* S.layer(function* (A, N, w) { yield* ground(S, A, N, w); })]); yield;
  /* near things share the animals' big pixels. The tree on the right is the one that can be climbed */
  const near = (k, c, s, q, d) => { const p = plant(k, c, s * v / 2, q, d); p.up = 2; return p; }, F = S.frames = [];
  F.push({ x: 1.02, y: hz + g * .34, s: near('tree', ['#4c4060', '#46749c', '#86b4dc'], 1.5, 9, .14) }); yield;
  F.push({ x: .1, y: hz + g * .165, s: near('palm', ['#84667a', '#3f9486', '#a87850'], 1.02, 4, .16) }, { x: -.01, y: hz + g * .56, s: near('saguaro', ['#5a4a60', '#4a9490', '#e08ad0'], .95, 4, .14) }); yield;
  F.push({ x: .83, y: hz + g * .15, s: near('pine', ['#54445c', '#3a668c', '#eef4ff'], .78, 6, .16) }, { x: .72, y: hz + g * .135, s: near('pine', ['#54445c', '#346084', '#eef4ff'], .58, 4, .18) }); yield;
  S.fore = [{ x: .99, y: H + 11, a: .5, s: plant('fern', ['#2f6a7c', '#5a9aa8', 0], 1.6 * v, 3, .5) }, { x: .02, y: H + 13, a: .45, s: plant('agave', ['#3f7a90', '#7ab4c4', '#a8b8e8'], 1.3 * v, 5, .5) }]; yield;
  S.decor = []; const r = rng(11), at = [[.3, .2], [.7, .2], [.18, .52], [.78, .44], [.32, .9], [.88, .84], [.68, .98]];
  at.forEach(([x, d], i) => { const f = i % 4 === 1 ? 'rock' : 'tuft', z = +(.66 + d * .32).toFixed(1); S.decor.push({ x: x + (r() - .5) * .04, d: max(.12, d), f: r() > .5, s: S.spr(`far${f}${i % 3}.${z}`, () => f === 'rock' ? plant('rock', ['#6c6c98', '#b4b8dc', '#6a9a98'], z, i % 3 + 1, .13) : plant('tuft', ['#3a7480', '#8accb4', i % 2 ? 0 : '#d0e4f4'], z, i % 3 + 1, .13)) }); });
}

/* ---------- the moon ---------- */
const spot = S => [round(S.W / 2 + 2 - (S.calm ? 0 : sin(S.t * .11) * 9) * .03), round(S.hz * .68)], bakes = new Map();
function bake(r) { let q = bakes.get(r); if (q) return q; if (bakes.size > 6) bakes.clear(); const R = r + 14, n = R * 2 + 1, mk = f => { const c = canvas(n, n), g = c.getContext('2d'); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const k = f(x, y, sqrt(x * x + y * y)); if (k) { g.fillStyle = k; g.fillRect(x + R, y + R, 1, 1); } } return c; }, k = r / 40;
  const ring = c => mk((x, y, d) => d >= r && (d < r + 4 ? x + y & 1 : d < r + 9 ? x + y & 1 && !(y & 1) : d < r + 13 && !(x & 3) && !(y + (x >> 2) * 2 & 3)) ? c : 0), holes = [[-15, -13, 9], [13, -20, 6], [17, 4, 10], [-9, 14, 7], [-25, 6, 4], [3, -4, 4]];
  q = { R, disc: mk((x, y, d) => { if (d >= r) return 0; for (const [a, e, h] of holes) if ((x - a * k) ** 2 + (y - e * k) ** 2 < (h * k) ** 2) return (x - a * k - 1.5) ** 2 + (y - e * k - 1.5) ** 2 < ((h - 1) * k) ** 2 ? '#a4a8d0' : '#7a82b8'; return (x + 7 * k) ** 2 + (y + 6 * k) ** 2 > r * r * .93 ? '#989ec8' : '#c4c2d8'; }), rose: ring('#f0a0a8'), blue: ring('#8a9cf0'), red: ring('#ff3a4c'), rim: mk((x, y, d) => d >= r - 1 && d < r + 2 ? '#ff3a4c' : d < r - 1 && (x + 5 * k) ** 2 + (y + 5 * k) ** 2 > (r - 3) ** 2 ? '#d83a58' : d < r - 1 && (x + 9 * k) ** 2 + (y + 9 * k) ** 2 > (r - 2) ** 2 && x + y & 1 ? '#e87888' : 0) };
  bakes.set(r, q); return q; }
/* it is painted straight into the light, and the land puts it out where it stands in front. Its glow is warm at dawn and dusk; its rim is red from the turn a pack will strike until it has, and while your line is nearly gone */
const threat = S => { const h = S.S?.hunt, to = S.S?.over ? 0 : h && h.at <= S.S.turn || S.redTill > S.t ? 1 : S.peril || 0, dt = clamp(S.t - (S.illT ?? S.t), 0, .1); S.illT = S.t; S.ill = clamp((S.ill || 0) + (to - (S.ill || 0)) * min(1, dt * 3), 0, 1); };
function moon(S, G) { threat(S); const [x, y] = spot(S), r = round(S.hz * .4), B = bake(r), h = ((S.tod % 4) + 4) % 4, warm = max(0, 1 - min(abs(h - 2), h, 4 - h)), ill = S.ill, put = (c, a) => { if (a < .03) return; G.globalAlpha = a; G.drawImage(c, x - B.R, y - B.R); }; G.save(); G.beginPath(); G.rect(0, 0, S.W, S.hz); G.clip(); const b = S.calm ? .8 : .74 + .1 * sin(S.t * .5); put(B.rose, warm * b * (1 - ill)); put(B.blue, (1 - warm) * b * (1 - ill)); put(B.disc, 1); put(B.red, ill); put(B.rim, ill); G.restore(); }

/* ---------- what moves ---------- */
function live(S, A, N, G, cam, lights, list) {
  const { W, hz, H } = S, V = hz / 100, t = S.calm ? 2 : S.t, dx = round(W / 2 - cam * .3), Y = round(hz + 8 * V), ill = S.ill, open = S.gate || 0, [mx] = spot(S), y1 = S.sea[1];
  /* the moon on the water, slowly */
  for (let y = hz + 1; y < y1 - 2; y += 2) { const u = (y - hz) / (y1 - hz), T = floor(t * .9 + hash(y, 1) * 3); for (let i = 0; i < 9; i++) { const k = hash(i * 7 + y, T % 40 + i), w = round((5 + k * 13) * V * (.6 + u * .7)), x = round(mx + (hash(i + y * 3, 9) - .5) * (60 + u * 50) * V + sin(t * .35 + y + i * 2) * 3 - w / 2); if (k < .25 || y < Y + 7 * V && x + w > dx - 19 * V && x < dx + 19 * V) continue; G.fillStyle = ill > .5 ? i & 1 ? '#e0788c' : '#b8587c' : i % 3 ? '#9ca0d4' : '#dcdcf0'; G.fillRect(x, y, w, 1); } }
  /* the door's own light, never quite still */
  const f = S.calm ? .9 : .82 + .1 * sin(t * 2.3) + .08 * (vnoise(t * 3.1, 2) - .5), z = V, w0 = 6 * z; G.fillStyle = '#eafcff'; G.fillRect(round(dx - 6 * z), round(Y - 32 * z), round(11 * z), round(32 * z)); G.globalCompositeOperation = 'lighten';
  for (let i = 3 + round(open * 3); i > 0; i--) { G.globalAlpha = .16 * f * (1 + open); G.fillStyle = '#a8dcff'; const e = (2 + i * (3.4 + open * 2)) * z; for (let y = round(Y - 34 * z - e); y < Y; y += 1) { const x0 = round(dx - w0 - e), n = round(12 * z + e * 2); if (!(y & 1)) continue; if (y < Y - 37 * z) G.fillRect(x0, y, n, 1); else { G.fillRect(x0, y, max(0, round(dx - 11 * z) - x0), 1); const x1 = round(dx + 16 * z); G.fillRect(x1, y, max(0, x0 + n - x1), 1); } } } G.globalAlpha = 1;
  /* its path over the water, and when it opens for them, up the shore */
  const end = mix(y1 - 1, S.yOf(.62), open); for (let y = round(Y + 6 * z); y < end; y += 2) { const u = (y - Y) / (S.yOf(.62) - Y), n = round((5 + u * 30) * z * (.85 + .15 * sin(t * 1.7 + y * .5))); G.fillStyle = y < y1 ? '#d4f0ff' : y >> 1 & 1 ? '#5a88a8' : '#3c6888'; G.globalAlpha = (y < y1 ? .8 * f : open * .5 * (1 - u * .8)); G.fillRect(dx - n, y, n * 2, 1); } G.globalAlpha = 1; G.globalCompositeOperation = 'source-over';
  lights.push([dx, Y - 12 * z, (52 + open * 60) * z, '#cfeaff', .7 * f + open * .4]); if (open > .1) lights.push([dx, S.yOf(.12), 70 * z, '#dff2ff', open * .4]);
  if (S.sage9) { const q = S.sage9, F = ART.darwinFigure, k = q.k, s = F(k, S.calm ? 0 : floor((S.t - q.t) / F.t(k) * F.n(k))); list.push({ y: round(hz + 12 * V), x: round(dx - 21 * V), s: small(s.face(false)) }); }
}
/* Darwin by the door is far off: the same figure in single pixels */
const SMALL = new WeakMap(), small = q => { let s = SMALL.get(q.a); if (s) return s; const f = c => { if (!c) return c; const o = canvas(Math.ceil(q.w / 2), Math.ceil(q.h / 2)), g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, q.w / 2, q.h / 2); return o; }; SMALL.set(q.a, s = { ...q, a: f(q.a), n: f(q.n), g: f(q.g), s: f(q.s), ox: q.ox / 2, oy: q.oy / 2, w: Math.ceil(q.w / 2), h: Math.ceil(q.h / 2), u: 1, white: 0, sieve: 0 }); return s; };
/* pale seeds, a breath at a time */
function seeds(S, dt, add) { if (S.calm) return; if (Math.random() < dt * 1.5) add({ x: -4 + Math.random() * S.W, y: S.hz * .3 + Math.random() * (S.H - S.hz) * .7, vx: 5 + Math.random() * 6, vy: 1.5 + Math.random() * 3, c: '#f0f4ff', big: 1, sway: 1, life: 9 }); if (Math.random() < dt * .5) add({ x: Math.random() * S.W, y: S.hz + Math.random() * (S.H - S.hz), vx: 5, vy: -3, c: '#9adcff', glow: 1, sway: 1, life: 5 }); }

/* ---------- the ending ----------
   The bar has reached the flag and nobody runs. One after another they walk into the light of the door, are given their colours back, and stand with the last of their line. Whoever never crossed your path comes through the door itself */
const SEAT = [[.22, .2], [.78, .2], [.13, .6], [.87, .6], [.5, 1]], PACE = .9;
function home(S) {
  const st = S.S, act = (k, T) => ({ k, t: 0, T }), herd = S.herd(), rest = (st.heirs || []).filter(h => h.parts), was = st.sp.filter(s => s.look?.heir && s.pop > .5), seen = was.filter(s => S.agents.some(a => a.sp === s.id && !a.gone && !a.dead)), kin = [...seen, ...was.filter(s => !seen.includes(s))].slice(0, 5);
  let id = max(...st.sp.map(s => s.id)); const from = rest.slice(0, max(0, 5 - kin.length)).map(h => ({ id: ++id, name: h.name, kind: 'heir', pop: 1, base: 1, t: Object.fromEntries(Object.keys(DATA.TRAITS).map((k, i) => [k, max(0, h.t[i] || 0)])), look: { ...h.parts, c: h.c, pat: h.pat || 0, heir: h.at, was: h.big || '' }, muts: [], hist: [1] }));
  for (const s of from) s.t.size = clamp(s.t.size, 1, 6);
  S.S = { ...st, sp: [...st.sp, ...from] }; S.perilTo = 0; S.finTo = 0; S.wx = null; S.lot = S.devil = null; S.arena = null; S.marks = []; S.air = S.air.filter(p => p.big || p.glow); S.todTo = Math.ceil(S.tod / 4 + .01) * 4 + .1; for (const p of S.plants) if (p.d > .3) p.die = 1; /* room for everyone */ S.sage9 = { k: 'startle', t: S.t };
  const all = [...kin, ...from], lead = [], still = a => Object.assign(a, { st: 'idle', one: null, show: null, busy: 0, prey: 0, v: null, nap: 0, target: 0, marked: 0, stalk: 0, carry: 0, tree: 0, liftTo: 0, hid: 0, morph: null, wait: 60 });
  for (const a of S.agents) { if (a.gone || a.dead) continue; still(a); if (a.kind === 'you') continue; if (kin.some(s => s.id === a.sp) && !lead.some(b => b.sp === a.sp)) { lead.push(a); a.dir = a.x < .5 ? 1 : 3; } else { a.leave = 1; S.go(a, a.x < .5 ? .1 : .9, a.d, .4, 'idle', () => { a.gone = 1; }); } }
  const walk = (a, x, d, v, f) => { S.go(a, x, d, v, 'idle', f); a.tx = x; a.td = d; }; herd.forEach((a, i, l) => walk(a, .5 + (i - (l.length - 1) / 2) * (l.length > 2 ? .15 : .2), .52 + (i & 1) * .1, .34, () => { a.dir = i ? 3 : 1; a.wait = 60; }));
  const swell = () => { if (S.S !== st && S.gate < 1 && S.sage9) { S.gate = min(1, (S.gate || 0) + .08); S.after(.08, swell); } }; S.gate = 0; S.after(.5, swell); S.after(.6, () => S.onSound('relief'));
  all.forEach((s, i) => { const t0 = .9 + i * PACE, out = i >= kin.length, seat = SEAT[i]; let a = lead.find(b => b.sp === s.id);
    S.after(t0, () => { const come = () => { a.dir = 1; a.wait = 60; S.after(.12, () => { /* the light gives them back */
      const c = s.look.c, L = ART.wildLook({ ...s, look: { ...s.look, heir: 0 }, muts: [] }, st.coat, 0), K = S.seen(S.S, s); S.held.add(s.id); S.looks.set(s.id, { ...K, v0: K.v0, v: 'home', mood: K.mood, L }); a.home = 1; a.glow = .42; a.hop = 1; const [x, y] = S.pos(a); for (let j = 0; j < 26; j++) { const q = j / 26 * TAU, k = 34 + (j % 3) * 20; S.bit(x + Math.cos(q) * 9, y - 12 + sin(q) * 7, Math.cos(q) * k, sin(q) * k * .6 - (j % 3 ? 8 : 40), j % 4 ? c[j % 2] : '#ffffff', y + 14, .7, 1, j % 5 ? 2 : 4); }
      S.onHome?.(s.name); document.querySelectorAll('#floats .home').forEach(e => e.remove()); /* one name at a time */ S.said.delete(s.name); S.say(a, s.name.replace(/ II$/, ''), 'home'); S.onVoice(s.id, 'glad'); if (S.sage9) S.sage9 = { ...S.sage9, k: i % 2 ? 'cheer' : 'write', t: S.t };
      S.after(.42, () => walk(a, seat[0], seat[1], .62, () => { a.dir = seat[0] < .5 ? 1 : 3; a.wait = 60; S.mark(a, 'heart', 2); })); }); };
      if (!a || out) { a = S.spawn(s, .5, 0, { dir: 1, wait: 60, st: 'idle', grow: 1 }); a.glow = .5; come(); } else walk(a, .5, .08, .85, come); }); });
  const T = .9 + all.length * PACE + 1.5; S.after(T - 1.1, () => { S.finTo = 1; if (S.sage9) S.sage9 = { ...S.sage9, k: 'wave', t: S.t }; S.blaze(.16); S.onSound('relief'); for (const a of [...herd, ...S.agents.filter(a => a.home)]) if (a.st === 'idle') a.one = act('triumph', 9); S.party(); }); return max(6, T + .8);
}
/* while Darwin says the last word the morning comes up behind him, and everyone gets to their feet */
function bye(S) { S.todTo = S.tod + .85; S.sage9 = { k: 'wave', t: S.t }; S.blaze(.14); for (const a of S.agents) if (a.home && a.st === 'idle' && !a.one) a.one = { k: 'triumph', t: 0, T: 2.4 }; }
/* one of the fifteen in its own colours, for the last page */
const face = h => ART.creature(ART.wildLook({ name: h.name, kind: 'heir', t: { ...Object.fromEntries(Object.keys(DATA.TRAITS).map(k => [k, 0])), size: 4 }, muts: [], look: { ...h.parts, c: h.c, pat: h.pat || 0, was: h.big || '' } }, 0, 0), { a: 'idle', p: 0 }, .8, { dir: 1 }).lit();
globalThis.LAST = { face, SKY, dye, scenes, moon, live, seeds, home, bye, on: 0 };
})();
