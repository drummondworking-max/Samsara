/* The family picture: one image in the format of a phone, to keep or to send. The line comes out of the distance,
   first ancestor to last descendant, in the land it won, with its name, what it became and one true sentence.
     PHOTO.note(S, steps)         what it takes to paint it, in a few hundred bytes: this is what the save keeps, never the image
     PHOTO.take(scene, note)      a generator, painted a slice at a time; returns the small canvas
     PHOTO.open(canvas, alt)      full screen, an ordinary image, so a long press can save it. Nothing leaves the page */
(() => {
const { canvas, clamp } = ART, { round, max, min, sin } = Math, W = 196, H = 424, INK = '#1a1030', UP = 3; /* the scene is W by H; words are cut on a grid twice as fine, and the image is three times that */
/* where each of them stands: how far across, how far down between horizon and front */
const WAY = { 1: [.5], 2: [.27, .6], 3: [.7, .25, .62], 4: [.32, .73, .24, .63], 5: [.62, .3, .75, .23, .64] };
/* first, last, and the turns that changed most between them */
const few = (l, n = 5) => { const mid = l.slice(1, -1), top = mid.slice().sort((a, b) => (b.w || 0) - (a.w || 0) || a.t - b.t).slice(0, n - 2); return l.length < 2 ? l : [l[0], ...mid.filter(q => top.includes(q)), l.at(-1)]; };
/* letters as hard pixels: written small, then every half shade decided */
const px = z => `${z}px "Jersey 15", monospace`, ruler = canvas(1, 1).getContext('2d'), wide = (t, z) => { ruler.font = px(z); return ruler.measureText(t).width; };
const letters = (t, z) => { const w = Math.ceil(wide(t, z)) + 2, c = canvas(w, Math.ceil(z * 1.15)), g = c.getContext('2d'); g.font = px(z); g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillText(t, 1, round(z * .82)); const I = g.getImageData(0, 0, w, c.height); for (let i = 3; i < I.data.length; i += 4) I.data[i] = I.data[i] > 118 ? 255 : 0; g.putImageData(I, 0, 0); return c; };
const dye = (c, f) => { const o = canvas(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; if (typeof f === 'string') { g.fillStyle = f; g.fillRect(0, 0, o.width, o.height); } else { const h = o.height; g.globalCompositeOperation = 'source-atop'; f.forEach(([a, k]) => { g.fillStyle = k; g.fillRect(0, round(a * h), o.width, h); }); } return o; };
const put = (g, t, y, z, fill, thick = 1, drop) => { const c = letters(t, z), x = round((g.canvas.width - c.width) / 2), k = dye(c, INK); for (let i = -thick; i <= thick; i++) for (let j = -thick; j <= thick + (drop ? 2 : 1); j++) if (Math.abs(i) + Math.abs(j) < thick * 2) g.drawImage(k, x + i, y + j); if (drop) { const d = dye(c, drop); g.drawImage(d, x, y + 1); g.drawImage(d, x, y + 2); } g.drawImage(dye(c, fill), x, y); return c.height; };
const fill = (t, z, w) => { const l = []; for (const q of t.split(' ')) { const a = l.at(-1); if (a !== undefined && wide(a + ' ' + q, z) <= w) l[l.length - 1] = a + ' ' + q; else l.push(q); } return l; }, wrap = (t, z, w) => { const n = fill(t, z, w).length; while (w > 90 && fill(t, z, w - 8).length === n && fill(t, z, w - 8).every(q => wide(q, z) <= w - 8)) w -= 8; return fill(t, z, w); }; /* as few lines as it takes, all about as long */
const turn = (c, on) => { if (!on) return c; const o = canvas(c.width, c.height), g = o.getContext('2d'); g.scale(-1, 1); g.drawImage(c, -c.width, 0); return o; };
/* one true sentence: the moment of greatest danger first, then the greatest feat. That the land was theirs comes last of all, and the Form or Fusion is in the title anyway */
const FEAT = ['stand', 'low', 'call', 'back', 'rep', 'hard', 'out', 'three', 'ate', 'foil', 'two', 'loss', 'fuse', 'end', 'land'], kind = q => /^(rep|call)/.test(q[2]) ? q[2].slice(0, q[2][0] === 'r' ? 3 : 4) : q[2] === 'two' && q[1] > 6 ? 'three' : q[2] === 'loss' && q[1] > 5.4 ? 'hard' : q[2];
const line = S => { const n = SIM.heads(S), l = (S.tale || []).map(q => ({ q, r: FEAT.indexOf(kind(q)) })).filter(o => o.r >= 0 && !(o.q[2] === 'fuse' && RULES.FUSE[S.big])).sort((a, b) => a.r - b.r || b.q[1] - a.q[1])[0]?.q; if (!l) return { t: S.turn, text: `${n} of them saw the end` }; const low = l[2] === 'low' && +l[3].match(/\d+/)?.[0]; return { t: l[0], text: low ? `${l[3]}. ${n >= low * 2 ? `In the end they were ${n}` : 'They made it'}` : /^(hard|loss)$/.test(l[2]) || l[2] === 'low' ? `${l[3]}. ${n} saw the sun come up` : l[3] }; };
const title = S => { const f = S.big || S.forms?.at(-1), n = f && (RULES.FORMS[f] || RULES.FUSE[f])?.name; return S.grand ? 'All fifteen are home' : `${n ? n + ' of' : 'Won'} the ${DATA.BIOMES[S.biome].name}${['', ' II', ' III'][S.tier] || ''}`; };
/* the first animal in full, every later one only where it differs from the one before */
const blank = () => Object.fromEntries(Object.keys(DATA.TRAITS).map(k => [k, 0])), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const lean = G => { const o = {}; for (const k in G) { let v = G[k]; if (v === undefined || v === null || /^(news|armor|toxin|_|id$|hid$)/.test(k)) continue; if (k === 'traits' || k === 'show') v = Object.fromEntries(Object.entries(v).filter(e => e[1]).map(([a, b]) => [a, typeof b === 'number' ? round(b * 10) / 10 : b])); o[k] = v; } return JSON.parse(JSON.stringify(o)); };
const pack = L => L.map((G, i) => { if (!i) return G; const p = L[i - 1], o = {}; for (const k in G) if (!same(G[k], p[k])) o[k] = G[k]; const no = Object.keys(p).filter(k => !(k in G)); if (no.length) o.no = no; return o; });
const unpack = l => { let p = {}; return l.map(({ no, ...o }) => { p = { ...p, ...o }; for (const k of no || []) delete p[k]; return { ...p, show: p.show || {}, perks: p.perks || {}, form: p.form || [], mut: p.mut || [], traits: { ...blank(), ...p.traits }, armor: p.traits?.armor || 0, toxin: p.traits?.toxin || 0 }; }); };
const note = (S, steps) => { const q = line(S); return { s: S.seed, n: S.name, b: S.biome, i: S.tier, ...S.grand ? { g: 1 } : {}, h: title(S), t: q.t, x: q.text, l: pack(few(steps).map(o => lean(o.G || o))) }; };
const grounds = new Map(); /* a land once painted serves every picture taken there */
function* take(scene, Q) {
  const L = unpack(Q.l), n = L.length, key = Q.b + Q.i + (Q.g || ''); if (!grounds.has(key)) { const c = yield* scene.portrait(Q.b, Q.i, W, H, { grand: Q.g }); grounds.set(key, c); } const still = grounds.get(key), c = canvas(W, H), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(still, 0, 0); yield;
  const hz = still.hz, from = hz + (H - hz) * (Q.g ? .22 : Q.b === 'beach' ? .3 : .1), to = 332;
  /* large steps get larger: the first is small and far, the last fills the front */
  for (let i = 0; i < n; i++) { const u = n < 2 ? 1 : i / (n - 1), x = W * WAY[n][i], y = round(from + (to - from) * u ** 1.35), hi = 26 + 94 * u ** 1.25, G = L[i], left = n < 2 || i === n - 1 ? x > W * .55 : WAY[n][i + 1] < WAY[n][i], pose = i === n - 1 ? { a: 'idle', p: .15 } : { a: 'walk', p: i * .37 % 1 };
    const one = ART.creature(G, pose, 1, { dir: 1 }).lit(); yield; const z = clamp(min(hi / one.height, hi * 1.15 / one.width), .3, 7), b = turn(ART.creature(G, pose, z, { dir: 1 }).lit(), left); yield; const X = clamp(round(x - b.width / 2), 3, max(3, W - b.width - 3)), r = b.width * .42;
    g.fillStyle = '#140c2466'; for (let j = -3 - round(4 * u); j <= 3 + round(4 * u); j++) { const w = round(r * Math.sqrt(max(0, 1 - (j / (4 + 4 * u)) ** 2))); g.fillRect(round(X + b.width / 2 - w), y - 2 + j, w * 2, 1); }
    g.drawImage(b, X, y - b.height + 1); yield; }
  const wall = canvas(W, H); wall.getContext('2d').drawImage(c, 0, 0); /* without words, for the frame in The Room */
  /* the ground goes dark in hard steps, so the words can stand on it */
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; g.fillStyle = '#140c24'; for (let y = 320; y < H; y++) for (let x = 0; x < W; x++) if ((y - 320) / 34 > (B[(x >> 1 & 3) + (y >> 1 & 3) * 4] + .5) / 16) g.fillRect(x, y, 1, 1); yield;
  const o = canvas(W * 2, H * 2), p = o.getContext('2d'); p.imageSmoothingEnabled = false; p.drawImage(c, 0, 0, W * 2, H * 2); yield;
  const z = [60, 45, 30].find(z => wide(Q.n, z) <= W - 14) || 28, top = z > 45 ? 18 : 26, t = canvas(W, 80), a = t.getContext('2d'); put(a, Q.n, 4, z, [[0, '#fff4d8'], [.42, '#ffd25e'], [.62, '#f09a3c']], 2, '#a83c30'); p.drawImage(t, 0, top * 2 - 8, W * 2, 160);
  yield; const sub = Q.h, k = [40, 36, 30].find(z => wide(sub, z) <= W * 2 - 24) || 26; put(p, sub, (top + z * .98) * 2, k, '#ffffff', 2);
  const T = wrap(Q.x, 36, W * 2 - 40).slice(0, 3), y0 = 800 - T.length * 34; yield; put(p, `Turn ${Q.t}`, y0 - 38, 36, '#ffd25e'); T.forEach((l, i) => put(p, l, y0 + i * 34, 36, '#fff4dc')); put(p, 'Darwin’s Room', 812, 26, '#9a8cc0', 1); o.wall = wall; return o;
}
const says = Q => `${Q.n}, from first ancestor to last descendant. ${Q.h}. Turn ${Q.t}: ${Q.x}.`;
const large = c => { const o = canvas(c.width * UP, c.height * UP), g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, o.width, o.height); return o.toDataURL(); };
function open(c, alt) {
  const e = document.createElement('div'), had = document.activeElement; e.id = 'photo'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'The family picture'); e.innerHTML = '<img alt=""><p>Hold the picture to save it. Tap to close.</p>'; const i = e.firstChild; i.alt = alt; i.src = c.big ||= large(c); e.tabIndex = -1;
  const shut = () => { removeEventListener('keydown', key, true); e.remove(); had?.focus?.({ preventScroll: true }); }, key = q => { if (/Escape|Enter| /.test(q.key)) { q.preventDefault(); q.stopImmediatePropagation(); shut(); } }; let t0 = 0; e.onpointerdown = () => { t0 = performance.now(); }; e.onclick = () => { if (performance.now() - t0 < 450) shut(); }; addEventListener('keydown', key, true); document.body.append(e); e.focus({ preventScroll: true });
}
globalThis.PHOTO = { take, note, says, open, W, H };
})();
