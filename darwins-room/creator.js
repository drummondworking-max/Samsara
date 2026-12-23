/* Darwin's Room: the workbench. Drag the spine to sculpt, drag parts along the body, paint. Shape has consequences. */
(() => {
const { PARTS, SLOTS, FOUNDERS, COATS, WEARS, TRAITS, DIETS, BIOMES, clash, budget, spent } = DATA, { creature, PLANS, AT, PATS, clamp, canvas, TILT, rng } = ART;
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const TABS = { body: 'Shape', mouth: 'Teeth', eyes: 'Eyes', ears: 'Ears', legs: 'Legs', arms: 'Arms', skin: 'Skin', tail: 'Tail', paint: 'Paint' };
const PAL = ['#fff4e0', '#b9b4c8', '#5a5672', '#2a2440', '#f0c04a', '#f08a3c', '#d8483c', '#8a2440', '#f08ab0', '#b060c0', '#5a3a90', '#3a5ac0', '#58a8e8', '#58d0c0', '#2a8a78', '#5aa848', '#b8d050', '#8a6040'];
const clone = o => JSON.parse(JSON.stringify(o));

/* What the sculpted shape does. Compared with the body plan you started from. */
function shapeTraits(D) {
  const P = PLANS[D.parts.body], n = D.body.n, vol = a => a.reduce((s, q) => s + q[2] ** 2, 0), len = a => a.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - a[i][0], q[1] - a[i][1]), 0), avg = a => a.reduce((s, q) => s + q[2], 0) / a.length;
  const bulk = vol(n) / vol(P.n), slim = (len(n) / avg(n)) / (len(P.n) / avg(P.n)), leg = D.body.leg / P.leg, head = n[4][2] / P.n[4][2], t = {}, add = (k, v) => { v = Math.round(v); if (v) t[k] = (t[k] || 0) + v; };
  add('size', clamp((bulk - 1) * 3.2, -2, 3)); add('speed', clamp((slim - 1) * 4, -2, 2)); add('armor', clamp((1 - slim) * 2.5, -1, 1)); add('speed', clamp((leg - 1) * 2.4, -1, 2)); add('stealth', clamp((1 - leg) * 2.2, -2, 1)); add('bite', clamp((head - 1) * 4, -1, 2)); add('stealth', clamp((1 - head) * 3, -1, 1));
  let up = Math.round((bulk - 1) * 2);
  for (const s of ['mouth', 'eyes', 'ears', 'legs', 'arms', 'tail']) { const k = D.at?.[s]?.s ?? 1, main = Object.entries(PARTS[s][D.parts[s]].t).sort((a, b) => b[1] - a[1])[0]?.[0]; if (!main) continue; if (k > 1.22) { add(main, 1); up++; } if (k < .8) { add(main, -1); up--; } }
  return { t, up };
}
const fresh = f => ({ name: f.name, parts: { ...f.parts }, body: { ...clone(PLANS[f.parts.body]), ...clone(f.shape || {}) }, at: clone(f.at || {}), c: [...COATS[f.hue].c], pat: f.pat || 'none' });
const genome = D => ({ body: { ...D.body, us: PLANS[D.parts.body].us }, parts: D.parts, at: D.at, c: D.c, pat: D.pat, wear: D.wear });

/* ---------- Surprise me ----------
   Not dice: a theme picks parts that belong together, a coat that suits them, and one feature to exaggerate. */
const KIND = [
  { of: 'wood', body: 'puff lope hunch titan ape', mouth: 'molar mixed tusk trunk star', eyes: 'bead wide', ears: 'antler tall ram nub', legs: 'paw hoof spring', arms: 'fore spade claw', skin: 'fur hide quill', tail: 'brush stub paddle', c: 'Apricot Moss Chestnut Plum Oat', pat: 'none patch socks mask spot belt' },
  { of: 'hunt', body: 'lope slink hunch', mouth: 'fang saber mixed', eyes: 'hunter wide bead', ears: 'tall nub', legs: 'paw spring', arms: 'claw scythe fore', skin: 'fur hide', tail: 'brush whip', c: 'Frost Midnight Chestnut Ember Oat', pat: 'stripe mask socks back spot' },
  { of: 'sun', body: 'slink strut hunch titan', mouth: 'mixed beak tusk tongue', eyes: 'bead hunter', ears: 'fan hood nub', legs: 'paw stilt web', arms: 'claw fore', skin: 'scale cactus hide plate', tail: 'whip club stub', c: 'Verdigris Moss Coral Ember Lagoon', pat: 'back stripe none belt' },
  { of: 'wing', body: 'strut puff lope', mouth: 'beak mixed molar', eyes: 'wide hunter bead', ears: 'nub tall', legs: 'web stilt paw', arms: 'wing moth fore', skin: 'feather fur', tail: 'fan train brush', c: 'Parrot Frost Coral Plum Gilded', pat: 'socks mask none belt' },
  { of: 'sea', body: 'octo slink puff', mouth: 'sieve mixed beak tongue', eyes: 'wide comp human bead', ears: 'gill lure feeler fan', legs: 'tent web crab', arms: 'pincer fore', skin: 'jelly slick coral hide scale', tail: 'stub shell whip', c: 'Lagoon Bubblegum Verdigris Midnight Coral', pat: 'spot none belt patch' },
  { of: 'wall', body: 'hunch titan slink ape', mouth: 'tusk molar mixed', eyes: 'bead', ears: 'ram antler nub', legs: 'paw web hoof', arms: 'fore spade', skin: 'plate cone scale coral quill', tail: 'shell club stub paddle', c: 'Chestnut Moss Slate Gilded Verdigris', pat: 'none back belt' },
  { of: 'bug', body: 'slink puff strut', mouth: 'sieve fang mixed', eyes: 'comp third bead', ears: 'feeler nub', legs: 'crab stilt spring paw', arms: 'scythe pincer moth fore', skin: 'plate slick star hide scale', tail: 'sting whip stub', c: 'Ember Midnight Bubblegum Parrot Slate', pat: 'stripe belt back none' },
  { of: 'grow', body: 'apple puff hunch', mouth: 'molar trunk mixed', eyes: 'human bead wide', ears: 'petal fluff cap nub', legs: 'crab paw web', arms: 'fore pincer', skin: 'berry cactus cone hide fur', tail: 'stub fan', c: 'Coral Moss Bubblegum Oat Apricot', pat: 'none spot patch' },
];
/* ways to push a body: [length, girth of rump belly chest neck head, neck lift, leg] */
const MOULD = {
  plain: [1, 1, 1, 1, 1, 1, 0, 1], round: [.88, 1.12, 1.3, 1.16, 1.1, 1.05, 0, .75], tower: [.94, .95, .95, .95, .85, 1, 6, 1.55], noodle: [1.4, .9, .9, .9, .9, 1.05, 0, .8], bighead: [.9, .78, .85, .9, .95, 1.42, 1, .85], brute: [1.05, .72, .9, 1.32, 1.25, .95, 0, .9], swan: [1, 1.1, 1.15, .95, .72, .95, 9, 1], pear: [.95, 1.4, 1.25, .9, .8, .95, 2, .9], leggy: [.86, .9, .95, .95, .85, .98, 2, 1.9],
};
const FITS = { ape: 'plain brute round', apple: 'plain', octo: 'plain bighead', titan: 'plain brute pear', puff: 'round bighead tower pear plain leggy', slink: 'noodle plain swan bighead', hunch: 'brute plain round tower', lope: 'tower leggy swan plain bighead', strut: 'swan plain leggy pear' };
/* parts that shout: three at most, and only one crowding the face */
const LOUD = /antler|ram|petal|fluff|hood|cap|fan|pincer|moth|scythe|wing|sting|train|shell|club|trunk|tusk|saber|star|slick|cactus|coral|cone|plate|crab|tent|comp|third|quill|gill|lure|paddle/, FRONT = /tongue|star$|pincer|scythe|spade|trunk|tusk|saber|sieve/;
function surprise(m, seed = Math.random() * 1e9) {
  const R = rng(seed | 0), pick = a => a[Math.floor(R() * a.length)], have = (s, id) => { const p = PARTS[s][id]; return p && (p.from ? !!m.claimed?.[s + '.' + id] : p.lv <= m.lv); };
  /* themes the lineage can dress best come up most */
  const rich = KIND.map(k => { let n = 1; for (const s in SLOTS) k[s].split(' ').forEach((id, i) => { if (have(s, id) && (PARTS[s][id].cost > 1 || i === 0)) n++; }); return n * n; }); let r = R() * rich.reduce((a, b) => a + b, 0), K = KIND[0]; for (let i = 0; i < KIND.length; i++) if ((r -= rich[i]) < 0) { K = KIND[i]; break; }
  const cheap = { body: 'slink', mouth: 'molar', eyes: 'bead', ears: 'nub', legs: 'paw', arms: 'fore', skin: 'hide', tail: 'stub' }, parts = { ...cheap }, purse = budget(m.lv) - Math.floor(R() * 2);
  const order = ['body', 'mouth', ...['ears', 'arms', 'skin', 'tail', 'legs', 'eyes'].map(s => [R(), s]).sort((a, b) => a[0] - b[0]).map(q => q[1])]; let showy = 0;
  for (const s of order) { const ok = K[s].split(' ').filter(id => have(s, id) && !clash(parts, s, id) && spent({ ...parts, [s]: id }) <= purse); if (!ok.length) continue; const id = ok[Math.min(ok.length - 1, Math.floor(R() ** 1.7 * ok.length))]; if (s !== 'body' && (LOUD.test(id) && showy > 2 || FRONT.test(id) && FRONT.test(parts.mouth + parts.arms))) continue; if (LOUD.test(id)) showy++; parts[s] = id; }
  const pl = PLANS[parts.body], name = pick(FITS[parts.body].split(' ')), M = MOULD[name], n = pl.n.map(([x, y, q], i) => [x * M[0], y - (i > 2 ? M[6] * (i - 2) / 2 : 0), clamp(q * M[i + 1] * (.96 + R() * .08), 2.4, 13)]);
  const at = {}, big = ['ears', 'tail', 'mouth', 'arms', 'eyes'].filter(s => !/^(nub|stub|fore|bead|molar)$/.test(parts[s])); if (big.length) at[pick(big)] = { s: 1.25 + R() * .3 }; if (at.arms && parts.arms === 'pincer') at.arms.s = 1.1; if (parts.eyes === 'bead' && R() < .5) at.eyes = { s: 1.35 }; if (parts.ears === 'nub' && R() < .4) at.ears = { s: 1.5 }; if (/stub/.test(parts.tail) && R() < .3) at.tail = { s: 1.5 };
  const coats = K.c.split(' ').map(k => COATS.find(c => c.name === k)).filter(Boolean), quiet = /scale|plate|cone|cactus|berry|star|slick|jelly|coral/.test(parts.skin), pat = quiet ? pick(['none', 'none', 'mask', 'socks']) : pick(K.pat.split(' '));
  const d = { name: '', parts, body: { n, leg: clamp(pl.leg * M[7], 2.4, 19) }, at, c: [...(pick(coats) || COATS[0]).c], pat }; d.name = christen(d, '', R); return d;
}
/* names built from what the animal wears; never one that is taken */
const WORD = { ears: { gill: 'Frill Axo', lure: 'Lumen', antler: 'Tine Brack', ram: 'Curl Whorn', tall: 'Lop Hark', fan: 'Flap Vane', feeler: 'Twitch', cap: 'Spore', petal: 'Bloom', fluff: 'Puff Drift', hood: 'Husk' }, tail: { paddle: 'Slap', shell: 'Whorl Snail', club: 'Thud Mace', brush: 'Swish', whip: 'Lash', fan: 'Flaunt', train: 'Plume', sting: 'Barb' }, arms: { wing: 'Glide Flit', moth: 'Luna Dusk', scythe: 'Reap', pincer: 'Nip', spade: 'Dig Delve', claw: 'Hook' }, skin: { quill: 'Quill Spike', fur: 'Fuzz Shag', scale: 'Skink Slate', feather: 'Down', plate: 'Slab', cactus: 'Prick', jelly: 'Wobble', star: 'Astro', slick: 'Ooze', berry: 'Jam', coral: 'Reef', cone: 'Pine', hide: 'Dun' }, mouth: { tongue: 'Flick', star: 'Snuff', saber: 'Sabre', tusk: 'Tusk', fang: 'Fang', beak: 'Peck', trunk: 'Toot', sieve: 'Sip' }, legs: { crab: 'Scuttle', tent: 'Squid', stilt: 'Stilt', spring: 'Boing', hoof: 'Clop' }, eyes: { comp: 'Gleam', third: 'Omen', human: 'Stare', wide: 'Moon' } };
const TAILWORD = { puff: 'ling kin puff bun', lope: 'elope ick ard let', slink: 'inx ide ster el', hunch: 'ock odon back grum', strut: 'ow ander ick ibis', titan: 'odon asaur ath olith', apple: 'apple pip core', octo: 'opus ula ode', ape: 'ong ibble ock' };
let taken; const names = () => { if (taken) return taken; taken = new Set(); const walk = (o, d) => { if (o && typeof o === 'object' && d < 6) for (const k in o) if (k === 'name' && typeof o[k] === 'string') taken.add(o[k].toLowerCase()); else walk(o[k], d + 1); }; walk([DATA.CHIMERAS, DATA.BIOMES, DATA.EVENTS, FOUNDERS, PARTS], 0); return taken; };
function christen(D, not = '', R = Math.random) {
  const first = []; for (const s in WORD) { const w = WORD[s][D.parts[s]]; if (w) for (const k of w.split(' ')) { first.push(k); if ((PARTS[s][D.parts[s]].cost || 0) > 1) first.push(k, k); } } if (!first.length) first.push('Nub', 'Dun', 'Pip');
  for (let i = 0; i < 60; i++) { const a = first[Math.floor(R() * first.length)], ends = TAILWORD[D.parts.body].split(' '), b = ends[Math.floor(R() * ends.length)], v = /^[aeiou]/.test(b), n = (v && /e$/.test(a) ? a.slice(0, -1) : v && /[^aeiou][aeiou][bgmnpt]$/i.test(a) && a.length < 5 ? a + a[a.length - 1] : a) + b; if (n.length <= 12 && n !== not && !names().has(n.toLowerCase()) && !a.toLowerCase().startsWith(b)) return n; } return 'Nameless';
}

/* a part tried on the player's own animal. o (optional): { show, form, armor, toxin } as in a run, before: 1 for the animal as it is now, up: levels to add to the part. slot may be null for the whole animal */
const thumbs = new Map();
function thumb(slot, id, D, o = {}) {
  const swap = slot && !o.before && D.parts[slot] !== id, parts = swap ? { ...D.parts, [slot]: id } : D.parts, at = { ...D.at }; if (swap) delete at[slot];
  const show = { ...o.show }; if (slot && !o.before && o.up) show[slot] = (show[slot] || 0) + o.up;
  const G = { body: swap && slot === 'body' ? PLANS[id] : { ...D.body, us: PLANS[parts.body].us }, parts, at, c: D.c, pat: D.pat, show, perks: o.perks, traits: o.traits, form: o.form, armor: o.armor, toxin: o.toxin }, k = slot + JSON.stringify(G); if (thumbs.has(k)) return copy(thumbs.get(k));
  const c = creature(G, { a: slot === 'arms' && /wing|moth/.test(parts.arms) ? 'air' : 'idle', p: .15 }, slot === 'body' ? .9 : 1.05, { dir: 1 }).lit(); if (thumbs.size > 240) thumbs.clear(); thumbs.set(k, c); return copy(c);
}
/* a finished picture of any genome, kept for next time */
function shot(G, scale = 1.05, dir = 1) { const k = scale + '.' + dir + JSON.stringify(G); if (!thumbs.has(k)) { if (thumbs.size > 240) thumbs.clear(); thumbs.set(k, creature(G, { a: 'idle', p: .15 }, scale, { dir }).lit()); } return copy(thumbs.get(k)); }
const copy = c => { const o = canvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o; };

let D, tab, sel, dir, meta, done, view, act = null, drag = null, gaze = null, past = [], last = '', t = 0, on = false, at;
const owned = (slot, id) => { const p = PARTS[slot][id]; return p.from ? !!meta.claimed[slot + '.' + id] : p.lv <= meta.lv; };

function open(m, design, cb) { meta = m; D = design || fresh(FOUNDERS[0]); tab = 'body'; sel = 2; dir = 0; done = cb; on = true; at = undefined; wide = false; home(); act = drag = gaze = null; past = []; last = JSON.stringify(D); touch.clear(); $('#bench').hidden = false; $('#stage').style.touchAction = 'none'; tools(); fit(); draw(); panel(); }
function close() { if (on) $('#stage').style.touchAction = ''; on = false; $('#bench').hidden = true; $('#handles').innerHTML = ''; }
/* undo keeps whole designs */
const commit = () => { const now = JSON.stringify(D); if (now !== last) { past.push(last); if (past.length > 40) past.shift(); last = now; } const u = $('#undo'); if (u) u.hidden = !past.length; };
const become = d => { for (const k in D) delete D[k]; Object.assign(D, d); };
function tools() { const T = $('#tools'); if (!T.querySelector('#lucky')) T.insertAdjacentHTML('afterbegin', '<button id="undo" hidden style="position:absolute;right:0;bottom:calc(100% + 6px)">Undo</button><button id="lucky" style="white-space:nowrap;background:var(--gold);color:#2a1c10">Surprise me</button>');
  $('#lucky').onclick = () => { become({ ...surprise(meta) }); home(); sel = 2; dir = dir === 3 || dir > 4 ? 1 : dir; commit(); fit(); play('hop'); AUDIO.play('mutate'); panel(); };
  $('#undo').onclick = () => { if (!past.length) return; last = past.pop(); become(JSON.parse(last)); AUDIO.play('tap'); commit(); fit(); draw(); panel(); }; }

function traitsOf(d) { const k = D; D = d; const t = traits().t; D = k; return t; }
function traits() { const t = Object.fromEntries(Object.keys(TRAITS).map(k => [k, 0])); for (const s in D.parts) for (const [k, v] of Object.entries(PARTS[s][D.parts[s]].t)) t[k] += v; const sh = shapeTraits(D); for (const k in sh.t) t[k] += sh.t[k]; return { t, sh, up: Math.max(0, sh.up + Object.keys(D.parts).reduce((n, s) => n + PARTS[s][D.parts[s]].cost, 0)) }; }

/* ---------- the stage: everything is done on the animal itself ---------- */
const TILE = 1.7, WHO = [, 'body', 'legs', 'tail', 'skin', 'ears', 'mouth', 'eyes', 'arms'], HEAD = /mouth|eyes|ears/;
const play = (a, d = a === 'hurt' ? .42 : .5) => { act = { a, t: 0, d }; };
const refuse = () => { play('hurt'); act.shake = 1; AUDIO.play('miss'); };
const bake = pose => creature(genome(D), pose, TILE, { dir: ART.heading(dir)[0], who: 1, gaze: pose.look });
const flipped = () => ART.heading(dir)[1];
const rig = () => creature(genome(D), { a: 'idle', p: 0 }, 1, { dir: ART.heading(dir)[0], rig: 1 });
/* model units to stage pixels, and back */
const onStage = q => [view.x + (flipped() ? -q[0] : q[0]) * view.k, view.y + q[1] * view.k], offStage = (X, Y) => [(X - view.x) / view.k * (flipped() ? -1 : 1), (Y - view.y) / view.k];

/* the camera: two fingers or the wheel move it nearer, farther or across; the animal itself keeps its size */
const cam = { z: 1, x: 0, y: 0, held: 0 }, home = () => { cam.z = 1; cam.x = cam.y = cam.held = 0; };
function zoomTo(z, X, Y, q = offStage(X, Y)) { cam.z = clamp(z, .3, 2); cam.held = 0; fit(); if (view.zoom > view.full) { const p = onStage(q); cam.x += X - p[0]; cam.y += Y - p[1]; fit(); } }
/* stand the animal on the path at the largest whole-pixel zoom that shows all of it. hold keeps the zoom while it still fits, so growing looks like growing */
function fit(hold) {
  const st = $('#stage').getBoundingClientRect(), s = bake({ a: 'idle', p: 0 }), floor = Math.round(Math.min(st.height * .75, st.height - 66)), low = s.geo.ground * TILE / 2 * Math.cos(TILT), up = s.oy + low, base = Math.floor(Math.min(st.width / 52, st.height / 46) * 2 / TILE);
  const full = clamp(Math.floor(Math.min((st.width * .82) / (s.w - 4), (floor - 6) * .86 / up)), 2, Math.max(3, base)); if (hold === 1) { cam.z = cam.z > 1 && !cam.held ? view.zoom / full : Math.min(1, view.zoom / full); cam.held = 1; } const zoom = clamp(Math.round(full * cam.z), 1, Math.max(full + 1, Math.round(full * 2))), ox = flipped() ? s.w - s.ox : s.ox;
  if (zoom <= full) cam.x = cam.y = 0; const rx = s.w * zoom / 2, ry = up * zoom / 2; cam.x = clamp(cam.x, -rx, rx); cam.y = clamp(cam.y, -ry, ry * 2);
  view = { zoom, full, k: TILE / 2 * zoom, x: Math.round(st.width / 2 - (s.w / 2 - ox) * zoom + cam.x), y: Math.round(floor - low * zoom + cam.y), low, w: st.width, h: st.height };
}
function draw() {
  const pose = act ? { a: act.a, p: Math.min(1, act.t / act.d) } : { a: drag ? 'idle' : tab === 'legs' ? 'walk' : tab === 'arms' && /wing|moth/.test(D.parts.arms) ? 'air' : 'idle', p: tab === 'body' || drag ? 0 : Math.floor(t * 6) % 6 / 6, blink: t % 4 > 3.85 && tab !== 'eyes' };
  if (gaze && !(drag && (drag.head || drag.key[0] === 'n')) && dir < 5) pose.look = gaze;
  const s = bake(pose), pic = s.lit(), b = $('#bench'), fl = flipped(), z = view.zoom, g = b.getContext('2d'), ox = fl ? pic.width - s.ox : s.ox, sh = Math.ceil(view.low + s.oy), H = Math.max(pic.height, sh + 3); b.width = pic.width; b.height = H;
  /* a chunky shadow holds it to the ground */
  g.fillStyle = '#1a10386b'; const n = D.body.n, half = Math.abs(n[4][0] - n[0][0]) * .5 * Math.max(.3, Math.abs(Math.cos(s.geo.yaw))) * TILE / 2 + 5; for (let i = -1; i < 3; i++) { const w = Math.round(half * [.8, 1, .95, .7][i + 1]), c = Math.round(ox + (fl ? -1 : 1) * (n[0][0] + n[4][0]) / 2 * Math.cos(s.geo.yaw) * TILE / 2); g.fillRect(c - w, sh + i, w * 2, 1); }
  g.save(); if (fl) { g.translate(pic.width, 0); g.scale(-1, 1); } g.drawImage(pic, 0, 0); g.restore();
  const left = view.x - ox * z + (act?.shake ? Math.round(Math.sin(act.t * 50) * 2 * (1 - act.t / act.d)) * z : 0), top = view.y - s.oy * z; Object.assign(b.style, { left: left + 'px', top: top + 'px', width: pic.width * z + 'px', height: H * z + 'px' });
  Object.assign(view, { left, top, who: s.who, sw: s.w, sh: s.h, col: s.A.data }); marks();
}
/* which part is under a point: the pixel itself, else the nearest one within a fingertip */
function under(X, Y, reach = 2) {
  const { who, sw, sh, zoom } = view, a = Math.floor((X - view.left) / zoom), y = Math.floor((Y - view.top) / zoom), x = flipped() ? sw - 1 - a : a; let best = 1e9, hit = null;
  for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) { const u = x + i, v = y + j; if (u < 0 || v < 0 || u >= sw || v >= sh) continue; const w = WHO[who[v * sw + u]], d = i * i + j * j + (w === 'body' ? 2 : 0); if (w && d < best) { best = d; hit = { slot: w, px: (v * sw + u) * 4 }; } } return hit;
}

/* the squares: one per spine joint, or one on the chosen part with a frame and a corner to size it by */
let marksFor = '', pins = [], spotFor = '', spotAt = null;
/* the blue corner stands in empty air as near its part as it can: off the animal, never on the face, never on another square */
function clear([ax, ay], g, r0) {
  const { who, sw, sh, zoom, w, h } = view, fr = pins.find(p => p.kind === 'frame'); let best = 1e9, out = [g.x, g.y];
  const cost = (X, Y) => { let c = Math.hypot(X - g.x, Y - g.y) * .1 + Math.hypot(X - ax, Y - ay) * .05; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = Math.floor((X + i * 7 - view.left) / zoom), v = Math.floor((Y + j * 7 - view.top) / zoom), u = flipped() ? sw - 1 - a : a; if (u >= 0 && v >= 0 && u < sw && v < sh && who[v * sw + u]) c += /mouth|eyes/.test(WHO[who[v * sw + u]]) ? 14 : 3; } for (const p of pins) if (p !== g && p.kind !== 'frame' && p.kind !== 'bare') c += Math.max(0, 38 - Math.hypot(p.x - X, p.y - Y)) * 2; return c; };
  const start = Math.max(r0, fr ? 22 : 0); for (let r = start; r < start + 150; r += 9) for (let i = 0; i < 24; i++) { const q = i / 24 * Math.PI * 2, X = ax + Math.cos(q) * r, Y = ay + Math.sin(q) * r; if (X < 18 || Y < 18 || X > w - 18 || Y > h - 72) continue; const c = cost(X, Y); if (c < best) { best = c; out = [X, Y]; } } return out;
}
function marks() {
  const H = $('#handles'), R = rig(), end = dir === 2 || dir === 6, box = [1e9, 1e9, -1, -1], slot = WHO.indexOf(tab), hasPart = tab in AT && D.parts[tab] !== 'none'; let count = 0;
  if (tab !== 'body' && slot > 0) for (let i = 0; i < view.who.length; i++) if (view.who[i] === slot) { const x = i % view.sw, y = i / view.sw | 0; count++; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x + 1); box[3] = Math.max(box[3], y + 1); }
  pins = []; const seen = count > 3 || drag?.key === tab || drag?.key === 'hips', add = (key, label, q, kind) => pins.push({ key, label, x: q[0], y: q[1], kind });
  if (tab === 'body') { D.body.n.forEach((n, i) => (!end || i === sel) && add('n' + i, ['Rump', 'Belly', 'Chest', 'Neck', 'Head'][i], ((q, r) => i < 4 ? q : [q[0] + (end ? 0 : flipped() ? -r : r) * .3, q[1] - r * .8])(onStage(R.at('n' + i)), n[2] * view.k), i === sel /* the head's square sits on the brow, clear of the eye */ ? 'on' : '')); const q = onStage(R.at('n' + sel)); add('fat', 'Width of the ' + ['rump', 'belly', 'chest', 'neck', 'head'][sel], [q[0], clamp(q[1] + (sel > 2 ? -1 : 1) * (D.body.n[sel][2] * view.k + 15), 16, view.h - 68)], 'size'); }
  else if (hasPart && tab !== 'skin' && seen) { if (tab !== 'legs' || D.body.leg) { add(tab, 'Move ' + TABS[tab], onStage(R.at(tab)), tab === 'legs' ? 'on' : 'bare'); if (tab === 'legs' && !R.us && !R.biped && !/crab|tent/.test(D.parts.legs)) add('hips', 'Move back legs', onStage(R.at('hips')), 'on'); }
    const z = view.zoom, f = flipped(), L = view.left + (f ? view.sw - box[2] : box[0]) * z - 7, T = view.top + box[1] * z - 7, W = (box[2] - box[0]) * z + 14, V = (box[3] - box[1]) * z + 14; add('frame', '', [L, T, W, V], 'frame'); const c = pins[0], gx = L + W + 8 > view.w - 14 ? -1 : 1; let x = gx > 0 ? L + W + 8 : L - 8, y = T - 8; if (c && c.key === tab) { const d = Math.max(0, 42 - Math.hypot(x - c.x, y - c.y)) * .75; x += gx * d; y -= d; } /* the grip stands clear of a small part */ add('size', 'Size of ' + TABS[tab], [clamp(x, 14, view.w - 14), clamp(y, 14, view.h - 68)], 'size'); }
  /* joints too close to tell apart make way: the chosen one, then the ends, then whatever still has room. A tap on the body picks the nearest hidden one */
  if (tab === 'body') { const keep = []; for (const i of [sel, 4, 0, 2, 1, 3]) { const p = pins.find(q => q.key === 'n' + i); if (p && !keep.includes(p) && keep.every(q => Math.hypot(q.x - p.x, q.y - p.y) > (view.k < 5 ? 31 : 27))) keep.push(p); } pins = pins.filter(p => p.key[0] !== 'n' || keep.includes(p)); }
  { const g = pins.find(p => p.kind === 'size'); if (g) { if (drag?.key === g.key && drag.at) [g.x, g.y] = drag.at; else { const a = onStage(g.key === 'fat' ? R.at('n' + sel) : R.at(tab)), k = [JSON.stringify(D), tab, sel, dir, view.zoom, view.x, view.y].join(); if (k !== spotFor) { spotFor = k; spotAt = clear(a, g, g.key === 'fat' ? D.body.n[sel][2] * view.k + 14 : 0); } [g.x, g.y] = spotAt; } } }
  const sig = pins.map(p => p.key + p.kind).join(); if (sig !== marksFor || !H.firstChild) { marksFor = sig; H.innerHTML = pins.map(p => p.kind === 'frame' ? '<div style="position:absolute;border:3px dashed #fff8e0;filter:drop-shadow(0 0 0 #1a1038);opacity:.85;pointer-events:none"></div>' : `<button class="h ${p.kind}" data-key="${p.key}" aria-label="${p.label}" ${p.kind === 'size' ? 'style="cursor:nwse-resize"' : p.kind === 'bare' ? 'style="opacity:0"' : ''}>${p.kind === 'size' ? '<i style="position:absolute;inset:9px;background:var(--rare);box-shadow:0 0 0 3px #1a1038;clip-path:none"></i><i style="position:absolute;inset:14px 14px 21px 21px;border:solid #fff8e0;border-width:4px 4px 0 0"></i><i style="position:absolute;inset:21px 21px 14px 14px;border:solid #fff8e0;border-width:0 0 4px 4px"></i>' : ''}</button>`).join(''); }
  /* spine squares that would crowd each other shrink, except the chosen one; the touch area stays */
  pins.forEach((p, i) => { const e = H.children[i].style; e.left = p.x + 'px'; e.top = p.y + 'px'; if (p.key[0] === 'n') e.transform = p.kind !== 'on' && pins.some(q => q !== p && q.key[0] === 'n' && Math.hypot(q.x - p.x, q.y - p.y) < 34) ? 'scale(.6)' : ''; });
  pins.forEach((p, i) => { if (p.kind !== 'frame') return; const e = H.children[i].style, b = box, z = view.zoom; e.width = (b[2] - b[0]) * z + 14 + 'px'; e.height = (b[3] - b[1]) * z + 14 + 'px'; });
}

/* ---------- putting a part where the finger is ----------
   The rig answers "where would this placement be drawn?", so look for the placement drawn nearest the finger:
   first anywhere on the skin, then, past the edge of the body, by pulling the part out on a stub of flesh. */
const REACH = { mouth: { u: [4, 4], v: [-.9, 1.1], w: [-.55, .1], pull: 7 }, eyes: { u: [2, 4], v: [-1, .75], w: [-1, 1.4], pull: 6 }, ears: { u: [.2, 4], v: [-1, .45], w: [-1, .9], pull: 5 }, arms: { u: [.3, 3.9], v: [-.95, .85], w: [0, 0], pull: 4 }, tail: { u: [0, 2.6], v: [-1.04, 1.04], w: [0, 0], pull: 6 } };
function place(slot, X, Y) {
  const R = rig(), flat = dir === 2 || dir === 6, home = slot === 'hips' ? 'legs' : slot, was = { ...AT[home], ...D.at[home] };
  if (slot === 'legs' || slot === 'hips') { const hind = slot === 'hips', key = hind || R.biped ? 'u' : 'u2', lim = R.biped ? [-1.4, 3.2] : hind ? [-.6, was.u2 - .7] : [R.us ? .5 : was.u + .7, R.us ? 5 : 4], at = u => R.at(slot, { ...was, [key]: u, leg: D.body.leg }); let u = was[key];
    if (!flat) { let best = 1e9; for (let i = 0; i <= 120; i++) { const v = lim[0] + (lim[1] - lim[0]) * i / 120, e = Math.abs(at(v)[0] - X) + Math.abs(v - was[key]) * .02; if (e < best) { best = e; u = v; } } }
    D.at.legs = { ...D.at.legs, [key]: u }; D.body.leg = clamp(D.body.leg + (Y - at(u)[1]) / Math.cos(TILT), 2, 20); return; }
  const L = REACH[slot], s = was.s, mid = R.at('n4')[2], free = { x: 0, y: 0, s };
  const miss = (u, v, w) => { const q = R.at(slot, { ...free, u, v, w }), e = (flat ? 0 : (q[0] - X) ** 2) + (q[1] - Y) ** 2 + (flat && slot !== 'mouth' && !R.lone && !R.ruff && slot !== 'tail' ? (q[0] - X) ** 2 : 0); return e + ((u - was.u) ** 2 + (v - was.v) ** 2 + (w - (was.w || 0)) ** 2) * .03 + (dir === 2 && slot === 'eyes' && q[2] < mid ? (mid - q[2]) ** 2 : 0) + (w && u < 3 ? 1 : 0); };
  let best = 1e9, b; const steps = (r, n) => r[0] === r[1] ? [r[0]] : Array.from({ length: n }, (_, i) => r[0] + (r[1] - r[0]) * i / (n - 1));
  for (const u of steps(L.u, 14)) for (const v of steps(L.v, 9)) for (const w of u < 3 ? [0] : steps(L.w, 7)) { const e = miss(u, v, w); if (e < best) { best = e; b = [u, v, w]; } }
  { const e = miss(was.u, was.v, was.w || 0); if (e < best) { best = e; b = [was.u, was.v, was.w || 0]; } }
  for (let st = .16; st > .004; st /= 2) for (let go = true; go;) { go = false; for (let k = 0; k < 3; k++) for (const d of [st, -st]) { const c = [...b], r = L['uvw'[k]]; c[k] = clamp(c[k] + d * (k ? 1 : 1.4), ...r); const e = miss(...c); if (e < best - 1e-4) { best = e; b = c; go = true; } } }
  const [u, v, w] = b, to = { ...D.at[slot], u, v, w, x: 0, y: 0, z: 0 }, q = R.at(slot, to), ex = R.at(slot, { ...to, x: 1 }), a = ex[0] - q[0], c = ex[1] - q[1], dy = Math.cos(TILT); let x = !flat && Math.abs(a) > .25 ? (X - q[0]) / a : 0, y = (Y - q[1] - x * c) / dy, z = 0; if (flat) { const o = R.at(slot, { ...to, z: 1 })[0] - q[0]; if (Math.abs(o) > .25) z = clamp((X - q[0]) / o, -9, 6); } const l = Math.hypot(x, y); if (l > L.pull) { x *= L.pull / l; y *= L.pull / l; } if (Math.hypot(x, y, z) < .7) x = y = z = 0; D.at[slot] = { ...to, x, y, z };
}
/* a joint goes where it is dragged and shoves its neighbours along rather than stopping at them */
function bend(i, from, X, Y) {
  const R = drag.rig, p0 = R.at('n' + i), c = R.pt([1, 0, 0])[0] - R.pt([0, 0, 0])[0], e = R.pt([1, 0, 0])[1] - R.pt([0, 0, 0])[1], dx = Math.abs(c) > .25 ? (X - p0[0]) / c : 0, dy = (Y - p0[1] - dx * e) / Math.cos(TILT), n = D.body.n;
  n.forEach((q, j) => { q[0] = from[j][0]; q[1] = from[j][1]; }); n[i][0] = clamp(n[i][0] + dx, -26 + i, 26 + i); n[i][1] = clamp(n[i][1] + dy, -26, 9); for (let j = i + 1; j < 5; j++) n[j][0] = Math.max(n[j][0], n[j - 1][0] + .8); for (let j = i - 1; j >= 0; j--) n[j][0] = Math.min(n[j][0], n[j + 1][0] - .8);
}
const RAD = [2, 14];
/* 1 is the body plan as it was born */
const girth = d => { const P = PLANS[d.parts.body].n; return d.body.n.reduce((s, q) => s + q[2], 0) / P.reduce((s, q) => s + q[2], 0); };
/* the animal as big as it will stand in the world, beside the shadows of the first hunter and the worst one there */
const SHADE = new Map(), biomeOf = () => BIOMES[globalThis.GAME?.scene?.biome] || BIOMES.forest;
function shadow(s, col) { const k = s.name + col; if (!SHADE.has(k)) { const G = ART.wildLook({ ...s, muts: [] }), z = ART.bodyScale(s.t.size) * 1.08, c = copy(creature(G, { a: 'idle', p: 0 }, z, { dir: 1 }).lit()), e = creature(G, { a: 'idle', p: 0, blink: 1 }, z, { dir: 1 }).lit(), g = c.getContext('2d'), A = g.getImageData(0, 0, c.width, c.height).data, same = e.width === c.width && e.height === c.height, B = same && e.getContext('2d').getImageData(0, 0, c.width, c.height).data; g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#ffe04a'; if (B) for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60 && A[i] + A[i + 1] > 160) g.fillRect(i / 4 % c.width, i / 4 / c.width | 0, 1, 1); SHADE.set(k, c); } return SHADE.get(k); }
let wide = false, fold = 0; /* the comparison takes the place of the cards while the size is touched, and a moment longer */
const unfold = v => { wide = v; const e = $('#side'); if (!e) return; e.hidden = !v; e.style.display = v ? 'grid' : 'none'; $('#sum').setAttribute('aria-expanded', v); beside(); };
function beside() {
  const el = $('#side'); if (!el) return; const { t: T, sh } = traits(), bar = $('#sum'), B = biomeOf(), hunt = B.start.concat(...B.arrive.map(a => a.slice(1))).filter(s => s.kind === 'carn' && !s.look.bug), first = hunt[0], worst = hunt.reduce((m, s) => s.t.size > m.t.size ? s : m, first); const s = T.size, under = hunt.filter(h => h.t.size < s).length, own = sh.t.size || 0;
  bar.innerHTML = `<b class="gold">Size ${s}.</b> Eats ${s > 0 ? `${Math.round(s * 4.9)}% more` : 'least'}. Outgrows ${under} of ${hunt.length} hunters.`; bar.onclick = () => { clearTimeout(fold); unfold(!wide); }; if (!wide) return;
  const G = ART.preview(D.parts, {}, {}, T, { body: D.body, at: D.at, c: D.c, pat: D.pat, wear: D.wear }); G.fit = T.size; const me = creature(G, { a: 'idle', p: 0 }, ART.bodyScale(T.size) * 1.08, { dir: 1 }).lit(), L = [me, shadow(first, '#0a1716'), shadow(worst, '#0a1716')], W = 96, H = Math.max(42, ...L.map(c => c.height)) + 2, c = canvas(W, H), g = c.getContext('2d'), gap = Math.min(2, (W - L.reduce((s, c) => s + c.width, 0)) / 2), X = [0, me.width + gap, me.width + gap * 2 + L[1].width];
  g.fillStyle = '#28524b'; g.fillRect(0, 0, W, H); g.fillStyle = '#1c3b37'; g.fillRect(0, H - 4, W, 4); for (const i of [2, 1, 0]) g.drawImage(L[i], Math.round(X[i]), H - 1 - L[i].height); const old = el.querySelector('canvas'); old.replaceWith(c); c.style.cssText = 'display:block;width:192px;image-rendering:pixelated'; el.querySelector('.dim').textContent = `Beside ${first.name}, ${worst.name}`;
  el.lastChild.innerHTML = `${own ? `<span class="dim">Shape gives ${own > 0 ? '+' : '−'}${Math.abs(own)}${own === 3 || own === -2 ? ', the limit' : ''}.</span> ` : ''}${s <= 4 ? 'Can hide in treetops if it climbs.' : s <= 6 ? 'Too heavy for treetops, light enough to fly.' : 'Too heavy to fly. Reaches high leaves.'}`;
}
function swell(f, d0) { /* the whole animal, or the chosen part */
  if (tab === 'body') { const n = d0.body.n, lo = Math.min(...n.map(q => q[2])), hi = Math.max(...n.map(q => q[2])), far = n[4][0] - n[0][0]; f = clamp(f, RAD[0] / lo, Math.min(RAD[1] / hi, 46 / far)); D.body.n = n.map(q => q.map(v => v * f)); D.body.leg = clamp(d0.body.leg * f, d0.body.leg ? 2 : 0, 20); }
  else if (tab in AT && tab !== 'skin') D.at[tab] = { ...D.at[tab], s: clamp((d0.at[tab]?.s ?? 1) * f, .6, 1.9) };
}

const touch = new Map(); let pinch = null, wheel = 0, tab0 = 'body';
const spot = e => { const r = $('#stage').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function watch(e) { const [X, Y] = spot(e), h = onStage(rig().at('n4')), f = flipped() ? -1 : 1, x = (X - h[0]) / view.w * 2.4 * f, y = (Y - h[1]) / view.h * 2; gaze = [clamp(x, -1, 1), clamp(y, -1, 1), clamp(-x * .5, -.3, .5)]; gaze.at = t; }
function begin(key, X, Y) {
  const R = rig(), size = key === 'size' || key === 'fat', q = onStage(R.at(size ? key === 'fat' ? 'n' + sel : tab : key)); act = null;
  drag = { key, rig: R, X, Y, q, head: HEAD.test(tab), from: clone(D.body.n), d0: clone(D), r: Math.max(12, Math.hypot(X - q[0], Y - q[1])) };
}
function pull(X, Y) {
  const { key, q, from, d0 } = drag, [x, y] = offStage(q[0] + X - drag.X, q[1] + Y - drag.Y); drag.moved = 1; drag.at = [clamp(X, 14, view.w - 14), clamp(Y, 14, view.h - 14)];
  if (key === 'fat') D.body.n[sel][2] = clamp(from[sel][2] + (Math.hypot(X - q[0], Y - q[1]) - drag.r) / view.k, ...RAD);
  else if (key === 'size') swell(Math.hypot(X - q[0], Y - q[1]) / drag.r, d0);
  else if (key[0] === 'n') bend(+key[1], from, x, y);
  else { D.at = clone(d0.at); D.body.leg = d0.body.leg; place(key, x, y); }
}
function end() { if (pinch) { cam.z = view.zoom / view.full; pinch = drag = null; return draw(); } const m = drag?.moved; drag = pinch = null; if (m) { commit(); fit(); play('hop', .4); panel(); } draw(); }
function down(e) {
  if (!on || e.button || e.target.closest('#tools')) return; e.preventDefault(); if (document.activeElement?.blur) document.activeElement.blur(); const [X, Y] = spot(e); $('#stage').setPointerCapture?.(e.pointerId); touch.set(e.pointerId, [X, Y]); watch(e);
  if (touch.size === 2) { const [a, b] = [...touch.values()]; if (drag?.d0) become(clone(drag.d0)); if (tab !== tab0) { tab = tab0; panel(); } drag = null; act = null; pinch = { l: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), z: view.zoom / view.full, q: offStage((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }; return; } if (touch.size > 2) return; tab0 = tab;
  /* a square under the finger wins, then the part under it, then empty air, which turns the animal */
  let key = null, best = 27; for (const p of pins) if (p.kind !== 'frame') { const d = Math.hypot(p.x - X, p.y - Y) + (p.kind === 'size' ? 3 : 0); if (d < best) { best = d; key = p.key; } }
  /* the squares can cover a part: a touch well off the square, or one near its rim that never moves, means the part */
  const over = tab !== 'paint' && key && !/size|fat/.test(key) ? under(X, Y, 0)?.slot : null, other = over && !/body|skin/.test(over) && over !== tab && best > 8 ? over : null; if (other && best > 13) key = null;
  if (key) { if (key[0] === 'n') sel = +key[1]; begin(key, X, Y); drag.other = other; if (key[0] === 'n') panel(); draw(); return; }
  const hit = under(X, Y); if (!hit) { drag = view.zoom > view.full ? { key: 'pan', X, Y, cx: cam.x, cy: cam.y } : { key: 'turn', X, dir }; return; }
  if (tab === 'paint') { const [r, g, b] = view.col.slice(hit.px, hit.px + 3), far = c => { const k = ART.C(c); return Math.hypot(k[0] - r, k[1] - g, k[2] - b); }; if (r + g + b > 90) chan = [0, 1, 2].reduce((m, i) => far(D.c[i]) < far(D.c[m]) ? i : m, 0); AUDIO.play('tap'); play('hop', .3); panel(); return; }
  const to = hit.slot, fresh = to !== tab; if (fresh) { tab = to; AUDIO.play('tap'); panel(); fitTab(); }
  if (to === 'body') { const R = rig(), d = i => { const p = onStage(R.at('n' + i)); return Math.hypot(p[0] - X, p[1] - Y); }; sel = [0, 1, 2, 3, 4].reduce((m, i) => d(i) < d(m) ? i : m, 0); begin('n' + sel, X, Y); if (!fresh) panel(); } else if (to !== 'skin' && REACH[to] || to === 'legs' && D.body.leg) begin(to, X, Y); draw();
}
function moved(e) {
  if (!on) return; watch(e); if (!touch.has(e.pointerId)) return; const p = spot(e); touch.set(e.pointerId, p);
  if (pinch && touch.size === 2) { const [a, b] = [...touch.values()]; zoomTo(pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.l, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, pinch.q); return draw(); } if (!drag) return;
  if (drag.key === 'turn') { const n = Math.round((p[0] - drag.X) / 44), d = ((drag.dir - n) % 8 + 8) % 8; if (d !== dir) { dir = d; fit(); draw(); } return; }
  if (drag.key === 'pan') { cam.x = drag.cx + p[0] - drag.X; cam.y = drag.cy + p[1] - drag.Y; fit(); return draw(); }
  if (!drag.moved && Math.hypot(p[0] - drag.X, p[1] - drag.Y) < 5) return; pull(...p); draw();
}
function up(e) { if (!touch.delete(e.pointerId) || !on) return; if (pinch || drag) { if (/turn|pan/.test(drag?.key)) drag = null; else if (drag?.other && !drag.moved) { tab = drag.other; AUDIO.play('tap'); drag = null; fitTab(); panel(); } end(); } }
{ const st = $('#stage'); st.addEventListener('pointerdown', down); addEventListener('pointermove', moved); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  st.addEventListener('wheel', e => { if (!on) return; e.preventDefault(); wheel += e.deltaY; if (Math.abs(wheel) < 60) return; zoomTo((view.zoom + (wheel < 0 ? 1 : -1)) / view.full, ...spot(e)); wheel = 0; draw(); }, { passive: false });
  /* arrow keys move the focused square by one big pixel */
  $('#handles').addEventListener('keydown', e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], key = e.target.dataset?.key; if (!m || !key) return; e.preventDefault(); const p = pins.find(q => q.key === key); if (key[0] === 'n') sel = +key[1]; begin(key, p.x, p.y); pull(p.x + m[0] * view.zoom, p.y + m[1] * view.zoom); drag = null; commit(); fit(); draw(); panel(); $(`#handles [data-key=${key}]`)?.focus(); }); }
/* if the part is round the far side, turn until it shows */
function fitTab() { if (tab === 'body' ? dir === 2 || dir === 6 : HEAD.test(tab) && dir > 4 || tab === 'tail' && dir === 2) { dir = 0; fit(); } }

const diff = t => Object.entries(t).map(([k, v]) => `<span>${TRAITS[k][0]} <b class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : '−'}${Math.abs(v)}</b></span>`).join('');
function panel() {
  const el = $('#panel'), { t: T, sh, up } = traits(), keep = el.querySelector('.parts')?.scrollLeft || 0, tk = el.querySelector('.tabs')?.scrollLeft || 0, wx = el.querySelector('.wears')?.scrollLeft || 0;
  const slot = tab === 'paint' ? null : tab, slider = (id, name, v, a, b, st) => `<label class="sl"><span>${name}</span><input type="range" id="${id}" min="${a}" max="${b}" step="${st}" value="${v}"></label>`;
  let mid = '';
  if (slot) mid = `<div class="parts">${Object.entries(PARTS[slot]).sort((a, b) => owned(slot, b[0]) - owned(slot, a[0]) || a[1].lv - b[1].lv).map(([id, p]) => { const own = owned(slot, id), bad = own && D.parts[slot] !== id && (clash(D.parts, slot, id) || (spent({ ...D.parts, [slot]: id }) > budget(meta.lv) ? `${spent({ ...D.parts, [slot]: id }) - budget(meta.lv)} over budget` : '')), ok = own && !bad; return `<button class="card ${D.parts[slot] === id ? 'on' : ''} ${own ? '' : 'lock'}" ${bad ? 'style="opacity:.62"' : ''} data-id="${id}" ${ok ? '' : 'aria-disabled="true"'}><i data-th="${id}"></i><h3>${own || !p.from ? p.name : '???'}</h3>${bad ? `<div class="bad">${bad}</div>` : ''}${own ? `<div class="tr">${diff(p.t)}</div>${p.diet ? `<div class="gold">${DIETS[p.diet].name}</div>` : ''}<div class="dim">${p.note}. <b>Costs ${p.cost}</b></div>` : `<div class="dim">${p.from ? `Survive a run alongside ${p.from === 'The Visitor' ? 'something not from here' : 'a ' + p.from}` : 'Lineage level ' + p.lv}</div>`}</button>`; }).join('')}</div>`;
  if (tab === 'body') mid = `<div style="position:relative;flex:none">${mid}<div id="side" ${wide ? '' : 'hidden'} style="display:${wide ? 'grid' : 'none'};position:absolute;inset:0 -14px;padding:0 14px;background:var(--bg);grid-template-columns:192px 1fr;gap:12px;align-content:center;align-items:center;font-size:15px;line-height:1.25"><div><canvas></canvas><span class="dim" style="font-size:13px;white-space:nowrap"></span></div><div></div></div></div>${slider('all', 'Size', girth(D), .5, 1.8, .02)}<button id="sum" aria-expanded="${wide}" style="background:none;border:0;padding:0;margin:-4px 0 0;min-height:32px;font-family:inherit;font-weight:400;font-size:14px;letter-spacing:-.1px;text-align:left;color:inherit;box-shadow:none;flex:none"></button>${slider('rad', ['Rump', 'Belly', 'Chest', 'Neck', 'Head'][sel] + ' width', D.body.n[sel][2], ...RAD, .1)}${D.body.leg ? slider('leg', 'Leg length', D.body.leg, 2, 20, .2) : ''}<p class="s dim">Pull it about, tap any part, or drag beside it to turn. Two fingers zoom and move the view.</p>`;
  else if (tab === 'paint') { const ch = ['Coat', 'Belly', 'Marks'], mine = Object.keys(WEARS).filter(k => meta.wears?.[k]), row = mine.length ? `<div class="wears" style="display:flex;gap:8px;overflow-x:auto;flex:none">${['', ...mine].map(k => `<button class="b" data-wear="${k}" aria-label="${k ? WEARS[k].name : 'Nothing extra'}" aria-pressed="${(D.wear || '') === k}" style="flex:0 0 76px;height:84px;padding:2px;display:grid;place-items:end center;${(D.wear || '') === k ? 'box-shadow:inset 0 0 0 4px var(--gold)' : ''}"></button>`).join('')}</div><p class="s dim" style="margin:0">${D.wear && WEARS[D.wear] ? `<b class="gold">${WEARS[D.wear].name}.</b> ${WEARS[D.wear].line}` : 'Won looks. For show only.'}</p>` : ''; mid = row + `<div class="sws">${COATS.map((c, i) => `<button class="sw" data-coat="${i}" aria-label="${c.name}" style="--c:linear-gradient(135deg,${c.c[0]} 50%,${c.c[1]} 50% 76%,${c.c[2]} 76%)"></button>`).join('')}</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;flex:none">${PATS.map(p => `<button class="b" data-pat="${p}" style="padding:4px 0;font-size:17px;${D.pat === p ? 'box-shadow:inset 0 0 0 4px var(--gold)' : ''}">${{ none: 'Plain', stripe: 'Stripes', spot: 'Spots', mask: 'Mask', back: 'Saddle', patch: 'Patches', belt: 'Belt', bandit: 'Bandit', socks: 'Socks' }[p]}</button>`).join('')}</div><div class="row">${ch.map((c, i) => `<button class="b" data-ch="${i}" ${i === chan ? 'style="box-shadow:inset 0 0 0 4px var(--gold)"' : ''}>${c}</button>`).join('')}</div><div class="sws">${PAL.map(c => `<button class="sw ${D.c[chan] === c ? 'on' : ''}" data-col="${c}" aria-label="Colour ${c}" style="--c:${c}"></button>`).join('')}</div>`; }
  else if (tab !== 'skin' && AT[tab]) mid += slider('psz', 'Part size', D.at[tab]?.s ?? 1, .6, 1.9, .05);
  const diet = PARTS.mouth[D.parts.mouth].diet;
  el.innerHTML = `<div class="tabs">${Object.entries(TABS).map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>${mid}
    <p class="s"><b class="gold">${DIETS[diet].name}.</b> ${DIETS[diet].line} <b>${spent(D.parts)} of ${budget(meta.lv)} spent.</b> <span class="dim">More spent also means more food needed.</span></p>
    <div class="bars">${Object.entries(T).map(([k, v]) => `<div title="${TRAITS[k][1]}"><span>${TRAITS[k][0]}</span><span class="bar"><i style="width:${clamp(v * 9, 0, 100)}%;${sh.t[k] ? '--c:var(--rare)' : ''}"></i></span><span class="num ${v < 0 ? 'bad' : ''}">${v}</span></div>`).join('')}</div>
    <div class="row"><input type="text" id="nm" maxlength="14" aria-label="Species name" value="${esc(D.name)}"><button class="b" id="dub" style="flex:0 0 auto;padding:4px 10px">Name it</button><button class="b" id="again" style="flex:0 0 auto;padding:4px 10px">New</button></div>
    <button class="b main" id="go">Choose a biome</button>`;
  el.querySelector('.tabs').scrollLeft = tk; const P = el.querySelector('.parts'); if (P) { P.scrollLeft = keep; P.querySelectorAll('[data-th]').forEach(i => i.replaceWith(thumb(slot, i.dataset.th, D))); }
  el.querySelectorAll('[data-wear]').forEach(b => { const c = shot(genome({ ...D, wear: b.dataset.wear })); c.style.cssText = `width:${Math.min(2, 70 / c.width, 76 / c.height) * c.width}px;height:auto;image-rendering:pixelated`; b.append(c); }); const V = el.querySelector('.wears'); if (V) V.scrollLeft = wx;
  const live = (id, f) => { const r = $('#' + id); if (r) { r.oninput = () => { act = null; f(+r.value); draw(); beside(); }; r.onchange = () => { commit(); fit(); draw(); panel(); }; } };
  beside(); { const d0 = clone(D), g0 = girth(D), a = $('#all'); if (a) { a.onpointerdown = () => { clearTimeout(fold); if (!wide) unfold(true); }; a.oninput = () => { clearTimeout(fold); if (!wide) unfold(true); act = null; swell(+a.value / g0, d0); fit(1); draw(); beside(); }; const later = () => { clearTimeout(fold); fold = setTimeout(() => unfold(false), 2600); }; a.onchange = () => { commit(); fit(1); draw(); panel(); later(); }; a.onpointerup = a.onpointercancel = later; } } live('rad', v => D.body.n[sel][2] = v); live('leg', v => D.body.leg = v); live('psz', v => D.at[tab] = { ...D.at[tab], s: v });
  $('#nm').oninput = e => { D.name = e.target.value; last = JSON.stringify(D); }; $('#dub').onclick = () => { D.name = $('#nm').value = christen(D, D.name); last = JSON.stringify(D); AUDIO.play('tap'); }; $('#go').onclick = () => { D.name = D.name.trim() || 'Nameless'; AUDIO.play('tap'); done(D); };
  $('#again').onclick = () => { const L = FOUNDERS.filter(f => !(f.unlock > meta.lv)), i = ((at = at !== undefined && L[at] ? at : L.findIndex(f => Object.keys(f.parts).every(k => f.parts[k] === D.parts[k])), at) + 1) % L.length; at = i; become(fresh(L[i])); home(); sel = 2; commit(); fit(); play('hop'); panel(); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b || !on) return; const q = b.dataset;
    if (q.tab) { tab = q.tab; wide = false; if (cam.held) home(); fitTab(); el.scrollTop = 0; el.querySelector('.parts')?.scrollTo(0, 0); }
    else if (q.id) { if (!owned(tab, q.id) || b.getAttribute('aria-disabled')) return refuse(); if (D.parts[tab] === q.id) return play(tab === 'mouth' ? 'bite' : 'hop'); if (tab === 'body') D.body = clone(PLANS[q.id]); D.parts[tab] = q.id; if (tab !== 'body') delete D.at[tab]; play(tab === 'mouth' ? 'bite' : 'hop'); AUDIO.play(tab === 'mouth' ? 'munch' : 'tap'); }
    else if (q.coat) { D.c = [...COATS[q.coat].c]; play('hop', .35); } else if (q.ch) chan = +q.ch; else if (q.col) D.c[chan] = q.col; else if (q.pat) { D.pat = q.pat; play('hop', .35); } else if (q.wear !== undefined) { if (q.wear) D.wear = q.wear; else delete D.wear; play('hop', .35); } else return;
    if (!q.id) AUDIO.play('tap'); commit(); fit(); draw(); panel(); if (q.tab) el.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }); };
}
let chan = 0, acc = 0;
function tick(dt) { if (!on) return; t += dt; acc += dt; if (act) { act.t += dt; if (act.t >= act.d) act = null; draw(); return; } if (gaze && t - gaze.at > 2.4) gaze = null; if (acc > .14 && !drag && !pinch) { acc = 0; if (tab !== 'body' || gaze || t % 4 > 3.7 || t % 4 < .3) draw(); } }
function turn() { dir = (dir + 1) % 8; fit(); draw(); }
globalThis.CREATOR = { traitsOf, open, close, tick, turn, surprise, christen, draw: () => { if (on) { fit(); draw(); } }, fresh, genome, shapeTraits, thumb, shot, traitsHTML: diff, get design() { return D; }, get view() { return view; } };
})();
